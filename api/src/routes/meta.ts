import { and, eq } from "drizzle-orm";
import { Hono } from "hono";
import type { AppConfig } from "../config.js";
import type { AppDb } from "../db/client.js";
import { kantor, laporan } from "../db/schema.js";
import { galatJson } from "../domain/contract.js";

export function createMetaRoutes(db: AppDb, config: AppConfig) {
  const app = new Hono();

  app.get("/", async (c) => {
    const unknownKey = Object.keys(c.req.queries())[0];
    if (unknownKey) {
      return galatJson(c, 400, "VALIDASI", `Parameter query tidak dikenal: ${unknownKey}.`, unknownKey);
    }

    const [unverifiedKantor, simLaporan] = await Promise.all([
      db.select({ id: kantor.id }).from(kantor).where(eq(kantor.terverifikasi, false)).limit(1),
      db
        .select({ id: laporan.id })
        .from(laporan)
        .where(and(eq(laporan.simulasi, true), eq(laporan.status, "tayang")))
        .limit(1),
    ]);

    return c.json({
      dataDicekPada: config.dataDicekPada,
      indeksMinLaporan: config.indeksMinLaporan,
      indeksAmbangBebasPungli: config.indeksAmbangBebasPungli,
      simulasi: unverifiedKantor.length > 0 || simLaporan.length > 0,
    });
  });

  return app;
}
