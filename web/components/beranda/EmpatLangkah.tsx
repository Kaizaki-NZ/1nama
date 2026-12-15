"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BarisHuruf } from "@/components/nama/BarisHuruf";
import { Chip } from "@/components/ui/Chip";
import { PinKantorSvg } from "@/features/peta/ikon-kantor";
import { align, tidy } from "@/lib/rules";
import { HENTI_CONTOH, LEBAR, RUTE_CONTOH, SRC_JALAN, TINGGI, bingkaiRute } from "./peta-selam";
import { useAsetTunda } from "./useAsetTunda";

const ACUAN = tidy("Nur Hidayah");
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/* Potongan dari layar yang sebenarnya, supaya pembaca melihat hasil tiap langkah sebelum mengisi apa pun. */
function VisualDokumen() {
  const dok = [
    ["/img/meja/dok-akta.svg", "Akta Kelahiran", "Nur Hidayah", true],
    ["/img/fee/dok-kk.svg", "Kartu Keluarga", "Nur Hidayah", true],
    ["/img/meja/dok-ktp.svg", "KTP-el", "Nurhidayah", false],
    ["/img/meja/dok-ijazah.svg", "Ijazah", "Nur Hidayat", false],
  ] as const;
  return (
    <ul className="w-full space-y-2.5">
      {dok.map(([ikon, label, nama, acuan]) => (
        <li key={label} className="flex items-center gap-3 rounded-[12px] border border-field bg-bg px-3.5 py-2.5">
          <Image src={ikon} alt="" width={30} height={28} unoptimized className="h-7 w-8 shrink-0 object-contain" />
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] text-muted">{label}</span>
            <span className="block font-mono text-[15px]">{nama}</span>
          </span>
          {acuan && <Chip tone="brand">Acuan</Chip>}
        </li>
      ))}
    </ul>
  );
}

function VisualHuruf() {
  return (
    <div className="w-full space-y-4">
      {[
        ["KTP-el", "Nurhidayah", "Spasi hilang"],
        ["Ijazah", "Nur Hidayat", "Satu huruf beda"],
      ].map(([d, n, c]) => (
        <div key={d}>
          <p className="mb-1.5 flex items-center justify-between text-[13px] text-muted">
            {d} <span className="font-medium text-accent-text">{c}</span>
          </p>
          <BarisHuruf cells={align(tidy(n), ACUAN)} size="md" />
        </div>
      ))}
      <p className="flex flex-wrap items-center gap-2 border-t border-line pt-4 text-[14px]">
        <Chip tone="ok">Pembetulan</Chip> Tanpa sidang, Rp 0
      </p>
    </div>
  );
}

const RUTE = bingkaiRute(4 / 3, 1.5);

function VisualRute() {
  // <image> di SVG selalu dimuat walau di luar layar; peta jalan ditunda seperti di Cerita.
  const asetSiap = useAsetTunda();
  return (
    <figure className="w-full overflow-hidden rounded-[12px] border border-line bg-bg">
      <svg viewBox={RUTE.viewBox} className="block aspect-[4/3] w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        <image href={asetSiap ? SRC_JALAN : undefined} x="0" y="0" width={LEBAR} height={TINGGI} />
        <path d={RUTE_CONTOH} fill="none" className="stroke-accent" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        {HENTI_CONTOH.map((h) => (
          <PinKantorSvg key={h.id} jenis={h.jenis} kelas="pin-langkah pin-sorot" nomor={h.nomor} x={h.titik[0]} y={h.titik[1]} lebar={RUTE.lebar * 0.085} />
        ))}
      </svg>
      <figcaption className="flex items-center justify-between gap-2 border-t border-line px-3 py-2 text-[13px]">
        <span>1 Sudin Dukcapil → 2 Sudin Pendidikan</span>
        <span className="text-muted">Jakarta Timur</span>
      </figcaption>
    </figure>
  );
}

function VisualBerkas() {
  return (
    <div className="grid w-full grid-cols-[1fr_auto] items-start gap-5">
      <ul className="space-y-2 text-[15px]">
        {["KTP-el asli", "Kartu Keluarga asli", "Akta Kelahiran asli", "Formulir dari loket"].map((b, i) => (
          <li key={b} className="flex items-center gap-2.5">
            <span className={`grid size-5 shrink-0 place-items-center rounded-[5px] ${i < 3 ? "bg-ok text-bg" : "border border-field"}`}>
              {i < 3 && (
                <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                  <path d="m4 8.4 2.6 2.6L12 5.6" />
                </svg>
              )}
            </span>
            {b}
          </li>
        ))}
      </ul>
      <div className="w-[104px] rotate-3 rounded-[8px] border border-line bg-paper p-3 shadow-card" aria-hidden="true">
        <p className="text-[11px] font-semibold text-paper-ink">Draf surat</p>
        {[86, 100, 70, 94, 58, 80].map((w, i) => (
          <span key={i} className="mt-1.5 block h-[3px] rounded-full bg-paper-ink/25" style={{ width: `${w}%` }} />
        ))}
        <p className="mt-3 text-[10px] font-semibold text-paper-ink">SPTJM</p>
        <span className="mt-1 block h-[3px] w-[70%] rounded-full bg-paper-ink/25" />
      </div>
    </div>
  );
}

