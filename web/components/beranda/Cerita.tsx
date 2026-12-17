"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import Link from "next/link";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { BarisHuruf, labelSelisih } from "@/components/nama/BarisHuruf";
import { Chip } from "@/components/ui/Chip";
import { PinKantorSvg } from "@/features/peta/ikon-kantor";
import { formatJarak } from "@/lib/peta/rute";
import { align, tidy } from "@/lib/rules";
import { Hero } from "./Hero";
import { HENTI_CONTOH, JARAK_CONTOH_M, LABEL_KOTA, LEBAR, PIN_SEMUA, RUTE_CONTOH, SRC_JALAN, TINGGI, kamera } from "./peta-selam";
import { useAsetTunda } from "./useAsetTunda";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const ACUAN = tidy("Nur Hidayah");
const BARIS = [
  { ikon: "/img/meja/dok-akta.svg", label: "Akta dan KK", nama: ACUAN, catatan: "Acuan" },
  { ikon: "/img/meja/dok-ktp.svg", label: "KTP-el", nama: tidy("Nurhidayah"), catatan: "Spasi hilang" },
  { ikon: "/img/meja/dok-ijazah.svg", label: "Ijazah", nama: tidy("Nur Hidayat"), catatan: "Satu huruf beda" },
];

const jarak = JARAK_CONTOH_M ? formatJarak(JARAK_CONTOH_M) : null;

/* Bab cerita setelah hero. Teks yang sama dibaca pembaca layar dan tampil berurutan bila gerak dikurangi. */
const BAB = [
  {
    judul: `${PIN_SEMUA.length} kantor di lima kota. Yang mana untukmu?`,
    isi: "Dukcapil, sekolah, pengadilan, BPJS Kesehatan, dan Mal Pelayanan Publik. Satu Nama memilihkan kantornya dan mengurutkannya.",
  },
  { judul: "Nur Hidayah punya lima dokumen.", isi: "Akta dan KK menjadi acuan. Di KTP-el tertulis Nurhidayah, di ijazah tertulis Nur Hidayat." },
  { judul: "Satu spasi, satu huruf. Cukup dibetulkan.", isi: "Salah tulis seperti ini diurus tanpa sidang. Tidak perlu ke pengadilan." },
  {
    judul: "Dua kantor, sesuai urutan.",
    isi: `Sudin Dukcapil Jakarta Timur untuk KTP-el, lalu Sudin Pendidikan untuk ijazah${jarak ? `, sekitar ${jarak} di jalan` : ""}.`,
  },
];

const BIAYA = ["Pembetulan Akta Kelahiran", "Pembetulan Kartu Keluarga", "Cetak ulang KTP-el"];

/*
 * Cerita Beranda (plan/10 §4.1), mengikuti tata gerak hero Lokavest yang diukur 15 Des 2026: satu panggung menempel
 * (sticky) di trek yang tinggi, berisi beberapa bab yang digerakkan satu timeline gulir:
 *   hero Figma → peta jalan Jakarta penuh layar, 21 kantor muncul per kota → dokumen Nur Hidayah → huruf beda menyala
 *   → kamera mendekat ke rute dua kantor di Jakarta Timur → bab biaya: foto, "Rp 0", hitung turun, rincian biaya resmi.
 * Judul berganti di tempat (memudar, tanpa geser). Hanya transform, opacity, dan viewBox SVG yang dianimasikan.
 *
 * Gerak hanya dipasang oleh JavaScript bila gerak tidak dikurangi (kelas cerita-aktif). Tanpa itu, isi tampil berurutan
 * sebagai keadaan akhir tiap bab. Isi di layar pertama (hero) tidak pernah disembunyikan sebelum digulir.
 */
