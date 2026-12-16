import { createHmac } from "node:crypto";
import { eq, lte, sql } from "drizzle-orm";
import type { Context } from "hono";
import type { AppConfig } from "../config.js";
import type { AppDb } from "../db/client.js";
import { rateLimit } from "../db/schema.js";
import { getJakartaParts } from "./indeks.js";

export type RateLimitResult =
  | { allowed: true }
  | { allowed: false; kode: "BATAS_HARIAN" | "TERLALU_SERING"; retryAfter: number };

const HOURLY_MAX = 10;

/** Ambil IP klien dari header proxy yang tepercaya; abaikan X-Forwarded-For mentah. */
export function extractClientIp(c: Context, trustedIpHeader: string | null): string {
  if (trustedIpHeader) {
    const raw = c.req.header(trustedIpHeader);
    if (raw) {
      const first = raw.split(",")[0]?.trim();
      if (first) return first;
    }
  }
  const incoming = (c.env as { incoming?: { socket?: { remoteAddress?: string } } } | undefined)?.incoming;
  return incoming?.socket?.remoteAddress || "127.0.0.1";
}

export function hashRateLimitKey(salt: string, dateWib: string, scope: string, ip: string): string {
  return createHmac("sha256", `${salt}:${dateWib}`).update(`${scope}:${ip}`).digest("hex");
}

export function secondsUntilNextJakartaMidnight(now: Date): number {
  const parts = getJakartaParts(now);
  const elapsed = parts.hour * 3600 + parts.minute * 60 + parts.second;
  return Math.max(1, 86400 - elapsed);
}

export function secondsUntilNextHour(now: Date): number {
  const parts = getJakartaParts(now);
  const elapsed = parts.minute * 60 + parts.second;
  return Math.max(1, 3600 - elapsed);
}

/**
 * Cek dan catat kuota pengiriman laporan secara atomik (1/kantor/hari WIB dan 10/jam/jaringan).
 * Memanfaatkan kunci unik primary key agar dua permintaan paralel tidak bisa lolos ganda.
 */
export async function checkAndConsumeRateLimit(
  db: AppDb,
  config: Pick<AppConfig, "rateLimitSalt">,
  ip: string,
  kantorId: string,
  now: Date = new Date(),
): Promise<RateLimitResult> {
  const parts = getJakartaParts(now);
  const dailyKey = hashRateLimitKey(config.rateLimitSalt, parts.dateStr, `day:${kantorId}`, ip);
  const hourlyKey = hashRateLimitKey(config.rateLimitSalt, parts.dateStr, `hour:${parts.hourBucket}`, ip);

  // Bersihkan entri kedaluwarsa sebelum klaim kuota.
  await db.delete(rateLimit).where(lte(rateLimit.kedaluwarsaPada, now));

  const dailyExpireAt = new Date(now.getTime() + secondsUntilNextJakartaMidnight(now) * 1000);
  const hourlyExpireAt = new Date(now.getTime() + secondsUntilNextHour(now) * 1000);

  // Klaim kuota harian secara atomik: hanya satu permintaan yang berhasil menyisipkan kunci harian.
  const dailyInserted = await db
    .insert(rateLimit)
    .values({ kunci: dailyKey, jumlah: 1, kedaluwarsaPada: dailyExpireAt })
    .onConflictDoNothing({ target: rateLimit.kunci })
    .returning();

  if (dailyInserted.length === 0) {
    return {
      allowed: false,
      kode: "BATAS_HARIAN",
      retryAfter: secondsUntilNextJakartaMidnight(now),
    };
  }

  // Klaim kuota per jam secara atomik.
  const [hourlyRow] = await db
    .insert(rateLimit)
    .values({ kunci: hourlyKey, jumlah: 1, kedaluwarsaPada: hourlyExpireAt })
    .onConflictDoUpdate({
      target: rateLimit.kunci,
      set: {
        jumlah: sql`${rateLimit.jumlah} + 1`,
        kedaluwarsaPada: hourlyExpireAt,
      },
    })
    .returning();

  if ((hourlyRow?.jumlah ?? 0) > HOURLY_MAX) {
    // Kembalikan kuota harian yang baru saja diklaim dan turunkan penghitung jam agar tidak bocor.
    await db.delete(rateLimit).where(eq(rateLimit.kunci, dailyKey));
    await db
      .update(rateLimit)
      .set({ jumlah: sql`GREATEST(0, ${rateLimit.jumlah} - 1)` })
      .where(eq(rateLimit.kunci, hourlyKey));
    return {
      allowed: false,
      kode: "TERLALU_SERING",
      retryAfter: secondsUntilNextHour(now),
    };
  }

  return { allowed: true };
}
