"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { ButtonLink, buttonClass } from "@/components/ui/Button";
import { Chip, type ChipTone } from "@/components/ui/Chip";
import { TandaLogo } from "@/components/ui/Logo";
import { Crowd } from "./Crowd";
import { LinkContoh } from "./LinkContoh";

/*
 * Hero Beranda (Figma 76:136). Koordinat ilustrasi dalam bingkai 1280 x 784 (di bawah header).
 * Urutan cerita mengikuti timeline gerak Figma, dipadatkan ke ±6 detik:
 *   warga muncul -> selisih ditemukan (gelembung A, B) -> nama acuan diketik -> benang menuju logo
 *   -> komet membawa amplop ke warga -> gelembung "Sesuai" -> lencana centang.
 * Warga yang dilingkari (figur Open Peeps 04, perempuan berambut panjang, x 163-403) adalah Nur Hidayah.
 * Semua dokumennya tersambung ke benang miliknya: Ijazah di atasnya, KTP-el lewat cabang ke titik temu.
 */
const W = 1280;
const H = 784;
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

const TEKS_ACUAN = "Nur Hidayah";
const BENANG = "M300 614 C 380 520, 520 400, 700 330 S 960 262, 1026 280";
/* Titik di BENANG pada t = 0.65 ruas pertama; cabang KTP-el bertemu benang di sini. */
const TEMU = { x: 527, y: 419 };
const CABANG_KTP = `M700 516 C 640 516, 566 478, ${TEMU.x} ${TEMU.y}`;

