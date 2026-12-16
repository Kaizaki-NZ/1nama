import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Scalar } from "@scalar/hono-api-reference";
import { sql } from "drizzle-orm";
import { Hono } from "hono";
import type { AppConfig } from "./config.js";
import type { AppDb } from "./db/client.js";
import { createBmkgService, type CuacaFetcher } from "./domain/bmkg.js";
import { galatJson } from "./domain/contract.js";
import { createTurnstileVerifier, type TurnstileVerifier } from "./domain/turnstile.js";
import { createBerkasRoutes } from "./routes/berkas.js";
import { createCuacaRoutes } from "./routes/cuaca.js";
import { createEksporRoutes } from "./routes/ekspor.js";
import { createHakWargaRoutes } from "./routes/hak-warga.js";
import { createKantorRoutes } from "./routes/kantor.js";
import { createLaporanRoutes } from "./routes/laporan.js";
import { createLiburRoutes } from "./routes/libur.js";
import { createMetaRoutes } from "./routes/meta.js";
import { createStatistikRoutes } from "./routes/statistik.js";
import { createWilayahRoutes } from "./routes/wilayah.js";

export interface AppDeps {
  db: AppDb;
  config: AppConfig;
  verifyTurnstile?: TurnstileVerifier;
  fetchCuaca?: CuacaFetcher;
  now?: () => Date;
  log?: (line: string) => void;
}

function compileOriginMatcher(patterns: string[]): (origin: string) => boolean {
  const regexes = patterns.map((pattern) => {
    const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*");
    return new RegExp(`^${escaped}$`);
  });
  return (origin: string) => regexes.some((rx) => rx.test(origin));
}

export function createApp(deps: AppDeps) {
  const { db, config } = deps;
  const verifyTurnstile = deps.verifyTurnstile ?? createTurnstileVerifier(config.turnstileSecretKey);
  const bmkg = createBmkgService({ fetcher: deps.fetchCuaca, now: deps.now });
  const isOriginAllowed = compileOriginMatcher(config.corsOrigins);
  const log =
    deps.log ??
    (config.nodeEnv === "test"
      ? () => {}
      : (line: string) => {
          console.log(line);
        });

  const app = new Hono();

  // Catat hanya metode, path, status, dan durasi (tanpa IP, UA, atau body) + header keamanan dasar.
  app.use("*", async (c, next) => {
    const start = Date.now();
    await next();
    c.header("X-Content-Type-Options", "nosniff");
    c.header("Referrer-Policy", "no-referrer");
    const ms = Date.now() - start;
    log(`${c.req.method} ${c.req.path} ${c.res.status} ${ms}ms`);
  });

  // Endpoint dinamis (indeks laporan & status buka real-time WIB) tidak boleh di-cache proxy.
  const isDynamicV1Path = (path: string) =>
    path === "/v1/kantor" ||
    path.startsWith("/v1/kantor/") ||
    path === "/v1/statistik" ||
    path === "/v1/ekspor";

  // CORS untuk /v1/* tanpa credentials.
  app.use("/v1/*", async (c, next) => {
    const origin = c.req.header("origin");
    if (origin && isOriginAllowed(origin)) {
      c.header("Access-Control-Allow-Origin", origin);
      c.header("Vary", "Origin");
      c.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      c.header("Access-Control-Allow-Headers", "Content-Type");
    }

    if (c.req.method === "OPTIONS") {
      return c.body(null, 204);
    }

    await next();

    if (c.req.method === "GET" && c.res.status === 200) {
      if (isDynamicV1Path(c.req.path)) {
        c.header("Cache-Control", "no-store");
      } else {
        c.header("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
      }
    } else if (c.req.method === "POST") {
      c.header("Cache-Control", "no-store");
    }
  });

  app.get("/healthz", async (c) => {
    await db.execute(sql`SELECT 1`);
    return c.json({ ok: true });
  });

  const openApiSpecText = loadOpenApiYaml();

  app.get("/openapi.yaml", (c) => {
    if (!openApiSpecText) {
      return galatJson(c, 404, "TIDAK_DITEMUKAN", "Berkas spesifikasi OpenAPI tidak ditemukan.");
    }
    return c.text(openApiSpecText, 200, {
      "Content-Type": "application/yaml; charset=utf-8",
    });
  });

  app.get(
    "/docs",
    Scalar((c) => ({
      url: "/openapi.yaml",
      pageTitle: "Satu Nama API · Dokumentasi",
      servers: [{ url: new URL(c.req.url).origin, description: "Server aktif" }],
    })),
  );

  app.route("/v1/meta", createMetaRoutes(db, config));
  app.route("/v1/wilayah", createWilayahRoutes(db));
  app.route("/v1/kantor", createKantorRoutes(db, config, deps.now));
  app.route("/v1/berkas", createBerkasRoutes(db, config));
  app.route("/v1/cuaca", createCuacaRoutes(db, bmkg));
  app.route("/v1/libur", createLiburRoutes(deps.now));
  app.route("/v1/statistik", createStatistikRoutes(db, config));
  app.route("/v1/ekspor", createEksporRoutes(db, config, deps.now));
  app.route("/v1/hak-warga", createHakWargaRoutes());
  app.route(
    "/v1/laporan",
    createLaporanRoutes({
      db,
      config,
      verifyTurnstile,
      now: deps.now,
    }),
  );

  app.notFound((c) => {
    return galatJson(c, 404, "TIDAK_DITEMUKAN", "Endpoint atau data tidak ditemukan.");
  });

  app.onError((err, c) => {
    const safeName = err instanceof Error ? err.name : "Error";
    log(`ERROR ${c.req.method} ${c.req.path} ${safeName}`);
    return galatJson(c, 500, "GALAT_SERVER", "Terjadi kesalahan internal pada server.");
  });

  return app;
}

function loadOpenApiYaml(): string | null {
  const candidates = [
    resolve(process.cwd(), "openapi.yaml"),
    resolve(process.cwd(), "../plan/api/openapi.yaml"),
  ];
  for (const path of candidates) {
    if (existsSync(path)) {
      return readFileSync(path, "utf8");
    }
  }
  return null;
}
