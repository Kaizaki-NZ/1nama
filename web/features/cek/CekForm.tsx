"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Chip } from "@/components/ui/Chip";
import { LetakNama } from "@/components/nama/LetakNama";
import { PageHeading } from "@/components/ui/PageHeading";
import { KOTA, type KotaId } from "@/lib/data/kantor";
import { classify, DOCS, KIND_LABEL, sesuaiAcuan, tidy, type DocId } from "@/lib/rules";
import { useCek } from "@/stores/cek";
import { useCekHydrated, useCekView } from "@/stores/use-hydrated";

const KEPERLUAN = ["CPNS", "Kuliah", "Kerja", "BPJS", "Lainnya"];

const IKON: Record<DocId, string> = {
  akta: "/img/meja/dok-akta.svg",
  kk: "/img/fee/dok-kk.svg",
  ktp: "/img/meja/dok-ktp.svg",
  ijazah: "/img/meja/dok-ijazah.svg",
  bpjs: "/img/fee/dok-ktp.svg",
};

function hariLagi(iso: string | null): number | null {
  if (!iso) return null;
  const t = new Date(`${iso}T00:00:00`);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((t.getTime() - now.getTime()) / 86_400_000);
}

function KartuDokumen({ id, peran }: { id: DocId; peran: "acuan" | "wajib" | "opsional" }) {
  const doc = DOCS.find((d) => d.id === id)!;
  const fieldId = useId();
  const nama = useCekView((s) => s.names[id] ?? "");
  const setName = useCek((s) => s.setName);
  const [luar, setLuar] = useState(false);
  const label = id === "ijazah" ? "Ijazah terakhir" : doc.label;

  return (
    <motion.div layout="position" className="border-b border-line pb-5" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
      <div className="flex items-center gap-3">
        <Image src={IKON[id]} alt="" width={30} height={28} unoptimized className="h-7 w-8 object-contain" />
        <label htmlFor={fieldId} className="text-[17px] font-medium">
          {label}
        </label>
        {peran === "acuan" && <Chip tone="brand">Acuan</Chip>}
        {peran === "opsional" && <Chip tone="neutral">opsional</Chip>}
      </div>
      <input
        id={fieldId}
        value={nama}
        onChange={(e) => setName(id, e.target.value)}
        autoComplete="off"
        spellCheck={false}
        maxLength={60}
        placeholder="Ketik persis seperti tertulis"
        style={id === "akta" ? { viewTransitionName: "kolom-akta" } : undefined}
        className="mt-3 h-12 w-full rounded-[10px] border border-field bg-panel px-4 font-mono text-[16px] tracking-[0.02em] transition-colors placeholder:font-sans placeholder:text-[15px] placeholder:tracking-normal placeholder:text-muted"
      />
      <LetakNama id={id} label={id === "ijazah" ? "Ijazah" : doc.short === "BPJS" ? "kartu BPJS" : doc.short} />
      {(id === "akta" || id === "ijazah") && (
        <>
          <label className="mt-3 flex items-center gap-2.5 text-[14px] text-muted">
            <input type="checkbox" checked={luar} onChange={(e) => setLuar(e.target.checked)} className="size-[18px] accent-brand-strong" />
            Diterbitkan di luar Jakarta
          </label>
          {luar && (
            <p className="mt-2 text-[13px] leading-[1.5] text-warn">
              Catatan: pembetulan biasanya diurus di instansi yang menerbitkan dokumen ini. Tanyakan ke kantor tujuan sebelum berangkat.
            </p>
          )}
        </>
      )}
    </motion.div>
  );
}

const BAGIAN = [
  { judul: "Keperluan", sub: "Domisili menentukan kantor tujuan. Keperluan dan tenggat membantu menghitung apakah keburu." },
  { judul: "Dokumen acuan", sub: "Akta Kelahiran dan Kartu Keluarga menjadi acuan. Ketik persis seperti tertulis, termasuk spasi dan titik." },
  { judul: "Dokumen lain", sub: "Dokumen yang akan dicocokkan dengan acuan. Isi yang kamu punya saja." },
] as const;

