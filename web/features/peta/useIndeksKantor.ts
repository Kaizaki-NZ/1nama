"use client";

import { useEffect, useState } from "react";
import { ambilInfoKantor, type PetaIndeks, type PetaStatusBuka } from "@/lib/api/kantor";

export type MuatIndeks = { status: "memuat" } | { status: "siap"; indeks: PetaIndeks; statusBuka: PetaStatusBuka } | { status: "galat" };

/**
 * Indeks dan status buka semua kantor dari GET /v1/kantor (atau mock bila tanpa server).
 * `versi` dinaikkan pemanggil setelah laporan terkirim agar indeks dimuat ulang.
 * Hanya berjalan setelah hidrasi (`aktif`), karena mock membaca localStorage.
 */
export function useIndeksKantor(aktif: boolean, versi = 0): MuatIndeks {
  const [hasil, setHasil] = useState<MuatIndeks>({ status: "memuat" });

  useEffect(() => {
    if (!aktif) return;
    const ctrl = new AbortController();
    ambilInfoKantor(ctrl.signal).then(
      ({ indeks, statusBuka }) => setHasil({ status: "siap", indeks, statusBuka }),
      () => {
        if (!ctrl.signal.aborted) setHasil({ status: "galat" });
      },
    );
    return () => ctrl.abort();
  }, [aktif, versi]);

  return hasil;
}
