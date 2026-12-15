import { describe, expect, it } from "vitest";
import { kantorById } from "../data/kantor";
import { dekodePolyline, formatDurasi, formatDurasiMacet, formatJarak, jarakHaversineM, ruasAntara, ruteUrut, tautanGoogleMaps } from "./rute";

describe("dekodePolyline", () => {
  it("mendekode contoh resmi algoritme polyline", () => {
    expect(dekodePolyline("_p~iF~ps|U_ulLnnqC_mqNvxq`@")).toEqual([
      [38.5, -120.2],
      [40.7, -120.95],
      [43.252, -126.453],
    ]);
  });

  it("string kosong menghasilkan daftar kosong", () => {
    expect(dekodePolyline("")).toEqual([]);
  });
});

describe("ruasAntara", () => {
  it("arah sebaliknya memakai garis yang sama dibalik", () => {
    const maju = ruasAntara("jakarta-timur-dukcapil", "jakarta-timur-sekolah")!;
    const balik = ruasAntara("jakarta-timur-sekolah", "jakarta-timur-dukcapil")!;
    expect(maju.jarakM).toBe(balik.jarakM);
    expect(balik.titik).toEqual([...maju.titik].reverse());
  });

  it("garis dimulai dekat kantor asal dan berakhir dekat kantor tujuan", () => {
    const r = ruasAntara("jakarta-timur-dukcapil", "jakarta-timur-sekolah")!;
    const [awalLat, awalLng] = r.titik[0]!;
    const [akhirLat, akhirLng] = r.titik.at(-1)!;
    const [latAsal, lngAsal] = kantorById("jakarta-timur-dukcapil")!.lokasi;
    const [latTujuan, lngTujuan] = kantorById("jakarta-timur-sekolah")!.lokasi;
    // OSRM menempel ke jalan terdekat dari koordinat kantor.
    expect(Math.abs(awalLat - latAsal) + Math.abs(awalLng - lngAsal)).toBeLessThan(0.01);
    expect(Math.abs(akhirLat - latTujuan) + Math.abs(akhirLng - lngTujuan)).toBeLessThan(0.01);
  });

  it("null untuk kantor yang sama atau pasangan tanpa data", () => {
    expect(ruasAntara("jakarta-timur-dukcapil", "jakarta-timur-dukcapil")).toBeNull();
    expect(ruasAntara("jakarta-timur-dukcapil", "jakarta-barat-pn")).toBeNull();
  });

  it("MPP DKI punya rute dari setiap kota (Rute Hemat)", () => {
    for (const kota of ["jakarta-pusat", "jakarta-utara", "jakarta-barat", "jakarta-selatan", "jakarta-timur"]) {
      expect(ruasAntara(`${kota}-dukcapil`, "jakarta-selatan-mpp")?.jarakM).toBeGreaterThan(0);
    }
  });
});

describe("ruteUrut", () => {
  it("membuat ruas berurutan dan melewati kantor yang sama berturut-turut", () => {
    const r = ruteUrut(["jakarta-timur-dukcapil", "jakarta-timur-dukcapil", "jakarta-timur-sekolah", "jakarta-timur-bpjs"]);
    expect(r.map((x) => `${x.dari}>${x.ke}`)).toEqual([
      "jakarta-timur-dukcapil>jakarta-timur-sekolah",
      "jakarta-timur-sekolah>jakarta-timur-bpjs",
    ]);
    expect(r.every((x) => x.ruas !== null)).toBe(true);
  });

  it("satu kantor tidak punya ruas", () => {
    expect(ruteUrut(["jakarta-selatan-mpp"])).toEqual([]);
  });
});

describe("format", () => {
  it("jarak dan durasi", () => {
    expect(formatJarak(740)).toBe("740 m");
    expect(formatJarak(11_634)).toBe("11,6 km");
    expect(formatDurasi(60)).toBe("5 menit");
    expect(formatDurasi(847)).toBe("15 menit");
    expect(formatDurasi(4500)).toBe("1 jam 15 menit");
  });

  it("durasi dengan macet: OSRM ×2 sampai ×3, kelipatan 5 menit (T6)", () => {
    expect(formatDurasiMacet(600)).toBe("20–30 menit");
    expect(formatDurasiMacet(847)).toBe("30–40 menit");
    expect(formatDurasiMacet(60)).toBe("5 menit");
    expect(formatDurasiMacet(1500)).toBe("50 menit–1 jam 15 menit");
  });
});

