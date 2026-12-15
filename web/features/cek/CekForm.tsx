"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { BarisHuruf, labelBanding } from "@/components/nama/BarisHuruf";
import { NamaKata } from "@/components/nama/NamaKata";
import { IKON_DOK } from "@/components/nama/ikon-dok";
import { LetakNama } from "@/components/nama/LetakNama";
import { Chip } from "@/components/ui/Chip";
import { KOTA, type KotaId } from "@/lib/data/kantor";
import { align, classify, DOCS, karakterTakLazim, KIND_LABEL, pakaiBandingKata, sesuaiAcuan, tidy, type DocId, type Names } from "@/lib/rules";
import { useCek } from "@/stores/cek";
import { useCekHydrated, useCekView } from "@/stores/use-hydrated";
import { CariKecamatan } from "./CariKecamatan";
import { Pindai } from "./Pindai";

const KEPERLUAN = ["CPNS", "Kuliah", "Kerja", "BPJS", "Lainnya"];

const IKON = IKON_DOK;

/*
 * Tiap dokumen digambar seperti dokumennya: kop dengan nama dokumen, baris nomor yang terkunci ("tidak diminta")
 * bila dokumen itu punya nomor identitas, lalu baris Nama tempat warga mengetik. Pesan privasi disampaikan oleh
 * baris terkunci itu, bukan oleh paragraf.
 */
const BENTUK: Record<DocId, { label: string; nomor?: string; foto?: boolean; luar?: boolean }> = {
  akta: { label: "Akta Kelahiran", luar: true },
  kk: { label: "Kartu Keluarga", nomor: "No. KK" },
  ktp: { label: "KTP-el", nomor: "NIK", foto: true },
  ijazah: { label: "Ijazah terakhir", luar: true },
  bpjs: { label: "Kartu BPJS Kesehatan", nomor: "No. kartu" },
};

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

function hariLagi(iso: string | null): number | null {
  if (!iso) return null;
  const t = new Date(`${iso}T00:00:00`);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((t.getTime() - now.getTime()) / 86_400_000);
}

/** Dokumen yang menjadi acuan saat ini, sama dengan urutan mesin aturan: Akta, lalu KK, lalu KTP-el. */
function acuanDari(names: Names): DocId | null {
  for (const id of ["akta", "kk", "ktp"] as DocId[]) if (tidy(names[id])) return id;
  return null;
}

function Kunci() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <rect x="3" y="7" width="10" height="7" rx="1.5" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
    </svg>
  );
}

