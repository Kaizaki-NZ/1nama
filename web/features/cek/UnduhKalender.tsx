"use client";

import { Button } from "@/components/ui/Button";
import type { KotaId } from "@/lib/data/kantor";
import { acaraRute } from "@/lib/progres/acara-rute";
import { buatIcs } from "@/lib/progres/kalender-ics";
import type { Step } from "@/lib/rules";

/** Tombol unduh pengingat .ics. File dibuat di browser; tidak ada yang dikirim ke server. */
export function UnduhKalender({
  steps,
  kota,
  libur,
  tenggat,
  ikonSaja = false,
  className = "",
}: {
  steps: Step[];
  kota: KotaId;
  libur: ReadonlySet<string>;
  tenggat: string | null;
  ikonSaja?: boolean;
  className?: string;
}) {
  if (!steps.length) return null;

  function unduh() {
    const sekarang = new Date();
    const ics = buatIcs(acaraRute(steps, kota, libur, tenggat, sekarang), sekarang);
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "satu-nama-pengingat.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  if (ikonSaja) {
    return (
      <button
        type="button"
        onClick={unduh}
        aria-label="Simpan pengingat ke kalender (.ics)"
        title="Simpan pengingat ke kalender (.ics, dibuat lokal di perangkatmu)"
        className={`grid size-12 shrink-0 place-items-center rounded-full border border-line bg-panel text-text transition-colors hover:border-steel hover:bg-panel-2 ${className}`}
      >
        <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
          <rect x="3" y="4.5" width="14" height="12.5" rx="2" />
          <path d="M3 8.5h14M7 2.5v4M13 2.5v4M10 11v4M8 13l2 2 2-2" />
        </svg>
      </button>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${className}`}>
      <Button variant="secondary" size="sm" onClick={unduh}>
        <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
          <rect x="3" y="4.5" width="14" height="12.5" rx="2" />
          <path d="M3 8.5h14M7 2.5v4M13 2.5v4M10 11v4M8 13l2 2 2-2" />
        </svg>
        Tambah pengingat ke kalender
      </Button>
      <p className="text-[13px] text-muted">File .ics dibuat di perangkatmu, tanpa nama atau NIK.</p>
    </div>
  );
}
