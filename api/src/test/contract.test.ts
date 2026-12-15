import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import YAML from "yaml";
import { createApp } from "../app.js";
import type { AppConfig } from "../config.js";
import { createDbConnection, type DbConnection } from "../db/client.js";
import { ensureSchema } from "../db/migrate.js";
import { runSeed } from "../db/seed.js";

const TEST_CONFIG: AppConfig = {
  nodeEnv: "test",
  port: 8080,
  databaseUrl: "pglite://:memory:",
  turnstileSecretKey: "1x0000000000000000000000000000000AA",
  corsOrigins: ["http://localhost:3000"],
  rateLimitSalt: "contract-test-salt",
  trustedIpHeader: null,
  indeksMinLaporan: 5,
  indeksAmbangBebasPungli: 90,
  dataDicekPada: "2026-11-30",
};

/** Mengubah skema OpenAPI 3.1 (type array / const) agar valid di JSON Schema draft-07 untuk Ajv. */
function normalizeOpenApiSchema(node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map(normalizeOpenApiSchema);
  }
  if (node && typeof node === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(node)) {
      if (key === "examples") continue;
      if (key === "type" && Array.isArray(value)) {
        out.anyOf = value.map((t) => ({ type: t }));
        continue;
      }
      out[key] = normalizeOpenApiSchema(value);
    }
    return out;
  }
  return node;
}

