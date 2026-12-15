"use client";

import { useMemo } from "react";
import { ambilLibur, TAHUN_LIBUR } from "@/lib/api/data-publik";
import { useDataPublik } from "@/lib/api/use-data-publik";

const KOSONG: ReadonlySet<string> = new Set();

/**
 * Tanggal libur nasional dan cuti bersama 2026–2027 (GET /v1/libur) untuk kalkulator tenggat.
 * `aktif` false bila server tidak tersedia: kalkulator tetap jalan dengan Senin–Jumat saja, seperti sebelumnya.
 */
export function useLibur(): { libur: ReadonlySet<string>; aktif: boolean; nama: ReadonlyMap<string, string> } {
  const a = useDataPublik(`libur:${TAHUN_LIBUR[0]}`, () => ambilLibur(TAHUN_LIBUR[0]));
  const b = useDataPublik(`libur:${TAHUN_LIBUR[1]}`, () => ambilLibur(TAHUN_LIBUR[1]));

  return useMemo(() => {
    const hari = [a, b].flatMap((m) => (m.status === "siap" ? m.data.hari : []));
    if (!hari.length) return { libur: KOSONG, aktif: false, nama: new Map() };
    return { libur: new Set(hari.map((h) => h.tanggal)), aktif: true, nama: new Map(hari.map((h) => [h.tanggal, h.nama])) };
  }, [a, b]);
}
