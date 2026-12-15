import { describe, expect, it, vi } from "vitest";
import { SEED_KANTOR } from "../db/seed-data.js";
import { createBmkgService, type BmkgRawResponse } from "../domain/bmkg.js";
import { cariKecamatan, KECAMATAN_DKI, KODE_ADM4_KANTOR } from "../domain/kecamatan.js";
import { ambilKalenderLibur, hitungStatusBuka } from "../domain/libur.js";
import { escapeCsvCell } from "../routes/ekspor.js";

const JAM_DUKCAPIL = [
  { hari: [1, 2, 3, 4], buka: "07:30", tutup: "16:00" },
  { hari: [5], buka: "07:30", tutup: "16:30" },
];

function buatMockBmkg(override?: Partial<{ weather: number; weather_desc: string; tp: number; image: string }>): BmkgRawResponse {
  return {
    lokasi: {
      adm4: "31.75.07.1001",
      desa: "Duren Sawit",
      kecamatan: "Duren Sawit",
      kotkab: "Kota Adm. Jakarta Timur",
    },
    data: [
      {
        cuaca: [
          [
            {
              local_datetime: "2026-12-15 10:00:00",
              t: 30,
              hu: 75,
              tp: override?.tp ?? 2.1,
              ws: 11.4,
              weather: override?.weather ?? 61,
              weather_desc: override?.weather_desc ?? "Hujan Ringan",
              image: override?.image ?? "https://api-apps.bmkg.go.id/storage/icon/cuaca/hujan ringan-am.svg",
            },
          ],
        ],
      },
    ],
  };
}

describe("hitungStatusBuka & kalender libur (WIB)", () => {
  it("menandai buka pada hari kerja di dalam jam layanan WIB", () => {
    // Selasa 2026-12-15 10:00 WIB (03:00 UTC)
    const status = hitungStatusBuka(JAM_DUKCAPIL, new Date("2026-12-15T03:00:00Z"));
    expect(status.buka).toBe(true);
    expect(status.tutupPada).toBe("16:00");
    expect(status.alasanLibur).toBeNull();
    expect(status.label).toContain("Buka sekarang");
  });

  it("menandai belum buka sebelum jam buka hari kerja", () => {
    // Selasa 2026-12-15 07:00 WIB (00:00 UTC)
    const status = hitungStatusBuka(JAM_DUKCAPIL, new Date("2026-12-15T00:00:00Z"));
    expect(status.buka).toBe(false);
    expect(status.bukaBerikutnya).toBe("2026-12-15 07:30 WIB");
    expect(status.label).toContain("Belum buka");
  });

  it("menandai tutup setelah jam layanan dan menunjuk hari kerja berikutnya", () => {
    // Selasa 2026-12-15 17:00 WIB (10:00 UTC)
    const status = hitungStatusBuka(JAM_DUKCAPIL, new Date("2026-12-15T10:00:00Z"));
    expect(status.buka).toBe(false);
    expect(status.bukaBerikutnya).toBe("2026-12-16 07:30 WIB");
    expect(status.label).toContain("besok");
  });

  it("mengenali hari libur nasional dan melompati akhir pekan ke hari kerja berikutnya", () => {
    // Jumat 2026-12-25 10:00 WIB (Natal) -> buka lagi Senin 2026-12-28 07:30 WIB
    const status = hitungStatusBuka(JAM_DUKCAPIL, new Date("2026-12-25T03:00:00Z"));
    expect(status.buka).toBe(false);
    expect(status.alasanLibur).toContain("Natal");
    expect(status.bukaBerikutnya).toBe("2026-12-28 07:30 WIB");
  });

  it("menyediakan kalender libur 2026 dan 2027 tanpa tanggal duplikat", () => {
    for (const tahun of [2026, 2027]) {
      const kal = ambilKalenderLibur(tahun);
      expect(kal).not.toBeNull();
      expect(kal!.hari.length).toBeGreaterThan(20);
      const tanggalUnik = new Set(kal!.hari.map((h) => h.tanggal));
      expect(tanggalUnik.size).toBe(kal!.hari.length);
    }
  });
});

