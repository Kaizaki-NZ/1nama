import type { DbConnection } from "./client.js";

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS wilayah (
  id text PRIMARY KEY,
  nama text NOT NULL,
  provinsi text NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL
);

CREATE TABLE IF NOT EXISTS kantor (
  id text PRIMARY KEY,
  kota text NOT NULL REFERENCES wilayah(id) ON DELETE RESTRICT,
  jenis text NOT NULL CHECK (jenis IN ('dukcapil', 'sekolah', 'pn', 'bpjs', 'mpp')),
  nama text NOT NULL,
  alamat text NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  jam_layanan jsonb NOT NULL,
  zona_waktu text NOT NULL DEFAULT 'Asia/Jakarta',
  layanan_daring text,
  tarif_gratis boolean NOT NULL,
  tarif_label text NOT NULL,
  tarif_catatan text,
  sla_min smallint,
  sla_max smallint,
  loket text[] NOT NULL DEFAULT '{}'::text[],
  sumber text NOT NULL,
  dicek_pada text NOT NULL CHECK (dicek_pada ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  terverifikasi boolean NOT NULL DEFAULT false,
  transit jsonb NOT NULL DEFAULT '[]'::jsonb,
  kode_adm4 text
);

ALTER TABLE kantor ADD COLUMN IF NOT EXISTS transit jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE kantor ADD COLUMN IF NOT EXISTS kode_adm4 text;

CREATE TABLE IF NOT EXISTS berkas_butir (
  id text PRIMARY KEY,
  jenis text NOT NULL CHECK (jenis IN ('dukcapil', 'sekolah', 'pn', 'bpjs', 'mpp')),
  jalur text CHECK (jalur IS NULL OR jalur IN ('pembetulan', 'perubahan')),
  kota text,
  label text NOT NULL,
  keterangan text,
  wajib boolean NOT NULL,
  urutan smallint NOT NULL,
  sumber text NOT NULL,
  dicek_pada text NOT NULL CHECK (dicek_pada ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  terverifikasi boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS laporan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kantor_id text NOT NULL REFERENCES kantor(id) ON DELETE CASCADE,
  kategori text NOT NULL CHECK (kategori IN ('pungli', 'lambat', 'baik')),
  layanan text NOT NULL CHECK (layanan IN ('ktp', 'kk', 'akta', 'ijazah', 'bpjs', 'penetapan-nama')),
  bulan text NOT NULL CHECK (bulan ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  lama_hari smallint CHECK (lama_hari IS NULL OR (lama_hari BETWEEN 0 AND 365)),
  kisaran_rp text CHECK (kisaran_rp IS NULL OR kisaran_rp IN ('lt50rb', '50-150rb', '150-500rb', 'gt500rb')),
  simulasi boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'tayang' CHECK (status IN ('tayang', 'ditandai')),
  dibuat_pada timestamptz NOT NULL DEFAULT now(),
  CHECK (kategori = 'pungli' OR (kisaran_rp IS NULL AND lama_hari IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS idx_laporan_kantor_status ON laporan (kantor_id, status);
CREATE INDEX IF NOT EXISTS idx_berkas_jenis_urutan ON berkas_butir (jenis, urutan);

CREATE TABLE IF NOT EXISTS rate_limit (
  kunci text PRIMARY KEY,
  jumlah integer NOT NULL DEFAULT 1,
  kedaluwarsa_pada timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_exp ON rate_limit (kedaluwarsa_pada);
`;

export async function ensureSchema(conn: DbConnection): Promise<void> {
  await conn.executeRaw(SCHEMA_SQL);
}
