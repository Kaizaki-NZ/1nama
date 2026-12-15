import { describe, expect, it } from "vitest";
import { loadConfig } from "../config.js";

const PROD = { NODE_ENV: "production", RATE_LIMIT_SALT: "garam-acak-untuk-uji-minimal-32-karakter" } as NodeJS.ProcessEnv;

describe("loadConfig: Turnstile di produksi", () => {
  it("menolak produksi tanpa TURNSTILE_SECRET_KEY", () => {
    expect(() => loadConfig({ ...PROD })).toThrow(/TURNSTILE_SECRET_KEY wajib/);
  });

  it("menolak kunci uji Cloudflare di produksi, karena kunci itu meloloskan token apa pun", () => {
    expect(() => loadConfig({ ...PROD, TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA" })).toThrow(/kunci uji/);
  });

  it("menerima secret lain di produksi dan kunci uji di pengembangan", () => {
    expect(loadConfig({ ...PROD, TURNSTILE_SECRET_KEY: "0x4AAA-contoh-bukan-kunci-asli" }).turnstileSecretKey).toBe("0x4AAA-contoh-bukan-kunci-asli");
    expect(loadConfig({ NODE_ENV: "development" } as NodeJS.ProcessEnv).turnstileSecretKey).toBe("1x0000000000000000000000000000000AA");
  });
});