const LANGKAH: { judul: string; isi: string; visual: ReactNode }[] = [
  { judul: "Ketik nama dari dokumenmu", isi: "Persis seperti tertulis di Akta, KK, KTP-el, ijazah, dan BPJS. Tidak perlu NIK atau foto dokumen.", visual: <VisualDokumen /> },
  { judul: "Lihat huruf yang beda", isi: "Setiap dokumen dibandingkan dengan Akta, huruf demi huruf. Jenis selisih menentukan jalurnya.", visual: <VisualHuruf /> },
  { judul: "Ikuti urutan kantor", isi: "Rute bernomor di peta, lengkap dengan jarak, jam layanan, dan perkiraan selesai sebelum tenggat.", visual: <VisualRute /> },
  { judul: "Siapkan berkas dan surat", isi: "Checklist per kantor, draf surat permohonan, dan SPTJM yang tinggal dicetak.", visual: <VisualBerkas /> },
];

/*
 * "Empat langkah" (plan/10 §3 seksi 3). Desktop: panel visual menempel di kiri, langkah bergulir di kanan; langkah yang
 * memotong garis tengah layar menentukan visual, yang berganti dengan crossfade Motion di tempat (tanpa geser).
 * Ponsel: langkah bertumpuk biasa, visual tampil di bawah tiap langkah. Gerak dikurangi: tanpa transisi.
 */
export function EmpatLangkah() {
  const [aktif, setAktif] = useState(0);
  const daftar = useRef<HTMLOListElement>(null);
  const kurangi = useReducedMotion();

  useEffect(() => {
    const li = [...(daftar.current?.children ?? [])] as HTMLElement[];
    const io = new IntersectionObserver(
      (entri) => {
        for (const e of entri) if (e.isIntersecting) setAktif(Number((e.target as HTMLElement).dataset.langkah));
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    li.forEach((x) => io.observe(x));
    return () => io.disconnect();
  }, []);

  return (
    <section id="langkah" aria-labelledby="h-langkah" className="relative scroll-mt-16 bg-brand-strong py-16 text-bg md:scroll-mt-[72px] md:py-24">
      <div className="page-gutter page-max">
        <div className="grid gap-4 lg:grid-cols-2 lg:items-end lg:gap-16">
          <h2 id="h-langkah" className="text-section" data-reveal>
            Dari nama sampai berkas.
            <br />
            Empat langkah.
          </h2>
          <p className="max-w-[460px] text-[17px] leading-[1.6] text-bg/80" data-reveal>
            Semua langkah berjalan di perangkatmu. Hasil tiap langkah sudah terlihat sebelum kamu mengisi apa pun.
          </p>
        </div>

        <div className="mt-12 grid gap-16 lg:mt-8 lg:grid-cols-2">
          {/* Panel visual menempel (desktop). Hiasan: isinya dikatakan teks langkah di kanan. */}
          <div className="hidden lg:block" aria-hidden="true">
            <div className="sticky top-[calc(72px+(100svh-72px-500px)/2)] mt-[calc((64svh-500px)/2)] flex h-[500px] flex-col rounded-[24px] bg-panel p-8 text-text shadow-card">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[13px] text-muted">Langkah {aktif + 1} / 4</p>
                <div className="flex gap-1.5">
                  {LANGKAH.map((l, i) => (
                    <span key={l.judul} className={`h-1.5 w-8 rounded-full transition-colors duration-300 ${i <= aktif ? "bg-accent" : "bg-line"}`} />
                  ))}
                </div>
              </div>
              <div className="relative mt-6 flex-1">
                <AnimatePresence initial={false}>
                  <motion.div
                    key={aktif}
                    className="absolute inset-0 grid place-items-center"
                    initial={kurangi ? false : { opacity: 0, transform: "scale(0.97)" }}
                    animate={{ opacity: 1, transform: "scale(1)" }}
                    exit={{ opacity: 0, transition: { duration: kurangi ? 0 : 0.18 } }}
                    transition={{ duration: kurangi ? 0 : 0.28, ease: EASE_OUT }}
                  >
                    {LANGKAH[aktif]!.visual}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>

          <ol ref={daftar} className="relative border-l border-bg/20 lg:border-l-0">
            {LANGKAH.map((l, i) => (
              <li
                key={l.judul}
                data-langkah={i}
                className="relative pb-12 pl-8 last:pb-0 lg:flex lg:min-h-[64svh] lg:flex-col lg:justify-center lg:pb-0"
                aria-current={aktif === i ? "step" : undefined}
              >
                <span aria-hidden="true" className={`absolute -left-[7px] top-1 size-3.5 rounded-full border-2 border-brand-strong lg:hidden ${i <= aktif ? "bg-accent" : "bg-bg/40"}`} />
                {/* Bilah penanda langkah aktif (desktop). Teks tidak diredupkan agar kontrasnya tetap penuh. */}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-1/2 hidden h-28 w-1 -translate-y-1/2 origin-center rounded-full bg-accent transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] lg:block ${
                    aktif === i ? "scale-y-100" : "scale-y-0"
                  }`}
                />
                <p className="font-mono text-[13px] text-bg/70">Langkah {i + 1}</p>
                <h3 className="mt-1 text-[clamp(24px,2.6vw,36px)] font-semibold leading-[1.15]">{l.judul}</h3>
                <p className="mt-3 max-w-[460px] text-[16px] leading-[1.6] text-bg/80 md:text-[17px]">{l.isi}</p>
                <div className="mt-6 max-w-[440px] rounded-card bg-panel p-4 text-text shadow-card lg:hidden" aria-hidden="true">
                  {l.visual}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
