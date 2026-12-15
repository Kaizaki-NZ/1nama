import { diagnose, sesuaiAcuan, tidy, type DiagnoseOptions, type DocId, type Names, type OfficeKind, type Step } from "../rules";

/*
 * Model Pantau Progres (PRD F8). Murni: tanpa React dan tanpa API browser.
 * Status diisi warga sendiri; Satu Nama tidak terhubung ke sistem instansi mana pun.
 */

export type StatusLangkah = "belum" | "disiapkan" | "diserahkan" | "diproses" | "selesai";

export const URUTAN_STATUS: StatusLangkah[] = ["belum", "disiapkan", "diserahkan", "diproses", "selesai"];

export const LABEL_STATUS: Record<StatusLangkah, string> = {
  belum: "Belum",
  disiapkan: "Disiapkan",
  diserahkan: "Diserahkan",
  diproses: "Diproses",
  selesai: "Selesai",
};

/** Kalimat di riwayat: "2 Des · Berkas disiapkan". */
export const RIWAYAT_STATUS: Record<StatusLangkah, string> = {
  belum: "Dikembalikan ke belum",
  disiapkan: "Berkas disiapkan",
  diserahkan: "Diserahkan",
  diproses: "Diproses",
  selesai: "Selesai",
};

export interface Riwayat {
  status: StatusLangkah;
  /** Tanggal lokal yyyy-mm-dd. */
  tanggal: string;
}

export interface LangkahProgres {
  office: OfficeKind;
  docs: DocId[];
  task: string;
  status: StatusLangkah;
  riwayat: Riwayat[];
  /** Nama di dokumen baru, diketik warga saat menandai selesai. */
  namaBaru: Partial<Record<DocId, string>>;
}

export interface Progres {
  versi: 1;
  dimulai: string;
  /** Kota domisili saat mulai; dipakai untuk nama kantor dan ajakan lapor. */
  kota: string;
  /** Nama saat pemantauan dimulai; dasar skor "naik dari". */
  namaAwal: Names;
  pilihan: DiagnoseOptions;
  langkah: LangkahProgres[];
}

export function mulaiProgres(namaAwal: Names, pilihan: DiagnoseOptions, steps: Step[], kota: string, tanggal: string): Progres {
  return {
    versi: 1,
    dimulai: tanggal,
    kota,
    namaAwal: { ...namaAwal },
    pilihan: { ...pilihan },
    langkah: steps.map((s) => ({ office: s.office, docs: [...s.docs], task: s.task, status: "belum", riwayat: [], namaBaru: {} })),
  };
}

/** Ganti status satu langkah dan catat tanggalnya. Status yang sama tidak menambah riwayat. */
export function ubahStatus(p: Progres, i: number, status: StatusLangkah, tanggal: string): Progres {
  const l = p.langkah[i];
  if (!l || l.status === status) return p;
  const langkah = p.langkah.map((x, k) =>
    k === i ? { ...x, status, riwayat: [...x.riwayat, { status, tanggal }], namaBaru: status === "selesai" ? x.namaBaru : {} } : x,
  );
  return { ...p, langkah };
}

/** "Tandai selesai": simpan nama di dokumen baru lalu set status selesai. Kolom kosong diabaikan. */
export function tandaiSelesai(p: Progres, i: number, namaBaru: Partial<Record<DocId, string>>, tanggal: string): Progres {
  const bersih: Partial<Record<DocId, string>> = {};
  for (const [id, v] of Object.entries(namaBaru) as [DocId, string | undefined][]) {
    // Disimpan seperti diketik (spasi dirapikan); perbandingan selalu lewat tidy().
    const t = (v ?? "").trim().replace(/\s+/g, " ");
    if (t && p.langkah[i]?.docs.includes(id)) bersih[id] = t;
  }
  const q = ubahStatus(p, i, "selesai", tanggal);
  return { ...q, langkah: q.langkah.map((x, k) => (k === i ? { ...x, namaBaru: bersih } : x)) };
}

