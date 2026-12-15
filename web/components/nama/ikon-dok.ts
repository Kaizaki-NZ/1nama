import type { DocId } from "@/lib/rules";

/** Gambar kecil tiap dokumen (kartu /cek, papan dokumen /progres). BPJS memakai bentuk kartu KTP. */
export const IKON_DOK: Record<DocId, string> = {
  akta: "/img/meja/dok-akta.svg",
  kk: "/img/fee/dok-kk.svg",
  ktp: "/img/meja/dok-ktp.svg",
  ijazah: "/img/meja/dok-ijazah.svg",
  bpjs: "/img/fee/dok-ktp.svg",
};
