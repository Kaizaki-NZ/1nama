import { and, asc, eq, inArray, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import type { AppConfig } from "../config.js";
import type { AppDb } from "../db/client.js";
import { kantor, laporan } from "../db/schema.js";
import { galatJson, JenisKantorSchema, SlugSchema, type JenisKantor } from "../domain/contract.js";
import { hitungIndeks, type LaporanRingkas } from "../domain/indeks.js";
import { hitungStatusBuka } from "../domain/libur.js";

type KantorRow = typeof kantor.$inferSelect;

export function formatKantor(
  row: KantorRow,
  reportRows: readonly LaporanRingkas[],
  config: Pick<AppConfig, "indeksMinLaporan" | "indeksAmbangBebasPungli">,
  now: Date = new Date(),
) {
  return {
    id: row.id,
    kota: row.kota,
    jenis: row.jenis as JenisKantor,
    nama: row.nama,
    alamat: row.alamat,
    lokasi: {
      lat: row.lat,
      lng: row.lng,
    },
    jamLayanan: row.jamLayanan,
    zonaWaktu: row.zonaWaktu,
    layananDaring: row.layananDaring,
    tarif: {
      gratis: row.tarifGratis,
      label: row.tarifLabel,
      catatan: row.tarifCatatan,
    },
    sla:
      row.slaMin !== null && row.slaMax !== null
        ? {
            min: row.slaMin,
            max: row.slaMax,
            satuan: "hari-kerja" as const,
          }
        : null,
    loket: row.loket,
    sumber: row.sumber,
    dicekPada: row.dicekPada,
    terverifikasi: row.terverifikasi,
    indeks: hitungIndeks(reportRows, row.slaMax, config),
    transit: row.transit ?? [],
    kodeAdm4: row.kodeAdm4 ?? null,
    statusBuka: hitungStatusBuka(row.jamLayanan, now),
  };
}

export function createKantorRoutes(db: AppDb, config: AppConfig, now: () => Date = () => new Date()) {
  const app = new Hono();

  app.get("/", async (c) => {
    const rawQuery = c.req.queries();
    for (const key of Object.keys(rawQuery)) {
      if (key !== "kota" && key !== "jenis") {
        return galatJson(c, 400, "VALIDASI", `Parameter query tidak dikenal: ${key}.`, key);
      }
    }

    const kotaValues = rawQuery.kota ?? [];
    if (kotaValues.length > 1) {
      return galatJson(c, 400, "VALIDASI", "Parameter kota hanya boleh satu nilai.", "kota");
    }

    let kotaFilter: string | null = null;
    if (kotaValues[0] !== undefined) {
      const parsedKota = SlugSchema.safeParse(kotaValues[0]);
      if (!parsedKota.success) {
        return galatJson(c, 400, "VALIDASI", "Parameter kota tidak valid.", "kota");
      }
      kotaFilter = parsedKota.data;
    }

    const jenisValues = rawQuery.jenis ?? [];
    const jenisFilter: JenisKantor[] = [];
    for (const rawJenis of jenisValues) {
      const parsedJenis = JenisKantorSchema.safeParse(rawJenis);
      if (!parsedJenis.success) {
        return galatJson(c, 400, "VALIDASI", `Nilai jenis kantor tidak valid: ${rawJenis}.`, "jenis");
      }
      jenisFilter.push(parsedJenis.data);
    }

    const conditions: SQL[] = [];
    if (kotaFilter) {
      conditions.push(eq(kantor.kota, kotaFilter));
    }
    if (jenisFilter.length > 0) {
      conditions.push(inArray(kantor.jenis, jenisFilter));
    }

    const officeRows = await db
      .select()
      .from(kantor)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(asc(kantor.id));

    if (officeRows.length === 0) {
      return c.json({ data: [] });
    }

    const officeIds = officeRows.map((o) => o.id);
    const reportRows = await db
      .select({
        kantorId: laporan.kantorId,
        kategori: laporan.kategori,
        lamaHari: laporan.lamaHari,
        simulasi: laporan.simulasi,
      })
      .from(laporan)
      .where(and(inArray(laporan.kantorId, officeIds), eq(laporan.status, "tayang")));

    const reportsByOffice = new Map<string, LaporanRingkas[]>();
    for (const row of reportRows) {
      const bucket = reportsByOffice.get(row.kantorId);
      const item: LaporanRingkas = {
        kategori: row.kategori,
        lamaHari: row.lamaHari,
        simulasi: row.simulasi,
      };
      if (bucket) {
        bucket.push(item);
      } else {
        reportsByOffice.set(row.kantorId, [item]);
      }
    }

    const currentNow = now();
    return c.json({
      data: officeRows.map((row) => formatKantor(row, reportsByOffice.get(row.id) ?? [], config, currentNow)),
    });
  });

  app.get("/:id", async (c) => {
    const unknownKey = Object.keys(c.req.queries())[0];
    if (unknownKey) {
      return galatJson(c, 400, "VALIDASI", `Parameter query tidak dikenal: ${unknownKey}.`, unknownKey);
    }
    const id = c.req.param("id");
    const [office] = await db.select().from(kantor).where(eq(kantor.id, id)).limit(1);
    if (!office) {
      return galatJson(c, 404, "TIDAK_DITEMUKAN", "Kantor tidak ditemukan.", "id");
    }

    const reportRows = await db
      .select({
        kategori: laporan.kategori,
        lamaHari: laporan.lamaHari,
        simulasi: laporan.simulasi,
      })
      .from(laporan)
      .where(and(eq(laporan.kantorId, office.id), eq(laporan.status, "tayang")));

    return c.json({
      data: formatKantor(office, reportRows, config, now()),
    });
  });

  return app;
}