/** Pratinjau dokumen yang ikut berubah saat mengetik (plan/10 §5). Hanya di DOM halaman ini. */
function Pratinjau() {
  const { names, pakaiBpjs } = useCekView((s) => s);
  const acuan = tidy(names.akta) || tidy(names.kk);
  const ids: DocId[] = ["akta", "kk", "ktp", "ijazah", ...(pakaiBpjs ? (["bpjs"] as DocId[]) : [])];
  return (
    <aside aria-label="Pratinjau dokumen" className="rounded-card border border-line bg-panel p-5 lg:sticky lg:top-28 lg:self-start">
      <p className="text-[13px] font-medium text-muted">Pratinjau</p>
      <ul className="mt-3 space-y-3">
        {ids.map((id) => {
          const doc = DOCS.find((d) => d.id === id)!;
          const v = tidy(names[id]);
          const acuanDok = id === "akta" || id === "kk";
          const kind = v && acuan && !acuanDok ? classify(v, acuan) : null;
          return (
            <li key={id} className="flex items-center gap-3">
              <Image src={IKON[id]} alt="" width={26} height={24} unoptimized className="h-6 w-7 shrink-0 object-contain" />
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] text-muted">{id === "ijazah" ? "Ijazah" : doc.label}</span>
                <span className={`block truncate font-mono text-[14px] ${v ? "" : "text-muted"}`}>{v || "belum diisi"}</span>
              </span>
              {acuanDok && v && <Chip tone="brand">Acuan</Chip>}
              {kind && <Chip tone={sesuaiAcuan(kind) ? "ok" : "warn"}>{sesuaiAcuan(kind) ? "Sama" : KIND_LABEL[kind]}</Chip>}
            </li>
          );
        })}
      </ul>
      <p className="mt-4 border-t border-line pt-3 text-[12px] leading-[1.5] text-muted">Hasil lengkap dan jalurnya muncul setelah kamu menekan Periksa nama.</p>
    </aside>
  );
}

