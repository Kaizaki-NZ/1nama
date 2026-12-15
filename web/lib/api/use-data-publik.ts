"use client";

import { useEffect, useState } from "react";
import { memakaiMock } from "./laporan";

export type MuatData<T> = { status: "memuat" } | { status: "siap"; data: T } | { status: "kosong" };

// Satu permintaan per kunci per kunjungan; kartu yang memakai data yang sama berbagi hasilnya.
// Hasil null (server mati, respons di luar kontrak) tidak disimpan, supaya kunjungan berikutnya mencoba lagi.
const cache = new Map<string, Promise<unknown>>();

/**
 * Data baca-saja dari lib/api/data-publik.ts. `kunci` null berarti belum perlu dimuat.
 * Tanpa server langsung "kosong", jadi komponen bisa menyembunyikan dirinya tanpa kedip "memuat".
 */
export function useDataPublik<T>(kunci: string | null, ambil: () => Promise<T | null>): MuatData<T> {
  const [hasil, setHasil] = useState<{ kunci: string; muat: MuatData<T> } | null>(null);

  useEffect(() => {
    if (!kunci || memakaiMock) return;
    let janji = cache.get(kunci) as Promise<T | null> | undefined;
    if (!janji) {
      janji = ambil();
      cache.set(kunci, janji);
    }
    let hidup = true;
    janji.then((data) => {
      if (data === null) cache.delete(kunci);
      if (hidup) setHasil({ kunci, muat: data === null ? { status: "kosong" } : { status: "siap", data } });
    });
    return () => {
      hidup = false;
    };
    // `ambil` sengaja tidak ikut: kunci sudah mewakili isi permintaan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunci]);

  if (memakaiMock || !kunci) return { status: "kosong" };
  if (hasil?.kunci === kunci) return hasil.muat;
  return { status: "memuat" };
}
