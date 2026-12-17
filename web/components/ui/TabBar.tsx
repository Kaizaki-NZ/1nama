"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "./nav";

/*
 * Tab Bar ponsel (Figma Components · Tab Bar). Isinya sama dengan menu utama desktop (components/ui/nav.tsx)
 * dan tampil di semua halaman di bawah 768 px, jadi menu tidak berganti saat warga berpindah halaman.
 * Peta yang setinggi layar mengurangi tinggi bar sendiri (PetaTransparansi).
 */
export function TabBar() {
  const pathname = usePathname();
  const reduce = useReducedMotion();

  return (
    <>
      {/* Pengganjal setinggi bar agar isi terakhir halaman tidak tertutup. */}
      <div aria-hidden="true" className="h-[calc(64px+env(safe-area-inset-bottom))] md:hidden" data-no-print />
      <nav
        aria-label="Menu utama"
        data-tabbar
        data-no-print
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-panel/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <ul className="grid grid-cols-5">
          {NAV.map((t) => {
            const on = t.aktif(pathname);
            return (
              <li key={t.href}>
                <Link
                  href={t.href}
                  aria-current={on ? "page" : undefined}
                  className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[12px] transition-[color,background-color,transform] duration-100 ease-out select-none [-webkit-touch-callout:none] active:scale-[0.95] active:bg-panel-2/60 ${
                    on ? "font-medium text-text" : "text-muted hover:text-text"
                  }`}
                >
                  {on && (
                    <motion.span
                      layoutId="tabbar-aktif"
                      className="absolute top-0 h-[3px] w-10 rounded-b-full bg-accent"
                      transition={reduce ? { duration: 0 } : { type: "spring", visualDuration: 0.3, bounce: 0.2 }}
                      aria-hidden="true"
                    />
                  )}
                  <svg
                    viewBox="0 0 22 22"
                    className="size-[22px]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={on ? 2 : 1.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    {t.ikon}
                  </svg>
                  {t.pendek}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
