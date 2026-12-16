"use client";

import { useEffect, useState } from "react";
import { cacheDataPublik } from "./cache-publik";
import { memakaiMock } from "./laporan";

export type MuatData<T> = { status: "memuat" } | { status: "siap"; data: T } | { status: "kosong" };

/**
 * Data baca-saja dari lib/api/data-publik.ts. `kunci` null berarti belum perlu dimuat.
 * Tanpa server langsung "kosong", jadi komponen bisa menyembunyikan dirinya tanpa kedip "memuat".
 */
export function useDataPublik<T>(kunci: string | null, ambil: () => Promise<T | null>): MuatData<T> {
  const [hasil, setHasil] = useState<{ kunci: string; muat: MuatData<T> } | null>(null);

  useEffect(() => {
    if (!kunci || memakaiMock) return;
    let janji = cacheDataPublik.get(kunci) as Promise<T | null> | undefined;
    if (!janji) {
      janji = ambil();
      cacheDataPublik.set(kunci, janji);
    }
    let hidup = true;
    janji.then((data) => {
      if (data === null) cacheDataPublik.delete(kunci);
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
