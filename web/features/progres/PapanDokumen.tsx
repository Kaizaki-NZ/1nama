"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useId, type ReactNode } from "react";
import { IKON_DOK } from "@/components/nama/ikon-dok";
import type { PeranDokumen } from "@/lib/progres/model";
import { DOCS, type DocId } from "@/lib/rules";

/*
 * Jawaban layar Progres dalam satu blok: berapa dokumen yang namanya sudah cocok, dan dokumen mana saja.
 * Tiap dokumen tampil sebagai ubin dengan gambar dokumennya, jadi warga melihat KTP-el berubah dari
 * "Masih beda" ke "Cocok" tanpa membaca angka.
 */
export function PapanDokumen({
  dokumen,
  cocok,
  total,
  judul = "Keselarasan nama",
  catatan,
}: {
  dokumen: { id: DocId; peran: PeranDokumen }[];
  cocok: number;
  total: number;
  judul?: string;
  catatan?: ReactNode;
}) {
  const id = useId();
  const reduce = useReducedMotion();
  return (
    <section aria-labelledby={id} className="rounded-[20px] bg-brand-strong p-5 text-bg md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 id={id} className="text-[15px] font-medium opacity-80">
            {judul}
          </h2>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <motion.span
              key={cocok}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
              className="text-[48px] leading-none font-semibold tracking-[-0.02em] md:text-[56px]"
            >
              {cocok}
            </motion.span>
            <span className="text-[19px] font-medium md:text-[20px]">dari {total} dokumen cocok</span>
          </p>
        </div>
        {catatan && <div className="flex flex-wrap gap-2 text-[14px]">{catatan}</div>}
      </div>

      <div
        className="mt-4 h-2.5 overflow-hidden rounded-full bg-bg/15"
        role="progressbar"
        aria-label={judul}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={cocok}
        aria-valuetext={`${cocok} dari ${total} dokumen cocok`}
      >
        <motion.div
          className="h-full origin-left rounded-full bg-accent"
          initial={false}
          animate={{ scaleX: total ? cocok / total : 0 }}
          transition={reduce ? { duration: 0 } : { type: "spring", visualDuration: 0.6, bounce: 0.1 }}
        />
      </div>

      <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(112px,1fr))]">
        {dokumen.map((d) => (
          <li key={d.id} className="flex items-center gap-2.5 rounded-[12px] bg-bg p-2.5 text-text sm:flex-col sm:items-start sm:p-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-[8px] bg-panel-2">
              <Image src={IKON_DOK[d.id]} alt="" width={28} height={24} unoptimized className="object-contain" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] leading-tight font-semibold">{DOCS.find((x) => x.id === d.id)!.short}</span>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={d.peran}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
                  className="mt-1 flex origin-left"
                >
                  <Peran peran={d.peran} />
                </motion.span>
              </AnimatePresence>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Peran({ peran }: { peran: PeranDokumen }) {
  if (peran === "acuan")
    return <span className="rounded-full bg-accent px-2 py-0.5 text-[12px] leading-none font-semibold text-on-accent">Acuan</span>;
  if (peran === "cocok")
    return (
      <span className="flex items-center gap-1 text-[13px] font-medium text-ok">
        <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
          <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Cocok
      </span>
    );
  return (
    <span className="flex items-center gap-1 text-[13px] font-medium text-warn">
      <span aria-hidden="true" className="text-[15px] leading-none font-semibold">
        ≠
      </span>
      Masih beda
    </span>
  );
}
