"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { IkonKantor, NAMA_IKON } from "@/features/peta/ikon-kantor";
import {
  SUMBER_RUTE,
  formatDurasiMacet,
  formatJarak,
  jarakHaversineM,
  ruteUrut,
  tautanGoogleMaps,
  type ModaNavigasi,
  type Titik,
  type TujuanMaps,
} from "@/lib/peta/rute";
import type { StatusLokasiWarga } from "@/lib/peta/use-lokasi-warga";
import type { Henti } from "./PetaRute";

const PetaRute = dynamic(() => import("./PetaRute"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-panel-2" aria-hidden="true" />,
});

const fmtDibuat = new Date(`${SUMBER_RUTE.dibuat}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

const PILIHAN_MODA: { id: ModaNavigasi; label: string }[] = [
  { id: "transit", label: "Umum" },
  { id: "two-wheeler", label: "Motor" },
  { id: "driving", label: "Mobil" },
];

export interface PerbandinganRute {
  jarakBiasaM: number;
  jarakMppM: number;
  hematAktif: boolean;
  namaMpp: string;
}

/**
 * Peta rute kunjungan: pin bernomor, titik halte/stasiun umum, lokasi perangkat opsional di browser,
 * pemilih moda navigasi, serta tautan ke Google Maps.
 */
export function PanelRute({
  henti,
  aktif,
  onPilih,
  lokasiWarga = null,
  statusLokasi = "mati",
  onAktifLokasi,
  onMatikanLokasi,
  perbandinganMpp = null,
}: {
  henti: Henti[];
  aktif: number | null;
  onPilih: (nomor: number) => void;
  lokasiWarga?: Titik | null;
  statusLokasi?: StatusLokasiWarga;
  onAktifLokasi?: () => void;
  onMatikanLokasi?: () => void;
  perbandinganMpp?: PerbandinganRute | null;
}) {
  const [tampilTransit, setTampilTransit] = useState(true);
  const [moda, setModa] = useState<ModaNavigasi>("transit");

  const ruas = useMemo(() => ruteUrut(henti.map((h) => h.id)), [henti]);
  const nama = useMemo(() => new Map(henti.map((h) => [h.id, h])), [henti]);
  const total = ruas.reduce((n, r) => n + (r.ruas?.jarakM ?? 0), 0);
  const adaTransit = useMemo(() => henti.some((h) => h.transit.length > 0), [henti]);

  const jarakKeAwal = lokasiWarga && henti[0] ? jarakHaversineM(lokasiWarga, henti[0].lokasi) : null;

  const tujuanTransit = useMemo(() => henti.find((h) => h.nomor === aktif) ?? henti[0] ?? null, [henti, aktif]);

  const google = useMemo(() => {
    const keTujuan = (h: Henti): TujuanMaps => ({ nama: h.nama, kotaLabel: h.kotaLabel, lokasi: h.lokasi });
    if (moda === "transit") {
      return tujuanTransit ? tautanGoogleMaps([keTujuan(tujuanTransit)], "transit") : null;
    }
    return tautanGoogleMaps(henti.map(keTujuan), moda);
  }, [henti, moda, tujuanTransit]);

  if (!henti.length) return null;

  return (
    <figure className="overflow-hidden rounded-card border border-line bg-panel">
      <div className="relative isolate h-[300px] sm:h-[360px]" data-lenis-prevent>
        <PetaRute
          henti={henti}
          aktif={aktif}
          onPilih={onPilih}
          lokasiWarga={lokasiWarga}
          tampilTransit={tampilTransit}
        />
      </div>
      <figcaption className="p-4">
        <div className="mb-3 flex flex-wrap gap-2 border-b border-line pb-3">
          {onAktifLokasi && onMatikanLokasi && (
            <button
              type="button"
              onClick={statusLokasi === "aktif" ? onMatikanLokasi : onAktifLokasi}
              aria-pressed={statusLokasi === "aktif"}
              className={`inline-flex h-11 items-center gap-2 rounded-full border px-3.5 text-[13px] font-medium transition-colors ${
                statusLokasi === "aktif"
                  ? "border-brand-strong bg-brand-strong text-bg"
                  : "border-line bg-panel-2 text-text hover:border-steel"
              }`}
            >
              <svg viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                <circle cx="10" cy="10" r="6" />
                <circle cx="10" cy="10" r="2" fill="currentColor" stroke="none" />
                <path d="M10 1.5v2.5M10 16v2.5M1.5 10H4M16 10h2.5" strokeLinecap="round" />
              </svg>
              {statusLokasi === "meminta"
                ? "Meminta lokasi…"
                : statusLokasi === "aktif"
                  ? "Matikan lokasi"
                  : "Pakai lokasiku"}
            </button>
          )}
          {adaTransit && (
            <button
              type="button"
              onClick={() => setTampilTransit((v) => !v)}
              aria-pressed={tampilTransit}
              className={`inline-flex h-11 items-center gap-2 rounded-full border px-3.5 text-[13px] font-medium transition-colors ${
                tampilTransit
                  ? "border-steel bg-brand-soft text-text"
                  : "border-line bg-panel text-muted hover:border-steel"
              }`}
            >
              <span aria-hidden="true" className="inline-flex h-5 items-center rounded-full border border-brand-strong bg-panel px-1.5 text-[10px] font-bold text-text">
                TJ
              </span>
              Halte &amp; stasiun
            </button>
          )}
        </div>

        {(statusLokasi === "ditolak" || statusLokasi === "tidak-tersedia") && (
          <p role="status" className="mb-3 rounded-[10px] bg-warn-soft px-3 py-2 text-[13px] text-warn">
            {statusLokasi === "ditolak"
              ? "Izin lokasi ditolak peramban. Daftar langkah dan navigasi Google Maps tetap bisa dipakai."
              : "Lokasi perangkat tidak tersedia di peramban ini."}
          </p>
        )}

        {jarakKeAwal !== null && henti[0] && (
          <div className="mb-3 rounded-[10px] border border-line bg-panel-2 px-3 py-2.5 text-[13px]">
            <p className="text-text">
              Dari lokasimu ke Langkah 1 ({henti[0].nama}):{" "}
              <span className="font-semibold tabular-nums">±{formatJarak(jarakKeAwal)}</span>{" "}
              <span className="text-muted">(garis lurus)</span>
            </p>
            {perbandinganMpp && (
              <p className="mt-1 text-muted">
                Perbandingan jarak: Rute Biasa{" "}
                <span className={`tabular-nums ${!perbandinganMpp.hematAktif ? "font-semibold text-text" : ""}`}>
                  ±{formatJarak(perbandinganMpp.jarakBiasaM)}
                </span>{" "}
                vs Rute Hemat ({perbandinganMpp.namaMpp}){" "}
                <span className={`tabular-nums ${perbandinganMpp.hematAktif ? "font-semibold text-text" : ""}`}>
                  ±{formatJarak(perbandinganMpp.jarakMppM)}
                </span>
                .
              </p>
            )}
          </div>
        )}

        <ul aria-label="Legenda pin" className="mb-3 flex flex-wrap gap-x-4 gap-y-1.5 border-b border-line pb-3 text-[13px] text-muted">
          {[...new Set(henti.map((h) => h.jenis))].map((j) => (
            <li key={j} className="flex items-center gap-1.5">
              <IkonKantor jenis={j} className="size-4 shrink-0 text-text" />
              {NAMA_IKON[j]}
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="grid size-4 place-items-center rounded-full bg-accent text-[10px] font-bold text-on-accent">
              1
            </span>
            Nomor = urutan kunjungan
          </li>
        </ul>

        {ruas.length > 0 ? (
          <>
            <p className="text-[14px] text-muted">
              {total < 50 ? (
                "Semua kantor di rute ini berada di satu kompleks."
              ) : (
                <>
                  Total sekitar <span className="font-medium text-text">{formatJarak(total)}</span> antarkantor
                </>
              )}
            </p>
            <ol className="mt-3 space-y-1">
              {ruas.map((r) => {
                const dari = nama.get(r.dari)!;
                const ke = nama.get(r.ke)!;
                const on = aktif === ke.nomor;
                return (
                  <li key={`${r.dari}>${r.ke}`}>
                    <button
                      type="button"
                      onClick={() => onPilih(ke.nomor)}
                      aria-pressed={on}
                      className={`flex w-full min-h-[44px] items-center gap-3 rounded-[10px] px-2 py-2 text-left text-[14px] transition-colors ${
                        on ? "bg-brand-soft" : "hover:bg-panel-2"
                      }`}
                    >
                      <span className="shrink-0 font-medium tabular-nums">
                        {dari.nomor} → {ke.nomor}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-muted">{ke.nama}</span>
                      <span className="shrink-0 text-right tabular-nums">
                        {r.ruas && r.ruas.jarakM < 50 ? (
                          <span className="text-muted">satu kompleks</span>
                        ) : r.ruas ? (
                          <>
                            {formatJarak(r.ruas.jarakM)}
                            <span className="block text-[12px] text-muted">±{formatDurasiMacet(r.ruas.durasiS)}</span>
                          </>
                        ) : (
                          <span className="text-muted">jarak belum ada</span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
            <p className="mt-2 text-[12px] text-muted">Waktu tempuh perkiraan, tergantung lalu lintas.</p>
          </>
        ) : (
          <p className="text-[14px] text-muted">Cukup satu kantor untuk semua langkah.</p>
        )}

        <div className="mt-4 border-t border-line pt-3">
          <p className="text-[12px] font-medium text-muted">Moda navigasi Google Maps</p>
          <div role="radiogroup" aria-label="Moda navigasi Google Maps" className="mt-2 grid grid-cols-3 gap-2">
            {PILIHAN_MODA.map((m) => {
              const on = moda === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setModa(m.id)}
                  className={`h-11 rounded-full border px-3 text-[13px] font-medium transition-colors ${
                    on
                      ? "border-brand-strong bg-brand-strong text-bg"
                      : "border-line bg-panel-2 text-text hover:border-steel"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
          {moda === "transit" && henti.length > 1 && tujuanTransit && (
            <p className="mt-2 text-[12px] text-muted">
              Moda angkutan umum membuka rute per langkah (saat ini ke Langkah {tujuanTransit.nomor}). Ketuk pin/langkah lain untuk mengganti tujuan.
            </p>
          )}
        </div>

        {google && (
          <a
            href={google}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex h-12 items-center justify-center gap-2 rounded-full border border-line bg-panel px-4 text-center text-[14px] font-medium transition-colors hover:bg-panel-2 sm:text-[15px]"
          >
            <svg viewBox="0 0 20 20" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10 2.5 17 17l-7-3.2L3 17z" />
            </svg>
            {moda === "transit" && henti.length > 1 && tujuanTransit
              ? `Rute umum ke Langkah ${tujuanTransit.nomor} di Google Maps`
              : "Buka navigasi di Google Maps"}
            <span className="sr-only">(tab baru)</span>
          </a>
        )}
        <p className="mt-3 text-[12px] leading-[1.5] text-muted">
          Garis jalan dihitung {fmtDibuat} dengan OSRM (OpenStreetMap), sedangkan halte &amp; stasiun bersumber dari GTFS TransJakarta (CC BY 4.0) &amp; OpenStreetMap.{" "}
          {henti.some((h) => h.simulasi)
            ? "Lokasi kantor di rute ini masih data simulasi."
            : "Cocokkan alamat kantor sebelum berangkat."}{" "}
          Bila diaktifkan, lokasimu hanya dibaca di peramban ini dan tidak dikirim ke server Satu Nama.
        </p>
      </figcaption>
    </figure>
  );
}
