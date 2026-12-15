import { and, eq } from "drizzle-orm";
import { Hono } from "hono";
import type { AppConfig } from "../config.js";
import type { AppDb } from "../db/client.js";
import { kantor, laporan } from "../db/schema.js";
import {
  extractZodErrorField,
  galatJson,
  LaporanBaruSchema,
  LAYANAN_SAH,
  type JenisKantor,
} from "../domain/contract.js";
import { hitungIndeks, isBulanValid, type LaporanRingkas } from "../domain/indeks.js";
import { checkAndConsumeRateLimit, extractClientIp } from "../domain/rate-limit.js";
import type { TurnstileVerifier } from "../domain/turnstile.js";

export interface LaporanDeps {
  db: AppDb;
  config: AppConfig;
  verifyTurnstile: TurnstileVerifier;
  now?: () => Date;
}

export function createLaporanRoutes(deps: LaporanDeps) {
  const { db, config, verifyTurnstile } = deps;
  const getNow = deps.now ?? (() => new Date());
  const app = new Hono();

  app.post("/", async (c) => {
    let rawBody: unknown;
    try {
      rawBody = await c.req.json();
    } catch {
      return galatJson(c, 400, "VALIDASI", "Body permintaan harus berupa JSON yang sah.");
    }

    if (typeof rawBody !== "object" || rawBody === null || Array.isArray(rawBody)) {
      return galatJson(c, 400, "VALIDASI", "Body permintaan harus berupa objek JSON.");
    }

    const parsed = LaporanBaruSchema.safeParse(rawBody);
    if (!parsed.success) {
      const { kolom, pesan } = extractZodErrorField(parsed.error);
      return galatJson(c, 400, "VALIDASI", pesan, kolom);
    }

    const body = parsed.data;
    const now = getNow();

    if (!isBulanValid(body.bulan, now)) {
      return galatJson(
        c,
        400,
        "VALIDASI",
        "Bulan kunjungan tidak boleh di masa depan atau lebih tua dari 12 bulan.",
        "bulan",
      );
    }

    const [office] = await db
      .select({
        id: kantor.id,
        jenis: kantor.jenis,
        slaMax: kantor.slaMax,
      })
      .from(kantor)
      .where(eq(kantor.id, body.kantorId))
      .limit(1);

    if (!office) {
      return galatJson(c, 404, "TIDAK_DITEMUKAN", "Kantor tidak ditemukan.", "kantorId");
    }

    const allowedServices = LAYANAN_SAH[office.jenis as JenisKantor];
    if (!allowedServices.includes(body.layanan)) {
      return galatJson(
        c,
        400,
        "VALIDASI",
        `Layanan ${body.layanan} tidak tersedia untuk kantor jenis ${office.jenis}.`,
        "layanan",
      );
    }

    // Cek Turnstile sebelum batas laju agar permintaan bot tidak memakan kuota jaringan.
    const turnstileOk = await verifyTurnstile(body.turnstileToken);
    if (!turnstileOk) {
      return galatJson(c, 403, "TURNSTILE_GAGAL", "Token Turnstile tidak valid atau kedaluwarsa.", "turnstileToken");
    }

    const clientIp = extractClientIp(c, config.trustedIpHeader);
    const rate = await checkAndConsumeRateLimit(db, config, clientIp, office.id, now);
    if (!rate.allowed) {
      c.header("Retry-After", String(rate.retryAfter));
      const pesan =
        rate.kode === "BATAS_HARIAN"
          ? "Anda sudah mengirim laporan untuk kantor ini hari ini."
          : "Terlalu banyak laporan dari jaringan ini dalam satu jam terakhir.";
      return galatJson(c, 429, rate.kode, pesan);
    }

    const existingReports = await db
      .select({
        kategori: laporan.kategori,
        lamaHari: laporan.lamaHari,
        simulasi: laporan.simulasi,
      })
      .from(laporan)
      .where(and(eq(laporan.kantorId, office.id), eq(laporan.status, "tayang")));

    const indeksSebelum = hitungIndeks(existingReports, office.slaMax, config);

    await db.insert(laporan).values({
      kantorId: office.id,
      kategori: body.kategori,
      layanan: body.layanan,
      bulan: body.bulan,
      lamaHari: body.lamaHari,
      kisaranRp: body.kisaranRp,
      simulasi: false,
      status: "tayang",
    });

    const updatedReports: LaporanRingkas[] = [
      ...existingReports,
      {
        kategori: body.kategori,
        lamaHari: body.lamaHari,
        simulasi: false,
      },
    ];
    const indeks = hitungIndeks(updatedReports, office.slaMax, config);

    return c.json(
      {
        data: {
          diterima: true as const,
          kantorId: office.id,
          indeksSebelum,
          indeks,
        },
      },
      201,
    );
  });

  return app;
}