export function Cerita() {
  const root = useRef<HTMLElement>(null);
  const idPeta = useId().replace(/:/g, "");
  // Kamera bergantung pada rasio panggung; diukur di klien. Nilai awal dipakai untuk HTML server dan mode statis.
  const [kam, setKam] = useState(() => kamera(16 / 10, false));
  const [ponsel, setPonsel] = useState(false);
  // Peta jalan dan foto bab biaya baru tampil setelah digulir, tetapi semua lapis panggung bertumpuk di layar sehingga
  // keduanya termuat (dan peta di-raster, ±1 s di CPU ponsel) sejak awal. Ditunda sampai ada niat menggulir.
  const asetSiap = useAsetTunda();

  useLayoutEffect(() => {
    // Panggung aktif selalu selebar dan setinggi layar (100svh), jadi rasionya diambil dari jendela. Ukuran elemen
    // tidak bisa dipakai: saat efek ini jalan kelas cerita-aktif belum terpasang dan panggung masih kolom statis yang tinggi.
    const ukur = () => {
      const p = window.matchMedia("(max-width: 767px)").matches;
      setPonsel(p);
      setKam(kamera(document.documentElement.clientWidth / Math.max(window.innerHeight, 1), p));
    };
    ukur();
    window.addEventListener("resize", ukur);
    return () => window.removeEventListener("resize", ukur);
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const el = root.current!;
        const q = gsap.utils.selector(el);
        const beda = q('[data-cerita-kartu] [data-cell="sub"], [data-cerita-kartu] [data-cell="gap"], [data-cerita-kartu] [data-cell="ins"]');

        // Baca gaya terhitung sebelum menulis kelas/gaya ke DOM agar tidak memicu forced reflow.
        const gaya = (e: Element | undefined) => (e ? { bg: getComputedStyle(e).backgroundColor, fg: getComputedStyle(e).color } : null);
        const biasa = gaya(q('[data-cerita-kartu] [data-cell="same"]')[0]);
        const menyala = gaya(beda[0]);

        el.classList.add("cerita-aktif");

        const hero = q("[data-bab-hero]")[0]!;
        const peta = q("[data-cerita-peta]")[0]!;
        const svg = q("[data-cerita-svg]")[0]!;
        const panel = q("[data-cerita-panel]")[0]!;
        const judul = q("[data-bab]");
        const kartu = q("[data-cerita-kartu]")[0]!;
        const pinKota = (k: string) => q(`[data-pin-kota="${k}"]`);
        const pinSemua = q("[data-pin-kota]");
        const label = q("[data-label-kota]");
        const garis = q("[data-cerita-rute]")[0];
        const pinContoh = q("[data-pin-contoh]");
        const catatan = q("[data-cerita-catatan]");
        const jalur = q("[data-cerita-jalur]");
        const biaya = q("[data-cerita-biaya]")[0]!;
        const foto = q("[data-cerita-foto]")[0]!;
        const hitung = q("[data-cerita-hitung]")[0]!;
        const baris = q("[data-cerita-baris]");
        const cap = q("[data-cerita-cap]")[0];

        const rupiah = new Intl.NumberFormat("id-ID");
        const nilai = { v: 150000 };
        const tulis = () => {
          hitung.textContent = rupiah.format(Math.round(nilai.v / 1000) * 1000);
        };

        gsap.set([peta, panel, kartu, biaya, ...catatan, ...jalur, ...label], { opacity: 0 });
        gsap.set(judul.slice(1), { opacity: 0 });
        gsap.set(svg, { attr: { viewBox: kam.jakarta } });
        gsap.set(pinSemua, { opacity: 0, scale: 0.6, transformOrigin: "50% 100%" });
        gsap.set(pinContoh, { opacity: 0, scale: 0.6, transformOrigin: "50% 100%" });
        gsap.set(kartu, { yPercent: 12, scale: 0.94 });
        gsap.set(foto, { scale: 1.08 });
        gsap.set(baris, { opacity: 0, x: -12 });
        if (cap) gsap.set(cap, { opacity: 0, scale: 1.6, rotate: -18 });
        if (garis) gsap.set(garis, { strokeDasharray: 1, strokeDashoffset: 1 });
        if (biasa) gsap.set(beda, { backgroundColor: biasa.bg, color: biasa.fg });
        tulis();

        // Animasi CSS kerumunan hero (peep-bob, caret) membuat gaya halaman kotor di setiap frame, sehingga handler
        // gulir ScrollTrigger memaksa layout ulang (terukur ±4,3 s per sapuan pada CPU 4×). Setelah hero pudar,
        // animasi itu dijeda lewat kelas; saat pembaca kembali ke atas, animasi jalan lagi.
        let heroDijeda = false;
        const jedaHero = (progress: number) => {
          const jeda = progress > 0.12;
          if (jeda === heroDijeda) return;
          heroDijeda = jeda;
          el.classList.toggle("cerita-jeda-hero", jeda);
        };

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: q("[data-cerita-trek]")[0],
            start: "top top",
            end: "bottom bottom",
            scrub: 0.5,
            onUpdate: (self) => jedaHero(self.progress),
            onRefresh: (self) => jedaHero(self.progress),
          },
        });
        // Judul lama habis dulu, baru judul baru muncul: dua judul tidak pernah tampak setengah bertumpuk.
        const ganti = (dari: number, ke: number, pada: number) =>
          tl.to(judul[dari]!, { opacity: 0, duration: 0.012 }, pada).to(judul[ke]!, { opacity: 1, duration: 0.012 }, pada + 0.016);

        // "Lewati cerita" tidak menutupi hero; muncul setelah hero lewat. Hanya opacity, jadi tetap bisa difokus keyboard.
        const lewati = q(".cerita-lewati")[0];
        if (lewati) {
          gsap.set(lewati, { opacity: 0 });
          tl.to(lewati, { opacity: 1, duration: 0.02 }, 0.1).to(lewati, { opacity: 0, duration: 0.02 }, 0.73);
          lewati.addEventListener("focus", () => gsap.set(lewati, { opacity: 1 }));
        }

        // Bab 0 → 1: hero mundur, peta Jakarta muncul di belakangnya. Tanpa scale: hero memuat glow blur 620 px,
        // dan skala yang berubah tiap frame memaksa area blur itu digambar ulang tiap frame. Geser + opacity cukup.
        tl.to(hero, { opacity: 0, yPercent: -6, duration: 0.08 }, 0.05)
          .to(peta, { opacity: 1, duration: 0.06 }, 0.07)
          .to(panel, { opacity: 1, duration: 0.03 }, 0.11);
        // 21 kantor muncul per kota, bersama label kotanya.
        LABEL_KOTA.forEach((k, i) => {
          const t = 0.14 + i * 0.026;
          tl.to(pinKota(k.kota), { opacity: 1, scale: 1, duration: 0.02, stagger: 0.004 }, t).to(label[i]!, { opacity: 1, duration: 0.015 }, t + 0.008);
        });
        // Bab 2: dokumen Nur Hidayah naik di atas peta yang meredup.
        tl.to(peta, { opacity: 0.22, duration: 0.04 }, 0.28).to(kartu, { opacity: 1, yPercent: 0, scale: 1, duration: 0.05 }, 0.29);
        ganti(0, 1, 0.29);
        if (!ponsel) tl.to(kartu, { scale: 1.06, duration: 0.07 }, 0.34);
        // Bab 3: huruf yang beda menyala satu per satu, lalu catatan dan jalurnya.
        tl.to(beda, { backgroundColor: menyala?.bg, color: menyala?.fg, duration: 0.02, stagger: 0.018 }, 0.41).to(catatan, { opacity: 1, duration: 0.02, stagger: 0.01 }, 0.43);
        ganti(1, 2, 0.42);
        tl.to(jalur, { opacity: 1, duration: 0.02 }, 0.44)
          // Bab 4: kartu pergi, peta kembali, kamera mendekat ke Jakarta Timur, rute tergambar.
          .to(kartu, { opacity: 0, yPercent: -8, scale: 0.96, duration: 0.04 }, 0.51)
          .to(peta, { opacity: 1, duration: 0.04 }, 0.52)
          .to(label, { opacity: 0, duration: 0.03 }, 0.53)
          // Pin 21 kantor diukur untuk tampilan seluruh kota; saat kamera mendekat mereka ikut membesar, jadi dihilangkan.
          .to(pinSemua, { opacity: 0, duration: 0.03 }, 0.53)
          .to(svg, { attr: { viewBox: kam.timur }, duration: 0.1, ease: "power1.inOut" }, 0.54);
        ganti(2, 3, 0.56);
        if (garis) tl.to(garis, { strokeDashoffset: 0, duration: 0.07 }, 0.63);
        tl.to(pinContoh, { opacity: 1, scale: 1, duration: 0.025, stagger: 0.03 }, 0.64)
          // Bab 5: biaya resmi. Foto halte Walikota Jakarta Timur, hitung turun ke Rp 0, rincian biaya.
          // Panel judul habis dulu, baru bab biaya masuk: dua judul tidak bertumpuk.
          .to(panel, { opacity: 0, duration: 0.02 }, 0.74)
          .to(biaya, { opacity: 1, duration: 0.04 }, 0.765)
          .to(foto, { scale: 1, duration: 0.12 }, 0.75)
          .to(nilai, { v: 0, duration: 0.1, ease: "power2.inOut", onUpdate: tulis }, 0.81)
          .to(baris, { opacity: 1, x: 0, duration: 0.025, stagger: 0.02 }, 0.82);
        if (cap) tl.to(cap, { opacity: 1, scale: 1, rotate: -8, duration: 0.03, ease: "back.out(2)" }, 0.9);
        tl.to({}, { duration: 0.07 }, 0.93);

        // Pengguna keyboard: tautan di bab biaya bisa difokus sebelum babnya terlihat. Saat menerima fokus,
        // gulir ke akhir trek agar yang difokus selalu tampak (WCAG 2.4.7, 2.4.11).
        const keBiaya = () => {
          const st = tl.scrollTrigger;
          if (st) window.scrollTo({ top: st.start + (st.end - st.start) * 0.96, behavior: "instant" });
        };
        biaya.addEventListener("focusin", keBiaya);
        const lepas = () => biaya.removeEventListener("focusin", keBiaya);

        // Semua lapis panggung ditumpuk selayar penuh dan yang belum tampil hanya ber-opacity 0, sehingga tetap
        // menangkap klik: bab biaya (z-index 40) menutupi tombol "Coba contoh" dan "Periksa namaku" di hero, dan hero
        // yang sudah pudar menangkap klik di bab peta. Lapis yang berisi tautan hanya menerima klik saat tampak.
        // pointer-events tidak memengaruhi fokus keyboard, jadi alur fokus ke bab biaya (keBiaya) tetap jalan.
        const lapisKlik = [hero, biaya, lewati].filter((e): e is HTMLElement => e instanceof HTMLElement);
        const sinkronKlik = () => {
          for (const l of lapisKlik) {
            const tampak = Number(gsap.getProperty(l, "opacity")) > 0.1;
            l.style.pointerEvents = tampak ? "" : "none";
          }
        };
        tl.eventCallback("onUpdate", sinkronKlik);
        sinkronKlik();

        return () => {
          lepas();
          tl.eventCallback("onUpdate", null);
          for (const l of lapisKlik) l.style.pointerEvents = "";
          el.classList.remove("cerita-aktif", "cerita-jeda-hero");
        };
      });
    },
    { scope: root, dependencies: [kam, ponsel], revertOnUpdate: true },
  );

  const lebarPinSemua = kam.lebarJakarta * (ponsel ? 0.062 : 0.02);
  const lebarPinContoh = kam.lebarTimur * (ponsel ? 0.09 : 0.045);

  return (
    <section ref={root} id="beranda" aria-labelledby="h-hero" className="cerita relative -mt-16 md:-mt-[72px]">
      <div className="cerita-trek relative" data-cerita-trek>
        {/* Jangkar "Cara kerja" (menu footer dan indeks bagian) di awal bab dokumen. */}
        <span id="cara-kerja" aria-hidden="true" className="cerita-jangkar absolute left-0 w-px" />
        <div className="cerita-panggung">
          <div className="cerita-lapis cerita-lapis-hero">
            <Hero />
          </div>

          {/* Peta jalan Jakarta. Hiasan: isinya dikatakan teks bab dan daftar kantor ada di Peta Transparansi. */}
          <figure className="cerita-lapis cerita-peta bg-bg" data-cerita-peta>
            <svg data-cerita-svg viewBox={kam.timur} preserveAspectRatio="xMidYMid slice" className="block size-full" aria-hidden="true" focusable="false">
              <defs>
                {/* Tepi gambar jalan memudar ke latar, jadi batas kotak data tidak tampak sebagai garis putus. */}
                <radialGradient id={`${idPeta}-pudar`} cx="0.5" cy="0.5" r="0.62">
                  <stop offset="0.7" stopColor="white" />
                  <stop offset="1" stopColor="black" />
                </radialGradient>
                <mask id={`${idPeta}-tepi`} maskUnits="userSpaceOnUse" x="0" y="0" width={LEBAR} height={TINGGI}>
                  <rect x="0" y="0" width={LEBAR} height={TINGGI} fill={`url(#${idPeta}-pudar)`} />
                </mask>
              </defs>
              <image href={asetSiap ? SRC_JALAN : undefined} x="0" y="0" width={LEBAR} height={TINGGI} mask={`url(#${idPeta}-tepi)`} />
              <path d={RUTE_CONTOH} fill="none" className="stroke-accent" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" pathLength={1} data-cerita-rute />
              <g className="cerita-pin-semua">
                {PIN_SEMUA.map((p) => (
                  <g key={p.id} data-pin-kota={p.kota}>
                    <PinKantorSvg jenis={p.jenis} kelas={p.jenis === "pn" ? "pin-langkah pin-langkah-pn" : "pin-langkah"} x={p.titik[0]} y={p.titik[1]} lebar={lebarPinSemua} />
                  </g>
                ))}
              </g>
              <g className="cerita-label-kota">
                {LABEL_KOTA.map((k) => (
                  <text
                    key={k.kota}
                    x={k.titik[0]}
                    y={k.titik[1] + lebarPinSemua * 0.9}
                    textAnchor="middle"
                    className="fill-text font-semibold"
                    style={{ fontSize: lebarPinSemua * 0.55, paintOrder: "stroke", stroke: "var(--c-bg)", strokeWidth: lebarPinSemua * 0.18 }}
                    data-label-kota
                  >
                    {k.label} · {k.jumlah}
                  </text>
                ))}
              </g>
              {HENTI_CONTOH.map((h) => (
                <g key={h.id} data-pin-contoh>
                  <PinKantorSvg jenis={h.jenis} kelas="pin-langkah pin-sorot" nomor={h.nomor} x={h.titik[0]} y={h.titik[1]} lebar={lebarPinContoh} />
                </g>
              ))}
            </svg>
            <figcaption className="cerita-sumber-peta absolute bottom-3 right-3 rounded-full bg-panel/85 px-3 py-1 text-[11px] text-muted">
              Jalan dan rute: © kontributor OpenStreetMap, OSRM. Ilustrasi.
            </figcaption>
          </figure>

          {/* Panel judul bab. Di layar lebar di kiri dengan selubung, di ponsel di atas. */}
          <div className="cerita-lapis cerita-panel" data-cerita-panel>
            <div className="cerita-panel-isi page-gutter">
              <ol className="cerita-judul" aria-label="Cerita Nur Hidayah">
                {BAB.map((b, i) => (
                  <li key={b.judul} data-bab>
                    <p className="font-mono text-[13px] text-muted">
                      {String(i + 1).padStart(2, "0")} / {String(BAB.length + 1).padStart(2, "0")}
                    </p>
                    <p className="mt-2 text-[clamp(26px,3.2vw,44px)] font-semibold leading-[1.12] tracking-[-0.02em]">{b.judul}</p>
                    <p className="mt-3 max-w-[440px] text-[16px] leading-[1.6] text-muted md:text-[17px]">{b.isi}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Kartu dokumen Nur Hidayah */}
          <div className="cerita-lapis cerita-kartu-wadah">
            <figure className="cerita-kartu w-full max-w-[540px] rounded-card border border-line bg-panel shadow-card" data-cerita-kartu>
              <figcaption className="sr-only">Nama Nur Hidayah di Akta dan KK sebagai acuan, dibandingkan dengan KTP-el dan ijazah.</figcaption>
              <ul className="px-4 py-2 md:px-6 md:py-5">
                {BARIS.map((b, i) => {
                  const cells = align(b.nama, ACUAN);
                  return (
                    <li key={b.label} className="grid gap-1 py-1.5 md:gap-1.5 md:py-2" aria-label={`${b.label}: ${b.nama}. ${i ? `${b.catatan}, ${labelSelisih(cells)}.` : "Acuan."}`}>
                      <span className="flex items-center gap-3 text-[14px] text-muted" aria-hidden="true">
                        <Image src={b.ikon} alt="" width={36} height={32} unoptimized className="h-7 w-auto" />
                        {b.label}
                        {!i && <Chip tone="brand">Acuan</Chip>}
                      </span>
                      <span className="min-w-0" aria-hidden="true">
                        <BarisHuruf cells={cells} size="md" />
                        <span className="mt-1.5 block min-h-5 text-[13px] font-medium text-accent-text" data-cerita-catatan={i ? "" : undefined}>
                          {i ? b.catatan : ""}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="flex flex-wrap items-center gap-2 rounded-b-card border-t border-line bg-panel-2 px-4 py-3 text-[14px] md:px-6" data-cerita-jalur>
                <Chip tone="ok">Pembetulan</Chip> Tanpa sidang, Rp 0
              </p>
            </figure>
          </div>

          {/* Bab biaya resmi */}
          <div className="cerita-lapis cerita-biaya" data-cerita-biaya>
            <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
              {/* Pembungkus selalu ada (GSAP menskalakannya); fotonya baru dimuat saat asetSiap. */}
              <div className="absolute inset-0" data-cerita-foto>
                {asetSiap && <Image src="/img/papan-nama-halte-walikota-jakarta-timur.jpg" alt="" fill sizes="100vw" className="object-cover" />}
              </div>
              <div className="cerita-selubung absolute inset-0" />
            </div>
            <div className="cerita-biaya-isi page-gutter page-max relative grid w-full items-center gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
              <div>
                <p className="font-mono text-[13px] text-muted">
                  {String(BAB.length + 1).padStart(2, "0")} / {String(BAB.length + 1).padStart(2, "0")}
                </p>
                <p className="mt-2 max-w-[560px] text-[clamp(26px,3.2vw,44px)] font-semibold leading-[1.15] tracking-[-0.02em]">
                  Di loket, biaya resminya <span className="stabilo">tidak ada</span>.
                </p>
                <p className="mt-6 font-mono text-[clamp(56px,8vw,112px)] font-semibold leading-none tracking-[-0.03em]">
                  Rp&nbsp;<span data-cerita-hitung>0</span>
                </p>
                <p className="mt-4 max-w-[480px] text-[16px] leading-[1.6] text-muted">
                  Pengurusan dokumen kependudukan tidak dipungut biaya (UU 24/2013 Pasal 79A). Angka awal hitungan hanyalah contoh permintaan di loket.
                </p>
              </div>

              <div className="relative justify-self-stretch lg:justify-self-end">
                <div className="w-full max-w-[400px] rounded-card bg-paper p-5 text-paper-ink shadow-card md:p-6">
                  <p className="text-[13px] font-semibold uppercase tracking-[0.08em] opacity-70">Rincian biaya resmi · Dukcapil</p>
                  <ul className="mt-4 divide-y divide-dashed divide-paper-ink/25 text-[15px]">
                    {BIAYA.map((b) => (
                      <li key={b} className="flex items-center justify-between gap-4 py-2.5" data-cerita-baris>
                        <span>{b}</span>
                        <span className="font-mono font-semibold">Rp 0</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 flex items-center justify-between border-t-2 border-paper-ink pt-3 text-[17px] font-semibold" data-cerita-baris>
                    <span>Total</span>
                    <span className="font-mono">Rp 0</span>
                  </p>
                  <Link href="/lapor" className="mt-5 inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold underline underline-offset-4" data-cerita-baris>
                    Diminta bayar? Laporkan tanpa nama <span aria-hidden="true">→</span>
                  </Link>
                </div>
                <span
                  aria-hidden="true"
                  className="absolute -right-2 -top-5 rotate-[-8deg] rounded-[10px] border-[3px] border-ok px-3 py-1 font-mono text-[22px] font-bold text-ok md:-right-6"
                  data-cerita-cap
                >
                  GRATIS
                </span>
              </div>
            </div>
            <p className="absolute bottom-3 right-3 rounded-full bg-panel/85 px-3 py-1 text-[11px] text-muted">
              Foto: Halte Walikota Jakarta Timur, Irvan Cahyo N, CC BY-SA 4.0
            </p>
          </div>

          <a
            href="#coba"
            className="cerita-lewati absolute bottom-4 left-[max(1rem,calc((100vw-1240px)/2))] z-50 inline-flex min-h-11 items-center rounded-full bg-panel/90 px-4 text-[14px] font-medium text-text underline underline-offset-4 shadow-card"
          >
            Lewati cerita
          </a>
        </div>
      </div>
    </section>
  );
}
