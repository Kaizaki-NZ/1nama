/*
 * Skema Zod untuk respons API, disalin dari plan/api/openapi.yaml (components/schemas).
 * Respons yang tidak cocok dianggap galat; pemanggil lalu memakai data lokal.
 * Ubah file ini bersamaan dengan openapi.yaml dan catat di plan/04-kontrak-api.md §8.
 */
import { z } from "zod";

// CSP melarang eval (next.config.ts). Tanpa ini Zod mencoba new Function("") dan memicu laporan pelanggaran CSP.
z.config({ jitless: true });

// Tautan dari API dirender sebagai href: hanya http(s), supaya javascript: atau data: tidak pernah lolos (ASVS V5.1).
const UrlWeb = z.url({ protocol: /^https?$/ });

export const JenisKantorSkema = z.enum(["dukcapil", "sekolah", "pn", "bpjs", "mpp"]);
export const JalurSkema = z.enum(["pembetulan", "perubahan"]);
const SlugSkema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80);

export const MetaSkema = z.object({
  dataDicekPada: z.iso.date(),
  indeksMinLaporan: z.int().min(1),
  indeksAmbangBebasPungli: z.int().min(0).max(100),
  simulasi: z.boolean(),
});
export type Meta = z.infer<typeof MetaSkema>;

export const IndeksSkema = z.object({
  n: z.int().min(0),
  rataHari: z.number().min(0).nullable(),
  persenTidakDiminta: z.int().min(0).max(100).nullable(),
  status: z.enum(["sesuai", "perhatian", "kurang-data"]),
  simulasi: z.boolean(),
});

/** Status buka saat ini, dihitung server dalam WIB dan kalender libur nasional (v1.2.0, opsional). */
export const StatusBukaSkema = z.object({
  buka: z.boolean(),
  label: z.string().min(1),
  alasanLibur: z.string().nullable(),
  tutupPada: z.string().nullable(),
  bukaBerikutnya: z.string().nullable(),
});
export type StatusBuka = z.infer<typeof StatusBukaSkema>;

/** GET /v1/kantor: frontend memakai id, indeks, dan statusBuka; kolom lain diabaikan (data kurasi tetap dari lib/data). */
export const DaftarKantorIndeksSkema = z.object({
  data: z.array(z.object({ id: SlugSkema, indeks: IndeksSkema, statusBuka: StatusBukaSkema.optional() })),
});

/** GET /v1/kantor/{id}: halaman detail memakai indeks, status buka, dan kode kelurahan. */
export const RespKantorSatuSkema = z.object({
  data: z.object({ id: SlugSkema, indeks: IndeksSkema, statusBuka: StatusBukaSkema.optional(), kodeAdm4: z.string().nullable().optional() }),
});

export const KecamatanSkema = z.object({
  id: SlugSkema,
  nama: z.string().min(1),
  kota: SlugSkema,
  namaKota: z.string().min(1),
  kodeAdm3: z.string(),
  kantorIds: z.array(SlugSkema),
});
export type Kecamatan = z.infer<typeof KecamatanSkema>;
export const RespKecamatanSkema = z.object({ data: z.array(KecamatanSkema) });

const SlotCuacaSkema = z.object({
  waktuLokal: z.string(),
  suhuC: z.number(),
  kelembapanPersen: z.int().min(0).max(100),
  kodeCuaca: z.int(),
  kondisi: z.string(),
  curahHujanMm: z.number().min(0),
  kecepatanAnginKmh: z.number().min(0),
  ikonUrl: z.string().nullable(),
});
export type SlotCuaca = z.infer<typeof SlotCuacaSkema>;

export const CuacaKantorSkema = z.object({
  tersedia: z.boolean(),
  kantorId: z.string().nullable(),
  kota: SlugSkema,
  kodeAdm4: z.string(),
  lokasi: z.object({ kelurahan: z.string(), kecamatan: z.string(), kota: z.string() }).nullable(),
  saatIni: SlotCuacaSkema.nullable(),
  prakiraanHariIni: z.array(SlotCuacaSkema),
  peringatanBerkas: z.object({ bawaMapAntiAir: z.boolean(), tingkat: z.enum(["aman", "waspada", "tinggi"]), pesan: z.string() }).nullable(),
  sumber: z.string().min(1),
  sumberUrl: UrlWeb,
  diperbaruiPada: z.iso.datetime(),
});
export type CuacaKantor = z.infer<typeof CuacaKantorSkema>;
export const RespCuacaSkema = z.object({ data: CuacaKantorSkema });

