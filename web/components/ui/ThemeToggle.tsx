"use client";

import { motion } from "motion/react";
import { useSyncExternalStore } from "react";
import { readTema, writeTema, type Tema } from "@/lib/tema";

// Tema sumbernya atribut data-tema di <html>; semua sakelar di halaman membaca dan mengamati atribut itu.
function subscribe(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema"] });
  return () => mo.disconnect();
}

/*
 * Sakelar dua posisi (matahari / bulan). Tombol tunggal dengan aria-pressed = mode gelap aktif.
 * Pergantian tema memakai startViewTransition bila tersedia, jadi warna seluruh halaman memudar bersama.
 */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const tema = useSyncExternalStore<Tema>(subscribe, readTema, () => "terang");

  const gelap = tema === "gelap";
  const next: Tema = gelap ? "terang" : "gelap";

  function toggle() {
    const apply = () => writeTema(next);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce && "startViewTransition" in document) document.startViewTransition(apply);
    else apply();
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={gelap}
      aria-label={compact ? `Ganti ke mode ${next}` : "Mode gelap"}
      className="relative inline-flex h-10 items-center rounded-full bg-brand-soft p-1 text-text transition-transform duration-100 active:scale-[0.96] before:absolute before:inset-x-0 before:-inset-y-0.5 before:content-['']"
    >
      <motion.span
        layout
        aria-hidden="true"
        className="absolute top-1 size-8 rounded-full bg-panel shadow-pin"
        style={{ left: gelap ? "calc(100% - 36px)" : 4 }}
      />
      <span className="relative z-10 grid size-8 place-items-center" aria-hidden="true">
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
          <circle cx="8" cy="8" r="2.8" />
          <path d="M8 1.6v1.4M8 13v1.4M1.6 8H3M13 8h1.4M3.5 3.5l1 1M11.5 11.5l1 1M3.5 12.5l1-1M11.5 4.5l1-1" />
        </svg>
      </span>
      <span className="relative z-10 grid size-8 place-items-center" aria-hidden="true">
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
          <path d="M13.5 9.6A5.6 5.6 0 0 1 6.4 2.5a5.6 5.6 0 1 0 7.1 7.1Z" />
        </svg>
      </span>
    </button>
  );
}
