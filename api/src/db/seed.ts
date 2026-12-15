import { eq, sql } from "drizzle-orm";
import { loadConfig } from "../config.js";
import { createDbConnection, type AppDb } from "./client.js";
import { ensureSchema } from "./migrate.js";
import { berkasButir, kantor, laporan, rateLimit, wilayah } from "./schema.js";
import { SEED_BERKAS, SEED_KANTOR, SEED_LAPORAN_SIMULASI, SEED_WILAYAH } from "./seed-data.js";

export interface SeedOptions {
  reset?: boolean;
}

export async function runSeed(db: AppDb, options: SeedOptions = {}): Promise<void> {
  for (const w of SEED_WILAYAH) {
    await db
      .insert(wilayah)
      .values(w)
      .onConflictDoUpdate({
        target: wilayah.id,
        set: {
          nama: w.nama,
          provinsi: w.provinsi,
          lat: w.lat,
          lng: w.lng,
        },
      });
  }

  for (const k of SEED_KANTOR) {
    await db
      .insert(kantor)
      .values(k)
      .onConflictDoUpdate({
        target: kantor.id,
        set: {
          kota: k.kota,
          jenis: k.jenis,
          nama: k.nama,
          alamat: k.alamat,
          lat: k.lat,
          lng: k.lng,
          jamLayanan: k.jamLayanan,
          zonaWaktu: k.zonaWaktu,
          layananDaring: k.layananDaring,
          tarifGratis: k.tarifGratis,
          tarifLabel: k.tarifLabel,
          tarifCatatan: k.tarifCatatan,
          slaMin: k.slaMin,
          slaMax: k.slaMax,
          loket: k.loket,
          sumber: k.sumber,
          dicekPada: k.dicekPada,
          terverifikasi: k.terverifikasi,
          transit: k.transit,
          kodeAdm4: k.kodeAdm4,
        },
      });
  }

  for (const b of SEED_BERKAS) {
    await db
      .insert(berkasButir)
      .values(b)
      .onConflictDoUpdate({
        target: berkasButir.id,
        set: {
          jenis: b.jenis,
          jalur: b.jalur,
          kota: b.kota,
          label: b.label,
          keterangan: b.keterangan,
          wajib: b.wajib,
          urutan: b.urutan,
          sumber: b.sumber,
          dicekPada: b.dicekPada,
          terverifikasi: b.terverifikasi,
        },
      });
  }

  if (options.reset) {
    await db.delete(laporan);
    await db.delete(rateLimit);
  } else {
    // Hapus baris simulasi saja agar laporan masuk (simulasi=false) tetap utuh.
    await db.delete(laporan).where(eq(laporan.simulasi, true));
  }

  if (SEED_LAPORAN_SIMULASI.length > 0) {
    await db.insert(laporan).values(
      SEED_LAPORAN_SIMULASI.map((row) => ({
        kantorId: row.kantorId,
        kategori: row.kategori,
        layanan: row.layanan,
        bulan: row.bulan,
        lamaHari: row.lamaHari,
        kisaranRp: row.kisaranRp,
        simulasi: true,
        status: "tayang",
      })),
    );
  }

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(laporan);
  if (process.env.NODE_ENV !== "test") {
    console.log(
      `Seed selesai: ${SEED_WILAYAH.length} wilayah, ${SEED_KANTOR.length} kantor, ${SEED_BERKAS.length} butir berkas, ${countRow?.count ?? 0} baris laporan.`,
    );
  }
}

async function main() {
  const isReset = process.argv.includes("--reset");
  const config = loadConfig();
  const conn = await createDbConnection(config.databaseUrl);
  try {
    await ensureSchema(conn);
    await runSeed(conn.db, { reset: isReset });
  } finally {
    await conn.close();
  }
}

const isEntrypoint = process.argv[1]?.endsWith("seed.ts") || process.argv[1]?.endsWith("seed.js");
if (isEntrypoint) {
  main().catch((err) => {
    console.error("Gagal menjalankan seed:", err);
    process.exit(1);
  });
}
