import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { amanWinAnsi, susunPaket, type LangkahPaket } from "./paket";
import { bungkus, buatPdfPaket } from "./pdf";

const NAMA = "Nur Hidayah";

const langkah: LangkahPaket = {
  nomor: 1,
  jenis: "Dukcapil",
  tugas: "Pembetulan KTP",
  kantor: {
    nama: "Sudin Dukcapil Jakarta Timur",
    alamat: "Jl. Contoh No. 5",
    jam: "Sen–Kam 07.30–16.00",
    tarif: "Rp 0",
    sla: "1–3 hari kerja",
    transit: [{ nama: "Halte A", moda: "TransJakarta", jarakM: 160 }],
    sumber: "kependudukancapil.jakarta.go.id",
    dicekPada: "2026-12-04",
  },
  butir: [
    { label: "KTP-el asli", wajib: true },
    { label: "Akta perkawinan bila ada", wajib: false },
  ],
  sumberBerkas: "Data simulasi prototipe, dicek 2026-11-30",
  surat: {
    hal: "Permohonan pembetulan nama",
    kepada: "Sudin Dukcapil Jakarta Timur",
    identitas: [{ label: "Nama", nilai: NAMA }],
    isi: "mengajukan pembetulan nama → sesuai Akta.",
    lampiran: ["Fotokopi KTP-el"],
    penanda: "Jakarta, 15 Desember 2026",
  },
  sptjm: {
    judul: "Surat Pernyataan Tanggung Jawab Mutlak Kebenaran Data",
    identitas: [{ label: "Nama", nilai: NAMA }],
    pernyataan: ["Nama saya yang benar adalah Nur Hidayah."],
    penanda: "Jakarta, 15 Desember 2026",
  },
};

describe("paket berkas PDF", () => {
  it("amanWinAnsi mengganti karakter di luar WinAnsi", () => {
    expect(amanWinAnsi("A → B ≠ C – Ç")).toBe("A -> B != C – Ç");
    expect(amanWinAnsi("日本")).toBe("??");
  });

  it("susunPaket: sampul, info kantor, surat, lalu SPTJM", () => {
    const h = susunPaket([langkah, { ...langkah, nomor: 2, sptjm: null }], "15 Desember 2026");
    expect(h).toHaveLength(1 + 3 + 2);
    const teks = (i: number) => h[i]!.baris.map((b) => b.teks).join("\n");
    expect(teks(0)).toContain("1. Sudin Dukcapil Jakarta Timur: Pembetulan KTP");
    expect(teks(0)).toContain("Bukan situs resmi pemerintah");
    expect(teks(1)).toContain("[  ] Akta perkawinan bila ada (bila perlu)");
    expect(teks(1)).toContain("Halte A (TransJakarta, ±160 m)");
    expect(teks(2)).toContain(`( ${NAMA} )`);
    expect(h[2]!.baris.find((b) => b.label === "Nama")?.teks).toBe(NAMA);
    expect(teks(3)).toContain("meterai Rp10.000");
    // Sampul tidak memuat nama warga.
    expect(teks(0)).not.toContain(NAMA);
  });

  it("bungkus memotong per kata sesuai lebar", async () => {
    const font = await (await PDFDocument.create()).embedFont(StandardFonts.Helvetica);
    const baris = bungkus("satu dua tiga empat lima enam tujuh", font, 10, 60);
    expect(baris.length).toBeGreaterThan(1);
    for (const b of baris) expect(font.widthOfTextAtSize(b, 10)).toBeLessThanOrEqual(60);
    expect(baris.join(" ")).toBe("satu dua tiga empat lima enam tujuh");
  });

  it("buatPdfPaket menghasilkan PDF A4 tanpa nama di metadata", async () => {
    const bytes = await buatPdfPaket(susunPaket([langkah], "15 Desember 2026"), new Date("2026-12-15T10:00:00Z"));
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(4);
    expect(Math.round(doc.getPage(0).getWidth())).toBe(595);
    expect(doc.getTitle()).toBe("Paket berkas Satu Nama");
    const meta = [doc.getTitle(), doc.getSubject(), doc.getAuthor(), doc.getKeywords(), doc.getCreator()].join(" ");
    expect(meta).not.toContain(NAMA);
  });
});
