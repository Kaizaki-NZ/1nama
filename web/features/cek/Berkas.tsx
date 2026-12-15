"use client";

import { AnimatePresence, motion } from "motion/react";
import { useSearchParams } from "next/navigation";
import { useId, useState, type KeyboardEvent } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { PageHeading } from "@/components/ui/PageHeading";
import { SourceNote } from "@/components/ui/SourceNote";
import { JENIS_LABEL, kantorJenis, type KotaId } from "@/lib/data/kantor";
import type { Step } from "@/lib/rules";
import { useCek } from "@/stores/cek";
import { useCekHydrated } from "@/stores/use-hydrated";
import { TombolHakWarga } from "@/features/siap/KartuHakWarga";
import { DrafBerkas } from "./DrafBerkas";
import { UnduhPaket } from "./UnduhPaket";
import { useBerkas } from "./useBerkas";
import { useDiagnosis } from "./useDiagnosis";

const KEY = "satunama:v1:checklist";

type Centang = Record<string, string[]>;

/** Hanya ID butir (string) yang dipakai; centang versi lama yang menyimpan nomor urut dibuang. */
function bacaCentang(raw: string | null): Centang {
  try {
    const v = JSON.parse(raw ?? "{}") as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(v).map(([k, ids]) => [k, Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : []]),
    );
  } catch {
    return {};
  }
}

/** Centang berkas disimpan di localStorage perangkat; isinya hanya ID butir yang dicentang, tanpa nama. */
function useCentang() {
  // Komponen ini hanya dirender di klien (useSearchParams di bawah Suspense), jadi aman membaca localStorage di sini.
  const [v, setV] = useState<Centang>(() => (typeof window === "undefined" ? {} : bacaCentang(localStorage.getItem(KEY))));
  const toggle = (office: string, i: string) =>
    setV((prev) => {
      const cur = new Set(prev[office] ?? []);
      if (cur.has(i)) cur.delete(i);
      else cur.add(i);
      const next = { ...prev, [office]: [...cur] };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* penyimpanan penuh atau diblokir */
      }
      return next;
    });
  return [v, toggle] as const;
}

