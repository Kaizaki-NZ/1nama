"use client";

import { useEffect, useState } from "react";

/**
 * true setelah warga menunjukkan niat menggulir (roda, sentuh, klik, tombol, atau posisi gulir > 0), bila halaman
 * dibuka sudah tergulir, saat gerak dikurangi, atau setelah 8 detik. Dipakai untuk aset berat Beranda yang baru tampil
 * setelah digulir: peta jalan Jakarta (SVG 309 KB, ±1 s main thread di CPU ponsel) dan foto bab biaya.
 * Event `scroll` saja bukan tanda niat: Lenis dan ScrollTrigger memicunya saat memuat tanpa ada gulir.
 */
export function useAsetTunda(): boolean {
  const [siap, setSiap] = useState(false);
  useEffect(() => {
    const muat = () => setSiap(true);
    const gulir = () => window.scrollY > 0 && muat();
    const segera = window.scrollY > 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const niat = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    const t = window.setTimeout(muat, segera ? 0 : 8000);
    if (!segera) {
      for (const e of niat) window.addEventListener(e, muat, { once: true, passive: true });
      window.addEventListener("scroll", gulir, { passive: true });
    }
    return () => {
      window.clearTimeout(t);
      for (const e of niat) window.removeEventListener(e, muat);
      window.removeEventListener("scroll", gulir);
    };
  }, []);
  return siap;
}
