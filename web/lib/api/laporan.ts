/*
 * Klien POST /v1/laporan (plan/api/openapi.yaml).
 * Bila NEXT_PUBLIC_API_BASE_URL kosong, laporan dikirim ke mock di browser yang meniru kontrak
 * (indeks, validasi, batas harian) dengan data simulasi. Isi laporan anonim: tanpa nama, tanpa teks bebas.
 */
import { INDEKS_SIMULASI, kantorById } from "@/lib/data/kantor";
import { hitungIndeks, kolomTidakSah, tambahLaporan, tanggalLokal, type Agregat, type Indeks, type LaporanBaru } from "@/lib/lapor/model";
import { hapusCacheDataPublik } from "./cache-publik";

export type KodeGalat = "VALIDASI" | "TURNSTILE_GAGAL" | "TIDAK_DITEMUKAN" | "BATAS_HARIAN" | "TERLALU_SERING" | "GALAT_SERVER";

export type HasilLaporan =
  | { ok: true; indeksSebelum: Indeks; indeks: Indeks }
  | { ok: false; kode: KodeGalat; kolom?: string | null };

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ?? "";

export const API_BASE = BASE;
export const memakaiMock = !BASE;

export async function postLaporan(body: LaporanBaru): Promise<HasilLaporan> {
  if (memakaiMock) return mockPost(body);
  try {
    const res = await fetch(`${BASE}/v1/laporan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      credentials: "omit",
      cache: "no-store",
    });
    const json = await res.json().catch(() => null);
    if (res.status === 201 && json?.data) {
      hapusCacheDataPublik("statistik:");
      hapusCacheDataPublik("kantor:");
      return { ok: true, indeksSebelum: json.data.indeksSebelum, indeks: json.data.indeks };
    }
    const kode = json?.galat?.kode as KodeGalat | undefined;
    return { ok: false, kode: kode ?? "GALAT_SERVER", kolom: json?.galat?.kolom ?? null };
  } catch {
    return { ok: false, kode: "GALAT_SERVER" };
  }
}

/* ---------- Mock di browser ---------- */

const KUNCI_MOCK = "satunama:v1:mock-laporan";
const KUNCI_MOCK_HARIAN = "satunama:v1:mock-laporan-harian";

function agregatAwal(kantorId: string): Agregat {
  const s = INDEKS_SIMULASI[kantorId];
  if (!s) return { n: 0, pungli: 0, nHari: 0, totalHari: 0, simulasi: true };
  return {
    n: s.laporan,
    pungli: Math.round((s.laporan * (100 - s.tanpaBayarPersen)) / 100),
    nHari: s.laporan,
    totalHari: s.rataHari * s.laporan,
    simulasi: true,
  };
}

function baca<T>(kunci: string, awal: T): T {
  try {
    return JSON.parse(localStorage.getItem(kunci) ?? "null") ?? awal;
  } catch {
    return awal;
  }
}

function tulis(kunci: string, nilai: unknown) {
  try {
    localStorage.setItem(kunci, JSON.stringify(nilai));
  } catch {
    /* penyimpanan penuh atau diblokir: mock tetap menjawab tanpa menyimpan */
  }
}

/**
 * Indeks satu kantor dari data mock (seed simulasi + laporan yang dikirim di perangkat ini).
 * Dipakai lib/api/kantor.ts bila tidak ada server. Hanya dipanggil di klien.
 */
export function indeksKantor(kantorId: string): Indeks {
  const k = kantorById(kantorId);
  const agregat = baca<Record<string, Agregat>>(KUNCI_MOCK, {})[kantorId] ?? agregatAwal(kantorId);
  return hitungIndeks(agregat, !k || k.jenis === "pn" ? null : k.slaHari[1]);
}

async function mockPost(body: LaporanBaru): Promise<HasilLaporan> {
  await new Promise((r) => setTimeout(r, 700));
  const k = kantorById(body.kantorId);
  if (!k) return { ok: false, kode: "TIDAK_DITEMUKAN" };
  const kolom = kolomTidakSah(body, k.jenis);
  if (kolom) return { ok: false, kode: "VALIDASI", kolom };
  if (!body.turnstileToken) return { ok: false, kode: "TURNSTILE_GAGAL" };

  const hari = tanggalLokal(new Date());
  const harian = baca<Record<string, string>>(KUNCI_MOCK_HARIAN, {});
  if (harian[body.kantorId] === hari) return { ok: false, kode: "BATAS_HARIAN" };

  const semua = baca<Record<string, Agregat>>(KUNCI_MOCK, {});
  const sebelum = semua[body.kantorId] ?? agregatAwal(body.kantorId);
  const sesudah = tambahLaporan(sebelum, body);
  tulis(KUNCI_MOCK, { ...semua, [body.kantorId]: sesudah });
  tulis(KUNCI_MOCK_HARIAN, { ...harian, [body.kantorId]: hari });
  hapusCacheDataPublik("statistik:");
  hapusCacheDataPublik("kantor:");

  const sla = k.jenis === "pn" ? null : k.slaHari[1];
  return { ok: true, indeksSebelum: hitungIndeks(sebelum, sla), indeks: hitungIndeks(sesudah, sla) };
}
