/*
 * Isi "Paket berkas" PDF (HANDOFF-fitur-v1.2-fe §3.2): per langkah rute, ringkasan kantor dan halte terdekat,
 * checklist berkas, draf surat permohonan, dan SPTJM bila perlu. Murni: tanpa React, pdf-lib, atau API browser.
 * PDF dibuat di browser; nama hanya masuk ke draf surat (sama seperti layar dan cetak), tidak ke judul atau metadata.
 */
import { TITIK, type DrafSptjm, type DrafSurat } from "./model";

export type GayaBaris = "judul" | "subjudul" | "biasa" | "kecil" | "surat" | "surat-tengah";

export interface Baris {
  teks: string;
  gaya: GayaBaris;
  /** Indentasi dalam satuan ±4 mm. */
  indent?: number;
  /** Ruang kosong sebelum baris, dalam baris. */
  jarak?: number;
  /** Label kolom kiri (mis. "Nama"); teks digambar sejajar setelah titik dua. */
  label?: string;
}

export interface Halaman {
  baris: Baris[];
}

export interface KantorPaket {
  nama: string;
  alamat: string;
  jam: string;
  tarif: string;
  sla: string;
  transit: { nama: string; moda: string; jarakM: number }[];
  sumber: string;
  dicekPada: string;
}

export interface LangkahPaket {
  nomor: number;
  jenis: string;
  tugas: string;
  kantor: KantorPaket | null;
  butir: { label: string; wajib: boolean }[];
  sumberBerkas: string;
  surat: DrafSurat;
  sptjm: DrafSptjm | null;
}

const PENGGANTI: Record<string, string> = {
  "→": "->",
  "←": "<-",
  "≠": "!=",
  "≥": ">=",
  "≤": "<=",
  "×": "x",
  "✓": "v",
  " ": " ",
};
// Karakter di atas U+00FF yang tetap ada di WinAnsi (font standar PDF).
const WINANSI_EKSTRA = new Set([..."–—‘’‚“”„•…€™ŠšŽžŒœŸƒ†‡ˆ‰‹›˜"]);

/** Ganti karakter yang tidak bisa digambar font standar PDF (WinAnsi); sisanya menjadi "?". */
export function amanWinAnsi(s: string): string {
  let hasil = "";
  for (const ch of s.normalize("NFC")) {
    const ganti = PENGGANTI[ch];
    if (ganti !== undefined) hasil += ganti;
    else if (ch === "\n" || ch === "\t") hasil += " ";
    else if ((ch.codePointAt(0) ?? 0) <= 0xff || WINANSI_EKSTRA.has(ch)) hasil += ch;
    else hasil += "?";
  }
  return hasil;
}

