"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef } from "react";
import { MapContainer, Marker, Polyline, useMap } from "react-leaflet";
import { htmlPinKantor } from "@/features/peta/ikon-kantor";
import { LapisLokasiTransit } from "@/features/peta/LapisLokasiTransit";
import { LapisRuteMultiModa } from "@/features/peta/LapisRuteMultiModa";
import type { GayaPeta, OpsiSatelit } from "@/features/peta/PemilihLayerPeta";
import { UbinOsm } from "@/features/peta/UbinOsm";
import { usePetaTerpasang } from "@/features/peta/usePetaTerpasang";
import type { TitikTransit } from "@/lib/data/kantor";
import { ruteUrut, type Titik } from "@/lib/peta/rute";
import type { OpsiPerjalanan } from "@/lib/peta/rute-transit";
import type { OfficeKind } from "@/lib/rules";

export interface Henti {
  id: string;
  nomor: number;
  nama: string;
  kotaLabel: string;
  lokasi: Titik;
  jenis: OfficeKind;
  simulasi: boolean;
  transit: TitikTransit[];
}

export type FokusPetaRute = "semua" | "kantor" | number;

const kurangiGerak = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function PetaRute(props: {
  henti: Henti[];
  aktif: number | null;
  onPilih: (nomor: number) => void;
  lokasiWarga?: Titik | null;
  tampilTransit?: boolean;
  opsiAktif?: OpsiPerjalanan | null;
  fokus?: FokusPetaRute;
  sinyalFokus?: number;
  gayaPeta?: GayaPeta;
  opsiSatelit?: OpsiSatelit;
  /** Ruang kiri & atas yang tertutup panel mengambang (px) agar pin & rute terpusat di area peta yang terlihat. */
  paddingKiri?: number;
  paddingAtas?: number;
}) {
  if (!usePetaTerpasang()) return <div className="size-full bg-panel-2" aria-hidden="true" />;
  return <IsiPetaRute {...props} />;
}

function IsiPetaRute({
  henti,
  aktif,
  onPilih,
  lokasiWarga = null,
  tampilTransit = true,
  opsiAktif = null,
  fokus = "kantor",
  sinyalFokus = 0,
  gayaPeta = "osm",
  opsiSatelit,
  paddingKiri = 0,
  paddingAtas = 56,
}: {
  henti: Henti[];
  aktif: number | null;
  onPilih: (nomor: number) => void;
  lokasiWarga?: Titik | null;
  tampilTransit?: boolean;
  opsiAktif?: OpsiPerjalanan | null;
  fokus?: FokusPetaRute;
  sinyalFokus?: number;
  gayaPeta?: GayaPeta;
  opsiSatelit?: OpsiSatelit;
  /** Ruang kiri & atas yang tertutup panel mengambang (px) agar pin & rute terpusat di area peta yang terlihat. */
  paddingKiri?: number;
  paddingAtas?: number;
}) {
  const ruas = useMemo(() => ruteUrut(henti.map((h) => h.id)), [henti]);
  const lokasi = useMemo(() => new Map(henti.map((h) => [h.id, h.lokasi])), [henti]);
  const transitAktif = useMemo(
    () => (tampilTransit ? henti.flatMap((h) => h.transit) : []),
    [tampilTransit, henti],
  );

  const garis = ruas.map((r, i) => ({
    kunci: `${r.dari}>${r.ke}`,
    titik: r.ruas ? r.ruas.titik : [lokasi.get(r.dari)!, lokasi.get(r.ke)!],
    lurus: !r.ruas,
    keAktif: aktif === i + 2,
  }));
  const adaAktif = aktif !== null && aktif > 1;

  // Titik kamera mengikuti fokus aktif: "kantor" (koridor antarkantor anti-numpuk), "semua" (termasuk lokasiku), atau nomor langkah.
  const titikKamera = useMemo<Titik[]>(() => {
    if (typeof fokus === "number") {
      const target = henti.find((h) => h.nomor === fokus);
      if (target) return [target.lokasi];
    }
    const titikKantor = [...garis.flatMap((g) => g.titik), ...henti.map((h) => h.lokasi)];
    if (fokus === "semua" && lokasiWarga) {
      const titikOpsi = opsiAktif ? opsiAktif.segmen.flatMap((s) => s.titik) : [];
      return [...titikKantor, lokasiWarga, ...titikOpsi];
    }
    return titikKantor;
  }, [fokus, henti, garis, lokasiWarga, opsiAktif]);

  // Kunci kamera hanya berubah saat daftar kantor berubah atau pengguna menekan tombol fokus/tab opsi secara eksplisit.
  const kunciKamera = `${henti.map((h) => h.id).join(",")}|${fokus}|${lokasiWarga ? "gps" : "no"}|${sinyalFokus}`;

  return (
    <MapContainer
      center={henti[0]?.lokasi ?? [-6.2, 106.845]}
      zoom={13}
      minZoom={5}
      maxZoom={18}
      zoomControl={false}
      className={`peta-ubin size-full${gayaPeta !== "osm" ? " peta-ubin-asli" : ""}`}
      attributionControl
    >
      <UbinOsm pesan="Daftar langkah dan alamat kantor tetap bisa dipakai." gaya={gayaPeta} opsiSatelit={opsiSatelit} />
      <Kamera
        titik={titikKamera}
        kunci={kunciKamera}
        fokusTunggal={typeof fokus === "number"}
        paddingKiri={paddingKiri}
        paddingAtas={paddingAtas}
      />
      <TombolZoom />
      {/* Jika rute multi-moda/jalan raya sudah siap, tampilkan garis multi-segmen; jika belum, tampilkan garis lurus cadangan. */}
      {lokasiWarga && opsiAktif ? (
        <LapisRuteMultiModa opsi={opsiAktif} />
      ) : (
        lokasiWarga &&
        henti[0] && (
          <Polyline
            positions={[lokasiWarga, henti[0].lokasi]}
            className="garis-warga"
            interactive={false}
            pathOptions={{ weight: 3, dashArray: "5 8", lineCap: "round" }}
          />
        )
      )}
      {garis.map((g) => (
        <Polyline
          key={`alas-${g.kunci}-${g.keAktif}`}
          positions={g.titik}
          className={g.keAktif ? "garis-alas-aktif" : "garis-alas"}
          interactive={false}
          pathOptions={{ weight: g.keAktif ? 10 : 9 }}
        />
      ))}
      {garis.map((g) => (
        <Polyline
          key={`${g.kunci}-${g.keAktif}-${adaAktif}`}
          positions={g.titik}
          className={`${g.keAktif ? "garis-rute-aktif" : "garis-rute"} ${adaAktif && !g.keAktif ? "garis-redup" : ""}`}
          interactive={false}
          pathOptions={{
            weight: g.keAktif ? 6 : 5,
            dashArray: g.lurus ? "2 10" : undefined,
            lineCap: "round",
          }}
        />
      ))}
      {henti.map((h) => (
        <Pin key={`${h.id}-${aktif === h.nomor}`} h={h} aktif={aktif === h.nomor} onPilih={onPilih} />
      ))}
      <LapisLokasiTransit lokasiWarga={lokasiWarga} transit={transitAktif} />
    </MapContainer>
  );
}

