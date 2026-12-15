import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  DATABASE_URL: z.string().default("pglite://./data/local.pg"),
  TURNSTILE_SECRET_KEY: z.string().default("1x0000000000000000000000000000000AA"),
  CORS_ORIGINS: z.string().default("http://localhost:3000,https://*.vercel.app"),
  RATE_LIMIT_SALT: z.string().default("dev-only-salt-change-in-production"),
  TRUSTED_IP_HEADER: z.string().default(""),
  INDEKS_MIN_LAPORAN: z.coerce.number().int().min(1).default(5),
  INDEKS_AMBANG_BEBAS_PUNGLI: z.coerce.number().int().min(0).max(100).default(90),
  DATA_DICEK_PADA: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "DATA_DICEK_PADA harus YYYY-MM-DD")
    .default("2026-11-30"),
});

export interface AppConfig {
  nodeEnv: "development" | "test" | "production";
  port: number;
  databaseUrl: string;
  turnstileSecretKey: string;
  corsOrigins: string[];
  rateLimitSalt: string;
  trustedIpHeader: string | null;
  indeksMinLaporan: number;
  indeksAmbangBebasPungli: number;
  dataDicekPada: string;
}

/** Secret key uji resmi Cloudflare Turnstile (selalu lolos, selalu gagal, token sudah dipakai). */
export const KUNCI_UJI_TURNSTILE = new Set([
  "1x0000000000000000000000000000000AA",
  "2x0000000000000000000000000000000AA",
  "3x0000000000000000000000000000000AA",
]);

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  if (env === process.env) {
    try {
      process.loadEnvFile?.();
    } catch {
      /* .env tidak wajib ada */
    }
  }
  const parsed = EnvSchema.parse(env);
  if (parsed.NODE_ENV === "production") {
    if (!env.RATE_LIMIT_SALT || parsed.RATE_LIMIT_SALT === "dev-only-salt-change-in-production") {
      throw new Error("RATE_LIMIT_SALT wajib diisi di lingkungan produksi.");
    }
    if (!env.TURNSTILE_SECRET_KEY) {
      throw new Error("TURNSTILE_SECRET_KEY wajib diisi di lingkungan produksi.");
    }
    // Kunci uji Cloudflare meloloskan (atau menolak) token apa pun, jadi anti-spam tidak berarti di produksi.
    if (KUNCI_UJI_TURNSTILE.has(parsed.TURNSTILE_SECRET_KEY)) {
      throw new Error("TURNSTILE_SECRET_KEY di produksi tidak boleh kunci uji Cloudflare; pakai secret key asli dari dashboard.");
    }
  }
  return {
    nodeEnv: parsed.NODE_ENV,
    port: parsed.PORT,
    databaseUrl: parsed.DATABASE_URL,
    turnstileSecretKey: parsed.TURNSTILE_SECRET_KEY,
    corsOrigins: parsed.CORS_ORIGINS.split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    rateLimitSalt: parsed.RATE_LIMIT_SALT,
    trustedIpHeader: parsed.TRUSTED_IP_HEADER.trim().toLowerCase() || null,
    indeksMinLaporan: parsed.INDEKS_MIN_LAPORAN,
    indeksAmbangBebasPungli: parsed.INDEKS_AMBANG_BEBAS_PUNGLI,
    dataDicekPada: parsed.DATA_DICEK_PADA,
  };
}
