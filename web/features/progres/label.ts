import type { LangkahProgres, StatusLangkah } from "@/lib/progres/model";
import { DOCS, type OfficeKind } from "@/lib/rules";

const KANTOR_PENDEK: Record<OfficeKind, string> = {
  dukcapil: "Dukcapil",
  sekolah: "Sekolah",
  pn: "Pengadilan Negeri",
  bpjs: "BPJS Kesehatan",
  mpp: "MPP",
};

const labelDok = (id: string) => DOCS.find((d) => d.id === id)?.label ?? id;

/** "KTP-el · Dukcapil" (lengkap) atau "KTP-el" (pendek), seperti di Figma 06. */
export function judulLangkah(l: Pick<LangkahProgres, "docs" | "office">, gaya: "lengkap" | "pendek" = "lengkap"): string {
  const dok = l.docs.map(labelDok).join(" + ");
  return gaya === "pendek" ? dok : `${dok} · ${KANTOR_PENDEK[l.office]}`;
}

/** "2 Des" dari yyyy-mm-dd, tanpa zona waktu agar tanggal tidak bergeser. */
export function tanggalPendek(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y!, m! - 1, d!).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

/** Arti tiap status dalam satu kalimat pendek; tampil di bawah jalur status dan di legenda. */
export const ARTI_STATUS: Record<StatusLangkah, string> = {
  belum: "Belum mulai",
  disiapkan: "Berkas sedang dikumpulkan",
  diserahkan: "Berkas sudah di loket",
  diproses: "Kantor sedang memproses",
  selesai: "Dokumen baru sudah di tangan",
};

/** Teks tombol satu-ketuk untuk maju ke status berikutnya. */
export const AKSI_STATUS: Record<Exclude<StatusLangkah, "belum">, string> = {
  disiapkan: "Berkas sudah siap",
  diserahkan: "Sudah diserahkan",
  diproses: "Sedang diproses",
  selesai: "Sudah selesai",
};
