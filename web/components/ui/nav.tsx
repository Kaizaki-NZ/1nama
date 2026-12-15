import type { ReactNode } from "react";

/*
 * Satu daftar menu untuk seluruh situs: header desktop (Beranda dan halaman alat) dan Tab Bar ponsel
 * memakai isi dan urutan yang sama, jadi menu tidak berubah saat warga berpindah halaman.
 */

export interface ItemNav {
  href: string;
  label: string;
  /** Label di layar sedang (768–1023 px) dan di Tab Bar. */
  pendek: string;
  aktif: (pathname: string) => boolean;
  ikon: ReactNode;
}

export const NAV: ItemNav[] = [
  {
    href: "/",
    label: "Beranda",
    pendek: "Beranda",
    aktif: (p) => p === "/",
    ikon: <path d="M3.5 10 11 4l7.5 6M5.5 8.5V18h11V8.5M9 18v-5h4v5" />,
  },
  {
    href: "/cek",
    label: "Cek Nama",
    pendek: "Cek Nama",
    aktif: (p) => p === "/cek" || p.startsWith("/cek/"),
    ikon: (
      <>
        <rect x="4" y="3" width="14" height="16" rx="2" />
        <path d="M8 8h6M8 11.5h6M8 15h4" />
      </>
    ),
  },
  {
    href: "/peta",
    label: "Peta Transparansi",
    pendek: "Peta",
    aktif: (p) => p === "/peta" || p.startsWith("/peta/") || p === "/transparansi",
    ikon: (
      <>
        <path d="M11 20s-6.5-5.6-6.5-10.5a6.5 6.5 0 1113 0C17.5 14.4 11 20 11 20z" />
        <circle cx="11" cy="9.5" r="2.3" />
      </>
    ),
  },
  {
    href: "/progres",
    label: "Progres Saya",
    pendek: "Progres",
    aktif: (p) => p === "/progres",
    ikon: <path d="M4 19h14M7 16V9M11 16V5M15 16v-5" />,
  },
  {
    href: "/tentang",
    label: "Tentang & Sumber",
    pendek: "Tentang",
    aktif: (p) => p === "/tentang",
    ikon: (
      <>
        <circle cx="11" cy="11" r="7.5" />
        <path d="M11 10v5M11 7.2v.1" />
      </>
    ),
  },
];

/** Alur Cek Nama, langkah 1–4. */
export const FLOW = [
  { href: "/cek", label: "Dokumen" },
  { href: "/cek/diagnosis", label: "Diagnosis" },
  { href: "/cek/rute", label: "Rute & Peta" },
  { href: "/cek/berkas", label: "Berkas & Surat" },
] as const;

export function flowIndex(pathname: string) {
  return FLOW.findIndex((s) => s.href === pathname);
}

/** Tujuan tombol Kembali bila warga membuka halaman langsung (tanpa riwayat di situs ini). */
export function halamanInduk(pathname: string): string {
  const i = flowIndex(pathname);
  if (i > 0) return FLOW[i - 1]!.href;
  if (pathname === "/lapor" || pathname.startsWith("/peta/") || pathname === "/transparansi") return "/peta";
  return "/";
}