export function Berkas() {
  const ready = useCekHydrated();
  const d = useDiagnosis();
  const kota = useCek((s) => s.kota);
  const pilihan = useCek((s) => s.pilihan);
  const langkahParam = Number(useSearchParams().get("langkah") ?? "1");
  const [aktif, setAktif] = useState(Math.max(0, langkahParam - 1));
  const [centang, toggle] = useCentang();
  const tabsId = useId();

  if (!ready) return <div className="min-h-[60vh]" aria-busy="true" />;
  if (!d.steps.length) {
    return (
      <div className="max-w-[560px] py-10">
        <PageHeading sub="Daftar berkas muncul setelah diagnosis dan rute tersusun.">Belum ada berkas untuk disiapkan</PageHeading>
        <ButtonLink href="/cek" transitionTypes={["nav-back"]} className="mt-8">
          Mulai dari langkah 1
        </ButtonLink>
      </div>
    );
  }

  const idx = Math.min(aktif, d.steps.length - 1);
  const step = d.steps[idx]!;
  const jalur = d.path === "perubahan" ? "perubahan" : "pembetulan";
  const tabId = (i: number) => `${tabsId}-tab-${i}`;
  const panelId = `${tabsId}-panel`;

  // Pola tab WAI-ARIA: panah kiri/kanan berpindah dan langsung memilih, Home/End ke ujung.
  function onTabKey(e: KeyboardEvent<HTMLButtonElement>) {
    const n = d.steps.length;
    const tujuan =
      e.key === "ArrowRight" ? (idx + 1) % n : e.key === "ArrowLeft" ? (idx - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (tujuan === null) return;
    e.preventDefault();
    setAktif(tujuan);
    document.getElementById(tabId(tujuan))?.focus();
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_480px] lg:gap-14">
      <div className="min-w-0">
        <PageHeading sub="Centang yang sudah siap. Centang tersimpan di perangkat ini saja.">Berkas &amp; surat</PageHeading>

        <div role="tablist" aria-label="Langkah" className="mt-8 flex flex-wrap gap-2">
          {d.steps.map((s, i) => (
            <button
              key={s.office}
              id={tabId(i)}
              type="button"
              role="tab"
              aria-selected={i === idx}
              aria-controls={panelId}
              tabIndex={i === idx ? 0 : -1}
              onClick={() => setAktif(i)}
              onKeyDown={onTabKey}
              className={`relative h-11 rounded-full px-4 text-[14px] ${i === idx ? "text-bg" : "border border-line bg-panel"}`}
            >
              {i === idx && <motion.span layoutId="berkas-tab" className="absolute inset-0 rounded-full bg-brand-strong" aria-hidden="true" />}
              <span className="relative">
                {i + 1}. {JENIS_LABEL[s.office]}
              </span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="popLayout" initial={false}>
          <PanelBerkas
            key={step.office}
            id={panelId}
            labelledBy={tabId(idx)}
            step={step}
            jalur={jalur}
            kota={kota}
            centang={centang[step.office] ?? []}
            onToggle={(id) => toggle(step.office, id)}
          />
        </AnimatePresence>

        <UnduhPaket d={d} pilihan={pilihan} kota={kota} />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-panel-2 p-5">
          <p className="max-w-[420px] text-[15px]">
            <span className="block font-medium">Sudah ke kantor?</span>
            <span className="text-muted">Tandai tiap langkah dan lihat skor keselarasan naik.</span>
          </p>
          <ButtonLink href="/progres" transitionTypes={["nav-forward"]} size="sm" style={{ viewTransitionName: "cta-lanjut" }}>
            Pantau progres
          </ButtonLink>
        </div>
      </div>

      <DrafBerkas step={step} />
    </div>
  );
}

function PanelBerkas({
  id,
  labelledBy,
  step,
  jalur,
  kota,
  centang,
  onToggle,
}: {
  id: string;
  labelledBy: string;
  step: Step;
  jalur: "pembetulan" | "perubahan";
  kota: KotaId;
  centang: string[];
  onToggle: (id: string) => void;
}) {
  const { berkas, sumber } = useBerkas(step.office, jalur, kota);
  const done = berkas.butir.filter((b) => centang.includes(b.id)).length;
  const total = berkas.butir.length;

  return (
    <motion.section
      id={id}
      role="tabpanel"
      aria-labelledby={labelledBy}
      tabIndex={0}
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -24 }}
      className="mt-6 rounded-card border border-line bg-panel p-5 md:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="font-medium">{kantorJenis(kota, step.office)?.nama ?? JENIS_LABEL[step.office]}</p>
        <Chip tone={done === total ? "ok" : "neutral"}>
          {done} dari {total} siap
        </Chip>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-brand-soft">
        <motion.div className="h-full origin-left bg-ok" animate={{ scaleX: total ? done / total : 0 }} initial={false} />
      </div>
      <ul className="mt-5 space-y-1">
        {berkas.butir.map((b) => {
          const on = centang.includes(b.id);
          return (
            <li key={b.id}>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-[10px] p-2.5 hover:bg-panel-2">
                <input type="checkbox" checked={on} onChange={() => onToggle(b.id)} className="mt-1 size-[18px] shrink-0 accent-ok" />
                <span className={on ? "text-muted line-through" : ""}>
                  {b.label}
                  {!b.wajib && <span className="text-muted"> (bila perlu)</span>}
                  {b.keterangan && <span className="mt-0.5 block text-[14px] text-muted">{b.keterangan}</span>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 space-y-2">
        {!berkas.terverifikasi && (
          <p className="flex items-center gap-2 text-[13px] text-muted">
            <Chip tone="simulasi">Data simulasi</Chip> Ringkasan umum; cocokkan dengan standar pelayanan kantor tujuan.
          </p>
        )}
        <SourceNote sumber={berkas.sumber} dicekPada={berkas.dicekPada} />
        {sumber === "cadangan" && (
          <p className="text-[13px] text-muted" role="status">
            Daftar terbaru dari server belum bisa dimuat. Yang tampil adalah daftar cadangan di perangkat.
          </p>
        )}
      </div>
      <TombolHakWarga jenis={step.office} kantorId={kantorJenis(kota, step.office)?.id} className="mt-5" />
    </motion.section>
  );
}
