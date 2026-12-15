/*
 * Blok "skala masalah" di Beranda (T9): 2–3 angka tentang seberapa sering nama di dokumen tidak sama, masing-masing
 * dengan sumber dan tanggal cek (AGENTS.md aturan 4).
 *
 * TODO(pemilik proyek): isi `angka`, `sumber` (URL resmi atau publikasi), dan `dicekPada` (yyyy-mm-dd) untuk setiap
 * butir dari sumber yang bisa diverifikasi. JANGAN mengarang angka. Selama ada butir yang belum lengkap, blok ini
 * tidak tampil di build produksi; di `npm run dev` tampil sebagai kotak "TODO: isi angka + sumber".
 * Teks `keterangan` boleh disesuaikan dengan angka yang didapat.
 */
export interface FaktaSkala {
  /** Angka singkat yang tampil besar, misalnya "1 dari 4" atau "12.000+". null = belum diisi. */
  angka: string | null;
  keterangan: string;
  /** URL sumber resmi atau nama publikasi. null = belum diisi. */
  sumber: string | null;
  /** Tanggal sumber dicek, yyyy-mm-dd. null = belum diisi. */
  dicekPada: string | null;
}

export const JUDUL_SKALA = "Masalah ini dialami banyak orang";

export const FAKTA_SKALA: FaktaSkala[] = [
  // TODO: angka tentang permohonan pembetulan atau perubahan data nama di Dukcapil.
  { angka: null, keterangan: "TODO: isi keterangan angka pertama", sumber: null, dicekPada: null },
  // TODO: angka tentang permohonan perubahan nama lewat Pengadilan Negeri.
  { angka: null, keterangan: "TODO: isi keterangan angka kedua", sumber: null, dicekPada: null },
  // TODO (opsional): angka tentang dampak, misalnya berkas CPNS/beasiswa yang ditolak karena beda nama.
  { angka: null, keterangan: "TODO: isi keterangan angka ketiga (opsional, boleh dihapus)", sumber: null, dicekPada: null },
];

/** Butir siap tampil hanya bila angka, sumber, dan tanggal cek terisi. */
export function faktaLengkap(f: FaktaSkala): f is FaktaSkala & { angka: string; sumber: string; dicekPada: string } {
  return !!f.angka && !!f.sumber && !!f.dicekPada && !f.keterangan.startsWith("TODO");
}
