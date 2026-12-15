import { describe, expect, it } from "vitest";
import { KOTA, kantorJenis, semuaKantor } from "./kantor";

describe("semuaKantor (T2: pengelompokan dari field kota)", () => {
  const kelompok = semuaKantor();
  const jumlah = Object.fromEntries(kelompok.map((g) => [g.kota, g.kantor.length]));

  it("21 kantor, masing-masing sekali, di kelompok kota letaknya", () => {
    const semua = kelompok.flatMap((g) => g.kantor);
    expect(semua).toHaveLength(21);
    expect(new Set(semua.map((k) => k.id)).size).toBe(21);
    for (const g of kelompok) for (const k of g.kantor) expect(k.kota).toBe(g.kota);
  });

  it("MPP DKI ada di Jakarta Selatan: Pusat 4, Selatan 5", () => {
    expect(jumlah["jakarta-pusat"]).toBe(4);
    expect(jumlah["jakarta-selatan"]).toBe(5);
    expect(kelompok.find((g) => g.kantor.some((k) => k.jenis === "mpp"))?.kota).toBe("jakarta-selatan");
  });

  it("MPP tetap tersedia di rute setiap kota (Rute Hemat)", () => {
    for (const k of KOTA) expect(kantorJenis(k.id, "mpp")?.id).toBe("jakarta-selatan-mpp");
  });
});