function Bubble({
  tone,
  chip,
  text,
  delay,
  x,
  y,
  badge,
}: {
  tone: ChipTone;
  chip: string;
  text: string;
  delay: number;
  x: number;
  y: number;
  /** Lencana centang di sudut kanan atas, muncul pada detik ini. */
  badge?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.p
      className="absolute flex h-[3.125cqw] items-center gap-[0.78cqw] whitespace-nowrap rounded-[0.94cqw] border border-line bg-panel py-[0.31cqw] pl-[0.47cqw] pr-[1.09cqw] text-[1.09cqw] shadow-card"
      style={{ left: pct(x, W), top: pct(y, H) }}
      initial={reduce ? false : { opacity: 0, scale: 0.6, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", visualDuration: 0.5, bounce: 0.45, delay }}
    >
      <Chip tone={tone} style={{ height: "1.875cqw", paddingInline: "0.78cqw", fontSize: "0.94cqw" }}>
        {chip}
      </Chip>
      {text}
      {badge !== undefined && (
        <motion.span
          className="absolute -right-[0.7cqw] -top-[0.7cqw] grid size-[1.7cqw] place-items-center rounded-full bg-ok text-bg"
          initial={reduce ? false : { opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", visualDuration: 0.5, bounce: 0.5, delay: reduce ? 0 : badge - delay }}
        >
          <svg viewBox="0 0 16 16" className="size-[0.95cqw]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="m4 8.4 2.6 2.6L12 5.6" />
          </svg>
        </motion.span>
      )}
    </motion.p>
  );
}

function useTyping(text: string, start: number, perChar = 0.085) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (reduce) return;
    let i = 0;
    let iv: ReturnType<typeof setInterval> | undefined;
    const t = setTimeout(() => {
      iv = setInterval(() => {
        i += 1;
        setN(i);
        if (i >= text.length) clearInterval(iv);
      }, perChar * 1000);
    }, start * 1000);
    return () => {
      clearTimeout(t);
      clearInterval(iv);
    };
  }, [text, start, perChar, reduce]);
  return reduce ? text : text.slice(0, n);
}

function ComposePill({ className = "", style, scaled = false }: { className?: string; style?: React.CSSProperties; scaled?: boolean }) {
  const reduce = useReducedMotion();
  const typed = useTyping(TEKS_ACUAN, 2.0);
  return (
    <motion.p
      className={`flex items-center whitespace-nowrap rounded-full border border-line bg-panel shadow-card ${
        scaled ? "h-[2.5cqw] gap-[0.625cqw] pl-[0.31cqw] pr-[0.94cqw]" : "h-8 gap-2 pl-1 pr-3"
      } ${className}`}
      style={style}
      initial={reduce ? false : { opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay: 1.8, ease: [0.22, 1, 0.36, 1] }}
    >
      <span
        className={`rounded-full bg-panel-2 font-mono text-muted ${
          scaled ? "px-[0.78cqw] py-[0.16cqw] text-[0.86cqw]" : "px-2.5 py-0.5 text-[11px]"
        }`}
      >
        Acuan · Akta &amp; KK
      </span>
      <span className={`font-mono ${scaled ? "text-[1.02cqw]" : "text-[13px]"}`}>
        {typed}
        <span className={`caret ml-px inline-block w-px translate-y-0.5 bg-text ${scaled ? "h-[1.1cqw]" : "h-3.5"}`} />
      </span>
    </motion.p>
  );
}

export function Hero() {
  const reduce = useReducedMotion();
  const draw = (delay: number, duration = 0.9) =>
    reduce
      ? { initial: false as const }
      : {
          initial: { pathLength: 0, opacity: 0 },
          animate: { pathLength: 1, opacity: 1 },
          transition: { pathLength: { duration, delay, ease: [0.22, 1, 0.36, 1] as const }, opacity: { duration: 0.01, delay } },
        };
  const pop = (delay: number) =>
    reduce
      ? { initial: false as const }
      : {
          initial: { opacity: 0, scale: 0.4 },
          animate: { opacity: 1, scale: 1 },
          transition: { type: "spring" as const, visualDuration: 0.5, bounce: 0.5, delay },
        };

  return (
    // Bab pembuka Cerita.tsx: seksi pembungkus (id "beranda") dan geser di bawah header transparan ada di Cerita.
    <div className="relative overflow-hidden pt-16 md:pt-[72px]" data-bab-hero>
      {/* Cahaya lembut di kanan atas, seperti di frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 top-20 size-[620px] rounded-full opacity-60 blur-3xl"
        style={{ background: "radial-gradient(closest-side, color-mix(in oklab, var(--c-accent) 22%, transparent), transparent)" }}
      />
      <div className="hero-stage relative mx-auto max-w-[1440px]">
        <div className="page-gutter relative z-10 pt-10 lg:absolute lg:inset-x-0 lg:top-[clamp(20px,6.5cqh,74px)] lg:pt-0" data-hero-copy>
          <h1 id="h-hero" className="text-display hero-in max-w-[760px] text-text lg:text-[clamp(36px,min(5.2vw,8cqh),66px)]" style={{ ["--d" as string]: "0.1s" }}>
            <span className="stabilo">Satu huruf beda</span>.
            <br />
            Kami tunjukkan jalannya.
          </h1>
          <p
            className="hero-in mt-6 max-w-[560px] text-[17px] leading-[1.65] text-muted md:text-[19px] lg:mt-[clamp(12px,2.8cqh,24px)] lg:text-[clamp(15px,2.4cqh,19px)] lg:leading-[1.55]"
            style={{ ["--d" as string]: "0.3s" }}
          >
            Bandingkan nama di KTP-el, ijazah, dan BPJS dengan Akta dan KK. Kamu langsung tahu huruf mana yang beda, kantor mana yang dituju,
            dan berapa biayanya.
          </p>
          <div className="hero-in mt-8 flex flex-wrap gap-3 lg:mt-[clamp(16px,3.6cqh,32px)]" style={{ ["--d" as string]: "0.45s" }}>
            {/* Satu tombol utama, seperti Lokavest: hasil contoh langsung terbuka tanpa mengisi apa pun. */}
            <LinkContoh contoh="a" className={buttonClass("primary")}>
              Coba contoh <span aria-hidden="true">→</span>
            </LinkContoh>
            <ButtonLink href="/cek" variant="secondary">
              Periksa namaku
            </ButtonLink>
          </div>
        </div>

        {/* Ilustrasi alur (desktop). Hiasan: isinya sudah dikatakan teks di kiri. */}
        <div className="hero-scene pointer-events-none absolute inset-y-0 left-1/2 hidden -translate-x-1/2 lg:block" aria-hidden="true">
          <svg className="absolute inset-0 size-full overflow-visible" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" fill="none">
            <defs>
              <filter id="comet-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="6" />
              </filter>
              {/* pathLength memakai stroke-dasharray, jadi garis putus-putus digambar lewat masker yang tumbuh */}
              <mask id="benang-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
                <motion.path d={BENANG} stroke="white" strokeWidth="8" {...draw(1.8, 1.0)} />
              </mask>
              <mask id="cabang-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
                <motion.path d={CABANG_KTP} stroke="white" strokeWidth="8" {...draw(2.3, 0.5)} />
              </mask>
            </defs>
            {/* Benang putus-putus dari Nur Hidayah ke logo Satu Nama */}
            <path d={BENANG} stroke="var(--c-steel)" strokeWidth="1.4" strokeDasharray="4 6" mask="url(#benang-mask)" />
            {/* Cabang dari gelembung KTP-el yang bertemu benang Nur Hidayah, bukan menunjuk warga lain */}
            <path d={CABANG_KTP} stroke="var(--c-steel)" strokeWidth="1.4" strokeDasharray="4 6" mask="url(#cabang-mask)" />
            <motion.circle cx={TEMU.x} cy={TEMU.y} r="4" fill="var(--c-steel)" style={{ transformOrigin: `${TEMU.x}px ${TEMU.y}px` }} {...pop(2.75)} />
            <motion.path d="M876 452 L846 496" stroke="var(--c-steel)" strokeWidth="1.2" {...draw(3.6, 0.3)} />
            {/* Komet kuning dari logo ke amplop */}
            <motion.path d="M1028 290 C 990 310, 925 370, 886 430" stroke="var(--c-accent)" strokeWidth="10" opacity="0.5" filter="url(#comet-glow)" {...draw(2.9, 1.1)} />
            <motion.path d="M1028 290 C 990 310, 925 370, 886 430" stroke="var(--c-accent)" strokeWidth="3.5" strokeLinecap="round" {...draw(2.9, 1.1)} />
            {/* Cincin target di sekitar warga yang namanya beda */}
            <motion.circle
              cx="282"
              cy="652"
              r="62"
              stroke="var(--c-steel)"
              strokeWidth="1.6"
              strokeDasharray="6 6"
              {...(reduce
                ? { initial: false as const }
                : { initial: { opacity: 0, scale: 1.4 }, animate: { opacity: 1, scale: 1 }, transition: { duration: 0.6, delay: 0.9 } })}
              style={{ transformOrigin: "282px 652px" }}
            />
            {/* Amplop terbawa komet */}
            <motion.g
              {...(reduce
                ? { initial: false as const }
                : {
                    initial: { opacity: 0, x: 140, y: -150, rotate: -30 },
                    animate: { opacity: 1, x: [140, 60, 0], y: [-150, -70, 0], rotate: [-30, -10, -18] },
                    transition: { duration: 1.2, delay: 2.95, ease: [0.22, 1, 0.36, 1] },
                  })}
            >
              <image href="/img/hero/amplop-b.svg" x="858" y="416" width="34" height="38" />
            </motion.g>
          </svg>

          <motion.span
            className="absolute grid size-[5cqw] place-items-center rounded-[1.4cqw] border border-line bg-panel shadow-sn"
            style={{ left: pct(1028, W), top: pct(224, H) }}
            {...pop(1.6)}
          >
            <TandaLogo className="size-[3.6cqw]" />
          </motion.span>
          <ComposePill className="absolute" scaled style={{ left: pct(935, W), top: pct(304, H) }} />

          <Bubble tone="warn" chip="Beda 1 huruf" text="Ijazah: Nur Hidayat" delay={0.9} x={157} y={496} />
          <Bubble tone="brand" chip="Beda spasi" text="KTP-el: Nurhidayah" delay={1.4} x={700} y={496} />
          <Bubble tone="ok" chip="Sesuai" text="Ijazah sudah sama dengan Akta" delay={4.4} x={967} y={496} badge={5.6} />
        </div>

        {/* Versi ponsel/tablet: pil acuan dan dua gelembung bertumpuk */}
        <div className="page-gutter relative mt-10 flex flex-col items-start gap-2.5 lg:hidden" aria-hidden="true">
          <ComposePill />
          <p className="flex items-center gap-2 rounded-[12px] border border-line bg-panel py-1 pl-1.5 pr-3 text-[14px] shadow-card">
            <Chip tone="warn">Beda 1 huruf</Chip> Ijazah: Nur Hidayat
          </p>
          <p className="ml-6 flex items-center gap-2 rounded-[12px] border border-line bg-panel py-1 pl-1.5 pr-3 text-[14px] shadow-card">
            <Chip tone="brand">Beda spasi</Chip> KTP-el: Nurhidayah
          </p>
        </div>

        {/* Kerumunan keluar dari bingkai 1440 px dan selebar layar; section memotongnya di tepi. */}
        <div className="relative mt-6 lg:absolute lg:bottom-0 lg:left-[calc(50%-50vw)] lg:mt-0 lg:w-screen">
          <Crowd />
        </div>
      </div>
    </div>
  );
}
