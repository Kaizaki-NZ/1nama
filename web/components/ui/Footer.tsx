import Link from "next/link";
import { Logo } from "./Logo";
import { ToTop } from "./ToTop";

const COLS = [
  {
    head: "Layanan",
    links: [
      { href: "/cek", label: "Periksa nama" },
      { href: "/peta", label: "Peta Transparansi" },
      { href: "/cek/berkas", label: "Checklist berkas" },
      { href: "/progres", label: "Pantau progres" },
      { href: "/lapor", label: "Lapor pungli" },
    ],
  },
  {
    head: "Panduan",
    links: [
      { href: "/#cara-kerja", label: "Cara kerja" },
      { href: "/tentang#dukcapil", label: "Jalur Dukcapil" },
      { href: "/tentang#pengadilan", label: "Jalur Pengadilan Negeri" },
      { href: "/tentang#aturan", label: "Aturan penulisan nama" },
    ],
  },
];

const SUMBER = [
  { href: "https://dukcapil.kemendagri.go.id/", label: "Dukcapil Kemendagri" },
  { href: "https://peraturan.bpk.go.id/Details/210274/permendagri-no-73-tahun-2022", label: "Permendagri 73/2022" },
  { href: "https://www.kemendikdasmen.go.id/", label: "Kemendikdasmen" },
  { href: "https://www.lapor.go.id/", label: "SP4N-LAPOR!" },
];

export function Footer({ dicekPada = "30 Nov 2026" }: { dicekPada?: string }) {
  return (
    <footer className="relative overflow-hidden border-t border-line bg-panel-2" data-no-print>
      <div className="page-gutter page-max pt-8 md:pt-10">
        <div className="grid gap-6 sm:grid-cols-2 md:gap-8 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
          <div className="max-w-[340px] sm:col-span-2 lg:col-span-1">
            <Logo anchor={false} />
            <p className="mt-3 text-[13.5px] leading-[1.6] text-muted">
              Membantu warga DKI Jakarta menyamakan nama di KTP-el, ijazah, dan BPJS dengan Akta Kelahiran dan KK, lengkap dengan kantor
              tujuan dan biayanya.
            </p>
            <p className="mt-3 flex gap-2 text-[13.5px] leading-[1.55]">
              <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0 text-ok" fill="none" stroke="currentColor" strokeWidth="1.4">
                <path d="M8 1.5 2.5 3.6v4c0 3.3 2.4 5.8 5.5 6.9 3.1-1.1 5.5-3.6 5.5-6.9v-4Z" />
                <path d="m5.6 8 1.7 1.7 3.2-3.4" strokeLinecap="round" />
              </svg>
              Nama dan foto dokumen diproses di perangkatmu dan tidak dikirim ke server.
            </p>
          </div>
          {COLS.map((c) => (
            <div key={c.head}>
              <p className="text-[15px] font-medium">{c.head}</p>
              <ul className="mt-2 space-y-0.5 text-[13.5px] text-muted md:mt-2.5 md:space-y-1.5">
                {c.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className="inline-flex min-h-10 items-center py-1 hover:text-text md:min-h-0 md:py-0">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <p className="text-[15px] font-medium">Sumber resmi</p>
            <ul className="mt-2 space-y-0.5 text-[13.5px] text-muted md:mt-2.5 md:space-y-1.5">
              {SUMBER.map((l) => (
                <li key={l.label}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-1 py-1 hover:text-text md:min-h-0 md:py-0">
                    {l.label} <span aria-hidden="true">↗</span>
                    <span className="sr-only"> (tab baru)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-[15px] font-medium">Proyek</p>
            <ul className="mt-2 space-y-0.5 text-[13.5px] text-muted md:mt-2.5 md:space-y-1.5">
              <li>
                <Link href="/tentang" className="inline-flex min-h-10 items-center py-1 hover:text-text md:min-h-0 md:py-0">
                  Tentang Satu Nama
                </Link>
              </li>
              <li>
                <Link href="/tentang#metodologi" className="inline-flex min-h-10 items-center py-1 hover:text-text md:min-h-0 md:py-0">
                  Metodologi dan sumber
                </Link>
              </li>
              <li>
                <Link href="/tentang#privasi" className="inline-flex min-h-10 items-center py-1 hover:text-text md:min-h-0 md:py-0">
                  Privasi
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <p className="mt-5 flex items-center gap-2 border-t border-line pt-3 text-[12.5px] text-muted">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-ok" />
          Persyaratan dan tarif dicek {dicekPada}. Selalu konfirmasi ke kantor tujuan. Indeks kantor memakai data simulasi.
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-3 text-[12.5px] text-muted">
          <p>© 2026 Satu Nama. Prototipe Techcomfest 2027. Bukan situs resmi pemerintah, bukan nasihat hukum.</p>
          <ToTop />
        </div>
        <p className="mt-3 text-[11.5px] leading-[1.5] text-muted">
          Foto: Wikimedia Commons (Qibbor; Irvan Cahyo N; Om khonjin; CC BY-SA 4.0). Figur warga: Open Peeps, Pablo Stanley (CC0). Foto
          kartu jalur: ilustrasi dari desain tim. Peta © kontributor OpenStreetMap (ODbL).
        </p>
      </div>
      <p
        aria-hidden="true"
        className="pointer-events-none mt-2 select-none whitespace-nowrap bg-gradient-to-b from-steel to-transparent bg-clip-text pr-[0.05em] text-center text-[min(12vw,132px)] leading-[0.82] tracking-[-0.05em] text-transparent"
        data-footer-word
      >
        Satu Nama
      </p>
    </footer>
  );
}
