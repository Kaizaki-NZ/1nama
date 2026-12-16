"use client";

import { formatJarak } from "@/lib/peta/rute";
import type { IdOpsiRute, JenisModaSegmen, OpsiPerjalanan } from "@/lib/peta/rute-transit";

const GAYA_BADGE: Record<JenisModaSegmen, string> = {
  jalan: "border border-line bg-panel-2 text-muted",
  tj: "bg-brand-strong text-bg",
  jak: "bg-ok-soft text-ok",
  krl: "bg-warn-soft text-warn",
  mrt: "bg-ok-soft text-ok",
  lrt: "bg-court-soft text-court-text",
};

/**
 * Strip tab pilihan rute (TJ + JakLingko, KRL/MRT/LRT, Motor, Mobil) dari koordinat akurat warga.
 * Dipakai di /cek/rute (PanelRute) maupun di /peta (KartuKantor).
 */
export function TabOpsiRute({
  opsi,
  idTerpilih,
  onPilih,
  memuat = false,
  ringkas = false,
  luarJangkauanTransit = false,
  jarakJauh = false,
}: {
  opsi: OpsiPerjalanan[];
  idTerpilih: IdOpsiRute;
  onPilih: (id: IdOpsiRute) => void;
  memuat?: boolean;
  ringkas?: boolean;
  luarJangkauanTransit?: boolean;
  jarakJauh?: boolean;
}) {
  if (memuat && !opsi.length) {
    return (
      <div role="status" className="flex min-h-[54px] items-center rounded-[12px] border border-line bg-panel px-3 py-2 text-[13px] text-muted">
        Menghitung rute TransJakarta, JakLingko, KRL/MRT/LRT, dan jalan raya…
      </div>
    );
  }
  if (!opsi.length) return null;

  const formatDurasiSingkat = (minM: number, maksM: number) => {
    if (maksM < 90) return `±${minM}–${maksM} mnt`;
    const jamMin = Math.round(minM / 60);
    const jamMaks = Math.max(jamMin, Math.round(maksM / 60));
    return jamMin === jamMaks ? `±${jamMin} jam` : `±${jamMin}–${jamMaks} jam`;
  };

  const kelasGrid =
    opsi.length === 1
      ? "grid grid-cols-1 gap-1.5"
      : ringkas || opsi.length === 2
        ? "grid grid-cols-2 gap-1.5"
        : opsi.length === 3
          ? "grid grid-cols-3 gap-1.5"
          : "grid grid-cols-2 gap-1.5 sm:grid-cols-4";

  return (
    <div className="space-y-2">
      {luarJangkauanTransit && (
        <p role="status" className="rounded-[10px] border border-line bg-panel px-3 py-2 text-[12px] leading-[1.45] text-muted">
          {jarakJauh
            ? "Lokasimu di luar jangkauan layanan langsung TransJakarta/KRL Jabodetabek. Menampilkan opsi kendaraan (Motor/Mobil) — buka Google Maps untuk kereta antarkota, kapal, atau pesawat."
            : "Lokasimu di luar jangkauan langsung TransJakarta/KRL Jabodetabek. Menampilkan opsi Motor & Mobil (atau buka Google Maps untuk bus/kereta antarkota)."}
        </p>
      )}
      <div role="radiogroup" aria-label="Pilihan rute dari lokasimu" className={kelasGrid}>
        {opsi.map((o) => {
          const aktif = o.id === idTerpilih;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={aktif}
              onClick={() => onPilih(o.id)}
              className={`min-h-11 rounded-[12px] border px-2.5 py-2 text-left transition-colors ${
                aktif
                  ? "border-brand-strong bg-panel shadow-sm ring-1 ring-brand-strong"
                  : "border-line bg-panel-2/70 hover:border-steel hover:bg-panel"
              }`}
            >
              <span className="block truncate text-[12.5px] font-semibold text-text">{o.judul}</span>
              <span className="mt-0.5 block truncate text-[11.5px] text-muted tabular-nums">
                {formatDurasiSingkat(o.menitMin, o.menitMaks)} ·{" "}
                {o.id === "tj" || o.id === "rel"
                  ? o.tarifLabel.replace(/\s*\(.*\)/, "")
                  : formatJarak(o.jarakTotalM)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Daftar langkah naik–transit–turun untuk satu opsi perjalanan terpilih. */
export function DetailTahapRute({
  opsi,
  tautanMaps,
  tujuanNama,
  className = "",
}: {
  opsi: OpsiPerjalanan;
  tautanMaps?: string | null;
  tujuanNama?: string;
  className?: string;
}) {
  return (
    <div className={`space-y-2.5 text-[12.5px] ${className}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-text">{opsi.judul}</p>
          <p className="truncate text-[12px] text-muted">{opsi.subJudul}</p>
        </div>
        <div className="shrink-0 text-right tabular-nums">
          <p className="font-semibold text-text">
            ±{opsi.menitMin}–{opsi.menitMaks} mnt
          </p>
          <p className="text-[11.5px] text-muted">{opsi.tarifLabel}</p>
        </div>
      </div>

      <ol className="space-y-1.5 border-t border-line pt-2">
        {opsi.segmen.map((s, i) => (
          <li key={`${s.kode}-${i}`} className="flex items-start gap-2">
            <span className={`mt-0.5 shrink-0 rounded-[6px] px-1.5 py-0.5 text-[11px] font-semibold ${GAYA_BADGE[s.jenis]}`}>
              {s.kode}
            </span>
            <span className="min-w-0 leading-[1.45] text-muted">
              {s.jenis === "jalan" ? (
                <>
                  {s.label} ±{formatJarak(s.jarakM)} ke <strong className="font-medium text-text">{s.keNama}</strong>
                </>
              ) : (
                <>
                  Naik <strong className="font-medium text-text">{s.label}</strong> dari {s.dariNama} → turun{" "}
                  <strong className="font-medium text-text">{s.keNama}</strong> (±{formatJarak(s.jarakM)})
                </>
              )}
            </span>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2 text-[11.5px] text-muted">
        <span>
          {opsi.sumber === "graf-lokal"
            ? "Dihitung lokal di peramban (GTFS & rel Jabodetabek)"
            : opsi.sumber === "osrm"
              ? "Jalur jalan raya OSRM (tanpa nama/NIK)"
              : "Estimasi lokal (router luring)"}
        </span>
        {tautanMaps && (
          <a
            href={tautanMaps}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center rounded-full bg-brand-strong px-3 text-[12px] font-medium text-bg hover:opacity-90"
          >
            Buka Maps ↗
            {tujuanNama && <span className="sr-only"> menuju {tujuanNama} (tab baru)</span>}
          </a>
        )}
      </div>
    </div>
  );
}
