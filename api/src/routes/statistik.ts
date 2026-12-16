import { and, asc, eq, inArray, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import type { AppConfig } from "../config.js";
import type { AppDb } from "../db/client.js";
import { kantor, laporan, wilayah } from "../db/schema.js";
import { galatJson, JENIS_KANTOR, JenisKantorSchema, SlugSchema, type JenisKantor } from "../domain/contract.js";
import { hitungIndeks, type LaporanRingkas } from "../domain/indeks.js";

function rataSatuDesimal(nilai: readonly number[]): number | null {
  if (nilai.length === 0) return null;
  const total = nilai.reduce((sum, n) => sum + n, 0);
  return Math.round((total / nilai.length) * 10) / 10;
}

function persenBebasPungliDari(rows: readonly { kategori: string }[]): number | null {
  if (rows.length === 0) return null;
  const bebas = rows.filter((r) => r.kategori !== "pungli").length;
  return Math.round((bebas / rows.length) * 100);
}

export function createStatistikRoutes(db: AppDb, config: AppConfig) {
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

    const [wilayahRows, officeRows] = await Promise.all([
      db.select().from(wilayah).orderBy(asc(wilayah.id)),
      db
        .select()
        .from(kantor)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(asc(kantor.id)),
    ]);

    const namaWilayah = new Map(wilayahRows.map((w) => [w.id, w.nama]));

    if (officeRows.length === 0) {
      return c.json({
        data: {
          ringkasan: {
            totalKantor: 0,
            totalLaporan: 0,
            kantorCukupData: 0,
            kantorSesuai: 0,
            kantorPerhatian: 0,
            kantorKurangData: 0,
            rataPersenBebasPungli: null,
            rataLamaHari: null,
            simulasi: false,
          },
          perKota: [],
          perJenis: [],
          sebaranPungli: {
            lt50rb: 0,
            "50-150rb": 0,
            "150-500rb": 0,
            gt500rb: 0,
          },
          trenBulanan: [],
        },
      });
    }

    const officeIds = officeRows.map((o) => o.id);
    const reportRows = await db
      .select({
        kantorId: laporan.kantorId,
        kategori: laporan.kategori,
        bulan: laporan.bulan,
        lamaHari: laporan.lamaHari,
        kisaranRp: laporan.kisaranRp,
        simulasi: laporan.simulasi,
      })
      .from(laporan)
      .where(and(inArray(laporan.kantorId, officeIds), eq(laporan.status, "tayang")));

    const reportsByOffice = new Map<string, typeof reportRows>();
    for (const row of reportRows) {
      const bucket = reportsByOffice.get(row.kantorId);
      if (bucket) bucket.push(row);
      else reportsByOffice.set(row.kantorId, [row]);
    }

    const indeksPerKantor = new Map(
      officeRows.map((o) => {
        const list: LaporanRingkas[] = (reportsByOffice.get(o.id) ?? []).map((r) => ({
          kategori: r.kategori,
          lamaHari: r.lamaHari,
          simulasi: r.simulasi,
        }));
        return [o.id, hitungIndeks(list, o.slaMax, config)] as const;
      }),
    );

    let kantorSesuai = 0;
    let kantorPerhatian = 0;
    let kantorKurangData = 0;
    for (const o of officeRows) {
      const st = indeksPerKantor.get(o.id)!.status;
      if (st === "sesuai") kantorSesuai++;
      else if (st === "perhatian") kantorPerhatian++;
      else kantorKurangData++;
    }

    const minLaporan = config.indeksMinLaporan;
    const lamaSemua = reportRows.map((r) => r.lamaHari).filter((v): v is number => v !== null);
    const simulasi = officeRows.some((o) => !o.terverifikasi) || reportRows.some((r) => r.simulasi);
    const cukupDataGlobal = reportRows.length >= minLaporan;

    // Agregasi per kota (persentase & lama rata-rata hanya tampil bila memenuhi ambang minimal laporan).
    const kotaOrder = wilayahRows.map((w) => w.id).filter((id) => officeRows.some((o) => o.kota === id));
    const perKota = kotaOrder.map((kotaId) => {
      const offices = officeRows.filter((o) => o.kota === kotaId);
      const reps = offices.flatMap((o) => reportsByOffice.get(o.id) ?? []);
      const sesuai = offices.filter((o) => indeksPerKantor.get(o.id)!.status === "sesuai").length;
      const perhatian = offices.filter((o) => indeksPerKantor.get(o.id)!.status === "perhatian").length;
      const cukupData = reps.length >= minLaporan;
      const lama = reps.map((r) => r.lamaHari).filter((v): v is number => v !== null);
      return {
        kota: kotaId,
        nama: namaWilayah.get(kotaId) ?? kotaId,
        totalKantor: offices.length,
        totalLaporan: reps.length,
        kantorSesuai: sesuai,
        kantorPerhatian: perhatian,
        rataPersenBebasPungli: cukupData ? persenBebasPungliDari(reps) : null,
        rataLamaHari: cukupData ? rataSatuDesimal(lama) : null,
      };
    });

    // Agregasi per jenis kantor (persentase & lama rata-rata hanya tampil bila memenuhi ambang minimal laporan).
    const perJenis = JENIS_KANTOR.filter((j) => officeRows.some((o) => o.jenis === j)).map((jenis) => {
      const offices = officeRows.filter((o) => o.jenis === jenis);
      const reps = offices.flatMap((o) => reportsByOffice.get(o.id) ?? []);
      const cukupData = reps.length >= minLaporan;
      const lama = reps.map((r) => r.lamaHari).filter((v): v is number => v !== null);
      const slaMaxList = offices.map((o) => o.slaMax).filter((v): v is number => v !== null);
      return {
        jenis,
        totalKantor: offices.length,
        totalLaporan: reps.length,
        rataHariWarga: cukupData ? rataSatuDesimal(lama) : null,
        rataSlaResmiMax: rataSatuDesimal(slaMaxList),
        persenBebasPungli: cukupData ? persenBebasPungliDari(reps) : null,
      };
    });

    // Sebaran kisaran pungli
    const sebaranPungli = {
      lt50rb: 0,
      "50-150rb": 0,
      "150-500rb": 0,
      gt500rb: 0,
    };
    for (const r of reportRows) {
      if (r.kategori === "pungli" && r.kisaranRp && r.kisaranRp in sebaranPungli) {
        sebaranPungli[r.kisaranRp as keyof typeof sebaranPungli]++;
      }
    }

    // Tren bulanan
    const byBulan = new Map<string, typeof reportRows>();
    for (const r of reportRows) {
      const bucket = byBulan.get(r.bulan);
      if (bucket) bucket.push(r);
      else byBulan.set(r.bulan, [r]);
    }
    const trenBulanan = [...byBulan.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([bulan, reps]) => {
        const laporanPungli = reps.filter((r) => r.kategori === "pungli").length;
        const lama = reps.map((r) => r.lamaHari).filter((v): v is number => v !== null);
        return {
          bulan,
          totalLaporan: reps.length,
          laporanPungli,
          persenBebasPungli: Math.round(((reps.length - laporanPungli) / reps.length) * 100),
          rataLamaHari: rataSatuDesimal(lama),
        };
      });

    return c.json({
      data: {
        ringkasan: {
          totalKantor: officeRows.length,
          totalLaporan: reportRows.length,
          kantorCukupData: kantorSesuai + kantorPerhatian,
          kantorSesuai,
          kantorPerhatian,
          kantorKurangData,
          rataPersenBebasPungli: cukupDataGlobal ? persenBebasPungliDari(reportRows) : null,
          rataLamaHari: cukupDataGlobal ? rataSatuDesimal(lamaSemua) : null,
          simulasi,
        },
        perKota,
        perJenis,
        sebaranPungli,
        trenBulanan,
      },
    });
  });

  return app;
}
