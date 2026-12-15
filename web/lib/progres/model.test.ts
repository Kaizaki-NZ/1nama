import { describe, expect, it } from "vitest";
import { diagnose } from "../rules";
import { SKENARIO } from "../data/skenario";
import {
  bacaProgres,
  cocokAcuan,
  jumlahSelesai,
  langkahAktif,
  mulaiProgres,
  namaAcuan,
  namaTerkini,
  selesaiTerakhir,
  petaDokumen,
  skorProgres,
  statusBerikut,
  tandaiSelesai,
  ubahStatus,
} from "./model";

// Skenario A (Figma 06): Akta dan KK "Nur Hidayah", KTP "Nurhidayah", Ijazah "Nur Hidayat".
const NAMA = SKENARIO.a.names;
const awal = () => mulaiProgres(NAMA, {}, diagnose(NAMA).steps, "jakarta-timur", "2026-12-01");

describe("mulaiProgres", () => {
  it("membuat satu langkah per langkah rute, semua berstatus belum", () => {
    const p = awal();
    expect(p.langkah.map((l) => [l.office, l.docs, l.status])).toEqual([
      ["dukcapil", ["ktp"], "belum"],
      ["sekolah", ["ijazah"], "belum"],
    ]);
    expect(skorProgres(p)).toEqual({ awal: 2, sekarang: 2, total: 4 });
  });
});

describe("ubahStatus", () => {
  it("mencatat tanggal setiap perubahan dan mengabaikan status yang sama", () => {
    let p = awal();
    p = ubahStatus(p, 0, "disiapkan", "2026-12-02");
    p = ubahStatus(p, 0, "disiapkan", "2026-12-02");
    p = ubahStatus(p, 0, "diserahkan", "2026-12-03");
    expect(p.langkah[0]!.riwayat).toEqual([
      { status: "disiapkan", tanggal: "2026-12-02" },
      { status: "diserahkan", tanggal: "2026-12-03" },
    ]);
  });

  it("tidak mengubah data asli (immutable)", () => {
    const p = awal();
    ubahStatus(p, 0, "diproses", "2026-12-02");
    expect(p.langkah[0]!.status).toBe("belum");
  });
});

describe("tandaiSelesai", () => {
  it("nama baru yang cocok menaikkan skor 2 → 3 dari 4 (Figma 06)", () => {
    const p = tandaiSelesai(awal(), 0, { ktp: "  Nur  Hidayah " }, "2026-12-05");
    expect(p.langkah[0]!.status).toBe("selesai");
    expect(p.langkah[0]!.namaBaru).toEqual({ ktp: "Nur Hidayah" });
    expect(skorProgres(p)).toEqual({ awal: 2, sekarang: 3, total: 4 });
    expect(jumlahSelesai(p)).toBe(1);
    expect(langkahAktif(p)).toBe(1);
    expect(selesaiTerakhir(p)).toBe(0);
  });

  it("semua langkah selesai dengan nama cocok: 4 dari 4", () => {
    let p = tandaiSelesai(awal(), 0, { ktp: "Nur Hidayah" }, "2026-12-05");
    p = tandaiSelesai(p, 1, { ijazah: "Nur Hidayah" }, "2026-12-09");
    expect(skorProgres(p).sekarang).toBe(4);
    expect(langkahAktif(p)).toBe(-1);
    expect(selesaiTerakhir(p)).toBe(1);
  });

  it("nama baru yang masih beda tidak menaikkan skor", () => {
    const p = tandaiSelesai(awal(), 1, { ijazah: "Nur Hidayat" }, "2026-12-05");
    expect(skorProgres(p).sekarang).toBe(2);
  });

  it("mengabaikan dokumen yang bukan milik langkah itu", () => {
    const p = tandaiSelesai(awal(), 0, { ktp: "Nur Hidayah", ijazah: "Nur Hidayah" }, "2026-12-05");
    expect(namaTerkini(p).ijazah).toBe("Nur Hidayat");
  });

  it("mengembalikan status dari selesai menghapus nama baru", () => {
    let p = tandaiSelesai(awal(), 0, { ktp: "Nur Hidayah" }, "2026-12-05");
    p = ubahStatus(p, 0, "diproses", "2026-12-06");
    expect(skorProgres(p).sekarang).toBe(2);
  });
});

describe("pembantu", () => {
  it("acuan dari Akta dan perbandingan memakai spasi yang dirapikan", () => {
    expect(namaAcuan(awal())).toBe("Nur Hidayah");
    expect(cocokAcuan("Nur  Hidayah", "Nur Hidayah")).toBe(true);
    expect(cocokAcuan("Nurhidayah", "Nur Hidayah")).toBe(false);
    expect(cocokAcuan("", "")).toBe(false);
  });

  it("bacaProgres menolak data rusak atau versi lain", () => {
    expect(bacaProgres(awal())).not.toBeNull();
    expect(bacaProgres(null)).toBeNull();
    expect(bacaProgres({ versi: 2, langkah: [], namaAwal: {} })).toBeNull();
    expect(bacaProgres({ ...awal(), langkah: [{ status: "aneh", docs: [], riwayat: [] }] })).toBeNull();
  });
});

describe("statusBerikut dan petaDokumen", () => {
  it("statusBerikut maju satu langkah dan berhenti di selesai", () => {
    expect(statusBerikut("belum")).toBe("disiapkan");
    expect(statusBerikut("diproses")).toBe("selesai");
    expect(statusBerikut("selesai")).toBeNull();
  });

  it("petaDokumen memberi peran tiap dokumen yang diisi, berurutan seperti DOCS", () => {
    expect(petaDokumen(NAMA)).toEqual([
      { id: "akta", peran: "acuan" },
      { id: "kk", peran: "cocok" },
      { id: "ktp", peran: "beda" },
      { id: "ijazah", peran: "beda" },
    ]);
    const p = tandaiSelesai(awal(), 0, { ktp: "Nur Hidayah" }, "2026-12-05");
    expect(petaDokumen(namaTerkini(p), p.pilihan).find((d) => d.id === "ktp")?.peran).toBe("cocok");
    expect(petaDokumen({})).toEqual([]);
  });
});
