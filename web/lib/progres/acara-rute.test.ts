import { describe, expect, it } from "vitest";
import { buatIcs } from "./kalender-ics";
import { acaraRute } from "./acara-rute";
import type { Step } from "../rules";

const SENIN = new Date(2026, 11, 21); // Senin 21 Des 2026
const LIBUR = new Set(["2026-12-24", "2026-12-25"]);

describe("acara pengingat rute", () => {
  it("pembetulan: berangkat hari kerja berikutnya, cek hasil kumulatif melompati libur, H-3 tenggat", () => {
    const steps: Step[] = [
      { office: "dukcapil", docs: ["ktp"], task: "Pembetulan KTP" },
      { office: "sekolah", docs: ["ijazah"], task: "Surat keterangan ijazah" },
    ];
    const a = acaraRute(steps, "jakarta-timur", LIBUR, "2027-01-15", SENIN);
    expect(a.map((x) => x.tanggal)).toEqual(["2026-12-22", "2026-12-29", "2027-01-07", "2027-01-12"]);
    expect(a[0]!.jamWib).toBe("08:00");
    expect(a[0]!.catatan).toContain("Bawa:");
    expect(a.at(-1)!.judul).toContain("Tenggat");
  });

  it("jalur pengadilan: pengingat cek hasil berhenti di langkah PN", () => {
    const steps: Step[] = [
      { office: "pn", docs: ["akta"], task: "Permohonan penetapan ganti nama" },
      { office: "dukcapil", docs: ["akta", "kk", "ktp"], task: "Catat perubahan nama" },
    ];
    const a = acaraRute(steps, "jakarta-timur", new Set(), null, SENIN);
    expect(a).toHaveLength(1);
    expect(a[0]!.judul).toContain("Langkah 1");
    expect(a.some((x) => x.judul.includes("Cek hasil"))).toBe(false);
  });

  it("tenggat yang H-3-nya sudah lewat tidak dibuatkan pengingat", () => {
    const steps: Step[] = [{ office: "dukcapil", docs: ["ktp"], task: "Pembetulan KTP" }];
    expect(acaraRute(steps, "jakarta-timur", new Set(), "2026-12-23", SENIN).some((x) => x.judul.includes("Tenggat"))).toBe(false);
  });

  it("file .ics tidak memuat nama warga (hanya kantor dan berkas)", () => {
    const steps: Step[] = [{ office: "dukcapil", docs: ["ktp"], task: "Pembetulan KTP" }];
    const ics = buatIcs(acaraRute(steps, "jakarta-timur", new Set(), null, SENIN), SENIN);
    expect(ics).toContain("Sudin Dukcapil Jakarta Timur");
    expect(ics).not.toMatch(/Nur Hidayah/i);
  });
});
