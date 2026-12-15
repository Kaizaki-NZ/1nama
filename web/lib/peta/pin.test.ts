import { describe, expect, it } from "vitest";
import { semuaKantor } from "../data/kantor";
import { geserPinBerdekatan, JARAK_PIN_PX } from "./pin";

describe("geserPinBerdekatan (T12)", () => {
  it("pin di satu kompleks digeser simetris; pin yang berjauhan tidak", () => {
    const g = geserPinBerdekatan([
      { id: "b", lokasi: [-6.17355, 106.81841] },
      { id: "a", lokasi: [-6.17324, 106.81877] },
      { id: "jauh", lokasi: [-6.25, 106.9] },
    ]);
    expect(g.get("a")).toBe(-JARAK_PIN_PX / 2);
    expect(g.get("b")).toBe(JARAK_PIN_PX / 2);
    expect(g.has("jauh")).toBe(false);
  });

  it("Dukcapil dan Sudin Pendidikan Jakarta Pusat (satu kompleks) tidak lagi bertumpuk", () => {
    const kantor = semuaKantor().flatMap((x) => x.kantor);
    const g = geserPinBerdekatan(kantor);
    const a = g.get("jakarta-pusat-dukcapil");
    const b = g.get("jakarta-pusat-sekolah");
    expect(a).toBeDefined();
    expect(b).toBeDefined();
    expect(Math.abs(a! - b!)).toBeGreaterThanOrEqual(JARAK_PIN_PX);
  });
});
