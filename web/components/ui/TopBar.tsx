"use client";

import { ButtonLink } from "./Button";
import { Logo } from "./Logo";
import { NavUtama } from "./NavUtama";
import { ThemeToggle } from "./ThemeToggle";
import { TombolKembali } from "./TombolKembali";

/*
 * Header untuk semua halaman selain Beranda. Isinya sama di setiap halaman: logo, tombol Kembali,
 * menu utama (sama dengan Beranda), sakelar tema, dan "Periksa nama". Langkah alur Cek Nama tampil
 * sebagai tombol di awal isi halaman lewat LangkahAlur, bukan di dalam header.
 * Logo selalu paling kiri dan menu di kolom tengah grid, persis seperti SiteHeader, jadi keduanya
 * tidak bergeser saat warga berpindah antara Beranda dan halaman lain.
 * Tinggi tetap 64 px (ponsel) dan 72 px (desktop); Peta Transparansi menghitung tinggi layarnya dari angka ini.
 */
export function TopBar() {
  return (
    <header
      className="sticky top-0 z-40 border-b border-line bg-panel/90 backdrop-blur-md"
      style={{ viewTransitionName: "site-header" }}
      data-no-print
    >
      <div className="page-gutter grid h-16 grid-cols-[1fr_auto] items-center gap-3 md:h-[72px] md:grid-cols-[1fr_auto_1fr] md:gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Logo />
          <span aria-hidden="true" className="h-6 w-px shrink-0 bg-line" />
          <TombolKembali />
        </div>
        <NavUtama />
        <div className="flex items-center justify-self-end gap-2 md:gap-3">
          <ThemeToggle compact />
          <ButtonLink href="/cek" variant="brand" size="sm" className="max-xl:hidden">
            Periksa nama
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}
