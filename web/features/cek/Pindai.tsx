"use client";

import { useRef, useState } from "react";
import { kandidatNama } from "@/lib/ocr/nama";
import type { DocId } from "@/lib/rules";

type Keadaan =
  | { tahap: "diam" }
  | { tahap: "membaca"; persen: number }
  | { tahap: "hasil"; kandidat: string[]; dipakai: string }
  | { tahap: "gagal"; sebab: "buram" | "teknis" };

/**
 * Tombol "Pindai dokumen" (PRD F2.10). Foto dari kamera atau galeri dibaca di perangkat; nama yang ditemukan
 * masuk ke kolom dengan peringatan. Gambar tidak disimpan dan tidak dikirim: begitu teks terbaca, referensi
 * file dilepas dari input. Lihat lib/ocr/pindai.ts.
 */
export function Pindai({ dok, labelDok, onNama, nilaiSekarang }: { dok: DocId; labelDok: string; onNama: (nama: string) => void; nilaiSekarang: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [k, setK] = useState<Keadaan>({ tahap: "diam" });

  async function baca(file: File | undefined) {
    if (input.current) input.current.value = "";
    if (!file) return;
    setK({ tahap: "membaca", persen: 0 });
    try {
      const { bacaTeks } = await import("@/lib/ocr/pindai");
      const teks = await bacaTeks(file, (persen) => setK({ tahap: "membaca", persen }));
      const kandidat = kandidatNama(teks, dok);
      if (!kandidat.length) return setK({ tahap: "gagal", sebab: "buram" });
      onNama(kandidat[0]!);
      setK({ tahap: "hasil", kandidat, dipakai: kandidat[0]! });
    } catch {
      // Aset OCR gagal dimuat (mis. luring sebelum pernah dipakai) atau perangkat tidak mendukung WebAssembly.
      setK({ tahap: "gagal", sebab: "teknis" });
    }
  }

  function pakai(nama: string) {
    onNama(nama);
    setK((s) => (s.tahap === "hasil" ? { ...s, dipakai: nama } : s));
  }

  // Peringatan hilang begitu warga mengubah isian sendiri.
  const masihHasilPindai = k.tahap === "hasil" && nilaiSekarang === k.dipakai;

  return (
    <div>
      <input
        ref={input}
        type="file"
        // Tanpa atribut capture: ponsel menawarkan kamera atau galeri (PRD F2.10 "kamera atau berkas gambar").
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => baca(e.target.files?.[0])}
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={k.tahap === "membaca"}
        aria-busy={k.tahap === "membaca"}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-panel px-4 text-[14px] font-medium hover:border-steel disabled:opacity-60"
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M7 12h10" />
        </svg>
        {k.tahap === "membaca" ? `Membaca${k.persen ? ` ${k.persen}%` : "…"}` : "Pindai dokumen"}
        <span className="sr-only"> {labelDok}</span>
      </button>

      <div aria-live="polite">
        {k.tahap === "membaca" && <p className="mt-2 text-[13px] text-muted">Dibaca di perangkatmu. Foto tidak diunggah.</p>}
        {masihHasilPindai && (
          <div className="mt-2 rounded-[10px] bg-warn-soft p-3 text-[13px] leading-[1.5] text-warn">
            <p className="font-medium">Hasil pindai bisa keliru. Cocokkan huruf per huruf.</p>
            {k.kandidat.length > 1 && (
              <p className="mt-2 flex flex-wrap items-center gap-2 text-text">
                <span className="text-muted">Bukan ini? Pakai:</span>
                {k.kandidat
                  .filter((n) => n !== k.dipakai)
                  .map((n) => (
                    <button key={n} type="button" onClick={() => pakai(n)} className="min-h-9 rounded-full border border-line bg-panel px-3 font-mono text-[13px] hover:border-steel">
                      {n}
                    </button>
                  ))}
              </p>
            )}
          </div>
        )}
        {k.tahap === "gagal" && (
          <p className="mt-2 text-[13px] leading-[1.5] text-warn">
            {k.sebab === "buram"
              ? "Foto kurang jelas. Coba lagi dengan cahaya terang, atau ketik saja."
              : "Pindai belum bisa dijalankan sekarang. Periksa sinyal lalu coba lagi, atau ketik saja."}
          </p>
        )}
      </div>
    </div>
  );
}
