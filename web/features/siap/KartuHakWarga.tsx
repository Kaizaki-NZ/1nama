"use client";

import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Lembar } from "@/components/ui/Lembar";
import { SourceNote } from "@/components/ui/SourceNote";
import { ambilHakWarga, type HakWarga } from "@/lib/api/data-publik";
import { useDataPublik } from "@/lib/api/use-data-publik";
import type { OfficeKind } from "@/lib/rules";

/**
 * Tombol "Kartu Hak Warga" (Saku Anti-Pungli) per jenis kantor, dari GET /v1/hak-warga.
 * Tombol hanya tampil bila kartunya berhasil dimuat; tanpa server atau saat gagal, tidak ada tombol.
 */
export function TombolHakWarga({ jenis, kantorId, className = "" }: { jenis: OfficeKind; kantorId?: string; className?: string }) {
  const [buka, setBuka] = useState(false);
  const muat = useDataPublik(`hak-warga:${jenis}`, () => ambilHakWarga(jenis));
  if (muat.status !== "siap") return null;

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setBuka(true)} className={className}>
        <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
          <path d="M10 2.5 3.5 5v4.5c0 4 2.8 7 6.5 8 3.7-1 6.5-4 6.5-8V5L10 2.5z" />
          <path d="M7.2 10l2 2 3.8-4" strokeLinecap="round" />
        </svg>
        Kartu Hak Warga
      </Button>
      <Lembar buka={buka} onTutup={() => setBuka(false)}>
        {(judulId) => <IsiHakWarga hak={muat.data} kantorId={kantorId} judulId={judulId} onTutup={() => setBuka(false)} />}
      </Lembar>
    </>
  );
}

/** Ringkasan hak warga di halaman kantor: tarif dan dasar hukum langsung terlihat, kartu lengkap lewat tombol. */
export function PanelHakWarga({ jenis, kantorId, className = "" }: { jenis: OfficeKind; kantorId: string; className?: string }) {
  const muat = useDataPublik(`hak-warga:${jenis}`, () => ambilHakWarga(jenis));
  if (muat.status !== "siap") return null;
  const hak = muat.data;
  return (
    <section aria-labelledby={`hak-${kantorId}`} className={`rounded-card bg-brand-strong p-5 text-bg ${className}`}>
      <h2 id={`hak-${kantorId}`} className="text-[14px]">
        Hakmu di kantor ini
      </h2>
      <p className="mt-1 text-[28px] leading-[1.1] font-semibold tracking-[-0.02em]">{hak.tarifResmi}</p>
      <p className="mt-2 text-[14px] leading-[1.5]">{hak.dasarHukum}</p>
      <TombolHakWarga jenis={jenis} kantorId={kantorId} className="mt-4" />
    </section>
  );
}

/** Isi kartu: dibuat untuk ditunjukkan di depan loket, jadi tarif dan dasar hukum tampil paling besar. */
export function IsiHakWarga({ hak, kantorId, judulId, onTutup }: { hak: HakWarga; kantorId?: string; judulId: string; onTutup: () => void }) {
  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium tracking-[0.06em] text-muted uppercase">Kartu Hak Warga</p>
          <h2 id={judulId} className="mt-1 text-[20px] leading-tight font-semibold text-balance">
            {hak.judul}
          </h2>
        </div>
        <button
          type="button"
          onClick={onTutup}
          aria-label="Tutup"
          className="-m-2 grid size-11 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-panel-2 hover:text-text"
        >
          <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="mt-5 rounded-card bg-brand-strong p-5 text-bg">
        <p className="text-[14px]">Tarif resmi</p>
        <p className="mt-1 text-[32px] leading-[1.1] font-semibold tracking-[-0.02em]">{hak.tarifResmi}</p>
        <p className="mt-3 text-[15px] leading-[1.5] font-medium">{hak.dasarHukum}</p>
      </div>

      <p className="mt-4 text-[15px] leading-[1.6]">{hak.ringkasanHak}</p>

      {hak.panduanLoket.length > 0 && (
        <>
          <h3 className="mt-6 text-[16px] font-semibold">Kalau mengalami ini di loket</h3>
          <ul className="mt-2 divide-y divide-line rounded-[12px] border border-line">
            {hak.panduanLoket.map((p) => (
              <li key={p.situasi}>
                <details className="group">
                  <summary className="flex min-h-11 cursor-pointer list-none items-start justify-between gap-3 px-4 py-3 text-[15px] font-medium [&::-webkit-details-marker]:hidden">
                    {p.situasi}
                    <svg viewBox="0 0 16 16" className="mt-1 size-4 shrink-0 transition-transform group-open:rotate-90" aria-hidden="true">
                      <path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </summary>
                  <p className="px-4 pb-4 text-[14px] leading-[1.6] text-muted">{p.langkah}</p>
                </details>
              </li>
            ))}
          </ul>
        </>
      )}

      {kantorId && (
        <ButtonLink href={`/lapor?kantor=${kantorId}`} variant="primary" className="mt-6 w-full">
          Diminta bayar? Lapor sekarang
        </ButtonLink>
      )}

      {hak.kanalPengaduan.length > 0 && (
        <>
          <h3 className="mt-6 text-[16px] font-semibold">Kanal pengaduan resmi</h3>
          <ul className="mt-2 space-y-2">
            {hak.kanalPengaduan.map((k) => (
              <li key={k.url} className="text-[14px] leading-[1.5]">
                <a href={k.url} target="_blank" rel="noopener noreferrer" className="font-medium underline underline-offset-2 hover:text-accent-text">
                  {k.nama}
                  <span className="sr-only"> (membuka tab baru)</span>
                </a>
                <span className="block text-muted">{k.keterangan}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {!hak.terverifikasi && <Chip tone="simulasi">Perkiraan, cek ke kantor</Chip>}
      </div>
      <SourceNote sumber={hak.sumber} dicekPada={hak.dicekPada} className="mt-2" />
    </div>
  );
}
