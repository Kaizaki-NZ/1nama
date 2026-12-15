import { Hono } from "hono";
import { galatJson } from "../domain/contract.js";
import { ambilKalenderLibur, getWaktuWib, TAHUN_LIBUR_DIDUKUNG } from "../domain/libur.js";

export function createLiburRoutes(now: () => Date = () => new Date()) {
  const app = new Hono();

  app.get("/", (c) => {
    const rawQuery = c.req.queries();
    for (const key of Object.keys(rawQuery)) {
      if (key !== "tahun") {
        return galatJson(c, 400, "VALIDASI", `Parameter query tidak dikenal: ${key}.`, key);
      }
    }

    const tahunValues = rawQuery.tahun ?? [];
    if (tahunValues.length > 1) {
      return galatJson(c, 400, "VALIDASI", "Parameter tahun hanya boleh satu nilai.", "tahun");
    }

    let tahun: number;
    if (tahunValues[0] === undefined) {
      tahun = getWaktuWib(now()).tahun;
    } else {
      if (!/^\d{4}$/.test(tahunValues[0])) {
        return galatJson(c, 400, "VALIDASI", "Parameter tahun harus berupa 4 digit angka.", "tahun");
      }
      tahun = Number(tahunValues[0]);
    }

    const kalender = ambilKalenderLibur(tahun);
    if (!kalender) {
      return galatJson(
        c,
        400,
        "VALIDASI",
        `Data hari libur tersedia untuk tahun ${TAHUN_LIBUR_DIDUKUNG.join(" dan ")}.`,
        "tahun",
      );
    }

    return c.json({ data: kalender });
  });

  return app;
}
