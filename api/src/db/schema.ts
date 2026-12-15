import { sql } from "drizzle-orm";
import { boolean, doublePrecision, integer, jsonb, pgTable, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";

export interface JamLayananRow {
  hari: number[];
  buka: string;
  tutup: string;
}

export type ModaTransit = "transjakarta" | "krl" | "mrt" | "lrt";

export interface TitikTransitRow {
  nama: string;
  moda: ModaTransit;
  rute: string[];
  lokasi: { lat: number; lng: number };
  jarakM: number;
}

export const wilayah = pgTable("wilayah", {
  id: text("id").primaryKey(),
  nama: text("nama").notNull(),
  provinsi: text("provinsi").notNull(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
});

export const kantor = pgTable("kantor", {
  id: text("id").primaryKey(),
  kota: text("kota")
    .notNull()
    .references(() => wilayah.id, { onDelete: "restrict" }),
  jenis: text("jenis").notNull(),
  nama: text("nama").notNull(),
  alamat: text("alamat").notNull(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  jamLayanan: jsonb("jam_layanan").$type<JamLayananRow[]>().notNull(),
  zonaWaktu: text("zona_waktu").notNull().default("Asia/Jakarta"),
  layananDaring: text("layanan_daring"),
  tarifGratis: boolean("tarif_gratis").notNull(),
  tarifLabel: text("tarif_label").notNull(),
  tarifCatatan: text("tarif_catatan"),
  slaMin: smallint("sla_min"),
  slaMax: smallint("sla_max"),
  loket: text("loket")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  sumber: text("sumber").notNull(),
  dicekPada: text("dicek_pada").notNull(),
  terverifikasi: boolean("terverifikasi").notNull().default(false),
  transit: jsonb("transit").$type<TitikTransitRow[]>().notNull().default(sql`'[]'::jsonb`),
  kodeAdm4: text("kode_adm4"),
});

export const berkasButir = pgTable("berkas_butir", {
  id: text("id").primaryKey(),
  jenis: text("jenis").notNull(),
  jalur: text("jalur"),
  kota: text("kota"),
  label: text("label").notNull(),
  keterangan: text("keterangan"),
  wajib: boolean("wajib").notNull(),
  urutan: smallint("urutan").notNull(),
  sumber: text("sumber").notNull(),
  dicekPada: text("dicek_pada").notNull(),
  terverifikasi: boolean("terverifikasi").notNull().default(false),
});

/**
 * Data laporan anonim warga. Tidak menyimpan identitas pelapor, IP, atau teks bebas;
 * `id` dan `dibuatPada` hanya dipakai untuk moderasi internal.
 */
export const laporan = pgTable("laporan", {
  id: uuid("id").primaryKey().defaultRandom(),
  kantorId: text("kantor_id")
    .notNull()
    .references(() => kantor.id, { onDelete: "cascade" }),
  kategori: text("kategori").notNull(),
  layanan: text("layanan").notNull(),
  bulan: text("bulan").notNull(),
  lamaHari: smallint("lama_hari"),
  kisaranRp: text("kisaran_rp"),
  simulasi: boolean("simulasi").notNull().default(false),
  status: text("status").notNull().default("tayang"),
  dibuatPada: timestamp("dibuat_pada", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Penyimpanan batas laju terpisah tanpa relasi ke `laporan`.
 * Kunci berupa hash harian (TTL maks 24 jam).
 */
export const rateLimit = pgTable("rate_limit", {
  kunci: text("kunci").primaryKey(),
  jumlah: integer("jumlah").notNull().default(1),
  kedaluwarsaPada: timestamp("kedaluwarsa_pada", { withTimezone: true }).notNull(),
});
