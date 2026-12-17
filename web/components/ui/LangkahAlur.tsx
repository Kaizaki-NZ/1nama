"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { tidy } from "@/lib/rules";
import { useCekView } from "@/stores/use-hydrated";
import { FLOW, flowIndex } from "./nav";

const PENDEK = ["Dokumen", "Diagnosis", "Rute", "Berkas"];

function Panah() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3.5 10.5 8 6 12.5" />
    </svg>
  );
}

/**
 * Langkah alur Cek Nama (Dokumen → Diagnosis → Rute & Peta → Berkas & Surat) sebagai empat tombol di awal isi
 * halaman, bukan strip di bawah header: kartu berbingkai dengan panah, sehingga terbaca bisa ditekan.
 * Langkah setelah Dokumen terkunci sampai ada nama di dua dokumen dan persetujuan dicentang; alasannya tertulis.
 * Tampil hanya di halaman alur, jadi isi header sendiri tidak pernah berubah.
 */
export function LangkahAlur() {
  const pathname = usePathname();
  const step = flowIndex(pathname);
  const { names, setuju } = useCekView((s) => s);
  if (step < 0) return null;

  const terisi = (Object.values(names) as (string | undefined)[]).filter((v) => tidy(v)).length;
  const siap = terisi >= 2 && setuju;

  const padat = pathname === "/cek/rute";

  return (
    <nav
      aria-label="Langkah Cek Nama"
      className={`page-gutter page-max ${padat ? "pt-3 pb-3 md:pt-4 md:pb-3" : "pt-6 md:pt-8"}`}
      data-no-print
    >
      <ol className="grid grid-cols-4 gap-2 md:gap-3">
        {FLOW.map((s, i) => {
          const aktif = i === step;
          const selesai = i < step;
          const terkunci = !aktif && i > 0 && !siap;
          const isi = (
            <>
              <span
                aria-hidden="true"
                className={`grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold ${
                  aktif ? "bg-accent text-on-accent" : selesai ? "bg-ok text-bg" : "bg-panel-2 text-muted"
                }`}
              >
                {selesai ? "✓" : i + 1}
              </span>
              <span className="min-w-0 flex-1 text-[12px] leading-[1.2] md:text-[15px]">
                <span className="md:hidden">{PENDEK[i]}</span>
                <span className="hidden md:inline">{s.label}</span>
                {terkunci && <span className="sr-only">, terkunci: isi nama di dua dokumen dan centang persetujuan dulu</span>}
              </span>
              {!aktif && !terkunci && (
                <span className="hidden md:block">
                  <Panah />
                </span>
              )}
              {terkunci && (
                <svg aria-hidden="true" viewBox="0 0 16 16" className="hidden size-4 shrink-0 md:block" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                  <rect x="3" y="7" width="10" height="7" rx="1.5" />
                  <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
                </svg>
              )}
            </>
          );
          const kelas =
            "flex min-h-14 flex-col items-center justify-center gap-1.5 rounded-[14px] border px-2 py-2 text-center md:flex-row md:justify-start md:gap-3 md:px-4 md:text-left";
          return (
            <li key={s.href}>
              {aktif ? (
                <span aria-current="step" className={`${kelas} border-transparent bg-brand-strong font-semibold text-bg`}>
                  {isi}
                </span>
              ) : terkunci ? (
                <span aria-disabled="true" title="Isi nama di dua dokumen dan centang persetujuan dulu" className={`${kelas} cursor-not-allowed border-dashed border-line text-muted`}>
                  {isi}
                </span>
              ) : (
                <Link
                  href={s.href}
                  transitionTypes={i > step ? ["nav-forward"] : ["nav-back"]}
                  className={`group ${kelas} border-line bg-panel font-medium text-text transition-[border-color,background-color,transform] duration-150 hover:border-steel hover:bg-panel-2 active:scale-[0.98]`}
                >
                  {isi}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
