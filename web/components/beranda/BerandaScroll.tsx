"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef, type ReactNode } from "react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const EASE = "power3.out";

/*
 * Semua gerak gulir Beranda di satu tempat, dibaca dari atribut data-* di seksi:
 *   data-seg / data-seg-line / data-seg-fill  benang penghubung antarseksi + simpul
 *   data-reveal / data-stagger                judul dan isi masuk bergiliran
 *   (hero dan bab cerita digerakkan Cerita.tsx, bukan di sini)
 *   data-meja / data-meja-row / data-cell     Meja Huruf: baris masuk, huruf beda menyala
 *   data-band-bg / data-hitung / data-paper / data-stamp     pita tarif
 *   data-parallax / data-float / data-footer-word            kedalaman
 * Keadaan awal tersembunyi hanya dipasang di sini (JS aktif, gerak tidak dikurangi),
 * jadi tanpa JavaScript halaman tetap lengkap.
 */
export function BerandaScroll({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set("[data-seg-fill]", { scale: 1 });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(root);

        // Hero tidak lagi punya paralaks sendiri: ia bab pertama timeline Cerita.tsx yang menempel.

        // Benang: tiap ruas tergambar mengikuti gulir; simpul menyala saat judul seksi tiba.
        q("[data-seg]").forEach((sec) => {
          const line = sec.querySelector("[data-seg-line]");
          const fill = sec.querySelector("[data-seg-fill]");
          if (line) {
            gsap.fromTo(
              line,
              { scaleY: 0 },
              { scaleY: 1, ease: "none", scrollTrigger: { trigger: sec, start: "top 75%", end: "bottom 75%", scrub: 0.4 } },
            );
          }
          if (fill) {
            gsap.to(fill, {
              scale: 1,
              duration: 0.5,
              ease: "back.out(3)",
              scrollTrigger: { trigger: sec, start: "top+=60 75%", toggleActions: "play none none reverse" },
            });
          }

          const reveals = sec.querySelectorAll("[data-reveal]");
          if (reveals.length) {
            gsap.from(reveals, {
              y: 48,
              opacity: 0,
              duration: 1,
              ease: EASE,
              stagger: 0.1,
              scrollTrigger: { trigger: sec, start: "top 78%", once: true },
            });
          }
          sec.querySelectorAll("[data-stagger]").forEach((list) => {
            gsap.from(list.children, {
              y: 70,
              opacity: 0,
              duration: 1,
              ease: EASE,
              stagger: 0.12,
              scrollTrigger: { trigger: list, start: "top 85%", once: true },
            });
          });
        });

        // Garis jalan Empat Langkah: tergambar mengikuti gulir dari awal sampai akhir daftar langkah.
        // Garis memakai pathLength="1" karena vector-effect non-scaling-stroke membuat panjang terukur tidak cocok dengan dash.
        q("[data-garis-gulir]").forEach((path) => {
          gsap.fromTo(
            path,
            { strokeDasharray: 1, strokeDashoffset: 1 },
            {
              strokeDashoffset: 0,
              ease: "none",
              scrollTrigger: { trigger: path.closest("ol")?.parentElement ?? path, start: "top 70%", end: "bottom 60%", scrub: 0.4 },
            },
          );
        });

        // Tumpukan dokumen melayang berlawanan arah gulir.
        q("[data-float]").forEach((el) => {
          gsap.fromTo(
            el,
            { y: 50, rotate: -2 },
            { y: -50, rotate: 2, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } },
          );
        });

        // Meja Huruf: baris bergeser masuk, lalu huruf yang beda menyala satu per satu.
        const meja = q("[data-meja]")[0];
        if (meja) {
          const tl = gsap.timeline({ scrollTrigger: { trigger: meja, start: "top 75%", once: true } });
          tl.from(meja, { y: 40, opacity: 0, duration: 0.8, ease: EASE })
            .from(meja.querySelectorAll("[data-meja-row] [data-cells] > *"), {
              x: 18,
              opacity: 0,
              duration: 0.4,
              ease: EASE,
              stagger: { each: 0.018 },
            }, "-=0.4")
            .from(meja.querySelectorAll('[data-cell="sub"], [data-cell="gap"], [data-cell="ins"]'), {
              scale: 0.3,
              rotate: -12,
              duration: 0.6,
              ease: "back.out(2.6)",
              stagger: 0.35,
            });
        }

        // Pita tarif: latar melebar dari kartu menjadi penuh.
        const band = q("[data-band]")[0];
        if (band) {
          gsap.fromTo(
            q("[data-band-bg]"),
            { clipPath: "inset(0% 5% 0% 5% round 40px)" },
            {
              clipPath: "inset(0% 0% 0% 0% round 0px)",
              ease: "none",
              scrollTrigger: { trigger: band, start: "top bottom", end: "top 30%", scrub: true },
            },
          );
          // Penghitung tarif: Rp 150.000 turun ke Rp 0 (kelipatan 1.000). Tanpa JS teksnya sudah "0".
          const hitung = q("[data-hitung]")[0];
          if (hitung) {
            const rupiah = new Intl.NumberFormat("id-ID");
            const nilai = { v: 150000 };
            const tulis = () => {
              hitung.textContent = rupiah.format(Math.round(nilai.v / 1000) * 1000);
            };
            tulis();
            gsap.to(nilai, {
              v: 0,
              duration: 2,
              ease: "power3.inOut",
              onUpdate: tulis,
              scrollTrigger: { trigger: band, start: "top 60%", once: true },
            });
          }
          const receipt = q("[data-receipt]")[0];
          if (receipt) {
            const tl = gsap.timeline({ scrollTrigger: { trigger: receipt, start: "top 70%", once: true } });
            tl.from(receipt.querySelector("[data-paper]"), { yPercent: -100, duration: 1.4, ease: "power2.inOut" })
              .from(receipt.querySelectorAll("[data-paper-row]"), { opacity: 0, x: -10, stagger: 0.12, duration: 0.3 }, "-=0.7")
              .from(receipt.querySelector("[data-stamp]"), { scale: 2.4, rotate: -30, opacity: 0, duration: 0.5, ease: "back.out(1.8)" }, "+=0.1");
          }
        }

        // Foto kartu bergeser pelan di dalam bingkainya.
        q("[data-parallax]").forEach((img) => {
          gsap.fromTo(
            img,
            { yPercent: -6 },
            { yPercent: 6, ease: "none", scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: true } },
          );
        });

        const word = q("[data-footer-word]")[0];
        if (word) {
          gsap.from(word, { yPercent: 50, opacity: 0, ease: "none", scrollTrigger: { trigger: word, start: "top bottom", end: "bottom bottom", scrub: true } });
        }
      });

      // Ukur ulang setelah gambar dan font selesai dimuat.
      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener("load", refresh);
      void document.fonts?.ready.then(refresh);
      return () => window.removeEventListener("load", refresh);
    },
    { scope: root },
  );

  return <div ref={root}>{children}</div>;
}