export const KalenderLiburSkema = z.object({
  tahun: z.int(),
  sumber: UrlWeb,
  dicekPada: z.iso.date(),
  catatan: z.string(),
  hari: z.array(z.object({ tanggal: z.iso.date(), nama: z.string(), jenis: z.enum(["libur-nasional", "cuti-bersama"]) })),
});
export type KalenderLibur = z.infer<typeof KalenderLiburSkema>;
export const RespLiburSkema = z.object({ data: KalenderLiburSkema });

const PersenSkema = z.int().min(0).max(100);

export const StatistikSkema = z.object({
  ringkasan: z.object({
    totalKantor: z.int().min(0),
    totalLaporan: z.int().min(0),
    kantorCukupData: z.int().min(0),
    kantorSesuai: z.int().min(0),
    kantorPerhatian: z.int().min(0),
    kantorKurangData: z.int().min(0),
    rataPersenBebasPungli: PersenSkema.nullable(),
    rataLamaHari: z.number().min(0).nullable(),
    simulasi: z.boolean(),
  }),
  perKota: z.array(
    z.object({
      kota: SlugSkema,
      nama: z.string(),
      totalKantor: z.int().min(0),
      totalLaporan: z.int().min(0),
      kantorSesuai: z.int().min(0),
      kantorPerhatian: z.int().min(0),
      rataPersenBebasPungli: PersenSkema.nullable(),
      rataLamaHari: z.number().min(0).nullable(),
    }),
  ),
  perJenis: z.array(
    z.object({
      jenis: JenisKantorSkema,
      totalKantor: z.int().min(0),
      totalLaporan: z.int().min(0),
      rataHariWarga: z.number().min(0).nullable(),
      rataSlaResmiMax: z.number().min(0).nullable(),
      persenBebasPungli: PersenSkema.nullable(),
    }),
  ),
  sebaranPungli: z.object({ lt50rb: z.int().min(0), "50-150rb": z.int().min(0), "150-500rb": z.int().min(0), gt500rb: z.int().min(0) }),
  trenBulanan: z.array(
    z.object({
      bulan: z.string().regex(/^[0-9]{4}-(0[1-9]|1[0-2])$/),
      totalLaporan: z.int().min(0),
      laporanPungli: z.int().min(0),
      persenBebasPungli: PersenSkema,
      rataLamaHari: z.number().min(0).nullable(),
    }),
  ),
});
export type Statistik = z.infer<typeof StatistikSkema>;
export const RespStatistikSkema = z.object({ data: StatistikSkema });

export const HakWargaSkema = z.object({
  jenis: JenisKantorSkema,
  judul: z.string().min(1),
  tarifResmi: z.string().min(1),
  dasarHukum: z.string().min(1),
  ringkasanHak: z.string().min(1),
  panduanLoket: z.array(z.object({ situasi: z.string(), langkah: z.string() })),
  kanalPengaduan: z.array(z.object({ nama: z.string(), url: UrlWeb, keterangan: z.string() })),
  sumber: UrlWeb,
  dicekPada: z.iso.date(),
  terverifikasi: z.boolean(),
});
export type HakWarga = z.infer<typeof HakWargaSkema>;
export const RespHakWargaSkema = z.object({ data: z.array(HakWargaSkema) });

export const ButirBerkasSkema = z.object({
  id: SlugSkema,
  label: z.string().min(1),
  keterangan: z.string().nullable(),
  wajib: z.boolean(),
});
export type ButirBerkas = z.infer<typeof ButirBerkasSkema>;

export const BerkasSkema = z.object({
  jenis: JenisKantorSkema,
  jalur: JalurSkema.nullable(),
  butir: z.array(ButirBerkasSkema),
  sumber: z.string().min(1),
  dicekPada: z.iso.date(),
  terverifikasi: z.boolean(),
});
export type Berkas = z.infer<typeof BerkasSkema>;

export const RespBerkasSkema = z.object({ data: BerkasSkema });
