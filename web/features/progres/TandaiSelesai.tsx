"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { Lembar } from "@/components/ui/Lembar";
import { cocokAcuan, skorProgres, namaTerkini, type Progres } from "@/lib/progres/model";
import { DOCS, type DocId } from "@/lib/rules";
import { judulLangkah } from "./label";

/*
 * Figma 06 · "Tandai selesai": warga mengetik nama persis seperti di dokumen barunya,
 * lalu dibandingkan dengan acuan dan skor keselarasan diperbarui (PRD F8.3). Nama tidak keluar dari perangkat.
 */
export function TandaiSelesai({
  progres,
  indeks,
  acuan,
  onSimpan,
  onTutup,
}: {
  progres: Progres;
  indeks: number | null;
  acuan: string;
  onSimpan: (i: number, namaBaru: Partial<Record<DocId, string>>) => void;
  onTutup: () => void;
}) {
  return (
    <Lembar buka={indeks !== null} onTutup={onTutup}>
      {(judulId) => <Isi progres={progres} indeks={indeks!} acuan={acuan} onSimpan={onSimpan} onTutup={onTutup} judulId={judulId} />}
    </Lembar>
  );
}

function Isi({
  progres,
  indeks,
  acuan,
  onSimpan,
  onTutup,
  judulId,
}: {
  progres: Progres;
  indeks: number;
  acuan: string;
  onSimpan: (i: number, namaBaru: Partial<Record<DocId, string>>) => void;
  onTutup: () => void;
  judulId: string;
}) {
  const langkah = progres.langkah[indeks]!;
  const [nama, setNama] = useState<Partial<Record<DocId, string>>>({});
  const idBantuan = useId();

  const pratinjau = { ...namaTerkini(progres), ...Object.fromEntries(Object.entries(nama).filter(([, v]) => v?.trim())) };
  const skor = skorProgres(progres, pratinjau);
  const sebelum = skorProgres(progres).sekarang;
  const terisi = langkah.docs.some((id) => nama[id]?.trim());

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSimpan(indeks, nama);
      }}
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id={judulId} className="text-[22px] leading-tight font-semibold">
          {judulLangkah(langkah, "pendek")} sudah selesai?
        </h2>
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
      <p id={idBantuan} className="mt-2 text-[15px] text-muted">
        Ketik nama persis seperti tertulis di dokumen barumu.
      </p>

      <div className="mt-5 space-y-5">
        {langkah.docs.map((id, k) => {
          const isi = nama[id] ?? "";
          const cocok = cocokAcuan(isi, acuan);
          const label = DOCS.find((d) => d.id === id)!.label;
          return (
            <div key={id}>
              <label className="block">
                <span className={langkah.docs.length > 1 ? "mb-1.5 block text-[14px] font-medium" : "sr-only"}>Nama di {label} baru</span>
                <input
                  value={isi}
                  onChange={(e) => setNama((n) => ({ ...n, [id]: e.target.value }))}
                  aria-describedby={idBantuan}
                  // Satu-satunya hal yang dilakukan di lembar ini adalah mengetik nama: fokus langsung ke sini.
                  data-autofocus={k === 0 ? true : undefined}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  maxLength={80}
                  className="h-14 w-full rounded-[12px] border-2 border-field bg-panel px-4 font-mono text-[17px] focus:border-brand-strong"
                />
              </label>
              <AnimatePresence initial={false}>
                {isi.trim() && (
                  <motion.div
                    key="banding"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                  >
                    <div className={`mt-3 rounded-[12px] p-4 ${cocok ? "bg-ok-soft" : "bg-warn-soft"}`} role="status">
                      <p className="text-[13px] text-muted">Dibandingkan dengan acuan</p>
                      <p className="mt-1 flex items-center justify-between gap-3">
                        <span className={`font-mono text-[16px] ${cocok ? "text-ok" : "text-text"}`}>{acuan}</span>
                        <span className={`text-[14px] font-medium ${cocok ? "text-ok" : "text-warn"}`}>{cocok ? "Cocok" : "Masih beda"}</span>
                      </p>
                      {!cocok && (
                        <p className="mt-2 text-[13px] text-muted">
                          Langkah tetap bisa ditandai selesai, tetapi skor tidak naik. Cek lagi ejaan dan spasinya.
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      <p className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="text-[15px]">Keselarasan</span>
        <span className="text-[22px] font-semibold text-ok" aria-live="polite">
          {skor.sekarang > sebelum ? `${sebelum} → ${skor.sekarang}` : skor.sekarang} dari {skor.total} cocok
        </span>
      </p>

      <button
        type="submit"
        disabled={!terisi}
        className="mt-5 h-12 w-full rounded-full bg-accent text-[15px] font-medium text-on-accent transition-[box-shadow,transform] hover:shadow-accent active:scale-[0.98] disabled:opacity-50"
      >
        Simpan sebagai Selesai
      </button>
    </form>
  );
}
