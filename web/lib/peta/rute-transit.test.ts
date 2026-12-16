import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { cariOpsiTransit, type GrafTransit } from "./rute-transit";

const grafNyata: GrafTransit = JSON.parse(readFileSync(resolve(process.cwd(), "public/data/graf-transit.json"), "utf8"));

describe("rute-transit (graf GTFS TransJakarta + JakLingko + KRL/MRT/LRT Jabodetabek)", () => {
  it("menemukan opsi TJ+JakLingko dan KRL dari Tangerang Selatan (Ciputat/BSD) ke Sudin Dukcapil Jakarta Timur", () => {
    const asalTangsel: [number, number] = [-6.295, 106.715]; // dekat Ciputat / Sudimara
    const dukcapilJaktim: [number, number] = [-6.24785, 106.91744];

    const opsi = cariOpsiTransit(grafNyata, asalTangsel, dukcapilJaktim, "Sudin Dukcapil Jakarta Timur");
    expect(opsi.length).toBeGreaterThanOrEqual(1);
    expect(opsi.some((o) => o.id === "rel")).toBe(true);

    for (const o of opsi) {
      expect(o.segmen.length).toBeGreaterThanOrEqual(2);
      expect(o.menitMin).toBeGreaterThan(0);
      expect(o.menitMaks).toBeGreaterThanOrEqual(o.menitMin);
      expect(o.hubs.length).toBeGreaterThanOrEqual(2);
      expect(o.segmen.every((s) => s.titik.length >= 2)).toBe(true);
    }
  });

  it("menemukan rute TransJakarta / JakLingko dan KRL dari Kota Tangerang ke Sudin Dukcapil Jakarta Timur", () => {
    const asalTangerang: [number, number] = [-6.174, 106.665]; // dekat Poris / Batu Ceper Tangerang
    const dukcapilJaktim: [number, number] = [-6.24785, 106.91744];

    const opsi = cariOpsiTransit(grafNyata, asalTangerang, dukcapilJaktim, "Sudin Dukcapil Jakarta Timur");
    expect(opsi.some((o) => o.id === "tj")).toBe(true);
    expect(opsi.some((o) => o.id === "rel")).toBe(true);
  });

  it("menemukan rute langsung/ringkas di dalam DKI (Pasar Minggu ke MPP DKI Kuningan)", () => {
    const pasarMinggu: [number, number] = [-6.284, 106.844];
    const mppDki: [number, number] = [-6.2236, 106.831];

    const opsi = cariOpsiTransit(grafNyata, pasarMinggu, mppDki, "Mal Pelayanan Publik DKI Jakarta");
    const tj = opsi.find((o) => o.id === "tj");
    expect(tj).toBeDefined();
    expect(tj!.jumlahTransit).toBeLessThanOrEqual(1);
    expect(tj!.tarifLabel).toContain("3.500");
  });

  it("menemukan rute TransJakarta dan KRL dari Bogor, Depok, Bekasi, dan Cikarang ke Jakarta Timur", () => {
    const dukcapilJaktim: [number, number] = [-6.24785, 106.91744];
    const kotaPenyangga: Array<[string, [number, number]]> = [
      ["Kota Bogor", [-6.595, 106.795]],
      ["Depok (Margonda)", [-6.375, 106.832]],
      ["Bekasi Kota", [-6.238, 106.995]],
      ["Cikarang", [-6.256, 107.145]],
    ];
    for (const [nama, titik] of kotaPenyangga) {
      const opsi = cariOpsiTransit(grafNyata, titik, dukcapilJaktim, "Sudin Dukcapil Jakarta Timur");
      expect(opsi.some((o) => o.id === "tj"), `${nama} punya opsi TJ`).toBe(true);
      expect(opsi.some((o) => o.id === "rel"), `${nama} punya opsi KRL`).toBe(true);
    }
  });

  it("mengembalikan daftar kosong secara aman bila lokasi jauh di luar Jabodetabek", () => {
    const luarJangkauan: [number, number] = [-7.2575, 112.7521]; // Surabaya
    const dukcapilJaktim: [number, number] = [-6.24785, 106.91744];
    expect(cariOpsiTransit(grafNyata, luarJangkauan, dukcapilJaktim, "Sudin Dukcapil Jakarta Timur")).toEqual([]);
  });
});
