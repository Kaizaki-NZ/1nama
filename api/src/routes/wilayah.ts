import { asc } from "drizzle-orm";
import { Hono } from "hono";
import type { AppDb } from "../db/client.js";
import { kantor, wilayah } from "../db/schema.js";
import { galatJson, SlugSchema } from "../domain/contract.js";
import { cariKecamatan } from "../domain/kecamatan.js";

export function createWilayahRoutes(db: AppDb) {
  const app = new Hono();

  app.get("/", async (c) => {
    const unknownKey = Object.keys(c.req.queries())[0];
    if (unknownKey) {
      return galatJson(c, 400, "VALIDASI", `Parameter query tidak dikenal: ${unknownKey}.`, unknownKey);
    }
    const rows = await db.select().from(wilayah).orderBy(asc(wilayah.id));
    return c.json({
      data: rows.map((row) => ({
        id: row.id,
        nama: row.nama,
        provinsi: row.provinsi,
        pusat: {
          lat: row.lat,
          lng: row.lng,
        },
      })),
    });
  });

  app.get("/kecamatan", async (c) => {
    const rawQuery = c.req.queries();
    for (const key of Object.keys(rawQuery)) {
      if (key !== "q" && key !== "kota") {
        return galatJson(c, 400, "VALIDASI", `Parameter query tidak dikenal: ${key}.`, key);
      }
    }

    const qValues = rawQuery.q ?? [];
    if (qValues.length > 1) {
      return galatJson(c, 400, "VALIDASI", "Parameter q hanya boleh satu nilai.", "q");
    }
    const q = qValues[0]?.trim() ?? null;
    if (q && q.length > 60) {
      return galatJson(c, 400, "VALIDASI", "Parameter q maksimal 60 karakter.", "q");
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

    const officeRows = await db
      .select({ id: kantor.id, kota: kantor.kota })
      .from(kantor)
      .orderBy(asc(kantor.id));

    const kantorIdsByKota = new Map<string, string[]>();
    for (const row of officeRows) {
      const bucket = kantorIdsByKota.get(row.kota);
      if (bucket) {
        bucket.push(row.id);
      } else {
        kantorIdsByKota.set(row.kota, [row.id]);
      }
    }

    return c.json({
      data: cariKecamatan({ q, kota: kotaFilter, kantorIdsByKota }),
    });
  });

  return app;
}
