"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from "react";

/*
 * Lapisan di atas halaman: bottom sheet di ponsel, modal di desktop (Figma 07 Lapor, 06 Tandai selesai).
 * Memakai <dialog> bawaan untuk jebakan fokus dan tombol Esc; fokus kembali ke pemicu saat ditutup.
 */

const MQ = "(min-width: 768px)";
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(MQ);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** `children` menerima id judul; pasang di heading agar dialog punya nama yang dibacakan. */
export function Lembar({ buka, onTutup, children }: { buka: boolean; onTutup: () => void; children: (judulId: string) => ReactNode }) {
  return (
    <AnimatePresence>
      {buka && (
        <Lapisan key="lembar" onTutup={onTutup}>
          {children}
        </Lapisan>
      )}
    </AnimatePresence>
  );
}

function Lapisan({ onTutup, children }: { onTutup: () => void; children: (judulId: string) => ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const judulId = useId();
  const lebar = useSyncExternalStore(subscribe, () => window.matchMedia(MQ).matches, () => true);

  useEffect(() => {
    const d = ref.current;
    const asal = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";
    d?.showModal();
    // showModal() memindahkan fokus ke elemen pertama yang bisa difokus (tombol Tutup), menimpa autoFocus React.
    // Isi yang menandai satu kolom dengan data-autofocus mendapat fokus di sana, supaya warga langsung bisa mengetik.
    d?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => {
      html.style.overflow = overflow;
      asal?.focus?.();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={judulId}
      onCancel={(e) => {
        // Esc: tahan penutupan bawaan agar lapisan sempat beranimasi keluar.
        e.preventDefault();
        onTutup();
      }}
      // Browser bisa menutup <dialog> tanpa cancel yang bisa dicegah (close watcher); state tetap ikut.
      onClose={onTutup}
      data-lenis-prevent
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-text backdrop:bg-transparent"
    >
      <motion.div
        className="absolute inset-0 bg-brand-strong/45 backdrop-blur-[2px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={onTutup}
        aria-hidden="true"
      />
      <div className={`pointer-events-none absolute inset-0 flex ${lebar ? "items-center justify-center p-6" : "items-end"}`}>
        <motion.div
          className={
            lebar
              ? "pointer-events-auto max-h-[88dvh] w-[520px] max-w-full overflow-y-auto overscroll-contain rounded-[20px] bg-panel p-6 shadow-card"
              : "pointer-events-auto max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-[24px] bg-panel px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3 shadow-card"
          }
          initial={lebar ? { opacity: 0, scale: 0.96, y: 12 } : { y: "100%" }}
          animate={lebar ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
          exit={lebar ? { opacity: 0, scale: 0.97, y: 8 } : { y: "100%" }}
          transition={{ type: "spring", visualDuration: 0.38, bounce: 0.12 }}
        >
          {!lebar && <span className="mx-auto mb-4 block h-1 w-10 rounded-full bg-line" aria-hidden="true" />}
          {children(judulId)}
        </motion.div>
      </div>
    </dialog>
  );
}
