"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef } from "react";
import { MapContainer, Marker, useMap } from "react-leaflet";
import type { TitikTransit } from "@/lib/data/kantor";
import { geserPinBerdekatan } from "@/lib/peta/pin";
import type { Titik } from "@/lib/peta/rute";
import type { OpsiPerjalanan } from "@/lib/peta/rute-transit";
import { JENIS_SINGKAT, STATUS_LABEL, type KantorPeta } from "./data";
import { htmlPinKantor } from "./ikon-kantor";
import { LapisLokasiTransit } from "./LapisLokasiTransit";
import { LapisRuteMultiModa } from "./LapisRuteMultiModa";
import type { GayaPeta, OpsiSatelit } from "./PemilihLayerPeta";
import { UbinOsm } from "./UbinOsm";
import { usePetaTerpasang } from "./usePetaTerpasang";

/*
 * Peta Leaflet + ubin OpenStreetMap (plan/03: dimuat dinamis tanpa SSR).
 * Hanya koordinat kantor publik yang dipakai; tidak ada data warga di peta.
 */

export interface Ruang {
  kiri: number;
  atas: number;
  bawah: number;
  /** Ruang yang tertutup kartu kantor terpilih. */
  kananPilih: number;
  bawahPilih: number;
}

const PUSAT_JAKARTA: [number, number] = [-6.2, 106.845];

const kurangiGerak = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Tetesan berwarna status indeks dengan ikon jenis kantor; ujung bawah tepat di koordinat kantor. */
function ikon(k: KantorPeta, i: number, aktif: boolean, geserPx: number) {
  const kelas = `pin-${k.indeks.status}${aktif ? " pin-terpilih" : ""}`;
  return L.divIcon({
    className: "",
    html: `<span style="--i:${i}">${htmlPinKantor(k.jenis, kelas)}</span>`,
    iconSize: [40, 46],
    // Pin kantor di satu kompleks digeser mendatar beberapa piksel (lib/peta/pin.ts) agar tidak saling menutup.
    iconAnchor: [18 - geserPx, 44],
  });
}

export default function PetaLeaflet({
  kantor,
  terpilih,
  onPilih,
  ruang,
  lokasiWarga = null,
  transit = [],
  ruteAktif = null,
  gayaPeta = "osm",
  opsiSatelit,
}: {
  kantor: KantorPeta[];
  terpilih: string | null;
  onPilih: (id: string) => void;
  /** Ruang yang tertutup panel di atas peta (px), agar pin tidak tersembunyi di baliknya. */
  ruang: Ruang;
  lokasiWarga?: Titik | null;
  transit?: TitikTransit[];
  ruteAktif?: OpsiPerjalanan | null;
  gayaPeta?: GayaPeta;
  opsiSatelit?: OpsiSatelit;
}) {
  const geser = useMemo(() => geserPinBerdekatan(kantor), [kantor]);
  // Lepas peta saat halaman disembunyikan Next.js, pasang baru saat tampil lagi (usePetaTerpasang).
  if (!usePetaTerpasang()) return <div className="size-full bg-panel-2" aria-hidden="true" />;
  return (
    <MapContainer
      center={PUSAT_JAKARTA}
      zoom={12}
      minZoom={5}
      maxZoom={18}
      zoomControl={false}
      className={`peta-ubin size-full${gayaPeta !== "osm" ? " peta-ubin-asli" : ""}`}
      attributionControl
    >
      <UbinOsm pesan="Buka tampilan Daftar untuk melihat semua kantor dan indeksnya." gaya={gayaPeta} opsiSatelit={opsiSatelit} />
      <Pengatur kantor={kantor} terpilih={terpilih} ruang={ruang} ruteAktif={ruteAktif} />
      <LapisRuteMultiModa opsi={ruteAktif} />
      {kantor.map((k, i) => (
        <Pin key={`${k.id}-${terpilih === k.id}`} k={k} i={i} aktif={terpilih === k.id} geserPx={geser.get(k.id) ?? 0} onPilih={onPilih} />
      ))}
      <LapisLokasiTransit lokasiWarga={lokasiWarga} transit={transit} />
    </MapContainer>
  );
}

function Pin({ k, i, aktif, geserPx, onPilih }: { k: KantorPeta; i: number; aktif: boolean; geserPx: number; onPilih: (id: string) => void }) {
  const icon = useMemo(() => ikon(k, i, aktif, geserPx), [k, i, aktif, geserPx]);
  const persen = k.indeks.persenTidakDiminta;
  return (
    <Marker
      position={k.lokasi}
      icon={icon}
      zIndexOffset={aktif ? 1000 : 0}
      title={`${k.nama} (${JENIS_SINGKAT[k.jenis]}): ${STATUS_LABEL[k.indeks.status]}${persen !== null ? `, ${persen}% tidak diminta bayar` : ""}`}
      alt={k.nama}
      keyboard
      eventHandlers={{ click: () => onPilih(k.id), keypress: (e) => (e.originalEvent as KeyboardEvent).key === "Enter" && onPilih(k.id) }}
    />
  );
}

/** Menyesuaikan kamera: muat semua pin saat filter berubah, terbang ke kantor saat dipilih, atau muat seluruh rute aktif. */
function Pengatur({
  kantor,
  terpilih,
  ruang,
  ruteAktif,
}: {
  kantor: KantorPeta[];
  terpilih: string | null;
  ruang: Ruang;
  ruteAktif: OpsiPerjalanan | null;
}) {
  const map = useMap();
  const kunci = kantor.map((k) => k.id).join(",");
  const pertama = useRef(true);
  const ruangRef = useRef(ruang);
  useEffect(() => {
    ruangRef.current = ruang;
  }, [ruang]);

  useEffect(() => {
    if (!kantor.length) return;
    map.invalidateSize();
    const r = ruangRef.current;
    const batas = L.latLngBounds(kantor.map((k) => k.lokasi));
    const opsi = {
      paddingTopLeft: L.point(r.kiri + 32, r.atas + 32),
      paddingBottomRight: L.point(48, r.bawah + 32),
      maxZoom: 14,
    };
    if (pertama.current || kurangiGerak()) map.fitBounds(batas, { ...opsi, animate: false });
    else map.flyToBounds(batas, { ...opsi, duration: 0.9 });
    pertama.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunci, map]);

  useEffect(() => {
    const k = kantor.find((x) => x.id === terpilih);
    if (!k) return;
    map.stop();
    const r = ruangRef.current;
    if (ruteAktif && ruteAktif.segmen.length) {
      const titik = ruteAktif.segmen.flatMap((s) => s.titik);
      if (titik.length >= 2) {
        const opsi = {
          paddingTopLeft: L.point(r.kiri + 28, r.atas + 28),
          paddingBottomRight: L.point(r.kananPilih + 28, r.bawahPilih + 28),
          maxZoom: 15,
        };
        if (kurangiGerak()) map.fitBounds(L.latLngBounds(titik), { ...opsi, animate: false });
        else map.flyToBounds(L.latLngBounds(titik), { ...opsi, duration: 0.7 });
        return;
      }
    }
    const zoom = Math.max(map.getZoom(), 13);
    const geser = L.point((r.kiri - r.kananPilih) / 2, (r.atas - r.bawahPilih) / 2);
    const pusat = map.unproject(map.project(k.lokasi, zoom).subtract(geser), zoom);
    if (kurangiGerak()) map.setView(pusat, zoom);
    else map.flyTo(pusat, zoom, { duration: 0.8 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terpilih, ruteAktif?.id, map]);

  return null;
}
