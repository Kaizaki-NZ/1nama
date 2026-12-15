import Link from "next/link";
import type { ReactNode } from "react";
import { Chip } from "@/components/ui/Chip";
import { PinKantorSvg } from "@/features/peta/ikon-kantor";
import { SegLine } from "./SegLine";

interface Tanya {
  tanya: string;
  jawab: string;
  visual: ReactNode;
  tautan?: { href: string; label: string };
}

const TANYA: Tanya[] = [
  {
    tanya: "Beda satu huruf, harus sidang?",
    jawab: "Tidak. Salah tulis seperti spasi, ejaan lama, atau satu huruf cukup dibetulkan di Dukcapil atau sekolah.",
    visual: (
      <p className="flex flex-wrap gap-2">
        <Chip tone="ok">Pembetulan</Chip>
        <Chip tone="court">Sidang PN hanya bila beda kata</Chip>
      </p>
    ),
    tautan: { href: "/tentang#dukcapil", label: "Jalur Dukcapil" },
  },
  {
    tanya: "Ke kantor mana dulu?",
    jawab: "Acuan dibereskan dulu, baru dokumen lain. Urutan kantor disusun di peta, lengkap dengan jaraknya.",
    visual: (
      <svg viewBox="0 0 200 60" className="h-[60px] w-[200px]" aria-hidden="true" focusable="false">
        <path d="M30 50 H 170" className="stroke-steel" strokeWidth="2" strokeDasharray="2 6" strokeLinecap="round" fill="none" />
        <PinKantorSvg jenis="dukcapil" kelas="pin-langkah" nomor={1} x={30} y={52} lebar={30} />
        <PinKantorSvg jenis="sekolah" kelas="pin-langkah" nomor={2} x={170} y={52} lebar={30} />
      </svg>
    ),
    tautan: { href: "/peta", label: "Peta Transparansi" },
  },
  {
    tanya: "Bayar berapa?",
    jawab: "Layanan dokumen kependudukan tidak dipungut biaya (UU 24/2013 Pasal 79A).",
    visual: <p className="font-mono text-[40px] font-semibold leading-none">Rp 0</p>,
    tautan: { href: "/tentang#dukcapil", label: "Dasar hukumnya" },
  },
  {
    tanya: "Berkas apa saja yang dibawa?",
    jawab: "Checklist per kantor, ditambah draf surat permohonan dan SPTJM yang tinggal dicetak.",
    visual: (
      <ul className="space-y-1 text-[14px]">
        {["KTP-el asli", "Kartu Keluarga asli", "Draf surat permohonan"].map((b) => (
          <li key={b} className="flex items-center gap-2">
            <span aria-hidden="true" className="size-3 rounded-[3px] bg-ok" />
            {b}
          </li>
        ))}
      </ul>
    ),
    tautan: { href: "/cek", label: "Mulai periksa" },
  },
  {
    tanya: "Keburu sebelum tenggat?",
    jawab: "Perkiraan selesai dihitung dari waktu proses resmi tiap kantor, dalam hari kerja.",
    visual: (
      <p className="flex flex-wrap items-center gap-2 text-[14px]">
        <Chip tone="ok">Keburu</Chip>
        <span className="text-muted">contoh: 2 langkah, selesai sebelum tenggat CPNS</span>
      </p>
    ),
    tautan: { href: "/cek/rute?contoh=a", label: "Lihat contoh tenggat" },
  },
  {
    tanya: "Kalau dimintai uang?",
    jawab: "Laporkan tanpa nama, cukup dengan pilihan. Indeks warga untuk kantor itu ikut berubah.",
    visual: (
      <p className="flex items-baseline gap-2 font-mono">
        <span className="text-[28px] font-semibold">92%</span>
        <span aria-hidden="true" className="text-muted">→</span>
        <span className="text-[28px] font-semibold text-warn">88%</span>
        <span className="font-sans text-[12px] text-muted">contoh</span>
      </p>
    ),
    tautan: { href: "/lapor", label: "Lapor tanpa nama" },
  },
];

/* "Pertanyaan warga" (plan/10 §3 seksi 4): fitur disampaikan sebagai pertanyaan yang biasa muncul sebelum ke kantor. */
export function PertanyaanWarga() {
  return (
    <section id="pertanyaan" aria-labelledby="h-tanya" className="relative scroll-mt-16 py-16 md:scroll-mt-[72px] md:py-24" data-seg>
      <SegLine />
      <div className="page-gutter page-max">
        <div className="grid gap-4 lg:grid-cols-2 lg:items-end lg:gap-16">
          <h2 id="h-tanya" className="text-section" data-reveal>
            Yang biasa ditanyakan
            <br />
            sebelum ke kantor.
          </h2>
          <p className="max-w-[460px] text-[16px] leading-[1.6] text-muted md:text-[17px]" data-reveal>
            Jawaban singkatnya ada di sini. Jawaban untuk namamu sendiri muncul setelah kamu memeriksa dokumenmu.
          </p>
        </div>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-stagger>
          {TANYA.map((t) => (
            <li key={t.tanya} className="flex flex-col rounded-card border border-line bg-panel p-5 md:p-6">
              <div className="grid h-28 place-items-center rounded-[12px] bg-panel-2 px-4" aria-hidden="true">
                {t.visual}
              </div>
              <h3 className="mt-5 text-[20px] font-semibold leading-[1.3]">{t.tanya}</h3>
              <p className="mt-2 text-[15px] leading-[1.6] text-muted">{t.jawab}</p>
              {t.tautan && (
                <Link href={t.tautan.href} className="mt-auto inline-flex min-h-11 items-center pt-3 text-[14px] font-medium text-accent-text underline-offset-4 hover:underline">
                  {t.tautan.label} <span aria-hidden="true">&nbsp;→</span>
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
