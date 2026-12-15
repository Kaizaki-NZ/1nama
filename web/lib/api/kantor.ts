/*
 * Klien GET /v1/kantor (plan/api/openapi.yaml), hanya kolom `indeks` per kantor.
 * Nama, alamat, tarif, dan koordinat tetap dari data kurasi di lib/data/kantor.ts.
 * Bila NEXT_PUBLIC_API_BASE_URL kosong, indeks diambil dari mock di browser (lib/api/laporan.ts).
 */
import { semuaKantor } from "@/lib/data/kantor";
import type { Indeks } from "@/lib/lapor/model";
import { API_BASE, indeksKantor, memakaiMock } from "./laporan";
import { DaftarKantorIndeksSkema, type StatusBuka } from "./skema";

export type PetaIndeks = Record<string, Indeks>;
/** Status buka per kantor (v1.2.0). Kosong tanpa server: mock tidak menghitung jam buka. */
export type PetaStatusBuka = Record<string, StatusBuka>;

export const INDEKS_KOSONG: Indeks = { n: 0, rataHari: null, persenTidakDiminta: null, status: "kurang-data", simulasi: true };

/** Indeks dan status buka semua kantor, dikunci ID kantor. Melempar galat bila server tidak menjawab dengan benar. */
export async function ambilInfoKantor(signal?: AbortSignal): Promise<{ indeks: PetaIndeks; statusBuka: PetaStatusBuka }> {
  if (memakaiMock) {
    return {
      indeks: Object.fromEntries(semuaKantor().flatMap(({ kantor }) => kantor.map((k) => [k.id, indeksKantor(k.id)]))),
      statusBuka: {},
    };
  }
  const res = await fetch(`${API_BASE}/v1/kantor`, { credentials: "omit", cache: "no-store", signal });
  if (!res.ok) throw new Error(`GET /v1/kantor ${res.status}`);
  const { data } = DaftarKantorIndeksSkema.parse(await res.json());
  return {
    indeks: Object.fromEntries(data.map((k) => [k.id, k.indeks])),
    statusBuka: Object.fromEntries(data.flatMap((k) => (k.statusBuka ? [[k.id, k.statusBuka]] : []))),
  };
}

/** Indeks semua kantor, dikunci ID kantor. Melempar galat bila server tidak menjawab dengan benar. */
export async function ambilIndeksKantor(signal?: AbortSignal): Promise<PetaIndeks> {
  return (await ambilInfoKantor(signal)).indeks;
}
