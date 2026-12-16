"use client";

import { useEffect, useMemo, useState } from "react";
import { jarakHaversineM, type Titik } from "./rute";
import { ambilRuteJalan, haluskanSegmenTransit } from "./rute-jalan";
import { cariOpsiTransit, type GrafTransit, type IdOpsiRute, type OpsiPerjalanan } from "./rute-transit";

let cacheGraf: Promise<GrafTransit | null> | null = null;

/** Muat graf transit statis Jabodetabek sekali saja dari asal sendiri (/data/graf-transit.json). */
function muatGrafTransit(): Promise<GrafTransit | null> {
  if (!cacheGraf) {
    cacheGraf = fetch("/data/graf-transit.json", { credentials: "omit" })
      .then((res) => (res.ok ? (res.json() as Promise<GrafTransit>) : null))
      .catch(() => null);
  }
  return cacheGraf;
}

export interface HasilRuteLokasiku {
  opsi: OpsiPerjalanan[];
  memuat: boolean;
  terpilih: OpsiPerjalanan | null;
  idTerpilih: IdOpsiRute;
  pilih: (id: IdOpsiRute) => void;
  /** True bila lokasi warga berada di luar jangkauan layanan langsung TransJakarta/KRL Jabodetabek. */
  luarJangkauanTransit: boolean;
  /** True bila jarak lurus > 250 km (antarkota jauh / luar pulau). */
  jarakJauh: boolean;
}

/**
 * Menghitung seluruh opsi perjalanan (TransJakarta + JakLingko, KRL/MRT/LRT, Motor, Mobil)
 * dari titik GPS akurat di browser ke kantor tujuan. Hanya berjalan saat `asal` dan `tujuan` tersedia.
 */
export function useRuteLokasiku(
  asal: Titik | null,
  tujuan: Titik | null,
  namaTujuan: string,
): HasilRuteLokasiku {
  const [idTerpilih, setIdTerpilih] = useState<IdOpsiRute>("tj");
  const [grafState, setGrafState] = useState<{ selesai: boolean; data: GrafTransit | null }>({ selesai: false, data: null });
  const [jalanState, setJalanState] = useState<{ kunci: string; opsi: OpsiPerjalanan[] } | null>(null);
  const [halusState, setHalusState] = useState<{ kunci: string; opsi: OpsiPerjalanan } | null>(null);

  const kunciKoord = asal && tujuan ? `${asal[0].toFixed(4)},${asal[1].toFixed(4)}>${tujuan[0].toFixed(4)},${tujuan[1].toFixed(4)}` : null;

  // Muat graf transit lokal sekali saat lokasi aktif
  useEffect(() => {
    if (!kunciKoord || grafState.selesai) return;
    let aktif = true;
    muatGrafTransit().then((g) => {
      if (aktif) setGrafState({ selesai: true, data: g });
    });
    return () => {
      aktif = false;
    };
  }, [kunciKoord, grafState.selesai]);

  // Hitung rute angkutan umum 100% lokal di browser dari graf Jabodetabek
  const opsiTransit = useMemo(() => {
    if (!asal || !tujuan || !grafState.data) return [];
    return cariOpsiTransit(grafState.data, asal, tujuan, namaTujuan);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunciKoord, grafState.data, namaTujuan]);

  // Ambil rute jalan raya (Motor & Mobil) via OSRM + fallback lokal
  useEffect(() => {
    if (!asal || !tujuan || !kunciKoord) return;
    const ctrl = new AbortController();
    ambilRuteJalan(asal, tujuan, namaTujuan, ctrl.signal).then((hasil) => {
      if (!ctrl.signal.aborted) {
        setJalanState({ kunci: kunciKoord, opsi: hasil });
      }
    });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunciKoord, namaTujuan]);

  const ruteJalan = useMemo(
    () => (kunciKoord && jalanState?.kunci === kunciKoord ? jalanState.opsi : []),
    [kunciKoord, jalanState],
  );

  const opsi = useMemo(() => [...opsiTransit, ...ruteJalan], [opsiTransit, ruteJalan]);
  const memuat = Boolean(kunciKoord) && (!grafState.selesai || (opsi.length === 0 && jalanState?.kunci !== kunciKoord));
  const luarJangkauanTransit = Boolean(kunciKoord) && grafState.selesai && opsiTransit.length === 0;
  const jarakJauh = Boolean(asal && tujuan && jarakHaversineM(asal, tujuan) > 250_000);

  const terpilihDasar = useMemo(() => {
    if (!opsi.length) return null;
    return opsi.find((o) => o.id === idTerpilih) ?? opsi[0]!;
  }, [opsi, idTerpilih]);

  const kunciHalus =
    kunciKoord && terpilihDasar?.sumber === "graf-lokal"
      ? `${kunciKoord}|${terpilihDasar.id}|${terpilihDasar.subJudul}`
      : null;

  // Haluskan segmen bus/JakLingko/jalan kaki dari graf lokal agar menempel jalan raya nyata (non-blocking).
  useEffect(() => {
    if (!kunciHalus || !terpilihDasar || terpilihDasar.sumber !== "graf-lokal") return;
    const ctrl = new AbortController();
    haluskanSegmenTransit(terpilihDasar, ctrl.signal).then((hasil) => {
      if (!ctrl.signal.aborted) {
        setHalusState({ kunci: kunciHalus, opsi: hasil });
      }
    });
    return () => ctrl.abort();
  }, [kunciHalus, terpilihDasar]);

  const terpilih = kunciHalus && halusState?.kunci === kunciHalus ? halusState.opsi : terpilihDasar;

  return {
    opsi,
    memuat,
    terpilih,
    idTerpilih: terpilih?.id ?? idTerpilih,
    pilih: setIdTerpilih,
    luarJangkauanTransit,
    jarakJauh,
  };
}
