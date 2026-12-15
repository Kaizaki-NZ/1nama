import { describe, expect, it } from "vitest";
import { kandidatNama, rapikanNama } from "./nama";

describe("kandidat nama dari teks OCR", () => {
  it("KTP-el: nilai setelah label Nama, berhenti sebelum field berikutnya", () => {
    const teks = `PROVINSI DKI JAKARTA
JAKARTA TIMUR
NIK : 3175xxxxxxxxxxxx
Nama : NUR HIDAYA
Tempat/Tgl Lahir : JAKARTA, 12-03-1998
Jenis Kelamin : PEREMPUAN`;
    expect(kandidatNama(teks, "ktp")[0]).toBe("NUR HIDAYA");
  });

  it("label rusak OCR (Narna, titik koma) tetap dikenali", () => {
    expect(kandidatNama("Narna ; SITI NURHALIZA\nAlamat : JL. MAWAR", "ktp")[0]).toBe("SITI NURHALIZA");
  });

  it("nilai di baris berikutnya bila baris label kosong", () => {
    expect(kandidatNama("Nama Lengkap\nDEWI LESTARI\nNo. Peserta 000123", "bpjs")[0]).toBe("DEWI LESTARI");
  });

  it("Akta: nama setelah 'telah lahir', berhenti di 'anak ke'", () => {
    const teks = "Bahwa di JAKARTA pada tanggal dua belas Maret\ntahun seribu sembilan ratus sembilan puluh delapan telah lahir\nNUR HIDAYAH anak ke-satu, perempuan dari ayah";
    expect(kandidatNama(teks, "akta")[0]).toBe("NUR HIDAYAH");
  });

  it("KK: Nama Kepala Keluarga didahulukan untuk dokumen KK", () => {
    const teks = "KARTU KELUARGA\nNo. 3175000000000001\nNama Kepala Keluarga : AHMAD SUBARJO\nAlamat : JL. KENANGA";
    expect(kandidatNama(teks, "kk")[0]).toBe("AHMAD SUBARJO");
  });

  it("Nama Ibu / Nama Sekolah tidak dianggap nama pemilik", () => {
    const teks = "Nama Sekolah : SMA NEGERI 1\nNama : RINA AGUSTINA\nNama Orang Tua : BUDI SANTOSO";
    expect(kandidatNama(teks, "ijazah")).toEqual(["RINA AGUSTINA"]);
  });

  it("cadangan baris kapital, tanpa kop dan tanpa duplikat", () => {
    expect(kandidatNama("KARTU INDONESIA SEHAT\nMUHAMMAD RIZKI\n0001234567890", "bpjs")).toEqual(["MUHAMMAD RIZKI"]);
    expect(kandidatNama("REPUBLIK INDONESIA\nPROVINSI DKI JAKARTA", "ktp")).toEqual([]);
  });

  it("gelar dan apostrof dipertahankan, angka dan simbol dibuang", () => {
    expect(rapikanNama("  Dr. ABDUL MU’IN, S.Kom 1| ")).toBe("Dr. ABDUL MU'IN, S.Kom");
  });
});