function KartuDokumen({ id, peran }: { id: DocId; peran: "acuan" | "wajib" | "opsional" }) {
  const b = BENTUK[id];
  const fieldId = useId();
  const names = useCekView((s) => s.names);
  const setName = useCek((s) => s.setName);
  const [luar, setLuar] = useState(false);
  const nama = names[id] ?? "";
  const ref = acuanDari(names);
  const bandingkan = !!ref && ref !== id && !!tidy(nama);
  const cells = bandingkan ? align(tidy(nama), tidy(names[ref])) : [];
  const kind = bandingkan ? classify(tidy(nama), tidy(names[ref])) : null;
  const sama = kind ? sesuaiAcuan(kind) : false;
  const namaAcuan = ref ? DOCS.find((d) => d.id === ref)!.short : "";
  const takLazim = karakterTakLazim(nama);

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.24, ease: EASE_OUT }}
      className={`overflow-hidden rounded-[16px] border bg-panel ${peran === "acuan" ? "border-brand-strong/35" : "border-line"}`}
    >
      {/* Kop dokumen */}
      {/* Kop dokumen acuan gelap, jadi Akta dan KK langsung terbaca sebagai pembanding. */}
      <div className={`flex items-center gap-3 px-4 py-3 ${peran === "acuan" ? "bg-brand-strong text-bg" : "bg-panel-2"}`}>
        <span className="grid size-10 shrink-0 place-items-center rounded-[8px] bg-bg">
          <Image src={IKON[id]} alt="" width={36} height={32} unoptimized className="h-7 w-8 object-contain" />
        </span>
        <label htmlFor={fieldId} className="min-w-0 flex-1 text-[17px] font-semibold">
          {b.label}
        </label>
        {peran === "acuan" && <span className="rounded-full bg-accent px-2.5 py-0.5 text-[13px] font-semibold text-on-accent">Acuan</span>}
        {peran === "opsional" && <Chip tone="neutral">opsional</Chip>}
      </div>

      <div className="space-y-3 p-4">
        <div className={b.foto ? "grid grid-cols-[1fr_64px] gap-3" : ""}>
          <div className="space-y-2.5">
            {b.nomor && (
              <p className="flex h-9 items-center justify-between rounded-[8px] bg-panel-2 px-3 text-[13px] text-muted">
                <span>{b.nomor}</span>
                <span className="flex items-center gap-1.5">
                  <Kunci />
                  tidak diminta
                </span>
              </p>
            )}
            <div>
              <span aria-hidden="true" className="text-[12px] font-medium text-muted">
                Nama
              </span>
              <input
                id={fieldId}
                value={nama}
                onChange={(e) => setName(id, e.target.value)}
                autoComplete="off"
                spellCheck={false}
                maxLength={60}
                placeholder="Ketik persis seperti tertulis"
                aria-describedby={takLazim.length ? `${fieldId}-tak-lazim` : undefined}
                style={id === "akta" ? { viewTransitionName: "kolom-akta" } : undefined}
                className="mt-1 h-12 w-full rounded-[10px] border border-field bg-bg px-3.5 font-mono text-[17px] tracking-[0.02em] placeholder:font-sans placeholder:text-[15px] placeholder:tracking-normal placeholder:text-muted"
              />
              {/* Peringatan ramah (T15): tidak memblokir, karena dokumen lama bisa saja memuat karakter apa pun. */}
              {takLazim.length > 0 && (
                <p id={`${fieldId}-tak-lazim`} className="mt-1.5 text-[13px] leading-[1.45] text-warn">
                  Ada karakter yang jarang ada di nama: <span className="font-mono">{takLazim.join(" ")}</span>. Cek lagi ketikanmu; kalau
                  memang begitu tertulis, lanjutkan saja.
                </p>
              )}
            </div>
          </div>
          {b.foto && (
            <div aria-hidden="true" className="grid h-[84px] place-items-center self-end rounded-[8px] bg-panel-2 text-muted">
              <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <circle cx="12" cy="9" r="3.5" />
                <path d="M5 20c1.2-3.6 3.8-5.5 7-5.5s5.8 1.9 7 5.5" />
              </svg>
            </div>
          )}
        </div>

        {/* Perbandingan langsung dengan acuan: huruf yang beda menyala saat mengetik. */}
        {bandingkan && (
          <div className="rounded-[10px] bg-panel-2 p-3">
            {pakaiBandingKata(kind) ? (
              <NamaKata nama={nama} acuan={names[ref] ?? ""} kind={kind} size="md" />
            ) : (
              <BarisHuruf cells={cells} size="md" />
            )}
            <p className="mt-2 flex flex-wrap items-center gap-2 text-[13px]">
              <Chip tone={sama ? "ok" : "warn"}>{sama ? "Sama" : KIND_LABEL[kind!]}</Chip>
              <span className="text-muted">dibanding {namaAcuan}</span>
            </p>
            <span className="sr-only">{labelBanding(kind, nama, names[ref] ?? "", cells)}</span>
          </div>
        )}

        <Pindai dok={id} labelDok={b.label} nilaiSekarang={nama} onNama={(n) => setName(id, n)} />

        {b.luar && (
          <label className="flex min-h-11 items-center gap-2.5 text-[14px] text-muted">
            <input type="checkbox" checked={luar} onChange={(e) => setLuar(e.target.checked)} className="size-[18px] accent-brand-strong" />
            Diterbitkan di luar Jakarta
          </label>
        )}
        {luar && (
          <p className="text-[13px] leading-[1.5] text-warn">Biasanya dibetulkan di instansi penerbitnya. Tanyakan dulu ke kantor tujuan.</p>
        )}
        <LetakNama id={id} label={id === "ijazah" ? "Ijazah" : DOCS.find((d) => d.id === id)!.short === "BPJS" ? "kartu BPJS" : DOCS.find((d) => d.id === id)!.short} />
      </div>
    </motion.div>
  );
}

function Ikon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