/** Nama terkini: nama awal ditimpa nama baru dari langkah yang sudah selesai. */
export function namaTerkini(p: Progres): Names {
  const n: Names = { ...p.namaAwal };
  for (const l of p.langkah) if (l.status === "selesai") Object.assign(n, l.namaBaru);
  return n;
}

export interface SkorProgres {
  awal: number;
  sekarang: number;
  total: number;
}

function hitung(n: Names, pilihan: DiagnoseOptions) {
  const d = diagnose(n, pilihan);
  return { cocok: d.summary?.matching ?? 0, total: d.summary?.present ?? 0 };
}

export function skorProgres(p: Progres, nama: Names = namaTerkini(p)): SkorProgres {
  const awal = hitung(p.namaAwal, p.pilihan);
  const sekarang = hitung(nama, p.pilihan);
  return { awal: awal.cocok, sekarang: sekarang.cocok, total: sekarang.total };
}

/** Nama acuan (Akta, atau KK bila Akta kosong) dari diagnosis nama awal. */
export function namaAcuan(p: Progres): string {
  const ref = diagnose(p.namaAwal, p.pilihan).reference;
  return ref ? (p.namaAwal[ref] ?? "").trim().replace(/\s+/g, " ") : "";
}

/** Nama baru dianggap cocok bila sama persis dengan acuan setelah dirapikan spasinya. */
export function cocokAcuan(nama: string, acuan: string): boolean {
  return !!tidy(nama) && tidy(nama) === tidy(acuan);
}

export function jumlahSelesai(p: Progres): number {
  return p.langkah.filter((l) => l.status === "selesai").length;
}

/** Langkah pertama yang belum selesai; dipakai untuk ajakan lapor dan fokus. */
export function langkahAktif(p: Progres): number {
  return p.langkah.findIndex((l) => l.status !== "selesai");
}

/** Langkah selesai paling akhir (menurut riwayat), untuk ajakan "Bagaimana pengalamanmu di …?". */
export function selesaiTerakhir(p: Progres): number {
  let pilih = -1;
  let tgl = "";
  p.langkah.forEach((l, i) => {
    const t = l.riwayat.at(-1)?.tanggal ?? "";
    if (l.status === "selesai" && t >= tgl) {
      pilih = i;
      tgl = t;
    }
  });
  return pilih;
}

/** Status sesudah `s` di jalur, atau null bila sudah selesai. Dipakai tombol satu-ketuk "Sudah diserahkan". */
export function statusBerikut(s: StatusLangkah): StatusLangkah | null {
  return URUTAN_STATUS[URUTAN_STATUS.indexOf(s) + 1] ?? null;
}

export type PeranDokumen = "acuan" | "cocok" | "beda";

/** Keadaan tiap dokumen yang diisi, berurutan seperti DOCS: acuan, cocok dengan acuan, atau masih beda. */
export function petaDokumen(nama: Names, pilihan: DiagnoseOptions = {}): { id: DocId; peran: PeranDokumen }[] {
  return diagnose(nama, pilihan)
    .rows.filter((r) => r.name)
    .map((r) => ({ id: r.doc.id, peran: r.isReference ? "acuan" : sesuaiAcuan(r.kind) ? "cocok" : "beda" }));
}

/** Validasi bentuk data dari localStorage; data rusak atau versi lain dibuang. */
export function bacaProgres(nilai: unknown): Progres | null {
  if (!nilai || typeof nilai !== "object") return null;
  const p = nilai as Partial<Progres>;
  if (p.versi !== 1 || !Array.isArray(p.langkah) || typeof p.namaAwal !== "object" || !p.namaAwal) return null;
  const sah = p.langkah.every((l) => l && URUTAN_STATUS.includes(l.status) && Array.isArray(l.docs) && Array.isArray(l.riwayat));
  return sah ? (p as Progres) : null;
}
