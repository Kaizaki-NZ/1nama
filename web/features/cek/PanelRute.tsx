"use client";

import dynamic from "next/dynamic";
import { useMemo, useState, type ReactNode } from "react";
import { DetailTahapRute } from "@/features/peta/PanduanRuteLokal";
import { OPSI_SATELIT_DEFAULT, PemilihLayerPeta, type GayaPeta, type OpsiSatelit } from "@/features/peta/PemilihLayerPeta";
import {
  formatJarak,
  jarakHaversineM,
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

const PILIHAN_MODA: { id: ModaNavigasi; label: string }[] = [
  { id: "transit", label: "Umum" },
  { id: "two-wheeler", label: "Motor" },
  { id: "driving", label: "Mobil" },
];

function labelDurasiRingkas(minM: number, maksM: number): string {
  if (maksM < 90) return `±${minM}–${maksM} mnt`;
  const jamMin = Math.round(minM / 60);
  const jamMaks = Math.max(jamMin, Math.round(maksM / 60));
  return jamMin === jamMaks ? `±${jamMin} jam` : `±${jamMin}–${jamMaks} jam`;
}

/**
 * Panggung peta rute bergaya visual-first: peta mengisi penuh wadah dengan seluruh kontrol
 * (lokasi, halte, fokus kamera, pilihan moda, detail rute lipat, layer peta, dan Google Maps)
 * mengambang ringan di tepi agar pandangan peta dan garis rute tetap lega.
 */
export function PanelRute({
  henti,
  aktif,
  onPilih,
  lokasiWarga = null,
  statusLokasi = "mati",
  onAktifLokasi,
  onMatikanLokasi,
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
  sidebarBuka = false,
  desktop = false,
  slotKiriAtas,
}: {
  henti: Henti[];
  aktif: number | null;
  onPilih: (nomor: number) => void;
  lokasiWarga?: Titik | null;
  statusLokasi?: StatusLokasiWarga;
  onAktifLokasi?: () => void;
  onMatikanLokasi?: () => void;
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
  /** True saat kartu daftar langkah mengambang terbuka di sisi kiri (desktop). */
  sidebarBuka?: boolean;
  desktop?: boolean;
  /** Tombol tambahan di pojok kiri atas (mis. tombol buka kembali daftar saat sidebar diminimize). */
  slotKiriAtas?: ReactNode;
}) {
  const [tampilTransit, setTampilTransit] = useState(true);
  // Tertutup secara default agar panggung peta tetap bersih; buka 1 klik saat ingin melihat rincian transit.
  const [detailBuka, setDetailBuka] = useState(false);
  const [gayaPeta, setGayaPeta] = useState<GayaPeta>("osm");
  const [opsiSatelit, setOpsiSatelit] = useState<OpsiSatelit>(OPSI_SATELIT_DEFAULT);
  const [moda, setModa] = useState<ModaNavigasi>("transit");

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

  const kelasKiriDesktop = desktop && sidebarBuka ? "left-[408px] xl:left-[428px]" : "left-2 md:left-3.5";

  return (
    <div className="relative isolate size-full overflow-hidden bg-panel-2" data-lenis-prevent>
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
        paddingKiri={desktop && sidebarBuka ? 404 : 0}
        paddingAtas={lokasiWarga ? 104 : 56}
      />

      {/* Bar Atas Mengambang: Lokasi, Halte, & Fokus Kamera */}
      <div
        className={`pointer-events-none absolute top-2.5 right-2 z-[510] flex flex-wrap items-start justify-between gap-1.5 transition-[left] duration-300 md:top-3.5 md:right-3.5 md:gap-2 ${kelasKiriDesktop}`}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {slotKiriAtas && <div className="pointer-events-auto">{slotKiriAtas}</div>}
          {onAktifLokasi && onMatikanLokasi && (
            <button
              type="button"
              onClick={statusLokasi === "aktif" ? onMatikanLokasi : onAktifLokasi}
              aria-pressed={statusLokasi === "aktif"}
              className={`pointer-events-auto inline-flex h-10 items-center gap-1 rounded-full border px-2.5 text-[12.5px] font-medium shadow-card backdrop-blur-md transition-[color,background-color,border-color,transform] active:scale-[0.97] sm:gap-1.5 sm:px-3.5 sm:text-[13px] ${
                statusLokasi === "aktif"
                  ? "border-brand-strong bg-brand-strong text-bg"
                  : "border-line bg-panel/95 text-text hover:border-steel"
              }`}
            >
              <svg viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                <circle cx="10" cy="10" r="6" />
                <circle cx="10" cy="10" r="2" fill="currentColor" stroke="none" />
                <path d="M10 1.5v2.5M10 16v2.5M1.5 10H4M16 10h2.5" strokeLinecap="round" />
              </svg>
              <span>{statusLokasi === "meminta" ? "Mencari…" : statusLokasi === "aktif" ? "Matikan lokasi" : "Pakai lokasiku"}</span>
            </button>
          )}
          {adaTransit && (
            <button
              type="button"
              onClick={() => setTampilTransit((v) => !v)}
              aria-pressed={tampilTransit}
              title="Tampilkan halte dan stasiun terdekat"
              className={`pointer-events-auto inline-flex size-10 items-center justify-center gap-1.5 rounded-full border text-[13px] font-medium shadow-card backdrop-blur-md transition-[color,background-color,border-color,transform] active:scale-[0.97] sm:w-auto sm:px-3 ${
                tampilTransit
                  ? "border-steel bg-panel/95 text-text"
                  : "border-line bg-panel/80 text-muted hover:border-steel hover:text-text"
              }`}
            >
              <svg viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="4" y="3.5" width="12" height="11" rx="2.5" />
                <path d="M4 9.5h12M7 14.5v2M13 14.5v2" />
                <circle cx="7.2" cy="12" r="0.8" fill="currentColor" stroke="none" />
                <circle cx="12.8" cy="12" r="0.8" fill="currentColor" stroke="none" />
              </svg>
              <span className="sr-only sm:not-sr-only">Halte</span>
            </button>
          )}
        </div>

        {/* Fokus Kamera Tersambung (1 pil utuh, bukan deretan tombol terpisah) */}
        {onFokus && (
          <div
            role="group"
            aria-label="Fokus kamera peta"
            className="pointer-events-auto inline-flex items-center gap-0.5 rounded-full border border-line bg-panel/95 p-0.5 shadow-card backdrop-blur-md sm:p-1"
          >
            {lokasiWarga && (
              <button
                type="button"
                onClick={() => onFokus("semua")}
                aria-pressed={fokus === "semua"}
                className={`h-10 rounded-full px-2.5 text-[12.5px] font-medium transition-colors sm:text-[13px] md:h-8 ${
                  fokus === "semua" ? "bg-brand-strong text-bg" : "text-muted hover:text-text"
                }`}
              >
                Semua
              </button>
            )}
            {henti.length > 1 && (
              <button
                type="button"
                onClick={() => onFokus("kantor")}
                aria-pressed={fokus === "kantor"}
                className={`h-10 rounded-full px-2.5 text-[12.5px] font-medium transition-colors sm:text-[13px] md:h-8 ${
                  fokus === "kantor" ? "bg-brand-strong text-bg" : "text-muted hover:text-text"
                }`}
              >
                <span className="hidden sm:inline">Antarkantor</span>
                <span className="sm:hidden">Kantor</span>
              </button>
            )}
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
                className={`grid size-10 place-items-center rounded-full text-[13px] font-semibold transition-colors md:size-8 ${
                  fokus === h.nomor ? "bg-accent text-on-accent" : "text-text hover:bg-panel-2"
                }`}
              >
                {h.nomor}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Strip Pilihan Moda Mengambang (Desktop, saat lokasi aktif) */}
      {desktop && lokasiWarga && onPilihOpsi && (
        <div
          className={`pointer-events-none absolute top-[62px] right-3.5 z-[505] flex flex-col items-start gap-2 transition-[left] duration-300 ${kelasKiriDesktop}`}
        >
          <div className="flex max-w-full flex-wrap items-center gap-1.5">
            {memuatOpsi && !opsiRute.length ? (
              <p role="status" className="pointer-events-auto rounded-full border border-line bg-panel/95 px-3.5 py-2 text-[13px] text-muted shadow-card backdrop-blur-md">
                Menghitung rute…
              </p>
            ) : (
              opsiRute.length > 0 && (
                <div
                  role="radiogroup"
                  aria-label="Pilihan rute dari lokasimu"
                  className="pointer-events-auto inline-flex max-w-full flex-wrap items-center gap-1 rounded-full border border-line bg-panel/95 p-1 shadow-card backdrop-blur-md"
                >
                  {opsiRute.map((o) => {
                    const on = o.id === idOpsiTerpilih;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => onPilihOpsi(o.id)}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] transition-colors ${
                          on ? "bg-brand-strong font-medium text-bg" : "text-text hover:bg-panel-2"
                        }`}
                      >
                        <span>{o.judul}</span>
                        <span className={`tabular-nums ${on ? "opacity-85" : "text-muted"}`}>
                          {labelDurasiRingkas(o.menitMin, o.menitMaks)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )
            )}

            {opsiTerpilih && (
              <button
                type="button"
                onClick={() => setDetailBuka((v) => !v)}
                aria-expanded={detailBuka}
                className="pointer-events-auto inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-panel/95 px-3.5 text-[13px] font-medium text-text shadow-card backdrop-blur-md transition-[border-color,transform] hover:border-steel active:scale-[0.97]"
              >
                <span>{detailBuka ? "Tutup tahap" : "Detail rute"}</span>
                <svg
                  viewBox="0 0 16 16"
                  className={`size-3.5 transition-transform duration-200 ${detailBuka ? "rotate-180" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 6l4 4 4-4" />
                </svg>
              </button>
            )}
          </div>

          {luarJangkauanTransit && (
            <p role="status" className="pointer-events-auto max-w-[440px] rounded-[12px] border border-line bg-panel/95 px-3 py-2 text-[13px] text-muted shadow-card backdrop-blur-md">
              {jarakJauh
                ? "Di luar jangkauan TransJakarta/KRL Jabodetabek. Menampilkan opsi kendaraan; gunakan Google Maps untuk antarkota."
                : "Di luar jangkauan langsung TransJakarta/KRL. Menampilkan opsi Motor & Mobil."}
            </p>
          )}

          {detailBuka && opsiTerpilih && (
            <div
              className="pointer-events-auto max-h-[min(320px,calc(100dvh-320px))] w-[min(340px,100%)] overflow-y-auto rounded-[16px] border border-line bg-panel/95 p-3.5 shadow-card backdrop-blur-md"
              data-lenis-prevent
            >
              <DetailTahapRute opsi={opsiTerpilih} tautanMaps={mapsLangkah1} tujuanNama={henti[0]?.nama} />
            </div>
          )}
        </div>
      )}

      {/* Notifikasi Izin Lokasi Ditolak / Tidak Tersedia */}
      {(statusLokasi === "ditolak" || statusLokasi === "tidak-tersedia") && (
        <p
          role="status"
          className={`pointer-events-auto absolute top-[62px] z-[505] max-w-[360px] rounded-[12px] border border-line bg-warn-soft/95 px-3.5 py-2 text-[13px] text-warn shadow-card backdrop-blur-md ${kelasKiriDesktop}`}
        >
          {statusLokasi === "ditolak"
            ? "Izin lokasi ditolak. Daftar langkah tetap bisa dipakai."
            : "Lokasi perangkat tidak tersedia."}
        </p>
      )}

      {/* Pojok Kiri Bawah: Pemilih Layer Peta */}
      <PemilihLayerPeta
        gaya={gayaPeta}
        onUbah={setGayaPeta}
        opsiSatelit={opsiSatelit}
        onUbahSatelit={setOpsiSatelit}
        arahMenu="atas"
        rataMenu="kiri"
        className={`absolute bottom-4 transition-[left] duration-300 ${kelasKiriDesktop}`}
      />

      {/* Pojok Kanan Bawah (di atas atribusi Leaflet): Moda Maps & Tombol Buka Google Maps */}
      {google && (
        <div className="pointer-events-none absolute right-3 bottom-8 z-[505] flex items-center gap-1.5">
          {desktop && !lokasiWarga && (
            <div
              role="radiogroup"
              aria-label="Moda navigasi Google Maps"
              className="pointer-events-auto inline-flex items-center rounded-full border border-line bg-panel/95 p-1 shadow-card backdrop-blur-md"
            >
              {PILIHAN_MODA.map((m) => {
                const on = moda === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setModa(m.id)}
                    className={`h-8 rounded-full px-2.5 text-[13px] font-medium transition-colors ${
                      on ? "bg-brand-strong text-bg" : "text-muted hover:text-text"
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          )}
          <a
            href={google}
            target="_blank"
            rel="noopener noreferrer"
            title={
              lokasiWarga && jarakKeAwal !== null && henti[0]
                ? `Jarak ke ${henti[0].nama}: ±${formatJarak(opsiTerpilih?.jarakTotalM ?? jarakKeAwal)}`
                : "Buka navigasi di Google Maps"
            }
            className="pointer-events-auto inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-panel/95 px-3.5 text-[13px] font-medium text-text shadow-card backdrop-blur-md transition-[border-color,transform] hover:border-steel active:scale-[0.97]"
          >
            <svg viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10 2.5 17 17l-7-3.2L3 17z" />
            </svg>
            <span>
              {modaDariOpsi === "transit" && henti.length > 1 && tujuanTransit
                ? `Maps · Langkah ${tujuanTransit.nomor} ↗`
                : "Google Maps ↗"}
            </span>
            <span className="sr-only">(tab baru)</span>
          </a>
        </div>
      )}
    </div>
  );
}