function Pin({ h, aktif, onPilih }: { h: Henti; aktif: boolean; onPilih: (nomor: number) => void }) {
  const icon = useMemo(
    () =>
      L.divIcon({
        className: "",
        html: htmlPinKantor(h.jenis, `pin-langkah${h.jenis === "pn" ? " pin-langkah-pn" : ""}${aktif ? " pin-terpilih" : ""}`, h.nomor),
        iconSize: [40, 46],
        iconAnchor: [18, 44],
      }),
    [h.nomor, h.jenis, aktif],
  );
  return (
    <Marker
      position={h.lokasi}
      icon={icon}
      zIndexOffset={aktif ? 1000 : 0}
      title={`Langkah ${h.nomor}: ${h.nama}`}
      alt={`Langkah ${h.nomor}: ${h.nama}`}
      keyboard
      eventHandlers={{ click: () => onPilih(h.nomor), keypress: (e) => (e.originalEvent as KeyboardEvent).key === "Enter" && onPilih(h.nomor) }}
    />
  );
}

function TombolZoom() {
  const map = useMap();
  return (
    <div
      onDoubleClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      className="pointer-events-auto absolute right-3 bottom-24 z-[500] flex flex-col overflow-hidden rounded-full border border-line bg-panel/95 shadow-card backdrop-blur-md"
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          map.zoomIn();
        }}
        aria-label="Perbesar peta"
        className="grid size-10 place-items-center text-[18px] leading-none font-medium text-text transition-colors hover:bg-panel-2"
      >
        +
      </button>
      <span aria-hidden="true" className="h-px bg-line" />
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          map.zoomOut();
        }}
        aria-label="Perkecil peta"
        className="grid size-10 place-items-center text-[18px] leading-none font-medium text-text transition-colors hover:bg-panel-2"
      >
        −
      </button>
    </div>
  );
}

function Kamera({
  titik,
  kunci,
  fokusTunggal,
  paddingKiri,
  paddingAtas,
}: {
  titik: Titik[];
  kunci: string;
  fokusTunggal: boolean;
  paddingKiri: number;
  paddingAtas: number;
}) {
  const map = useMap();
  const pertama = useRef(true);
  const padRef = useRef({ kiri: paddingKiri, atas: paddingAtas });
  useEffect(() => {
    padRef.current = { kiri: paddingKiri, atas: paddingAtas };
  }, [paddingKiri, paddingAtas]);

  useEffect(() => {
    if (!titik.length) return;
    map.stop();
    map.invalidateSize({ animate: false });
    const { kiri, atas } = padRef.current;
    const tanpaAnim = pertama.current || kurangiGerak();
    if (fokusTunggal && titik.length === 1) {
      const zoom = 15;
      const geser = L.point(kiri / 2, atas / 2);
      const pusat = map.unproject(map.project(titik[0]!, zoom).subtract(geser), zoom);
      if (tanpaAnim) map.setView(pusat, zoom, { animate: false });
      else map.flyTo(pusat, zoom, { duration: 0.65 });
    } else {
      const batas = L.latLngBounds(titik);
      const opsi = {
        paddingTopLeft: L.point(kiri + 36, atas + 32),
        paddingBottomRight: L.point(48, 72),
        maxZoom: 15,
      };
      if (tanpaAnim) map.fitBounds(batas, { ...opsi, animate: false });
      else map.flyToBounds(batas, { ...opsi, duration: 0.7 });
    }
    pertama.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunci, map]);

  // Saat ukuran kontainer berubah (mis. buka/tutup Peta penuh atau ubah ukuran jendela),
  // cukup segarkan ukuran kanvas Leaflet tanpa menggeser atau mengembalikan zoom pilihan pengguna.
  useEffect(() => {
    let raf = 0;
    const amati = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => map.invalidateSize({ animate: false }));
    });
    amati.observe(map.getContainer());
    return () => {
      cancelAnimationFrame(raf);
      amati.disconnect();
    };
  }, [map]);
  return null;
}
