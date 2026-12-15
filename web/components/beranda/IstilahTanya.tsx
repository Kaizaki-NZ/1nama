import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Chip } from "@/components/ui/Chip";
import { PinKantorSvg } from "@/features/peta/ikon-kantor";
import { align } from "@/lib/rules";
import { SegLine } from "./SegLine";

/* Visual kecil tiap istilah: potongan dari layar yang sebenarnya, bukan ikon hiasan. */
const VISUAL: Record<string, ReactNode> = {
  acuan: (
    <ul className="w-full space-y-1.5 text-[13px]">
      {[
        ["/img/meja/dok-akta.svg", "Akta", true],
        ["/img/fee/dok-kk.svg", "KK", true],
        ["/img/meja/dok-ktp.svg", "KTP-el", false],
      ].map(([ikon, label, acuan]) => (
        <li key={label as string} className="flex items-center gap-2 rounded-[8px] bg-panel px-2.5 py-1.5">
          <Image src={ikon as string} alt="" width={22} height={20} unoptimized className="h-5 w-6 object-contain" />
          <span className="flex-1 whitespace-nowrap">{label as string}</span>
          {acuan ? <Chip tone="brand">Acuan</Chip> : <span className="text-[12px] text-muted">dicek</span>}
        </li>
      ))}
    </ul>
  ),
  pembetulan: (
    <div className="grid justify-items-center gap-2.5">
      {/* Sel huruf versi kecil (BarisHuruf terlalu lebar untuk kotak ini): "Hidayat" dibanding acuan "Hidayah". */}
      <span className="flex gap-1 font-mono text-[13px] font-medium">
        {align("HIDAYAT", "HIDAYAH").map((c, i) => (
          <span key={i} className={`grid h-7 w-5 place-items-center rounded-[5px] ${c.st === "same" ? "bg-panel text-text" : "bg-accent text-on-accent"}`}>
            {c.ch}
          </span>
        ))}
      </span>
      <Chip tone="ok">Tanpa sidang</Chip>
    </div>
  ),
  perubahan: (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 40 46" className="h-12 w-11 shrink-0" aria-hidden="true" focusable="false">
        <PinKantorSvg jenis="pn" kelas="pin-langkah pin-langkah-pn" x={18} y={44} lebar={40} />
      </svg>
      <div className="text-[13px] leading-[1.4]">
        <p className="font-semibold">Penetapan PN</p>
        <p className="text-muted">lalu lapor ke Dukcapil</p>
        <p className="font-mono font-semibold">≤ 30 hari</p>
      </div>
    </div>
  ),
  sptjm: (
    <div className="w-[120px] -rotate-2 rounded-[8px] border border-line bg-paper p-3 shadow-card">
      <p className="text-[11px] font-semibold text-paper-ink">SPTJM</p>
      {[90, 100, 72, 84].map((w, i) => (
        <span key={i} className="mt-1.5 block h-[3px] rounded-full bg-paper-ink/25" style={{ width: `${w}%` }} />
      ))}
      <svg viewBox="0 0 80 20" className="mt-2 h-4 w-16 text-paper-ink" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
        <path d="M2 14c6-10 10 6 16-2s8-8 12 0 8 6 14-4 10 2 14 4" />
      </svg>
    </div>
  ),
};

const ISTILAH = [
  {
    id: "acuan",
    istilah: "Dokumen acuan",
    arti: "Dokumen pembanding untuk semua nama. Urutannya Akta Kelahiran, lalu KK, lalu KTP-el.",
    href: "/tentang#dukcapil",
  },
  {
    id: "pembetulan",
    istilah: "Pembetulan",
    arti: "Membetulkan salah tulis (spasi, ejaan lama, singkatan, satu huruf) agar sama dengan acuan. Tanpa sidang, tanpa biaya.",
    href: "/tentang#dukcapil",
  },
  {
    id: "perubahan",
    istilah: "Perubahan nama",
    arti: "Menambah atau mengganti kata pada nama. Perlu penetapan Pengadilan Negeri, lalu dilaporkan ke Dukcapil paling lambat 30 hari (UU 23/2006 Pasal 52).",
    href: "/tentang#pengadilan",
  },
  {
    id: "sptjm",
    istilah: "SPTJM",
    arti: "Surat Pernyataan Tanggung Jawab Mutlak atas kebenaran data, dipakai bila dokumen pendukung kurang. Drafnya disiapkan di halaman Berkas.",
    href: "/tentang#dukcapil",
  },
];

