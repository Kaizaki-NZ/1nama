"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId } from "react";
import { LABEL_STATUS, URUTAN_STATUS, type StatusLangkah } from "@/lib/progres/model";
import { ARTI_STATUS } from "./label";

/*
 * Lima status digambar sebagai lima titik berikon yang tersambung garis (Figma 06 memakai lima segmen).
 * Titik yang sudah dilewati terisi kuning, titik sekarang gelap, sisanya kosong. Maknanya juga ada dalam teks
 * di kartu, jadi gambar ini disembunyikan dari pembaca layar.
 */

const GARIS: Record<StatusLangkah, string> = {
  belum: "M12 4.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 1 0 0-15z",
  disiapkan: "M3.5 7h6l2 2.2h9V19h-17z",
  diserahkan: "M12 4v10M8 10l4 4 4-4M4.5 15.5V20h15v-4.5",
  diproses: "M7 4h10M7 20h10M8 4v2.5c0 2 4 3.5 4 5.5s-4 3.5-4 5.5V20M16 4v2.5c0 2-4 3.5-4 5.5s4 3.5 4 5.5V20",
  selesai: "M5 12.5l4.5 4.5L19 7.5",
};

export function IkonStatus({ status, className = "size-4" }: { status: StatusLangkah; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={GARIS[status]} />
    </svg>
  );
}

// Teks hiasan tetap diperiksa axe (kontras), jadi jalur tidak pernah dipudarkan dengan opacity.
export function JalurStatus({ posisi }: { posisi: number }) {
  const reduce = useReducedMotion();
  return (
    <div className="relative" aria-hidden="true">
      <div className="absolute top-[17px] right-[10%] left-[10%] h-[3px] overflow-hidden rounded-full bg-panel-2">
        <motion.div
          className="h-full origin-left rounded-full bg-accent"
          initial={false}
          animate={{ scaleX: posisi / (URUTAN_STATUS.length - 1) }}
          transition={reduce ? { duration: 0 } : { type: "spring", visualDuration: 0.5, bounce: 0.1 }}
        />
      </div>
      <ol className="relative grid grid-cols-5">
        {URUTAN_STATUS.map((s, k) => {
          const lewat = k < posisi;
          const kini = k === posisi;
          return (
            <li key={s} className="flex flex-col items-center gap-1.5 text-center">
              <span
                className={`grid size-9 place-items-center rounded-full border-2 transition-colors duration-300 ${
                  lewat ? "border-accent bg-accent text-on-accent" : kini ? "border-brand-strong bg-brand-strong text-bg" : "border-line bg-panel text-muted"
                }`}
              >
                <IkonStatus status={s} />
              </span>
              <span className={`text-[11px] leading-tight sm:text-[12px] ${kini ? "font-semibold text-text" : "text-muted"}`}>{LABEL_STATUS[s]}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Legenda: arti tiap status dalam satu baris. */
export function ArtiStatus({ className = "" }: { className?: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={`rounded-[16px] border border-line bg-panel p-5 ${className}`}>
      <h2 id={id} className="text-[17px] font-semibold">
        Arti tiap status
      </h2>
      <ol className="mt-4 space-y-3">
        {URUTAN_STATUS.map((s) => (
          <li key={s} className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-panel-2 text-text">
              <IkonStatus status={s} />
            </span>
            <span className="text-[15px] leading-snug">
              <strong className="font-semibold">{LABEL_STATUS[s]}</strong>
              <span className="block text-[14px] text-muted">{ARTI_STATUS[s]}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
