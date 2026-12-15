"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

function langgan(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

/**
 * Mendaftarkan service worker (hanya di build produksi, supaya HMR dev tidak tertahan cache) dan menampilkan
 * pemberitahuan kecil saat perangkat luring. Halaman yang pernah dibuka, checklist, dan draf tetap bisa dipakai.
 */
export function StatusLuring() {
  const luring = useSyncExternalStore(
    langgan,
    () => !navigator.onLine,
    () => false,
  );
  const [tutup, setTutup] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      /* tanpa service worker situs tetap berjalan seperti biasa */
    });
  }, []);

  // Pemberitahuan muncul lagi pada putus berikutnya: "tutup" dilepas begitu kembali daring.
  if (!luring && tutup) setTutup(false);

  if (!luring || tutup) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-4 z-[150] mx-auto flex max-w-[480px] items-start gap-3 rounded-card border border-line bg-panel p-4 text-[14px] shadow-card"
      data-no-print
    >
      <p className="flex-1">
        <span className="block font-medium">Kamu sedang luring</span>
        <span className="text-muted">Halaman yang pernah dibuka, checklist, dan draf surat tetap bisa dipakai. Peta dan data server menunggu sinyal.</span>
      </p>
      <button type="button" onClick={() => setTutup(true)} className="-m-1 h-11 shrink-0 rounded-full px-3 text-muted hover:text-text">
        Tutup
      </button>
    </div>
  );
}
