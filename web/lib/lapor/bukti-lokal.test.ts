import { describe, expect, it } from "vitest";
import { hitungUkuranEkspor, namaBerkasBukti, normalisasiKotak } from "./bukti-lokal";

describe("bukti-lokal (hapus EXIF & sensor cepat)", () => {
  it("menormalisasi arah seret bebas dan menolak ketukan terlalu kecil", () => {
    expect(normalisasiKotak(0.8, 0.7, 0.2, 0.3)).toEqual({
      x: 0.2,
      y: 0.3,
      w: expect.closeTo(0.6, 5),
      h: expect.closeTo(0.4, 5),
    });
    expect(normalisasiKotak(0.5, 0.5, 0.505, 0.505)).toBeNull();
    expect(normalisasiKotak(-0.2, -0.1, 1.4, 1.2)).toEqual({ x: 0, y: 0, w: 1, h: 1 });
  });

  it("menskalakan foto beresolusi tinggi secara proporsional", () => {
    expect(hitungUkuranEkspor(4000, 3000, 1600)).toEqual({ lebar: 1600, tinggi: 1200 });
    expect(hitungUkuranEkspor(1200, 900, 1600)).toEqual({ lebar: 1200, tinggi: 900 });
  });

  it("membuat nama berkas anonim tanpa nama asli perangkat", () => {
    expect(namaBerkasBukti(new Date(2026, 11, 16))).toBe("bukti-sp4n-lapor-20261216.jpg");
  });
});
