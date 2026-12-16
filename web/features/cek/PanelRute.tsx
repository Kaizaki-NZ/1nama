"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { DetailTahapRute, TabOpsiRute } from "@/features/peta/PanduanRuteLokal";
import { OPSI_SATELIT_DEFAULT, PemilihLayerPeta, type GayaPeta, type OpsiSatelit } from "@/features/peta/PemilihLayerPeta";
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
import type { IdOpsiRute, OpsiPerjalanan } from "@/lib/peta/rute-transit";
import type { StatusLokasiWarga } from "@/lib/peta/use-lokasi-warga";
import type { FokusPetaRute, Henti } from "./PetaRute";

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
 * Panel peta rute penuh-tinggi (stay di kanan pada desktop) dengan fokus kamera anti-numpuk,
 * 4 opsi rute dari lokasi warga (TJ + JakLingko, KRL/MRT/LRT, Motor, Mobil), kartu panduan tahap
 * yang dapat dilipat, serta tautan Google Maps.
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
  opsiRute = [],
  opsiTerpilih = null,
  idOpsiTerpilih = "tj",
  onPilihOpsi,
  memuatOpsi = false,
  luarJangkauanTransit = false,
  jarakJauh = false,
  fokus = "kantor",
  sinyalFokus = 0,
  onFokus,
  penuh = false,
  onTogglePenuh,
  isiPenuhTinggi = false,
}: {
  henti: Henti[];
  aktif: number | null;
  onPilih: (nomor: number) => void;
  lokasiWarga?: Titik | null;
  statusLokasi?: StatusLokasiWarga;
  onAktifLokasi?: () => void;
  onMatikanLokasi?: () => void;
  perbandinganMpp?: PerbandinganRute | null;
  opsiRute?: OpsiPerjalanan[];
  opsiTerpilih?: OpsiPerjalanan | null;
  idOpsiTerpilih?: IdOpsiRute;
  onPilihOpsi?: (id: IdOpsiRute) => void;
  memuatOpsi?: boolean;
  luarJangkauanTransit?: boolean;
  jarakJauh?: boolean;
  fokus?: FokusPetaRute;
  sinyalFokus?: number;
  onFokus?: (f: FokusPetaRute) => void;
  penuh?: boolean;
  onTogglePenuh?: () => void;
  isiPenuhTinggi?: boolean;
}) {
  const [tampilTransit, setTampilTransit] = useState(true);
  const [kartuTahapBuka, setKartuTahapBuka] = useState(true);
  const [gayaPeta, setGayaPeta] = useState<GayaPeta>("osm");
  const [opsiSatelit, setOpsiSatelit] = useState<OpsiSatelit>(OPSI_SATELIT_DEFAULT);
  const [moda, setModa] = useState<ModaNavigasi>("transit");

  const ruas = useMemo(() => ruteUrut(henti.map((h) => h.id)), [henti]);
  const nama = useMemo(() => new Map(henti.map((h) => [h.id, h])), [henti]);
  const total = ruas.reduce((n, r) => n + (r.ruas?.jarakM ?? 0), 0);
  const adaTransit = useMemo(() => henti.some((h) => h.transit.length > 0), [henti]);
  const jarakKeAwal = lokasiWarga && henti[0] ? jarakHaversineM(lokasiWarga, henti[0].lokasi) : null;
  const tujuanTransit = useMemo(() => henti.find((h) => h.nomor === aktif) ?? henti[0] ?? null, [henti, aktif]);

  const modaDariOpsi: ModaNavigasi = useMemo(() => {
    if (!lokasiWarga || !opsiTerpilih) return moda;
    if (opsiTerpilih.id === "motor") return "two-wheeler";
    if (opsiTerpilih.id === "mobil") return "driving";
    return "transit";
  }, [lokasiWarga, opsiTerpilih, moda]);

  const google = useMemo(() => {
    const keTujuan = (h: Henti): TujuanMaps => ({ nama: h.nama, kotaLabel: h.kotaLabel, lokasi: h.lokasi });
    if (modaDariOpsi === "transit") {
      return tujuanTransit ? tautanGoogleMaps([keTujuan(tujuanTransit)], "transit") : null;
    }
    return tautanGoogleMaps(henti.map(keTujuan), modaDariOpsi);
  }, [henti, modaDariOpsi, tujuanTransit]);

  const mapsLangkah1 = useMemo(() => {
    if (!henti[0]) return null;
    const h = henti[0];
    return tautanGoogleMaps([{ nama: h.nama, kotaLabel: h.kotaLabel, lokasi: h.lokasi }], modaDariOpsi);
  }, [henti, modaDariOpsi]);

  if (!henti.length) return null;

  return (
    <figure
      className={`flex flex-col overflow-hidden border-line bg-panel ${
        isiPenuhTinggi ? "h-full lg:rounded-none lg:border-0 lg:border-l" : "rounded-card border"
      }`}
    >
      {/* Toolbar Atas: Lokasi, Halte, Fokus Kamera, dan Tombol Penuh */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-line px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {onAktifLokasi && onMatikanLokasi && (
            <button
              type="button"
              onClick={statusLokasi === "aktif" ? onMatikanLokasi : onAktifLokasi}
              aria-pressed={statusLokasi === "aktif"}
              className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors ${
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
              {statusLokasi === "meminta" ? "Mencari…" : statusLokasi === "aktif" ? "Matikan lokasi" : "Pakai lokasiku"}
            </button>
          )}
          {adaTransit && (
            <button
              type="button"
              onClick={() => setTampilTransit((v) => !v)}
              aria-pressed={tampilTransit}
              className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors ${
                tampilTransit ? "border-steel bg-brand-soft text-text" : "border-line bg-panel text-muted hover:border-steel"
              }`}
            >
              <span aria-hidden="true" className="inline-flex h-5 items-center rounded-full border border-brand-strong bg-panel px-1.5 text-[10px] font-bold text-text">
                TJ
              </span>
              Halte
            </button>
          )}
        </div>

        {/* Tombol Fokus Kamera cepat (anti pin bertumpuk) */}
        {onFokus && (
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Fokus kamera peta">
            {lokasiWarga && (
              <button
                type="button"
                onClick={() => onFokus("semua")}
                aria-pressed={fokus === "semua"}
                className={`h-9 rounded-full border px-2.5 text-[12px] font-medium transition-colors ${
                  fokus === "semua" ? "border-brand-strong bg-brand-strong text-bg" : "border-line bg-panel-2 text-text hover:border-steel"
                }`}
              >
                Semua
              </button>
            )}
            <button
              type="button"
              onClick={() => onFokus("kantor")}
              aria-pressed={fokus === "kantor"}
              className={`h-9 rounded-full border px-2.5 text-[12px] font-medium transition-colors ${
                fokus === "kantor" ? "border-brand-strong bg-brand-strong text-bg" : "border-line bg-panel-2 text-text hover:border-steel"
              }`}
            >
              Antarkantor
            </button>
            {henti.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  onPilih(h.nomor);
                  onFokus(h.nomor);
                }}
                aria-label={`Fokus ke Langkah ${h.nomor}: ${h.nama}`}
                aria-pressed={fokus === h.nomor}
                className={`grid size-9 place-items-center rounded-full border text-[12px] font-semibold transition-colors ${
                  fokus === h.nomor ? "border-brand-strong bg-accent text-on-accent" : "border-line bg-panel-2 text-text hover:border-steel"
                }`}
              >
                {h.nomor}
              </button>
            ))}
            {onTogglePenuh && (
              <button
                type="button"
                onClick={onTogglePenuh}
                aria-pressed={penuh}
                className="ml-1 hidden h-9 items-center rounded-full border border-line bg-panel-2 px-3 text-[12px] font-medium text-text hover:border-steel lg:inline-flex"
              >
                {penuh ? "Tampilkan daftar" : "Peta penuh"}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Strip 4 Opsi Rute dari Lokasiku -> Langkah 1 (hanya tampil saat lokasi aktif) */}
      {lokasiWarga && onPilihOpsi && (
        <div className="shrink-0 border-b border-line bg-panel-2/60 px-3.5 py-2">
          <TabOpsiRute
            opsi={opsiRute}
            idTerpilih={idOpsiTerpilih}
            onPilih={onPilihOpsi}
            memuat={memuatOpsi}
            luarJangkauanTransit={luarJangkauanTransit}
            jarakJauh={jarakJauh}
          />
          {perbandinganMpp && (
            <p className="mt-2 text-[12px] text-muted">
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

      {(statusLokasi === "ditolak" || statusLokasi === "tidak-tersedia") && (
        <p role="status" className="shrink-0 border-b border-line bg-warn-soft px-3.5 py-2 text-[13px] text-warn">
          {statusLokasi === "ditolak"
            ? "Izin lokasi ditolak peramban. Daftar langkah dan navigasi Google Maps tetap bisa dipakai."
            : "Lokasi perangkat tidak tersedia di peramban ini."}
        </p>
      )}

      {/* Area Peta Utama (mengisi penuh tinggi sisa panel) */}
      <div
        className={`relative isolate w-full ${isiPenuhTinggi ? "min-h-[180px] flex-1" : "h-[340px] sm:h-[400px]"}`}
        data-lenis-prevent
      >
        <PetaRute
          henti={henti}
          aktif={aktif}
          onPilih={onPilih}
          lokasiWarga={lokasiWarga}
          tampilTransit={tampilTransit}
          opsiAktif={lokasiWarga ? opsiTerpilih : null}
          fokus={fokus}
          sinyalFokus={sinyalFokus}
          gayaPeta={gayaPeta}
          opsiSatelit={opsiSatelit}
        />

        {/* Pemilih Layer Tile Peta di Pojok Kiri Bawah */}
        <PemilihLayerPeta
          gaya={gayaPeta}
          onUbah={setGayaPeta}
          opsiSatelit={opsiSatelit}
          onUbahSatelit={setOpsiSatelit}
          arahMenu="atas"
          rataMenu="kiri"
          className="absolute bottom-3 left-3"
        />

        {/* Kartu Panduan Tahap Mengambang (bisa dilipat agar peta selalu lega) */}
        {lokasiWarga && opsiTerpilih && (
          <div className="pointer-events-none absolute top-3 right-3 z-[450] flex max-w-[min(330px,calc(100%-64px))] flex-col items-end">
            <button
              type="button"
              onClick={() => setKartuTahapBuka((v) => !v)}
              aria-expanded={kartuTahapBuka}
              className="pointer-events-auto mb-1.5 inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-panel/95 px-3 text-[12px] font-medium text-text shadow-card backdrop-blur hover:border-steel"
            >
              {kartuTahapBuka ? "Sembunyikan tahap ▴" : `Detail ${opsiTerpilih.judul} ▾`}
            </button>
            {kartuTahapBuka && (
              <div
                className="pointer-events-auto max-h-[min(300px,calc(100vh-380px))] w-full overflow-y-auto rounded-[16px] border border-line bg-panel/95 p-3.5 shadow-card backdrop-blur"
                data-lenis-prevent
              >
                <DetailTahapRute opsi={opsiTerpilih} tautanMaps={mapsLangkah1} tujuanNama={henti[0]?.nama} />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Peta Ringkas: Ruas Antarkantor, Legenda, & Navigasi Google Maps */}
      <figcaption className="shrink-0 space-y-1.5 border-t border-line bg-panel px-3.5 py-2 text-[13px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ul aria-label="Legenda pin" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
            {[...new Set(henti.map((h) => h.jenis))].map((j) => (
              <li key={j} className="flex items-center gap-1">
                <IkonKantor jenis={j} className="size-3.5 shrink-0 text-text" />
                {NAMA_IKON[j]}
              </li>
            ))}
            <li className="flex items-center gap-1">
              <span aria-hidden="true" className="grid size-4 place-items-center rounded-full bg-accent text-[10px] font-bold text-on-accent">
                1
              </span>
              Urutan
            </li>
          </ul>
          {ruas.length > 0 && (
            <p className="text-[12.5px] text-muted tabular-nums">
              {total < 50 ? (
                "Satu kompleks"
              ) : (
                <>
                  Antarkantor:{" "}
                  <strong className="font-semibold text-text">{formatJarak(total)}</strong>
                  {ruas[0]?.ruas ? ` (±${formatDurasiMacet(ruas.reduce((s, r) => s + (r.ruas?.durasiS ?? 0), 0))})` : ""}
                </>
              )}
            </p>
          )}
        </div>

        {/* Daftar ruas cepat antarkantor (klik untuk fokus) */}
        {ruas.length > 0 && (
          <ol className="flex flex-wrap gap-1.5">
            {ruas.map((r) => {
              const dari = nama.get(r.dari)!;
              const ke = nama.get(r.ke)!;
              const on = aktif === ke.nomor;
              return (
                <li key={`${r.dari}>${r.ke}`}>
                  <button
                    type="button"
                    onClick={() => {
                      onPilih(ke.nomor);
                      onFokus?.(ke.nomor);
                    }}
                    aria-pressed={on}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] transition-colors ${
                      on ? "border-brand-strong bg-brand-soft font-medium text-text" : "border-line bg-panel-2 text-muted hover:border-steel hover:text-text"
                    }`}
                  >
                    <span className="font-semibold text-text tabular-nums">
                      {dari.nomor}→{ke.nomor}
                    </span>
                    <span className="max-w-[150px] truncate">{ke.nama}</span>
                    {r.ruas && r.ruas.jarakM >= 50 && <span className="tabular-nums">· {formatJarak(r.ruas.jarakM)}</span>}
                  </button>
                </li>
              );
            })}
          </ol>
        )}

        {/* Baris Navigasi Google Maps */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2">
          {!lokasiWarga ? (
            <div role="radiogroup" aria-label="Moda navigasi Google Maps" className="inline-flex rounded-full border border-line bg-panel-2 p-0.5">
              {PILIHAN_MODA.map((m) => {
                const on = moda === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setModa(m.id)}
                    className={`h-9 rounded-full px-3 text-[12px] font-medium transition-colors ${
                      on ? "bg-brand-strong text-bg" : "text-muted hover:text-text"
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-[12px] text-muted">
              {jarakKeAwal !== null && henti[0] && (
                <>
                  Ke Langkah 1:{" "}
                  <strong className="font-medium text-text">
                    {opsiTerpilih ? `${formatJarak(opsiTerpilih.jarakTotalM)} (±${opsiTerpilih.menitMin}–${opsiTerpilih.menitMaks} mnt)` : `±${formatJarak(jarakKeAwal)}`}
                  </strong>
                </>
              )}
            </p>
          )}

          {google && (
            <a
              href={google}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-line bg-panel-2 px-4 text-[13px] font-medium text-text transition-colors hover:border-steel hover:bg-panel"
            >
              <svg viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10 2.5 17 17l-7-3.2L3 17z" />
              </svg>
              {modaDariOpsi === "transit" && henti.length > 1 && tujuanTransit
                ? `Google Maps ke Langkah ${tujuanTransit.nomor} ↗`
                : "Buka di Google Maps ↗"}
              <span className="sr-only">(tab baru)</span>
            </a>
          )}
        </div>

        <p className="text-[11.5px] leading-[1.45] text-muted">
          Rute antarkantor OSRM ({fmtDibuat}); rute angkutan umum dari GTFS TransJakarta &amp; JakLingko (CC BY 4.0) + KRL/MRT/LRT Jabodetabek (diproses lokal di peramban, tanpa dikirim ke server Satu Nama).
        </p>
      </figcaption>
    </figure>
  );
}
