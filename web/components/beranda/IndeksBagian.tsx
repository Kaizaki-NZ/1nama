"use client";

import { useEffect, useState } from "react";
import { scrollToTarget } from "@/components/motion/scroll-target";

const BAGIAN = [
  { id: "cara-kerja", label: "Cara kerja" },
  { id: "coba", label: "Coba sendiri" },
  { id: "langkah", label: "Langkah" },
  { id: "pertanyaan", label: "Pertanyaan" },
  { id: "istilah", label: "Istilah" },
  { id: "tanya-jawab", label: "Tanya jawab" },
];

/*
 * Penanda bagian Beranda (plan/10 §4.4). Hanya di layar ≥ 1280 px, menempel di tepi kanan, terpisah dari menu utama
 * (menu utama sengaja sama di semua halaman). Berupa titik agar tidak menutupi isi; labelnya muncul saat titik
 * disorot atau difokus, dan selalu ada untuk pembaca layar. Bagian yang sedang dibaca ditandai aria-current.
 */
export function IndeksBagian() {
  const [aktif, setAktif] = useState<string | null>(null);

  useEffect(() => {
    const el = BAGIAN.map((b) => document.getElementById(b.id)).filter((x): x is HTMLElement => !!x);
    // Garis tengah layar: bagian yang memotongnya adalah bagian yang sedang dibaca.
    const io = new IntersectionObserver(
      (entri) => {
        for (const e of entri) if (e.isIntersecting) setAktif(e.target.id);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    el.forEach((x) => io.observe(x));
    return () => io.disconnect();
  }, []);

  return (
    <nav aria-label="Bagian halaman" className="fixed right-2 top-1/2 z-30 hidden -translate-y-1/2 xl:block" data-no-print>
      <ol className="flex flex-col items-end gap-1">
        {BAGIAN.map((b) => {
          const on = aktif === b.id;
          return (
            <li key={b.id}>
              <a
                href={`#${b.id}`}
                aria-current={on ? "true" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToTarget(`#${b.id}`);
                }}
                className="group/indeks flex h-7 items-center gap-2 rounded-full pl-2 pr-2"
              >
                <span className="pointer-events-none rounded-full border border-line bg-panel px-2.5 py-1 text-[12px] text-text opacity-0 shadow-card transition-opacity duration-150 group-hover/indeks:opacity-100 group-focus-visible/indeks:opacity-100">
                  {b.label}
                </span>
                <span
                  aria-hidden="true"
                  className={`block h-5 w-1.5 rounded-full transition-[transform,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${on ? "bg-accent" : "scale-y-[0.3] bg-steel"}`}
                />
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
