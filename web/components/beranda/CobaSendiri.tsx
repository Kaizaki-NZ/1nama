"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { BarisHuruf, labelBanding } from "@/components/nama/BarisHuruf";
import { NamaKata } from "@/components/nama/NamaKata";
import { Chip, type ChipTone } from "@/components/ui/Chip";
import { align, classify, KIND_LABEL, pakaiBandingKata, tidy, type DocId, type Kind } from "@/lib/rules";
import { useCek } from "@/stores/cek";
import { SegLine } from "./SegLine";

type DokLain = Extract<DocId, "ktp" | "ijazah" | "bpjs">;

const DOK: Record<DokLain, { label: string; kantor: string }> = {
  ktp: { label: "KTP-el", kantor: "Sudin Dukcapil di kotamu" },
  ijazah: { label: "Ijazah", kantor: "sekolah yang menerbitkan ijazah, atau Sudin Pendidikan" },
  bpjs: { label: "Kartu BPJS Kesehatan", kantor: "kantor cabang BPJS Kesehatan" },
};

/* Contoh cepat: satu untuk tiap jenis selisih yang paling sering, semuanya dibanding Akta "Nur Hidayah". */
const ACUAN_CONTOH = tidy("Nur Hidayah");
const CONTOH: { nama: string; dok: DokLain; label: string }[] = [
  { nama: "Nurhidayah", dok: "ktp", label: "spasi" },
  { nama: "Nur Hidayat", dok: "ijazah", label: "huruf" },
  { nama: "Siti Nur Hidayah", dok: "bpjs", label: "beda kata" },
];

const REDAKSIONAL: Kind[] =["spasi", "tanda", "ejaan", "singkatan", "huruf"];

function hasil(kind: Kind | null, dok: DokLain): { tone: ChipTone; jalur: string; isi: string } | null {
  if (!kind) return null;
  const kantor = DOK[dok].kantor;
  if (kind === "cocok") return { tone: "ok", jalur: "Sudah sama", isi: "Nama ini sama dengan Akta. Tidak ada yang perlu diurus." };
  if (kind === "gelar") return { tone: "ok", jalur: "Sudah sama", isi: "Sama setelah gelar dilepas. Gelar bukan bagian nama, jadi tidak perlu dibetulkan." };
  if (REDAKSIONAL.includes(kind)) return { tone: "ok", jalur: "Pembetulan, tanpa sidang", isi: `Ini salah tulis. Dibetulkan di ${kantor}, tanpa sidang.` };
  if (kind === "kata")
    return {
      tone: "warn",
      jalur: "Pilih nama dulu",
      isi: `Beda kata. Kalau kamu ikut nama di Akta, cukup pembetulan di ${kantor}. Kalau mau mengubah nama resmi, jalurnya lewat Pengadilan Negeri.`,
    };
  return { tone: "bad", jalur: "Pastikan dokumennya", isi: "Namanya jauh berbeda. Pastikan dulu dokumen ini memang milikmu." };
}

/*
 * "Coba sendiri" (plan/10 §3 seksi 2). Mesin aturan berjalan langsung di browser saat nama diketik.
 * Tidak ada permintaan jaringan dan tidak ada penyimpanan sampai pembaca menekan "Lanjut periksa":
 * barulah kedua nama masuk ke store /cek (sessionStorage), tidak pernah ke URL.
 */
