import { Hono } from "hono";
import { galatJson, JenisKantorSchema, type JenisKantor } from "../domain/contract.js";
import { ambilHakWarga } from "../domain/hak-warga.js";

export function createHakWargaRoutes() {
  const app = new Hono();

  app.get("/", (c) => {
    const rawQuery = c.req.queries();
    for (const key of Object.keys(rawQuery)) {
      if (key !== "jenis") {
        return galatJson(c, 400, "VALIDASI", `Parameter query tidak dikenal: ${key}.`, key);
      }
    }

    const jenisValues = rawQuery.jenis ?? [];
    if (jenisValues.length > 1) {
      return galatJson(c, 400, "VALIDASI", "Parameter jenis hanya boleh satu nilai.", "jenis");
    }

    let jenis: JenisKantor | null = null;
    if (jenisValues[0] !== undefined) {
      const parsed = JenisKantorSchema.safeParse(jenisValues[0]);
      if (!parsed.success) {
        return galatJson(c, 400, "VALIDASI", "Parameter jenis kantor tidak valid.", "jenis");
      }
      jenis = parsed.data;
    }

    return c.json({ data: ambilHakWarga(jenis) });
  });

  return app;
}