const fmtJarak = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} km`);

function halamanSurat(s: DrafSurat): Halaman {
  return {
    baris: [
      { teks: "DRAF · belum ditandatangani", gaya: "kecil" },
      { teks: `Hal: ${s.hal}`, gaya: "surat", jarak: 1 },
      { teks: "Kepada Yth.", gaya: "surat", jarak: 1 },
      { teks: `Kepala ${s.kepada}`, gaya: "surat" },
      { teks: "di tempat", gaya: "surat" },
      { teks: "Dengan hormat, saya yang bertanda tangan di bawah ini:", gaya: "surat", jarak: 1 },
      ...s.identitas.map((b) => ({ label: b.label, teks: b.nilai, gaya: "surat" as const, indent: 1 })),
      { teks: s.isi, gaya: "surat", jarak: 1 },
      { teks: "Lampiran:", gaya: "surat", jarak: 1 },
      ...s.lampiran.map((l, i) => ({ teks: `${i + 1}. ${l}`, gaya: "surat" as const, indent: 1 })),
      { teks: "Demikian permohonan ini saya sampaikan. Atas perhatiannya saya ucapkan terima kasih.", gaya: "surat", jarak: 1 },
      { teks: s.penanda, gaya: "surat", jarak: 2 },
      { teks: "Hormat saya,", gaya: "surat" },
      { teks: `( ${s.identitas[0]?.nilai ?? TITIK} )`, gaya: "surat", jarak: 4 },
    ],
  };
}

function halamanSptjm(s: DrafSptjm): Halaman {
  return {
    baris: [
      { teks: "DRAF · belum ditandatangani", gaya: "kecil" },
      { teks: s.judul.toUpperCase(), gaya: "surat-tengah", jarak: 1 },
      { teks: "Yang bertanda tangan di bawah ini:", gaya: "surat", jarak: 1 },
      ...s.identitas.map((b) => ({ label: b.label, teks: b.nilai, gaya: "surat" as const, indent: 1 })),
      { teks: "Dengan ini menyatakan dengan sebenarnya bahwa:", gaya: "surat", jarak: 1 },
      ...s.pernyataan.map((p, i) => ({ teks: `${i + 1}. ${p}`, gaya: "surat" as const, indent: 1 })),
      { teks: "Demikian pernyataan ini saya buat dengan sadar dan tanpa paksaan dari pihak mana pun.", gaya: "surat", jarak: 1 },
      { teks: s.penanda, gaya: "surat", jarak: 2 },
      { teks: "Yang membuat pernyataan,", gaya: "surat" },
      { teks: "[ meterai Rp10.000 ]", gaya: "kecil", jarak: 1 },
      { teks: `( ${s.identitas[0]?.nilai ?? TITIK} )`, gaya: "surat", jarak: 2 },
      { teks: `Saksi 1: ( ${TITIK} )      Saksi 2: ( ${TITIK} )`, gaya: "surat", jarak: 3 },
    ],
  };
}

/** Susun halaman paket: satu halaman sampul, lalu per langkah: ringkasan kantor + checklist, surat, dan SPTJM bila perlu. */
export function susunPaket(langkah: LangkahPaket[], dibuatPada: string): Halaman[] {
  const sampul: Halaman = {
    baris: [
      { teks: "Paket berkas Satu Nama", gaya: "judul" },
      { teks: `Dibuat ${dibuatPada} di perangkatmu. File ini tidak dikirim ke server mana pun.`, gaya: "kecil", jarak: 0.5 },
      { teks: "Urutan kunjungan", gaya: "subjudul", jarak: 1.5 },
      ...langkah.map((l) => ({
        teks: `${l.nomor}. ${l.kantor?.nama ?? l.jenis}: ${l.tugas}`,
        gaya: "biasa" as const,
        indent: 1,
      })),
      { teks: "Datangi sesuai nomor. Bawa dokumen asli dan fotokopinya; tanda tangani draf surat di kantor bila diminta.", gaya: "biasa", jarak: 1 },
      {
        teks: "Prototipe Techcomfest 2027. Bukan situs resmi pemerintah, bukan nasihat hukum. Cocokkan dengan standar pelayanan kantor tujuan.",
        gaya: "kecil",
        jarak: 1,
      },
    ],
  };

  const halaman: Halaman[] = [sampul];
  for (const l of langkah) {
    const k = l.kantor;
    const info: Baris[] = [
      { teks: `Langkah ${l.nomor} · ${l.jenis}`, gaya: "kecil" },
      { teks: k?.nama ?? l.jenis, gaya: "judul", jarak: 0.3 },
      { teks: l.tugas, gaya: "biasa", jarak: 0.3 },
    ];
    if (k) {
      info.push(
        { teks: `Alamat: ${k.alamat}`, gaya: "biasa", jarak: 1 },
        { teks: `Jam: ${k.jam}`, gaya: "biasa" },
        { teks: `Tarif resmi: ${k.tarif} · Janji proses: ${k.sla}`, gaya: "biasa" },
      );
      if (k.transit.length) {
        info.push({ teks: "Angkutan umum terdekat", gaya: "subjudul", jarak: 1 });
        info.push(...k.transit.map((t) => ({ teks: `• ${t.nama} (${t.moda}, ±${fmtJarak(t.jarakM)})`, gaya: "biasa" as const, indent: 1 })));
      }
      info.push({ teks: `Sumber: ${k.sumber} · dicek ${k.dicekPada}`, gaya: "kecil", jarak: 0.5 });
    }
    info.push({ teks: "Checklist berkas", gaya: "subjudul", jarak: 1 });
    info.push(...l.butir.map((b) => ({ teks: `[  ] ${b.label}${b.wajib ? "" : " (bila perlu)"}`, gaya: "biasa" as const, indent: 1 })));
    info.push({ teks: `Sumber checklist: ${l.sumberBerkas}`, gaya: "kecil", jarak: 0.5 });
    halaman.push({ baris: info }, halamanSurat(l.surat));
    if (l.sptjm) halaman.push(halamanSptjm(l.sptjm));
  }
  return halaman;
}
