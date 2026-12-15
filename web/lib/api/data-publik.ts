/*
 * Klien endpoint baca-saja v1.2.0 (plan/api/openapi.yaml): cuaca BMKG, libur nasional, statistik, hak warga,
 * kecamatan, dan detail kantor. Permintaan hanya memuat slug kantor, kota, jenis kantor, tahun, atau nama
 * kecamatan yang diketik warga; tidak pernah nama, NIK, alamat rumah, atau lokasi GPS (AGENTS.md aturan 1).
 *
 * Tanpa server (NEXT_PUBLIC_API_BASE_URL kosong) semua fungsi mengembalikan null: fitur yang bergantung pada data
 * ini disembunyikan dengan halus (PRD N8). Galat jaringan atau respons di luar kontrak juga menjadi null.
 */
import type { z } from "zod";
import type { OfficeKind } from "@/lib/rules";
import { API_BASE, memakaiMock } from "./laporan";
import {
  RespCuacaSkema,
  RespHakWargaSkema,
  RespKantorSatuSkema,
  RespKecamatanSkema,
  RespLiburSkema,
  RespStatistikSkema,
  type CuacaKantor,
  type HakWarga,
  type KalenderLibur,
  type Kecamatan,
  type Statistik,
  type StatusBuka,
} from "./skema";

export type { CuacaKantor, HakWarga, KalenderLibur, Kecamatan, Statistik, StatusBuka };

async function ambil<T>(path: string, skema: z.ZodType<{ data: T }>, signal?: AbortSignal): Promise<T | null> {
  if (memakaiMock) return null;
  try {
    const res = await fetch(`${API_BASE}${path}`, { credentials: "omit", cache: "no-store", signal });
    if (!res.ok) return null;
    return skema.parse(await res.json()).data;
  } catch {
    return null;
  }
}

/** Filter kota dan jenis kantor, sama untuk /v1/statistik dan /v1/ekspor. */
export function queryFilter(kota: string | null, jenis: OfficeKind | null): string {
  const q = new URLSearchParams();
  if (kota) q.set("kota", kota);
  if (jenis) q.append("jenis", jenis);
  const s = q.toString();
  return s ? `?${s}` : "";
}

export const ambilCuaca = (kantorId: string, signal?: AbortSignal): Promise<CuacaKantor | null> =>
  ambil(`/v1/cuaca?kantorId=${encodeURIComponent(kantorId)}`, RespCuacaSkema, signal);

export const ambilLibur = (tahun: number, signal?: AbortSignal): Promise<KalenderLibur | null> =>
  ambil(`/v1/libur?tahun=${tahun}`, RespLiburSkema, signal);

export const ambilStatistik = (kota: string | null, jenis: OfficeKind | null, signal?: AbortSignal): Promise<Statistik | null> =>
  ambil(`/v1/statistik${queryFilter(kota, jenis)}`, RespStatistikSkema, signal);

export const ambilHakWarga = (jenis: OfficeKind, signal?: AbortSignal): Promise<HakWarga | null> =>
  ambil(`/v1/hak-warga?jenis=${jenis}`, RespHakWargaSkema, signal).then((d) => d?.find((h) => h.jenis === jenis) ?? null);

/** Seluruh 42 kecamatan sekali muat; penyaringan dilakukan di browser agar instan dan tidak mengirim ketikan warga. */
export const ambilKecamatan = (signal?: AbortSignal): Promise<Kecamatan[] | null> => ambil("/v1/wilayah/kecamatan", RespKecamatanSkema, signal);

export type DetailKantorApi = z.infer<typeof RespKantorSatuSkema>["data"];

export const ambilKantorSatu = (id: string, signal?: AbortSignal): Promise<DetailKantorApi | null> =>
  ambil(`/v1/kantor/${encodeURIComponent(id)}`, RespKantorSatuSkema, signal);

/** Tautan unduh data terbuka; null tanpa server. */
export function tautanEkspor(format: "csv" | "json", kota: string | null, jenis: OfficeKind | null): string | null {
  if (memakaiMock) return null;
  const q = queryFilter(kota, jenis);
  return `${API_BASE}/v1/ekspor${q ? `${q}&` : "?"}format=${format}`;
}

/** Tahun yang dilayani /v1/libur. */
export const TAHUN_LIBUR = [2026, 2027] as const;