/** Domisili, keperluan, dan tenggat dalam satu baris ringkas berikon. */
function BarisKonteks() {
  const { kota, keperluan, tenggat, set } = useCekView((s) => s);
  const kotaId = useId();
  const tglId = useId();
  const sisa = hariLagi(tenggat);

  return (
    <div className="grid gap-4 rounded-[16px] bg-panel p-4 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)_minmax(0,0.9fr)] md:gap-5 md:p-5">
      <div>
        <label htmlFor={kotaId} className="flex items-center gap-2 text-[14px] font-medium">
          <Ikon d="M12 21s-6.5-6.2-6.5-11A6.5 6.5 0 0 1 18.5 10c0 4.8-6.5 11-6.5 11zM12 12.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z" />
          Domisili
        </label>
        <div className="relative mt-2">
          <select
            id={kotaId}
            value={kota}
            onChange={(e) => set({ kota: e.target.value as KotaId })}
            className="h-11 w-full appearance-none rounded-[10px] border border-field bg-bg px-3.5 text-[16px]"
          >
            {KOTA.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
          <span aria-hidden="true" className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] text-muted">
            ▼
          </span>
        </div>
        <CariKecamatan onPilih={(k) => set({ kota: k })} />
      </div>

      <fieldset>
        <legend className="flex items-center gap-2 text-[14px] font-medium">
          <Ikon d="M4 8h16v11H4zM9 8V5.5h6V8M4 13h16" />
          Keperluan <span className="font-normal text-muted">(opsional)</span>
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {KEPERLUAN.map((k) => {
            const on = keperluan === k;
            return (
              <label
                key={k}
                className={`relative inline-flex h-11 cursor-pointer items-center rounded-full border px-4 text-[14px] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 ${
                  on ? "border-transparent text-bg" : "border-line bg-bg text-text hover:border-steel"
                }`}
              >
                {on && <motion.span layoutId="keperluan-aktif" className="absolute inset-0 rounded-full bg-brand-strong" aria-hidden="true" />}
                <input
                  type="radio"
                  name="keperluan"
                  value={k}
                  checked={on}
                  onChange={() => set({ keperluan: k })}
                  onClick={() => on && set({ keperluan: null })}
                  className="sr-only"
                />
                <span className="relative">{k}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label htmlFor={tglId} className="flex items-center gap-2 text-[14px] font-medium">
          <Ikon d="M5 6h14v14H5zM5 10h14M9 4v4M15 4v4" />
          Tenggat <span className="font-normal text-muted">(opsional)</span>
        </label>
        <div className="mt-2 flex h-11 items-center gap-3 rounded-[10px] border border-field bg-bg px-3.5 fokus-dalam">
          <input
            id={tglId}
            type="date"
            value={tenggat ?? ""}
            onChange={(e) => set({ tenggat: e.target.value || null })}
            className="min-w-0 flex-1 bg-transparent text-[16px] outline-none"
            aria-describedby={`${tglId}-sisa`}
          />
          <span id={`${tglId}-sisa`} className="shrink-0 text-[13px] text-muted" aria-live="polite">
            {sisa == null ? "" : sisa < 0 ? "sudah lewat" : sisa === 0 ? "hari ini" : `${sisa} hari lagi`}
          </span>
        </div>
      </div>
    </div>
  );
}

/*
 * /cek, visual-first (15 Des 2026): satu layar, tanpa wizard. Yang pertama terlihat adalah dokumennya sendiri;
 * nama diketik di baris Nama tiap dokumen dan huruf yang beda langsung menyala di kartu itu. Konteks (domisili,
 * keperluan, tenggat) satu baris ringkas; aksi di bilah bawah yang menempel.
 */
export function CekForm() {
  const router = useRouter();
  const ready = useCekHydrated();
  const { names, setuju, pakaiBpjs, set } = useCekView((s) => s);
  const kurangi = useReducedMotion();
  const [coba, setCoba] = useState(false);

  const urutan: DocId[] = ["akta", "kk", "ktp", "ijazah", ...(pakaiBpjs ? (["bpjs"] as DocId[]) : [])];
  const terisi = urutan.filter((id) => tidy(names[id])).length;
  const cukup = terisi >= 2;
  const bisa = cukup && setuju;

  function kirim(e: React.FormEvent) {
    e.preventDefault();
    setCoba(true);
    if (!bisa) return;
    router.push("/cek/diagnosis", { transitionTypes: ["nav-forward"] });
  }

  const pesan = coba && !cukup ? "Isi nama di paling sedikit 2 dokumen." : coba && !setuju ? "Centang persetujuan dulu." : "";

  return (
    <form onSubmit={kirim} noValidate aria-busy={!ready}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="text-[clamp(30px,3.4vw,44px)] font-semibold leading-[1.1] tracking-[-0.02em]">Ketik nama dari dokumenmu</h1>
          <p className="mt-2 text-[16px] text-muted md:text-[17px]">Persis seperti tertulis. Huruf yang beda langsung menyala.</p>
        </div>
        <div className="flex items-center gap-2 text-[14px]">
          <span className="text-muted">Coba contoh</span>
          {(["a", "b", "c"] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => useCek.getState().muatContoh(c)}
              className="inline-flex size-11 items-center justify-center rounded-full border border-line bg-panel font-medium transition-colors duration-150 hover:border-steel md:h-10 md:w-auto md:px-4"
            >
              <span className="sr-only md:not-sr-only">Skenario&nbsp;</span>
              {c.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Dokumen lebih dulu: itu yang harus dikerjakan. Konteks menyusul di bawahnya. */}
      <div className="mt-6 grid gap-4 md:grid-cols-2 md:gap-5">
        <KartuDokumen id="akta" peran="acuan" />
        <KartuDokumen id="kk" peran="acuan" />
        <KartuDokumen id="ktp" peran="wajib" />
        <KartuDokumen id="ijazah" peran="opsional" />
        <AnimatePresence initial={false}>{pakaiBpjs && <KartuDokumen key="bpjs" id="bpjs" peran="opsional" />}</AnimatePresence>
        <button
          type="button"
          onClick={() => {
            if (pakaiBpjs) useCek.getState().setName("bpjs", "");
            set({ pakaiBpjs: !pakaiBpjs });
          }}
          aria-pressed={pakaiBpjs}
          className={`flex min-h-16 items-center justify-center gap-2 rounded-[16px] border border-dashed border-line px-4 text-[15px] font-medium transition-colors duration-150 hover:border-steel hover:bg-panel ${
            pakaiBpjs ? "md:col-span-1" : "md:col-span-2"
          }`}
        >
          {pakaiBpjs ? "− Hapus BPJS Kesehatan" : "+ Tambah BPJS Kesehatan"}
        </button>
      </div>

      <div className="mt-6">
        <BarisKonteks />
      </div>

      {/* Bilah aksi: di desktop menempel di bawah layar; di ponsel blok biasa di akhir formulir agar tidak menutupi kartu.
          Latar pekat (isi di belakangnya tidak membayang) dan data-bilah-aksi memasang scroll-padding-bottom di globals.css,
          supaya kolom yang difokus dengan Tab tidak berhenti di balik bilah (WCAG 2.4.11). */}
      <div
        data-bilah-aksi
        className="mt-6 rounded-[16px] border border-line bg-panel p-4 md:sticky md:bottom-0 md:z-20 md:mt-8 md:rounded-b-none md:px-5 md:py-3"
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="hidden items-center gap-2 sm:flex" aria-hidden="true">
            {urutan.map((id) => (
              <span
                key={id}
                className={`grid size-9 place-items-center rounded-[10px] transition-[background-color,opacity] duration-200 ${tidy(names[id]) ? "bg-ok-soft" : "bg-panel-2 opacity-50"}`}
              >
                <Image src={IKON[id]} alt="" width={22} height={20} unoptimized className="h-5 w-6 object-contain" />
              </span>
            ))}
          </div>
          <p className="text-[14px] text-muted" aria-live="polite">
            {pesan || `${terisi} dokumen terisi`}
          </p>
          <label className="flex min-h-11 items-center gap-2.5 text-[14px] md:ml-auto">
            <input type="checkbox" checked={setuju} onChange={(e) => set({ setuju: e.target.checked })} className="size-5 shrink-0 accent-brand-strong" />
            Saya setuju nama saya diproses di perangkat ini saja
          </label>
          <motion.button
            type="submit"
            aria-disabled={!bisa}
            style={{ viewTransitionName: "cta-lanjut" }}
            whileTap={kurangi ? undefined : { scale: 0.97 }}
            className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-7 text-[15px] font-medium sm:w-auto ${
              bisa ? "bg-accent text-on-accent" : "bg-accent/50 text-on-accent/70"
            }`}
          >
            Periksa nama <span aria-hidden="true">→</span>
          </motion.button>
        </div>
      </div>
    </form>
  );
}