describe("layanan cuaca BMKG", () => {
  it("memberi saran map anti-air untuk hujan, tingkat tinggi untuk petir, dan aman untuk cerah", async () => {
    const fixedNow = () => new Date("2026-12-15T03:00:00Z");

    const svcHujan = createBmkgService({ fetcher: async () => buatMockBmkg(), now: fixedNow });
    const hujan = await svcHujan.ambilCuaca({
      kantorId: "jakarta-timur-dukcapil",
      kota: "jakarta-timur",
      kodeAdm4: "31.75.07.1001",
    });
    expect(hujan.tersedia).toBe(true);
    expect(hujan.peringatanBerkas?.bawaMapAntiAir).toBe(true);
    expect(hujan.peringatanBerkas?.tingkat).toBe("waspada");
    expect(hujan.saatIni?.ikonUrl).toBe("https://api-apps.bmkg.go.id/storage/icon/cuaca/hujan%20ringan-am.svg");

    const svcPetir = createBmkgService({
      fetcher: async () => buatMockBmkg({ weather: 95, weather_desc: "Hujan Petir", tp: 10.5 }),
      now: fixedNow,
    });
    const petir = await svcPetir.ambilCuaca({
      kantorId: "jakarta-timur-dukcapil",
      kota: "jakarta-timur",
      kodeAdm4: "31.75.07.1001",
    });
    expect(petir.peringatanBerkas?.tingkat).toBe("tinggi");

    const svcCerah = createBmkgService({
      fetcher: async () => buatMockBmkg({ weather: 1, weather_desc: "Cerah Berawan", tp: 0 }),
      now: fixedNow,
    });
    const cerah = await svcCerah.ambilCuaca({
      kantorId: null,
      kota: "jakarta-timur",
      kodeAdm4: "31.75.07.1001",
    });
    expect(cerah.peringatanBerkas?.bawaMapAntiAir).toBe(false);
    expect(cerah.peringatanBerkas?.tingkat).toBe("aman");
  });

  it("menerapkan cache TTL, singleflight serentak, dan fallback saat upstream gagal", async () => {
    let clockMs = Date.parse("2026-12-15T03:00:00Z");
    const fetcher = vi.fn(async () => buatMockBmkg());
    const svc = createBmkgService({
      fetcher,
      ttlMs: 30 * 60 * 1000,
      errorBackoffMs: 60 * 1000,
      now: () => new Date(clockMs),
    });

    // 4 permintaan serentak harus menyatu menjadi 1 panggilan upstream (singleflight)
    const hasil = await Promise.all(
      Array.from({ length: 4 }, () =>
        svc.ambilCuaca({ kantorId: "jakarta-timur-dukcapil", kota: "jakarta-timur", kodeAdm4: "31.75.07.1001" }),
      ),
    );
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(hasil.every((h) => h.tersedia)).toBe(true);

    // Dalam TTL 30 menit -> tetap dari cache
    clockMs += 10 * 60 * 1000;
    await svc.ambilCuaca({ kantorId: "jakarta-timur-dukcapil", kota: "jakarta-timur", kodeAdm4: "31.75.07.1001" });
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Lewat TTL lalu BMKG error -> tetap pakai data stale terakhir
    clockMs += 25 * 60 * 1000;
    fetcher.mockRejectedValueOnce(new Error("BMKG HTTP 429"));
    const stale = await svc.ambilCuaca({
      kantorId: "jakarta-timur-dukcapil",
      kota: "jakarta-timur",
      kodeAdm4: "31.75.07.1001",
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(stale.tersedia).toBe(true);

    // Gagal tanpa cache sebelumnya -> tersedia: false (tidak melempar 500)
    const svcGagal = createBmkgService({
      fetcher: async () => {
        throw new Error("timeout");
      },
      now: () => new Date(clockMs),
    });
    const kosong = await svcGagal.ambilCuaca({
      kantorId: null,
      kota: "jakarta-pusat",
      kodeAdm4: "31.71.01.1004",
    });
    expect(kosong.tersedia).toBe(false);
    expect(kosong.saatIni).toBeNull();
    expect(kosong.peringatanBerkas).toBeNull();
  });
});

describe("kecamatan DKI & keamanan ekspor CSV", () => {
  it("mencakup 42 kecamatan DKI dan seluruh 21 kantor punya kode ADM4", () => {
    expect(KECAMATAN_DKI).toHaveLength(42);
    expect(new Set(KECAMATAN_DKI.map((k) => k.id)).size).toBe(42);
    for (const k of SEED_KANTOR) {
      expect(KODE_ADM4_KANTOR[k.id], k.id).toMatch(/^31\.\d{2}\.\d{2}\.\d{4}$/);
    }

    const peta = new Map<string, string[]>([["jakarta-timur", ["jakarta-timur-dukcapil", "jakarta-timur-bpjs"]]]);
    const hasil = cariKecamatan({ q: "duren", kantorIdsByKota: peta });
    expect(hasil).toHaveLength(1);
    expect(hasil[0]?.id).toBe("duren-sawit");
    expect(hasil[0]?.kantorIds).toContain("jakarta-selatan-mpp");
  });

  it("mengamankan injeksi rumus dan tanda baca pada sel CSV", () => {
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(escapeCsvCell("+1+1")).toBe("'+1+1");
    expect(escapeCsvCell("-danger")).toBe("'-danger");
    expect(escapeCsvCell("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(escapeCsvCell('Jl. "Merdeka", No. 1')).toBe('"Jl. ""Merdeka"", No. 1"');
    expect(escapeCsvCell(null)).toBe("");
  });
});
