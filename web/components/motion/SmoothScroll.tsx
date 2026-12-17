"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { pasangPenggulir } from "./scroll-target";

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;

/*
 * Lenis menggerakkan gulir pada perangkat pointer halus (desktop), dijalankan oleh ticker GSAP agar
 * ScrollTrigger membaca posisi yang sama pada frame yang sama. Pada perangkat sentuh (pointer: coarse)
 * dan saat prefers-reduced-motion aktif, Lenis tidak dimuat supaya momentum gulir bawaan ponsel tetap
 * terasa native dan hemat main-thread.
 */
export function SmoothScroll() {
  const pathname = usePathname();
  const prevPath = useRef(pathname);

  useEffect(() => {
    const mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mqCoarse = window.matchMedia("(pointer: coarse)");
    if (mqReduce.matches) return;

    // Di ponsel/sentuh: biarkan gulir bawaan OS yang bekerja, tanpa mengunduh/menjalankan Lenis.
    if (mqCoarse.matches) {
      pasangPenggulir((target) => {
        const el = typeof target === "string" ? document.querySelector(target) : target instanceof HTMLElement ? target : null;
        if (!el) return;
        const hasScrollMargin = parseFloat(getComputedStyle(el).scrollMarginTop) > 0;
        const top = el.getBoundingClientRect().top + window.scrollY - (hasScrollMargin ? 0 : 72);
        window.scrollTo({ top, behavior: "smooth" });
      });
      return () => pasangPenggulir(null);
    }

    let batal = false;
    let lepas: (() => void) | null = null;

    void import("lenis").then(({ default: Lenis }) => {
      if (batal || mqReduce.matches) return;
      const instance = new Lenis({ lerp: 0.11, wheelMultiplier: 1, anchors: { offset: -80 } });
      lenis = instance;
      pasangPenggulir((target) => {
        const el = typeof target === "string" ? document.querySelector(target) : target instanceof HTMLElement ? target : null;
        const hasScrollMargin = el ? parseFloat(getComputedStyle(el).scrollMarginTop) > 0 : false;
        instance.scrollTo(target, { offset: hasScrollMargin ? 0 : -72, duration: 1.1 });
      });
      instance.on("scroll", ScrollTrigger.update);
      const tick = (time: number) => instance.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      const stopIfReduced = () => {
        if (!mqReduce.matches) return;
        pasangPenggulir(null);
        instance.destroy();
      };
      mqReduce.addEventListener("change", stopIfReduced);

      lepas = () => {
        mqReduce.removeEventListener("change", stopIfReduced);
        gsap.ticker.remove(tick);
        pasangPenggulir(null);
        instance.destroy();
        lenis = null;
      };
    });

    return () => {
      batal = true;
      lepas?.();
    };
  }, []);

  // Setelah pindah halaman: samakan posisi Lenis dengan posisi yang dipasang router, lalu ukur ulang pemicu.
  useEffect(() => {
    if (prevPath.current === pathname) return;
    prevPath.current = pathname;
    lenis?.scrollTo(window.scrollY, { immediate: true, force: true });
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  return null;
}
