"use client";

import { useState } from "react";
import { ambilBerkas, berkasLokal } from "@/lib/api/berkas";
import { JENIS_LABEL, kantorJenis, type KotaId } from "@/lib/data/kantor";
import type { DiagnoseOptions, Diagnosis } from "@/lib/rules";
import { perluSptjm, susunSptjm, susunSurat } from "@/lib/surat/model";
import { susunPaket, type LangkahPaket } from "@/lib/surat/paket";

const MODA: Record<string, string> = { transjakarta: "TransJakarta", krl: "KRL", mrt: "MRT", lrt: "LRT" };

async function langkahPaket(d: Diagnosis, pilihan: DiagnoseOptions, kota: KotaId, tanggal: string): Promise<LangkahPaket[]> {
  const jalur = d.path === "perubahan" ? "perubahan" : "pembetulan";
  return Promise.all(
    d.steps.map(async (step, i) => {
      // Permintaan checklist hanya memuat jenis kantor, jalur, dan kota (sama dengan halaman ini).
      // Server lambat tidak boleh menahan unduhan: setelah 6 detik pakai checklist lokal.
      const berkas = await ambilBerkas(step.office, jalur, kota, AbortSignal.timeout(6000)).catch(() => berkasLokal(step.office, jalur));
      const k = kantorJenis(kota, step.office);
      const namaKantor = k?.nama ?? JENIS_LABEL[step.office];
      return {
        nomor: i + 1,
        jenis: JENIS_LABEL[step.office],
        tugas: step.task,
        kantor: k && {
          nama: k.nama,
          alamat: k.alamat,
          jam: k.jam,
          tarif: k.tarif,
          sla: `${k.slaHari[0]}–${k.slaHari[1]} hari kerja`,
          transit: k.transit.map((t) => ({ nama: t.nama, moda: MODA[t.moda] ?? t.moda, jarakM: t.jarakM })),
          sumber: k.sumber,
          dicekPada: k.dicekPada,
        },
        butir: berkas.butir.map((b) => ({ label: b.label, wajib: b.wajib })),
        sumberBerkas: `${berkas.sumber}, dicek ${berkas.dicekPada}`,
        surat: susunSurat(d, pilihan, step, namaKantor, "Jakarta", tanggal),
        sptjm: perluSptjm(step, d, pilihan) ? susunSptjm(d, step, "Jakarta", tanggal) : null,
      };
    }),
  );
}

/**
 * Unduh paket berkas PDF (HANDOFF-fitur-v1.2-fe §3.2). PDF dibuat sepenuhnya di browser dengan pdf-lib yang
 * dimuat saat tombol ditekan; nama hanya ada di draf surat dalam file, tidak di nama file atau metadata.
 */
export function UnduhPaket({ d, pilihan, kota }: { d: Diagnosis; pilihan: DiagnoseOptions; kota: KotaId }) {
  const [status, setStatus] = useState<"diam" | "membuat" | "gagal" | "selesai">("diam");

  async function unduh() {
    setStatus("membuat");
    try {
      const sekarang = new Date();
      const tanggal = sekarang.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
      const [langkah, { buatPdfPaket }] = await Promise.all([langkahPaket(d, pilihan, kota, tanggal), import("@/lib/surat/pdf")]);
      const bytes = await buatPdfPaket(susunPaket(langkah, tanggal), sekarang);
      const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "satu-nama-paket-berkas.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setStatus("selesai");
    } catch {
      setStatus("gagal");
    }
  }

  return (
    <div className="mt-6 rounded-card border border-line bg-panel p-5" data-no-print>
      <p className="font-medium">Semua langkah dalam satu PDF</p>
      <p className="mt-1 text-[14px] text-muted">
        Checklist, alamat kantor, halte terdekat, dan draf surat ({d.steps.length} langkah). Dibuat di perangkatmu, tidak diunggah.
      </p>
      <button
        type="button"
        onClick={unduh}
        disabled={status === "membuat"}
        aria-busy={status === "membuat"}
        className="mt-4 inline-flex h-11 items-center rounded-full border border-line bg-panel-2 px-5 text-[15px] font-medium hover:border-steel disabled:opacity-60"
      >
        {status === "membuat" ? "Menyusun PDF…" : "Unduh paket PDF"}
      </button>
      <p className="mt-2 min-h-[1.5em] text-[14px] text-muted" aria-live="polite">
        {status === "selesai" && "PDF tersimpan sebagai satu-nama-paket-berkas.pdf."}
        {status === "gagal" && "PDF belum bisa dibuat. Pakai tombol Cetak draf sebagai gantinya."}
      </p>
    </div>
  );
}
