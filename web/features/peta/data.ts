import { INDEKS_KOSONG, type PetaIndeks, type PetaStatusBuka } from "@/lib/api/kantor";
import type { StatusBuka } from "@/lib/api/skema";
import { KOTA, semuaKantor, type Kantor, type KotaId } from "@/lib/data/kantor";
import type { Indeks, StatusIndeks } from "@/lib/lapor/model";
import type { OfficeKind } from "@/lib/rules";

/*
 * Data untuk Peta Transparansi: data kurasi kantor digabung dengan `indeks` dari GET /v1/kantor
 * (atau mock di browser bila tanpa server, lib/api/kantor.ts).
 */

export interface KantorPeta extends Kantor {
  kota: KotaId;
  indeks: Indeks;
  /** Status buka saat ini dari GET /v1/kantor (v1.2.0); tidak ada tanpa server. */
  statusBuka?: StatusBuka;
}

export type FilterJenis = "semua" | OfficeKind;

export const FILTER_JENIS: { id: FilterJenis; label: string }[] = [
  { id: "semua", label: "Semua" },
  { id: "dukcapil", label: "Dukcapil" },
  { id: "mpp", label: "MPP" },
  { id: "sekolah", label: "Pendidikan" },
  { id: "pn", label: "PN" },
  { id: "bpjs", label: "BPJS" },
];

export const JENIS_SINGKAT: Record<OfficeKind, string> = { dukcapil: "Dukcapil", mpp: "MPP", sekolah: "Pendidikan", pn: "PN", bpjs: "BPJS" };

export const LAYANAN_KANTOR: Record<OfficeKind, string> = {
  dukcapil: "KTP-el · KK · Akta Kelahiran",
  mpp: "Loket Dukcapil · BPJS Kesehatan",
  sekolah: "Surat keterangan kesalahan tulis ijazah",
  pn: "Penetapan ganti nama",
  bpjs: "Perubahan data peserta",
};

export const STATUS_LABEL: Record<StatusIndeks, string> = {
  sesuai: "Sesuai janji",
  perhatian: "Perlu perhatian",
  "kurang-data": "Belum cukup laporan",
};

/** Kota diambil dari awalan ID kontrak (<kota>-<jenis>), jadi MPP DKI tercatat di Jakarta Selatan. */
export function kotaDari(id: string): KotaId {
  return KOTA.find((k) => id.startsWith(`${k.id}-`))?.id ?? "jakarta-selatan";
}

export function labelKota(id: KotaId): string {
  return KOTA.find((k) => k.id === id)?.label ?? id;
}

/** Kantor tanpa indeks di server tampil sebagai "Belum cukup laporan". */
export function gabungKantorPeta(indeks: PetaIndeks, statusBuka: PetaStatusBuka = {}): KantorPeta[] {
  return semuaKantor().flatMap(({ kantor }) =>
    kantor.map((k) => ({ ...k, kota: kotaDari(k.id), indeks: indeks[k.id] ?? INDEKS_KOSONG, statusBuka: statusBuka[k.id] })),
  );
}

const PERINGKAT: Record<StatusIndeks, number> = { sesuai: 0, perhatian: 1, "kurang-data": 2 };

/** "Urutkan: indeks terbaik": status, lalu persen tidak diminta bayar, lalu jumlah laporan. */
export function urutkanTerbaik(a: KantorPeta, b: KantorPeta): number {
  return (
    PERINGKAT[a.indeks.status] - PERINGKAT[b.indeks.status] ||
    (b.indeks.persenTidakDiminta ?? -1) - (a.indeks.persenTidakDiminta ?? -1) ||
    b.indeks.n - a.indeks.n
  );
}
