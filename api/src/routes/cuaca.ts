import { eq } from "drizzle-orm";
import { Hono } from "hono";
import type { AppDb } from "../db/client.js";
import { kantor } from "../db/schema.js";
import type { BmkgService } from "../domain/bmkg.js";
import { galatJson, SlugSchema } from "../domain/contract.js";
import { KODE_ADM4_KANTOR, KODE_ADM4_KOTA } from "../domain/kecamatan.js";

export function createCuacaRoutes(db: AppDb, bmkg: BmkgService) {
  const app = new Hono();

  app.get("/", async (c) => {
    const rawQuery = c.req.queries();
    for (const key of Object.keys(rawQuery)) {
      if (key !== "kantorId" && key !== "kota") {
        return galatJson(c, 400, "VALIDASI", `Parameter query tidak dikenal: ${key}.`, key);
      }
    }

    const kantorValues = rawQuery.kantorId ?? [];
    const kotaValues = rawQuery.kota ?? [];

    if (kantorValues.length > 1) {
      return galatJson(c, 400, "VALIDASI", "Parameter kantorId hanya boleh satu nilai.", "kantorId");
    }
    if (kotaValues.length > 1) {
      return galatJson(c, 400, "VALIDASI", "Parameter kota hanya boleh satu nilai.", "kota");
    }

    const hasKantor = kantorValues.length === 1;
    const hasKota = kotaValues.length === 1;
    if (hasKantor === hasKota) {
      return galatJson(
        c,
        400,
        "VALIDASI",
        "Isi salah satu parameter query: kantorId atau kota.",
        hasKantor ? "kota" : "kantorId",
      );
    }

    if (hasKantor) {
      const parsedId = SlugSchema.safeParse(kantorValues[0]);
      if (!parsedId.success) {
        return galatJson(c, 400, "VALIDASI", "Parameter kantorId tidak valid.", "kantorId");
      }
      const [office] = await db.select().from(kantor).where(eq(kantor.id, parsedId.data)).limit(1);
      if (!office) {
        return galatJson(c, 404, "TIDAK_DITEMUKAN", "Kantor tidak ditemukan.", "kantorId");
      }
      const kodeAdm4 = office.kodeAdm4 ?? KODE_ADM4_KANTOR[office.id] ?? KODE_ADM4_KOTA[office.kota];
      if (!kodeAdm4) {
        return galatJson(c, 404, "TIDAK_DITEMUKAN", "Kode wilayah BMKG untuk kantor ini belum tersedia.", "kantorId");
      }
      const data = await bmkg.ambilCuaca({
        kantorId: office.id,
        kota: office.kota,
        kodeAdm4,
      });
      return c.json({ data });
    }

    const parsedKota = SlugSchema.safeParse(kotaValues[0]);
    if (!parsedKota.success) {
      return galatJson(c, 400, "VALIDASI", "Parameter kota tidak valid.", "kota");
    }
    const kodeAdm4 = KODE_ADM4_KOTA[parsedKota.data];
    if (!kodeAdm4) {
      return galatJson(c, 404, "TIDAK_DITEMUKAN", "Wilayah kota tidak ditemukan.", "kota");
    }
    const data = await bmkg.ambilCuaca({
      kantorId: null,
      kota: parsedKota.data,
      kodeAdm4,
    });
    return c.json({ data });
  });

  return app;
}
