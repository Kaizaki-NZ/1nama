"use client";

import { ambilCuaca } from "@/lib/api/data-publik";
import { useDataPublik } from "@/lib/api/use-data-publik";

type JenisCuaca = "cerah" | "berawan" | "hujan" | "petir";

/** Kode cuaca BMKG ke ikon lokal, supaya img-src CSP tidak perlu dibuka ke server ikon BMKG. */
export function jenisCuaca(kode: number): JenisCuaca {
  if (kode >= 95) return "petir";
  if (kode >= 60 && kode <= 89) return "hujan";
  if (kode < 3) return "cerah";
  return "berawan";
}

export function IkonCuaca({ kode, className = "size-8" }: { kode: number; className?: string }) {
  const jenis = jenisCuaca(kode);
  return (
    <svg viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      {jenis === "cerah" ? (
        <>
          <circle cx="16" cy="16" r="5.5" className="fill-accent stroke-accent" />
          <path d="M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2.1 2.1M22.4 22.4l2.1 2.1M7.5 24.5l2.1-2.1M22.4 9.6l2.1-2.1" className="stroke-accent" />
        </>
      ) : (
        <>
          {jenis === "berawan" && <circle cx="20" cy="11" r="4.5" className="fill-accent stroke-accent" />}
          <path d="M9.5 22h13a4.5 4.5 0 00.4-9 6.5 6.5 0 00-12.6 1.6A3.8 3.8 0 009.5 22z" className="fill-panel-2 stroke-steel" />
          {jenis === "hujan" && <path d="M12 25l-1 3M16.5 25l-1 3M21 25l-1 3" className="stroke-brand-strong" />}
          {jenis === "petir" && <path d="M17 23l-2.5 4h3.5l-2.5 4" className="stroke-warn" />}
        </>
      )}
    </svg>
  );
}

const fmtJam = (waktuLokal: string) => waktuLokal.slice(11, 16).replace(":", ".");

/**
 * Cuaca BMKG di kelurahan kantor (GET /v1/cuaca) dan saran pengamanan dokumen asli.
 * Saat BMKG atau server tidak tersedia, kotak ini tidak tampil sama sekali (tanpa pesan galat).
 */
export function CuacaKantor({ kantorId, ringkas = false, className = "" }: { kantorId: string; ringkas?: boolean; className?: string }) {
  const muat = useDataPublik(`cuaca:${kantorId}`, () => ambilCuaca(kantorId));
  if (muat.status !== "siap") return null;
  const c = muat.data;
  if (!c.tersedia || !c.saatIni) return null;
  const s = c.saatIni;
  const p = c.peringatanBerkas;
  const waspada = p && p.tingkat !== "aman";

  return (
    <section aria-label="Cuaca di lokasi kantor" className={`rounded-[12px] border border-line bg-panel-2/70 p-3 ${className}`}>
      <div className="flex items-center gap-3">
        <IkonCuaca kode={s.kodeCuaca} />
        <p className="min-w-0 text-[14px] leading-snug">
          <span className="font-medium">
            {s.kondisi} · {Math.round(s.suhuC)}°C
          </span>
          <span className="block text-[13px] text-muted">
            {c.lokasi ? `${c.lokasi.kelurahan}, ` : ""}prakiraan pukul {fmtJam(s.waktuLokal)} WIB
            {!ringkas && ` · lembap ${s.kelembapanPersen}% · angin ${Math.round(s.kecepatanAnginKmh)} km/jam`}
          </span>
        </p>
      </div>
      {p && (!ringkas || waspada) && (
        <p className={`mt-2 rounded-[8px] px-3 py-2 text-[13px] leading-[1.5] ${waspada ? "bg-warn-soft text-warn" : "text-muted"}`}>
          {p.bawaMapAntiAir && <span className="font-medium">Bawa map kedap air. </span>}
          {p.pesan}
        </p>
      )}
      <p className="mt-2 text-[12px] text-muted">
        Sumber:{" "}
        <a href={c.sumberUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-text">
          BMKG
          <span className="sr-only"> (membuka tab baru)</span>
        </a>
      </p>
    </section>
  );
}
