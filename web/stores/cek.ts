"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { SKENARIO, type SkenarioId } from "@/lib/data/skenario";
import type { KotaId } from "@/lib/data/kantor";
import type { DiagnoseOptions, DocId, Names } from "@/lib/rules";

/*
 * State alur /cek. Disimpan di sessionStorage (satunama:v1:cek) agar hilang saat tab ditutup.
 * Tidak pernah dikirim ke jaringan dan tidak pernah masuk URL (aturan privasi AGENTS.md #1).
 */
export interface CekState {
  names: Names;
  kota: KotaId;
  keperluan: string | null;
  tenggat: string | null; // ISO yyyy-mm-dd
  setuju: boolean;
  pakaiBpjs: boolean;
  pilihan: DiagnoseOptions;
  /** Bagian wizard /cek yang sedang dibuka (plan/10 §5). Tidak pernah masuk URL. */
  bagian: 1 | 2 | 3;
  setName: (id: DocId, v: string) => void;
  set: (patch: Partial<Omit<CekState, "set" | "setName" | "muatContoh" | "hapus">>) => void;
  muatContoh: (id: SkenarioId) => void;
  hapus: () => void;
}

const awal = {
  names: { akta: "", kk: "", ktp: "", ijazah: "", bpjs: "" } as Names,
  kota: "jakarta-timur" as KotaId,
  keperluan: null,
  tenggat: null,
  setuju: false,
  pakaiBpjs: false,
  pilihan: {} as DiagnoseOptions,
  bagian: 1 as 1 | 2 | 3,
};

function isoTambahHari(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

export const useCek = create<CekState>()(
  persist(
    (set) => ({
      ...awal,
      setName: (id, v) => set((s) => ({ names: { ...s.names, [id]: v }, pilihan: {} })),
      set: (patch) => set(patch),
      muatContoh: (id) => {
        const sk = SKENARIO[id];
        set({
          names: { ...sk.names },
          kota: "jakarta-timur",
          keperluan: sk.keperluan,
          tenggat: sk.tenggatHari ? isoTambahHari(sk.tenggatHari) : null,
          setuju: true,
          pakaiBpjs: !!sk.names.bpjs,
          pilihan: {},
          // Contoh sudah lengkap: langsung ke bagian terakhir agar demo tetap satu klik.
          bagian: 3,
        });
      },
      hapus: () => set({ ...awal }),
    }),
    {
      name: "satunama:v1:cek",
      storage: createJSONStorage(() => sessionStorage),
      skipHydration: true,
      partialize: ({ names, kota, keperluan, tenggat, setuju, pakaiBpjs, pilihan, bagian }) => ({
        bagian,
        names,
        kota,
        keperluan,
        tenggat,
        setuju,
        pakaiBpjs,
        pilihan,
      }),
    },
  ),
);

// Muat state sesi sekali, segera setelah modul dievaluasi di browser (sebelum render klien pertama).
if (typeof window !== "undefined") void useCek.persist.rehydrate();