export function CobaSendiri() {
  const router = useRouter();
  const idAkta = useId();
  const idDok = useId();
  const idNama = useId();
  const [akta, setAkta] = useState("Nur Hidayah");
  const [dok, setDok] = useState<DokLain>("ijazah");
  const [nama, setNama] = useState("Nur Hidayat");
  const setName = useCek((s) => s.setName);

  const acuan = tidy(akta);
  const lain = tidy(nama);
  const lengkap = !!acuan && !!lain;
  const kind = lengkap ? classify(lain, acuan) : null;
  const cells = lengkap ? align(lain, acuan) : [];
  const h = hasil(kind, dok);

  const kurangi = useReducedMotion();

  return (
    <section id="coba" aria-labelledby="h-coba" className="relative scroll-mt-16 py-16 md:scroll-mt-[72px] md:py-24" data-seg>
      <SegLine />
      <div className="page-gutter page-max">
        <div className="grid gap-4 lg:grid-cols-2 lg:items-end lg:gap-16">
          <div>
            <h2 id="h-coba" className="text-section" data-reveal>
              Coba sendiri.
            </h2>
            <p className="mt-4 max-w-[460px] text-[16px] leading-[1.6] text-muted md:text-[17px]" data-reveal>
              Ketik nama di Akta dan di satu dokumen lain. Huruf yang beda dan jalurnya langsung muncul.
            </p>
          </div>
          <p className="flex max-w-[460px] gap-2.5 rounded-[12px] bg-brand-soft px-4 py-3 text-[14px] leading-[1.55] lg:justify-self-end" data-reveal>
            <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <rect x="3" y="7" width="10" height="7" rx="1.5" />
              <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
            </svg>
            Nama diproses di perangkatmu dan tidak dikirim ke mana pun. Tidak perlu daftar.
          </p>
        </div>

        <form
          className="mt-10 grid gap-4 lg:grid-cols-2 lg:gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            setName("akta", akta);
            setName(dok, nama);
            router.push("/cek", { transitionTypes: ["nav-forward"] });
          }}
        >
          {/* Kartu isian */}
          <div className="rounded-card border border-line bg-panel p-5 shadow-card md:p-7">
            <p className="font-mono text-[13px] text-muted">1 · Ketik</p>
            <div className="mt-4 space-y-5">
              <div>
                <label htmlFor={idAkta} className="flex items-center gap-2 text-[15px] font-medium">
                  Nama di Akta Kelahiran <Chip tone="brand">Acuan</Chip>
                </label>
                <input
                  id={idAkta}
                  value={akta}
                  onChange={(e) => setAkta(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={60}
                  className="mt-2.5 h-12 w-full rounded-[10px] border border-field bg-bg px-4 font-mono text-[16px]"
                />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor={idNama} className="text-[15px] font-medium">
                    Nama di
                  </label>
                  <label htmlFor={idDok} className="sr-only">
                    Dokumen pembanding
                  </label>
                  <select
                    id={idDok}
                    value={dok}
                    onChange={(e) => setDok(e.target.value as DokLain)}
                    className="h-10 rounded-[8px] border border-field bg-bg px-2.5 text-[16px] font-medium"
                  >
                    {(Object.keys(DOK) as DokLain[]).map((d) => (
                      <option key={d} value={d}>
                        {DOK[d].label}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  id={idNama}
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={60}
                  className="mt-2.5 h-12 w-full rounded-[10px] border border-field bg-bg px-4 font-mono text-[16px]"
                />
              </div>
              <fieldset className="pt-1">
                <legend className="text-[13px] text-muted">Contoh cepat, dibanding Akta &ldquo;Nur Hidayah&rdquo;</legend>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {CONTOH.map((c) => {
                    const on = tidy(akta) === ACUAN_CONTOH && dok === c.dok && tidy(nama) === tidy(c.nama);
                    return (
                      <button
                        key={c.nama}
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          setAkta("Nur Hidayah");
                          setDok(c.dok);
                          setNama(c.nama);
                        }}
                        className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-[14px] transition-colors duration-150 ${
                          on ? "border-transparent bg-brand-strong text-bg" : "border-line bg-bg hover:border-steel"
                        }`}
                      >
                        <span className="font-mono">{c.nama}</span>
                        <span className={on ? "text-bg/75" : "text-muted"}>· {c.label}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </div>
          </div>

          {/* Kartu hasil */}
          <div className="flex flex-col rounded-card border border-line bg-panel-2 p-5 md:p-7">
            <p className="font-mono text-[13px] text-muted">2 · Hasil</p>
            <div className="mt-4 rounded-[12px] bg-panel p-4">
              {lengkap ? (
                <>
                  {pakaiBandingKata(kind) ? <NamaKata nama={lain} acuan={acuan} kind={kind} size="md" /> : <BarisHuruf cells={cells} size="md" />}
                  <span className="sr-only">{labelBanding(kind, lain, acuan, cells)}</span>
                </>
              ) : (
                <p className="text-[14px] text-muted">Isi kedua nama untuk melihat hasilnya.</p>
              )}
            </div>
            <div aria-live="polite" className="relative mt-5 min-h-[112px] flex-1">
              <AnimatePresence initial={false} mode="wait">
                {h && kind && (
                  <motion.div
                    key={`${kind}-${dok}`}
                    initial={kurangi ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: kurangi ? 0 : 0.18, ease: [0.23, 1, 0.32, 1] }}
                  >
                    <p className="flex flex-wrap items-center gap-2 text-[15px] font-medium">
                      <Chip tone={h.tone}>{h.jalur}</Chip>
                      <span className="text-muted">{KIND_LABEL[kind]}</span>
                    </p>
                    <p className="mt-2.5 text-[16px] leading-[1.55]">{h.isi}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              <p className="text-[13px] text-muted">Punya lima dokumen? Periksa semuanya.</p>
              <button
                type="submit"
                disabled={!lengkap}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 text-[15px] font-medium text-on-accent transition-transform active:scale-[0.97] disabled:opacity-50"
              >
                Lanjut periksa <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