const TANYA = [
  {
    tanya: "Nama saya dikirim ke mana?",
    jawab: "Tidak ke mana pun. Nama diproses di perangkatmu dan hilang saat tab ditutup. NIK dan nomor KK tidak pernah diminta.",
  },
  {
    tanya: "Ini situs resmi pemerintah?",
    jawab: "Bukan. Satu Nama adalah prototipe untuk Techcomfest 2027. Persyaratan bisa berbeda per kantor, jadi selalu konfirmasi ke kantor tujuan.",
  },
  {
    tanya: "Wilayahnya mana saja?",
    jawab: "Lima kota administrasi DKI Jakarta: Pusat, Utara, Barat, Selatan, dan Timur. Kepulauan Seribu belum termasuk.",
  },
  {
    tanya: "Seberapa akurat hasilnya?",
    jawab: "Jenis selisih dihitung dengan aturan yang sama untuk semua nama. Untuk beda kata atau nama yang jauh berbeda, kamu diminta memilih atau memastikan dulu. Ini panduan informasi, bukan nasihat hukum.",
  },
  {
    tanya: "Data kantor dari mana?",
    jawab: "Alamat dan jam dari situs resmi instansi dan OpenStreetMap, dengan tanggal cek di setiap kartu kantor. Indeks warga berasal dari laporan anonim.",
  },
  {
    tanya: "Perlu daftar atau login?",
    jawab: "Tidak. Semua fitur bisa dipakai tanpa akun.",
  },
];

const RUJUKAN = ["UU 24/2013 Pasal 79A · biaya Rp 0", "UU 23/2006 Pasal 52 · perubahan nama", "Permendagri 73/2022 · penulisan nama"];

/* "Istilah penting" dan "Tanya jawab" (plan/10 §3 seksi 5 dan 6). Tanya jawab memakai details/summary: bisa dibuka tanpa JavaScript. */
export function IstilahTanya() {
  return (
    <>
      <section id="istilah" aria-labelledby="h-istilah" className="relative scroll-mt-16 bg-panel py-16 md:scroll-mt-[72px] md:py-24" data-seg>
        <SegLine />
        <div className="page-gutter page-max">
          <div className="grid gap-4 lg:grid-cols-2 lg:items-end lg:gap-16">
            <h2 id="h-istilah" className="text-section" data-reveal>
              Empat istilah
              <br />
              yang menentukan jalanmu.
            </h2>
            <p className="max-w-[460px] text-[16px] leading-[1.6] text-muted md:text-[17px]" data-reveal>
              Istilah ini muncul di hasil pemeriksaan. Memahaminya dulu membuat percakapan di loket lebih singkat.
            </p>
          </div>
          <ul className="mt-10 grid gap-4 md:grid-cols-2" data-stagger>
            {ISTILAH.map((i) => (
              <li key={i.istilah} className="grid gap-5 rounded-card border border-line bg-bg p-5 sm:grid-cols-[188px_1fr] md:p-6">
                <div className="grid min-h-[128px] place-items-center rounded-[12px] bg-panel-2 p-4" aria-hidden="true">
                  {VISUAL[i.id]}
                </div>
                <div>
                  <h3 className="text-[20px] font-semibold">{i.istilah}</h3>
                  <div className="mt-2 text-[15px] leading-[1.6] text-muted">
                    {i.arti}
                    <Link href={i.href} className="mt-1 flex min-h-11 items-center font-medium text-accent-text underline-offset-4 hover:underline">
                      Selengkapnya<span className="sr-only"> tentang {i.istilah}</span> <span aria-hidden="true">&nbsp;→</span>
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="tanya-jawab" aria-labelledby="h-faq" className="relative scroll-mt-16 py-16 md:scroll-mt-[72px] md:py-24" data-seg>
        <SegLine />
        <div className="page-gutter page-max grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 id="h-faq" className="text-section" data-reveal>
              Tanya jawab.
            </h2>
            <p className="mt-4 max-w-[420px] text-[16px] leading-[1.6] text-muted md:text-[17px]" data-reveal>
              Yang sering ditanyakan sebelum mulai. Dasar hukum setiap jawaban ada di halaman Tentang &amp; Sumber.
            </p>
            <div className="mt-8 max-w-[420px] rounded-card border border-line bg-panel p-5" data-reveal>
              <p className="text-[13px] font-medium text-muted">Dasar hukum yang dipakai</p>
              <ul className="mt-3 space-y-2 text-[15px]">
                {RUJUKAN.map((r) => (
                  <li key={r} className="flex gap-2.5">
                    <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                    {r}
                  </li>
                ))}
              </ul>
              <Link href="/tentang" className="mt-4 inline-flex min-h-11 items-center font-medium text-accent-text underline-offset-4 hover:underline">
                Tentang &amp; Sumber <span aria-hidden="true">&nbsp;→</span>
              </Link>
            </div>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {TANYA.map((t) => (
              <details key={t.tanya} className="tanya group">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[18px] font-medium [&::-webkit-details-marker]:hidden">
                  {t.tanya}
                  <span
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-full border border-line text-[18px] leading-none text-muted transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="pb-6 pr-12 text-[16px] leading-[1.65] text-muted">{t.jawab}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