export function CekForm() {
  const router = useRouter();
  const ready = useCekHydrated();
  const { names, kota, keperluan, tenggat, setuju, pakaiBpjs, bagian, set } = useCekView((s) => s);
  const kotaId = useId();
  const tglId = useId();
  const judulId = useId();
  const judulRef = useRef<HTMLHeadingElement>(null);
  const pindahFokus = useRef(false);
  const [coba, setCoba] = useState(false);
  const [cobaAcuan, setCobaAcuan] = useState(false);

  const terisi = (Object.values(names) as string[]).filter((v) => v?.trim()).length;
  const cukup = terisi >= 2;
  const bisa = cukup && setuju;
  const adaAcuan = !!(names.akta?.trim() || names.kk?.trim());
  const sisa = hariLagi(tenggat);

  // Setelah pindah bagian lewat tombol, fokus pindah ke judul bagian agar pembaca layar dan keyboard ikut.
  useEffect(() => {
    if (!pindahFokus.current) return;
    pindahFokus.current = false;
    judulRef.current?.focus();
  }, [bagian]);

  function keBagian(b: 1 | 2 | 3) {
    pindahFokus.current = true;
    set({ bagian: b });
  }

  function kirim(e: React.FormEvent) {
    e.preventDefault();
    if (bagian === 1) return keBagian(2);
    if (bagian === 2) {
      setCobaAcuan(true);
      if (adaAcuan) keBagian(3);
      return;
    }
    setCoba(true);
    if (!bisa) return;
    router.push("/cek/diagnosis", { transitionTypes: ["nav-forward"] });
  }

  // Sesi lama (sebelum ada wizard) tidak punya "bagian"; anggap bagian 1.
  const info = BAGIAN[(bagian ?? 1) - 1] ?? BAGIAN[0];

  return (
    <form onSubmit={kirim} noValidate className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-14" aria-busy={!ready}>
      <div className="min-w-0">
        <PageHeading sub="Tiga bagian singkat. Isianmu tersimpan di tab ini saja dan hilang saat tab ditutup.">Nama di dokumenmu</PageHeading>

        {/* Penanda bagian. Bagian yang sudah dilewati bisa dibuka lagi; bagian berikutnya terkunci. */}
        <ol className="mt-8 grid grid-cols-3 gap-2" aria-label="Bagian formulir">
          {BAGIAN.map((b, i) => {
            const n = (i + 1) as 1 | 2 | 3;
            const sekarang = n === bagian;
            const lewat = n < bagian;
            return (
              <li key={b.judul}>
                <button
                  type="button"
                  disabled={!lewat}
                  onClick={() => keBagian(n)}
                  aria-current={sekarang ? "step" : undefined}
                  className="group block w-full text-left disabled:cursor-default"
                >
                  <span className={`block h-1.5 rounded-full ${sekarang ? "bg-accent" : lewat ? "bg-brand-strong" : "bg-line"}`} />
                  <span className={`mt-2 block text-[13px] ${sekarang ? "font-medium text-text" : lewat ? "text-text group-hover:underline" : "text-muted"}`}>
                    {n}. {b.judul}
                    {!lewat && !sekarang && <span className="sr-only">, belum bisa dibuka</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <h2 id={judulId} ref={judulRef} tabIndex={-1} className="mt-8 text-[22px] font-semibold outline-none">
          <span className="font-mono text-[14px] font-normal text-muted">Bagian {bagian} dari 3 · </span>
          {info.judul}
        </h2>
        <p className="mt-2 max-w-[560px] text-[15px] leading-[1.55] text-muted">{info.sub}</p>

        {bagian === 1 && (
        <div className="mt-8 max-w-[480px] space-y-6">
          <div>
            <label htmlFor={kotaId} className="text-[15px] font-medium">
              Domisili
            </label>
            <div className="relative mt-2.5">
              <select
                id={kotaId}
                value={kota}
                onChange={(e) => set({ kota: e.target.value as KotaId })}
                className="h-12 w-full appearance-none rounded-[10px] border border-field bg-panel px-4 text-[16px]"
              >
                {KOTA.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
              <span aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[10px] text-muted">
                ▼
              </span>
            </div>
          </div>

          <fieldset>
            <legend className="text-[15px] font-medium">
              Untuk keperluan apa? <span className="font-normal text-muted">(opsional)</span>
            </legend>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {KEPERLUAN.map((k) => {
                const on = keperluan === k;
                return (
                  <label
                    key={k}
                    className={`relative inline-flex h-11 cursor-pointer items-center rounded-full border px-4 text-[14px] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 ${
                      on ? "border-transparent text-bg" : "border-line bg-panel text-text hover:border-steel"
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
            <label htmlFor={tglId} className="text-[15px] font-medium">
              Tenggat <span className="font-normal text-muted">(opsional)</span>
            </label>
            <div className="mt-2.5 flex h-12 items-center gap-3 rounded-[10px] border border-field bg-panel px-4 fokus-dalam">
              <input
                id={tglId}
                type="date"
                value={tenggat ?? ""}
                onChange={(e) => set({ tenggat: e.target.value || null })}
                className="min-w-0 flex-1 bg-transparent text-[16px] outline-none"
                aria-describedby={`${tglId}-sisa`}
              />
              <span id={`${tglId}-sisa`} className="shrink-0 text-[14px] text-muted" aria-live="polite">
                {sisa == null ? "" : sisa < 0 ? "sudah lewat" : sisa === 0 ? "hari ini" : `${sisa} hari lagi`}
              </span>
            </div>
          </div>

        </div>
        )}

        {bagian === 2 && (
          <div className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            <KartuDokumen id="akta" peran="acuan" />
            <KartuDokumen id="kk" peran="acuan" />
          </div>
        )}

        {bagian === 3 && (
          <>
            <div className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
              <KartuDokumen id="ktp" peran="wajib" />
              <KartuDokumen id="ijazah" peran="opsional" />
              <AnimatePresence initial={false}>{pakaiBpjs && <KartuDokumen key="bpjs" id="bpjs" peran="opsional" />}</AnimatePresence>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 rounded-[14px] border border-dashed border-line px-4 py-4 text-[15px]">
              <button
                type="button"
                onClick={() => {
                  if (pakaiBpjs) useCek.getState().setName("bpjs", "");
                  set({ pakaiBpjs: !pakaiBpjs });
                }}
                className="inline-flex min-h-11 items-center rounded-full px-4 font-medium hover:bg-panel-2"
                aria-pressed={pakaiBpjs}
              >
                {pakaiBpjs ? "− Hapus BPJS Kesehatan" : "+ BPJS Kesehatan"}
              </button>
            </div>

            <div className="mt-8 max-w-[560px] space-y-6">
              <label className="flex gap-3 text-[15px] leading-[1.55]">
                <input
                  type="checkbox"
                  checked={setuju}
                  onChange={(e) => set({ setuju: e.target.checked })}
                  className="mt-0.5 size-5 shrink-0 accent-brand-strong"
                />
                <span>Saya setuju nama saya diproses di perangkat ini. Tidak ada data yang dikirim ke server.</span>
              </label>

              <p className="flex gap-3 rounded-[12px] bg-brand-soft p-5 text-[15px] leading-[1.55]">
                <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-1 size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.4">
                  <circle cx="8" cy="8" r="6.5" />
                  <path d="M8 7.2v4M8 4.8v.2" strokeLinecap="round" />
                </svg>
                NIK dan nomor KK tidak pernah diminta. Nama hilang saat tab ditutup.
              </p>
            </div>
          </>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          {bagian > 1 ? (
            <button
              type="button"
              onClick={() => keBagian((bagian - 1) as 1 | 2)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[15px] font-medium hover:bg-panel-2"
            >
              <span aria-hidden="true">←</span> Kembali
            </button>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap items-center justify-end gap-4">
            <p className="text-[14px] text-muted" aria-live="polite">
              {bagian === 2
                ? cobaAcuan && !adaAcuan
                  ? "Isi nama di Akta atau KK dulu."
                  : ""
                : bagian === 3
                  ? coba && !cukup
                    ? "Isi nama di paling sedikit 2 dokumen."
                    : coba && !setuju
                      ? "Centang persetujuan dulu."
                      : `${terisi} dokumen terisi.`
                  : ""}
            </p>
            {bagian === 3 ? (
              <button
                type="submit"
                aria-disabled={!bisa}
                style={{ viewTransitionName: "cta-lanjut" }}
                className={`inline-flex h-12 items-center rounded-full px-7 text-[15px] font-medium transition-[opacity,transform] active:scale-[0.97] ${
                  bisa ? "bg-accent text-on-accent hover:shadow-accent" : "bg-accent/50 text-on-accent/70"
                }`}
              >
                Periksa nama
              </button>
            ) : (
              <button
                type="submit"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-brand-strong px-7 text-[15px] font-medium text-bg transition-transform active:scale-[0.97]"
              >
                {bagian === 1 ? "Lanjut ke dokumen acuan" : "Lanjut ke dokumen lain"} <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
        </div>

        <p className="mt-6 text-[13px] text-muted">
          Mau melihat contoh?{" "}
          {(["a", "b", "c"] as const).map((c, i) => (
            <span key={c}>
              {i > 0 && " · "}
              <button
                type="button"
                onClick={() => {
                  pindahFokus.current = true;
                  useCek.getState().muatContoh(c);
                }}
                className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-text"
              >
                Skenario {c.toUpperCase()}
              </button>
            </span>
          ))}
        </p>
      </div>

      <Pratinjau />
    </form>
  );
}
