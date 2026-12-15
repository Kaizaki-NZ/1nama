import { describe, expect, it } from "vitest";
import { FAKTA_SKALA, faktaLengkap } from "./skala-masalah";

describe("skala masalah (T9)", () => {
  it("butir hanya dianggap lengkap bila angka, sumber, tanggal cek, dan keterangan asli terisi", () => {
    expect(faktaLengkap({ angka: "1 dari 4", keterangan: "Contoh", sumber: "https://contoh.go.id", dicekPada: "2026-12-15" })).toBe(true);
    expect(faktaLengkap({ angka: "1 dari 4", keterangan: "Contoh", sumber: null, dicekPada: "2026-12-15" })).toBe(false);
    expect(faktaLengkap({ angka: "1 dari 4", keterangan: "TODO: isi", sumber: "https://contoh.go.id", dicekPada: "2026-12-15" })).toBe(false);
  });

  it("setiap angka yang terisi punya sumber dan tanggal cek (tidak ada angka tanpa sumber)", () => {
    for (const f of FAKTA_SKALA) if (f.angka) expect(faktaLengkap(f), f.keterangan).toBe(true);
  });
});
