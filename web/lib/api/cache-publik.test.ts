import { afterEach, describe, expect, it } from "vitest";
import { cacheDataPublik, hapusCacheDataPublik } from "./cache-publik";

describe("cacheDataPublik", () => {
  afterEach(() => {
    hapusCacheDataPublik();
  });

  it("menghapus entri berdasarkan awalan kunci tanpa mengganggu cache lain", () => {
    cacheDataPublik.set("statistik::", Promise.resolve({ ok: 1 }));
    cacheDataPublik.set("statistik:jakarta-timur:", Promise.resolve({ ok: 2 }));
    cacheDataPublik.set("kantor:jakarta-timur-dukcapil:0", Promise.resolve({ ok: 3 }));
    cacheDataPublik.set("cuaca:jakarta-timur-dukcapil", Promise.resolve({ ok: 4 }));

    hapusCacheDataPublik("statistik:");
    expect(cacheDataPublik.has("statistik::")).toBe(false);
    expect(cacheDataPublik.has("statistik:jakarta-timur:")).toBe(false);
    expect(cacheDataPublik.has("kantor:jakarta-timur-dukcapil:0")).toBe(true);
    expect(cacheDataPublik.has("cuaca:jakarta-timur-dukcapil")).toBe(true);

    hapusCacheDataPublik();
    expect(cacheDataPublik.size).toBe(0);
  });
});