describe("jarakHaversineM", () => {
  it("mengembalikan 0 untuk titik yang sama dan jarak wajar untuk Jakarta", () => {
    const a: [number, number] = [-6.24785, 106.91744];
    const b: [number, number] = [-6.21401, 106.94472];
    expect(jarakHaversineM(a, a)).toBe(0);
    const d = jarakHaversineM(a, b);
    expect(d).toBeGreaterThan(4000);
    expect(d).toBeLessThan(6000);
  });
});

describe("tautanGoogleMaps", () => {
  it("memakai nama kantor dan kota sebagai tujuan serta tanpa titik awal", () => {
    const url = new URL(
      tautanGoogleMaps([
        { nama: "Sudin Pendidikan Wilayah I Jakarta Timur", kotaLabel: "Jakarta Timur", lokasi: [-6.21401, 106.94472] },
        { nama: "Sudin Dukcapil Jakarta Timur", kotaLabel: "Jakarta Timur", lokasi: [-6.24785, 106.91744] },
      ])!,
    );
    expect(url.origin + url.pathname).toBe("https://www.google.com/maps/dir/");
    expect(url.searchParams.get("destination")).toBe("Sudin Dukcapil Jakarta Timur, DKI Jakarta");
    expect(url.searchParams.get("waypoints")).toBe("Sudin Pendidikan Wilayah I Jakarta Timur, DKI Jakarta");
    expect(url.searchParams.get("travelmode")).toBe("driving");
    expect(url.searchParams.has("origin")).toBe(false);
  });

  it("moda angkutan umum langsung menuju satu tujuan tanpa waypoints", () => {
    const url = new URL(
      tautanGoogleMaps(
        [
          { nama: "Sudin Pendidikan Wilayah I Jakarta Timur", kotaLabel: "Jakarta Timur", lokasi: [-6.21401, 106.94472] },
          { nama: "Sudin Dukcapil Jakarta Timur", kotaLabel: "Jakarta Timur", lokasi: [-6.24785, 106.91744] },
        ],
        "transit",
      )!,
    );
    expect(url.searchParams.get("travelmode")).toBe("transit");
    expect(url.searchParams.get("destination")).toBe("Sudin Pendidikan Wilayah I Jakarta Timur, DKI Jakarta");
    expect(url.searchParams.has("waypoints")).toBe(false);
    expect(url.searchParams.has("origin")).toBe(false);
  });

  it("moda motor tetap mendukung multi-waypoints", () => {
    const url = new URL(
      tautanGoogleMaps(
        [
          { nama: "Mal Pelayanan Publik DKI Jakarta", kotaLabel: "Jakarta Selatan", lokasi: [-6.2236, 106.831] },
          { nama: "Sudin Pendidikan Wilayah I Jakarta Pusat", kotaLabel: "Jakarta Pusat", lokasi: [-6.17355, 106.81841] },
        ],
        "two-wheeler",
      )!,
    );
    expect(url.searchParams.get("travelmode")).toBe("two-wheeler");
    expect(url.searchParams.get("waypoints")).toBe("Mal Pelayanan Publik DKI Jakarta");
    expect(url.searchParams.get("destination")).toBe("Sudin Pendidikan Wilayah I Jakarta Pusat, DKI Jakarta");
  });

  it("kompatibel mundur dengan koordinat mentah dan null bila kosong", () => {
    const url = new URL(tautanGoogleMaps([[-6.2129, 106.944], [-6.215, 106.8695]])!);
    expect(url.searchParams.get("destination")).toBe("-6.215,106.8695");
    expect(url.searchParams.get("waypoints")).toBe("-6.2129,106.944");
    expect(tautanGoogleMaps([])).toBeNull();
  });
});
