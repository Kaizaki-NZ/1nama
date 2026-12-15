import { describe, expect, it } from "vitest";
import { KalenderLiburSkema } from "./skema";

const dasar = { tahun: 2027, dicekPada: "2026-12-01", catatan: "", hari: [] };

describe("tautan dari API", () => {
  it("menerima https", () => {
    expect(KalenderLiburSkema.safeParse({ ...dasar, sumber: "https://jdih.kemenkopmk.go.id/" }).success).toBe(true);
  });
  it.each(["javascript:alert(1)", "data:text/html,<b>x</b>", "ftp://contoh.id/a"])("menolak %s", (sumber) => {
    expect(KalenderLiburSkema.safeParse({ ...dasar, sumber }).success).toBe(false);
  });
});