describe("Kontrak OpenAPI (plan/api/openapi.yaml)", () => {
  let conn: DbConnection;
  let ajv: Ajv;
  let spec: {
    info: { version: string };
    paths: Record<string, Record<string, { responses: Record<string, { content?: { "application/json"?: { schema: unknown } }; $ref?: string }> }>>;
    components: { schemas: Record<string, unknown>; responses: Record<string, { content?: { "application/json"?: { schema: unknown } } }> };
  };

  beforeAll(async () => {
    const rawYaml = readFileSync(resolve(process.cwd(), "../plan/api/openapi.yaml"), "utf8");
    spec = YAML.parse(rawYaml);
    expect(spec.info.version).toBe("1.2.0");

    const normalizedComponents = normalizeOpenApiSchema(spec.components.schemas) as Record<string, unknown>;
    ajv = new Ajv({ strict: false, allErrors: true });
    addFormats(ajv);
    ajv.addSchema({ components: { schemas: normalizedComponents } }, "openapi.yaml");

    conn = await createDbConnection("pglite://:memory:");
    await ensureSchema(conn);
    await runSeed(conn.db);
  });

  afterAll(async () => {
    await conn.close();
  });

  function resolveSchema(path: string, method: "get" | "post", status: string): unknown {
    const resp = spec.paths[path]?.[method]?.responses[status];
    if (!resp) throw new Error(`Respons tidak ada di spec: ${method} ${path} ${status}`);
    if (resp.$ref) {
      const refName = resp.$ref.replace("#/components/responses/", "");
      return normalizeOpenApiSchema(spec.components.responses[refName]?.content?.["application/json"]?.schema);
    }
    return normalizeOpenApiSchema(resp.content?.["application/json"]?.schema);
  }

  function rewriteRefs(schema: unknown): unknown {
    if (Array.isArray(schema)) return schema.map(rewriteRefs);
    if (schema && typeof schema === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(schema)) {
        if (k === "$ref" && typeof v === "string" && v.startsWith("#/")) {
          out[k] = `openapi.yaml${v}`;
        } else {
          out[k] = rewriteRefs(v);
        }
      }
      return out;
    }
    return schema;
  }

  function assertMatchesContract(path: string, method: "get" | "post", status: number, payload: unknown) {
    const schema = rewriteRefs(resolveSchema(path, method, String(status)));
    const validate = ajv.compile(schema as object);
    const valid = validate(payload);
    expect(valid, JSON.stringify(validate.errors, null, 2)).toBe(true);
  }

  it("menyajikan /docs (Scalar) dan /openapi.yaml yang sinkron dengan plan/api/openapi.yaml", async () => {
    const planYaml = readFileSync(resolve(process.cwd(), "../plan/api/openapi.yaml"), "utf8");
    const localYaml = readFileSync(resolve(process.cwd(), "openapi.yaml"), "utf8");
    expect(localYaml).toBe(planYaml);

    const app = createApp({
      db: conn.db,
      config: TEST_CONFIG,
      verifyTurnstile: async () => true,
    });

    const specRes = await app.request("/openapi.yaml");
    expect(specRes.status).toBe(200);
    expect(specRes.headers.get("content-type")).toContain("application/yaml");
    expect(await specRes.text()).toBe(planYaml);

    const docsRes = await app.request("/docs");
    expect(docsRes.status).toBe(200);
    expect(docsRes.headers.get("content-type")).toContain("text/html");
    const html = await docsRes.text();
    expect(html).toContain("/openapi.yaml");
  });

  it("memvalidasi seluruh respons GET dan POST terhadap skema openapi.yaml 1.2.0", async () => {
    const app = createApp({
      db: conn.db,
      config: TEST_CONFIG,
      verifyTurnstile: async (token) => token === "ok",
      fetchCuaca: async (adm4) => ({
        lokasi: {
          adm4,
          desa: "Duren Sawit",
          kecamatan: "Duren Sawit",
          kotkab: "Kota Adm. Jakarta Timur",
        },
        data: [
          {
            cuaca: [
              [
                {
                  local_datetime: "2026-12-02 21:00:00",
                  t: 27,
                  hu: 82,
                  tp: 1.5,
                  ws: 8.5,
                  weather: 61,
                  weather_desc: "Hujan Ringan",
                  image: "https://api-apps.bmkg.go.id/storage/icon/cuaca/hujan ringan-pm.svg",
                },
              ],
            ],
          },
        ],
      }),
      now: () => new Date("2026-12-02T14:00:00Z"),
    });

    const meta = await app.request("/v1/meta");
    expect(meta.status).toBe(200);
    assertMatchesContract("/v1/meta", "get", 200, await meta.json());

    const wilayah = await app.request("/v1/wilayah");
    expect(wilayah.status).toBe(200);
    assertMatchesContract("/v1/wilayah", "get", 200, await wilayah.json());

    const kec = await app.request("/v1/wilayah/kecamatan?q=cakung");
    expect(kec.status).toBe(200);
    assertMatchesContract("/v1/wilayah/kecamatan", "get", 200, await kec.json());

    const kecBad = await app.request("/v1/wilayah/kecamatan?kota=INVALID");
    expect(kecBad.status).toBe(400);
    assertMatchesContract("/v1/wilayah/kecamatan", "get", 400, await kecBad.json());

    const kantorList = await app.request("/v1/kantor");
    expect(kantorList.status).toBe(200);
    assertMatchesContract("/v1/kantor", "get", 200, await kantorList.json());

    const kantorBad = await app.request("/v1/kantor?kota=INVALID");
    expect(kantorBad.status).toBe(400);
    assertMatchesContract("/v1/kantor", "get", 400, await kantorBad.json());

    const kantorOne = await app.request("/v1/kantor/jakarta-timur-dukcapil");
    expect(kantorOne.status).toBe(200);
    assertMatchesContract("/v1/kantor/{id}", "get", 200, await kantorOne.json());

    const kantorMissing = await app.request("/v1/kantor/tidak-ada");
    expect(kantorMissing.status).toBe(404);
    assertMatchesContract("/v1/kantor/{id}", "get", 404, await kantorMissing.json());

    const berkas = await app.request("/v1/berkas?jenis=dukcapil");
    expect(berkas.status).toBe(200);
    assertMatchesContract("/v1/berkas", "get", 200, await berkas.json());

    const cuaca = await app.request("/v1/cuaca?kantorId=jakarta-timur-dukcapil");
    expect(cuaca.status).toBe(200);
    assertMatchesContract("/v1/cuaca", "get", 200, await cuaca.json());

    const cuacaBad = await app.request("/v1/cuaca");
    expect(cuacaBad.status).toBe(400);
    assertMatchesContract("/v1/cuaca", "get", 400, await cuacaBad.json());

    const cuacaMissing = await app.request("/v1/cuaca?kantorId=tidak-ada");
    expect(cuacaMissing.status).toBe(404);
    assertMatchesContract("/v1/cuaca", "get", 404, await cuacaMissing.json());

    const libur = await app.request("/v1/libur?tahun=2026");
    expect(libur.status).toBe(200);
    assertMatchesContract("/v1/libur", "get", 200, await libur.json());

    const liburBad = await app.request("/v1/libur?tahun=1999");
    expect(liburBad.status).toBe(400);
    assertMatchesContract("/v1/libur", "get", 400, await liburBad.json());

    const statistik = await app.request("/v1/statistik");
    expect(statistik.status).toBe(200);
    assertMatchesContract("/v1/statistik", "get", 200, await statistik.json());

    const eksporJson = await app.request("/v1/ekspor?format=json");
    expect(eksporJson.status).toBe(200);
    assertMatchesContract("/v1/ekspor", "get", 200, await eksporJson.json());

    const eksporCsv = await app.request("/v1/ekspor?format=csv");
    expect(eksporCsv.status).toBe(200);
    expect(eksporCsv.headers.get("content-type")).toContain("text/csv");

    const hakWarga = await app.request("/v1/hak-warga");
    expect(hakWarga.status).toBe(200);
    assertMatchesContract("/v1/hak-warga", "get", 200, await hakWarga.json());

    const postOk = await app.request("/v1/laporan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kantorId: "jakarta-timur-dukcapil",
        kategori: "pungli",
        layanan: "ktp",
        bulan: "2026-11",
        lamaHari: null,
        kisaranRp: "50-150rb",
        turnstileToken: "ok",
      }),
    });
    expect(postOk.status).toBe(201);
    assertMatchesContract("/v1/laporan", "post", 201, await postOk.json());

    const postTurnstileFail = await app.request("/v1/laporan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kantorId: "jakarta-timur-dukcapil",
        kategori: "pungli",
        layanan: "ktp",
        bulan: "2026-11",
        lamaHari: null,
        kisaranRp: "50-150rb",
        turnstileToken: "bad",
      }),
    });
    expect(postTurnstileFail.status).toBe(400);
    assertMatchesContract("/v1/laporan", "post", 400, await postTurnstileFail.json());

    const postRateLimit = await app.request("/v1/laporan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kantorId: "jakarta-timur-dukcapil",
        kategori: "pungli",
        layanan: "ktp",
        bulan: "2026-11",
        lamaHari: null,
        kisaranRp: "50-150rb",
        turnstileToken: "ok",
      }),
    });
    expect(postRateLimit.status).toBe(429);
    assertMatchesContract("/v1/laporan", "post", 429, await postRateLimit.json());
  });
});
