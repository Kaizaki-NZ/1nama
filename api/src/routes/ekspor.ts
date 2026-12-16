import { and, asc, eq, inArray, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import type { AppConfig } from "../config.js";
import type { AppDb } from "../db/client.js";
import { kantor, laporan } from "../db/schema.js";
import { galatJson, JenisKantorSchema, SlugSchema, type JenisKantor, type StatusIndeks } from "../domain/contract.js";
import { hitungIndeks, type LaporanRingkas } from "../domain/indeks.js";

export interface BarisEkspor {
  id: string;
  kota: string;
  jenis: JenisKantor;
  nama: string;
  tarifGratis: boolean;
  tarifLabel: string;
  slaMin: number | null;
  slaMax: number | null;
  jumlahLaporan: number;
  rataHariWarga: number | null;
  persenBebasPungli: number | null;
  statusIndeks: StatusIndeks;
  simulasi: boolean;
  sumber: string;
  dicekPada: string;
  terverifikasi: boolean;
}

const CSV_HEADERS = [
  "id",
  "kota",
  "jenis",
  "nama",
  "tarif_gratis",
  "tarif_label",
  "sla_min",
  "sla_max",
  "jumlah_laporan",
  "rata_hari_warga",
  "persen_bebas_pungli",
  "status_indeks",
  "simulasi",
  "sumber",
  "dicek_pada",
  "terverifikasi",
] as const;

/** Pengaman sel CSV termasuk pencegahan injeksi rumus spreadsheet (=, +, -, @). */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function renderEksporCsv(rows: readonly BarisEkspor[]): string {
  const lines = [CSV_HEADERS.join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.id,
        r.kota,
        r.jenis,
        r.nama,
        r.tarifGratis,
        r.tarifLabel,
        r.slaMin,
        r.slaMax,
        r.jumlahLaporan,
        r.rataHariWarga,
        r.persenBebasPungli,
        r.statusIndeks,
        r.simulasi,
        r.sumber,
        r.dicekPada,
        r.terverifikasi,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }
  return `${lines.join("\n")}\n`;
}

export function createEksporRoutes(db: AppDb, config: AppConfig, now: () => Date = () => new Date()) {
  const app = new Hono();

  app.get("/", async (c) => {
    const rawQuery = c.req.queries();
    for (const key of Object.keys(rawQuery)) {
      if (key !== "format" && key !== "kota" && key !== "jenis") {
        return galatJson(c, 400, "VALIDASI", `Parameter query tidak dikenal: ${key}.`, key);
      }
    }

    const formatValues = rawQuery.format ?? [];
    if (formatValues.length > 1) {
      return galatJson(c, 400, "VALIDASI", "Parameter format hanya boleh satu nilai.", "format");
    }
    const format = formatValues[0] ?? "json";
    if (format !== "json" && format !== "csv") {
      return galatJson(c, 400, "VALIDASI", "Parameter format harus json atau csv.", "format");
    }

    const kotaValues = rawQuery.kota ?? [];
    if (kotaValues.length > 1) {
      return galatJson(c, 400, "VALIDASI", "Parameter kota hanya boleh satu nilai.", "kota");
    }
    let kotaFilter: string | null = null;
    if (kotaValues[0] !== undefined) {
      const parsed = SlugSchema.safeParse(kotaValues[0]);
      if (!parsed.success) {
        return galatJson(c, 400, "VALIDASI", "Parameter kota tidak valid.", "kota");
      }
      kotaFilter = parsed.data;
    }

    const jenisValues = rawQuery.jenis ?? [];
    const jenisFilter: JenisKantor[] = [];
    for (const rawJenis of jenisValues) {
      const parsed = JenisKantorSchema.safeParse(rawJenis);
      if (!parsed.success) {
        return galatJson(c, 400, "VALIDASI", `Nilai jenis kantor tidak valid: ${rawJenis}.`, "jenis");
      }
      jenisFilter.push(parsed.data);
    }

    const conditions: SQL[] = [];
    if (kotaFilter) conditions.push(eq(kantor.kota, kotaFilter));
    if (jenisFilter.length > 0) conditions.push(inArray(kantor.jenis, jenisFilter));

    const officeRows = await db
      .select()
      .from(kantor)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(asc(kantor.id));

    const officeIds = officeRows.map((o) => o.id);
    const reportRows =
      officeIds.length > 0
        ? await db
            .select({
              kantorId: laporan.kantorId,
              kategori: laporan.kategori,
              lamaHari: laporan.lamaHari,
              simulasi: laporan.simulasi,
            })
            .from(laporan)
            .where(and(inArray(laporan.kantorId, officeIds), eq(laporan.status, "tayang")))
        : [];

    const reportsByOffice = new Map<string, LaporanRingkas[]>();
    for (const r of reportRows) {
      const bucket = reportsByOffice.get(r.kantorId);
      const item: LaporanRingkas = {
        kategori: r.kategori,
        lamaHari: r.lamaHari,
        simulasi: r.simulasi,
      };
      if (bucket) bucket.push(item);
      else reportsByOffice.set(r.kantorId, [item]);
    }

    const rows: BarisEkspor[] = officeRows.map((row) => {
      const ix = hitungIndeks(reportsByOffice.get(row.id) ?? [], row.slaMax, config);
      return {
        id: row.id,
        kota: row.kota,
        jenis: row.jenis as JenisKantor,
        nama: row.nama,
        tarifGratis: row.tarifGratis,
        tarifLabel: row.tarifLabel,
        slaMin: row.slaMin,
        slaMax: row.slaMax,
        jumlahLaporan: ix.n,
        rataHariWarga: ix.rataHari,
        persenBebasPungli: ix.persenTidakDiminta,
        statusIndeks: ix.status,
        simulasi: ix.simulasi,
        sumber: row.sumber,
        dicekPada: row.dicekPada,
        terverifikasi: row.terverifikasi,
      };
    });

    if (format === "csv") {
      return c.text(renderEksporCsv(rows), 200, {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="satunama-transparansi-dki.csv"',
      });
    }

    const adaSimulasi = rows.some((r) => r.simulasi);
    return c.json({
      dibuatPada: now().toISOString(),
      lisensi: "CC BY 4.0",
      catatan: adaSimulasi
        ? "Data agregasi anonim indeks transparansi layanan publik DKI Jakarta dari Satu Nama. Sebagian angka masih memuat data simulasi demonstrasi (bukan tuduhan maupun penilaian resmi terhadap instansi mana pun) dan tidak memuat identitas pelapor."
        : "Data agregasi anonim indeks transparansi layanan publik DKI Jakarta dari Satu Nama. Tidak memuat identitas pelapor maupun laporan satuan.",
      data: rows,
    });
  });

  return app;
}
