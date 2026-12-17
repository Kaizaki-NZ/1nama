"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import { Button, buttonClass } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { SourceNote } from "@/components/ui/SourceNote";
import { JENIS_LABEL } from "@/lib/data/kantor";
import { formatJarak, tautanGoogleMaps } from "@/lib/peta/rute";
import type { HasilRuteLokasiku } from "@/lib/peta/use-rute-lokasiku";
import { useMeta } from "@/stores/use-meta";
import Link from "next/link";
import { TombolHakWarga } from "@/features/siap/KartuHakWarga";
import { StatusBuka } from "@/features/siap/StatusBuka";
import { DaftarTransit } from "./DaftarTransit";
import { JENIS_SINGKAT, LAYANAN_KANTOR, labelKota, type KantorPeta } from "./data";
import { MODA_LABEL } from "./ikon-kantor";
import { DetailTahapRute, TabOpsiRute } from "./PanduanRuteLokal";

const fmtHari = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 1 });

export function RingkasIndeks({ k }: { k: KantorPeta }) {
  const ix = k.indeks;
  const { indeksMinLaporan } = useMeta();
  if (ix.status === "kurang-data") {
    return (
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone="neutral">Belum cukup laporan</Chip>
          <span className="text-[13px] text-muted">{ix.n} dari minimal {indeksMinLaporan} laporan</span>
          {ix.simulasi && ix.n > 0 && <Chip tone="simulasi">Data simulasi</Chip>}
        </div>
        {ix.simulasi && ix.n > 0 && (
          <p className="text-[12px] text-muted">Angka awal berupa contoh simulasi demo, bukan penilaian resmi instansi.</p>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <Chip tone={ix.status === "sesuai" ? "ok" : "warn"}>{ix.persenTidakDiminta}% bebas pungli</Chip>
        <span className="text-[13px] text-muted">{ix.n} laporan</span>
        {ix.simulasi && <Chip tone="simulasi">Data simulasi</Chip>}
      </div>
      {ix.simulasi && (
        <p className="text-[12px] text-muted">Angka awal berupa contoh simulasi demo, bukan tuduhan atau penilaian resmi instansi.</p>
      )}
    </div>
  );
}

export function WaktuProses({ k }: { k: KantorPeta }) {
  if (k.jenis === "pn") return <p className="text-[14px] text-muted">Waktu proses bervariasi, tergantung jadwal sidang</p>;
  const rata = k.indeks.rataHari;
  return (
    <p className="text-[14px] text-muted">
      {rata !== null && k.indeks.status !== "kurang-data" ? <>Rata-rata {fmtHari(rata)} hr · </> : null}
      resmi {k.slaHari[0] === k.slaHari[1] ? k.slaHari[0] : `${k.slaHari[0]}–${k.slaHari[1]}`} hr
    </p>
  );
}

/** Kartu satu kantor: dipakai sebagai kartu terpilih di peta dan sebagai butir daftar. */
export function KartuKantor({
  k,
  onLapor,
  onMinimalkan,
  onTutup,
  onLihatPeta,
  jarakM = null,
  bayangan = false,
  ruteLokal,
  heading = "h3",
}: {
  k: KantorPeta;
  onLapor: (id: string) => void;
  /** Menyembunyikan kartu ke samping agar peta + rute tampil penuh tanpa membatalkan pilihan kantor. */
  onMinimalkan?: () => void;
  onTutup?: () => void;
  onLihatPeta?: (id: string) => void;
  jarakM?: number | null;
  bayangan?: boolean;
  ruteLokal?: HasilRuteLokasiku;
  heading?: "h2" | "h3";
}) {
  const Heading = heading;
  const [detail, setDetail] = useState(false);
  const idDetail = useId();
  const reduce = useReducedMotion();
  const tautanMaps = tautanGoogleMaps([{ nama: k.nama, kotaLabel: labelKota(k.kota), lokasi: k.lokasi }], "transit");
  const transitPertama = k.transit[0] ?? null;

  return (
    <article
      aria-label={k.nama}
      className={`rounded-card border border-line bg-panel p-5 ${bayangan ? "shadow-card" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone={k.jenis === "pn" ? "court" : "brand"}>{JENIS_SINGKAT[k.jenis]}</Chip>
          <span className="text-[13px] text-muted">{labelKota(k.kota)}</span>
          {jarakM !== null && <Chip tone="ok">±{formatJarak(jarakM)} darimu</Chip>}
        </div>
        {(onMinimalkan || onTutup) && (
          <div className="-m-2 flex shrink-0 items-center gap-0.5">
            {onMinimalkan && (
              <button
                type="button"
                onClick={onMinimalkan}
                aria-label="Sembunyikan kartu ke samping"
                title="Sembunyikan ke samping (rute tetap tampil)"
                className="grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-panel-2 hover:text-text"
              >
                <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M8 5l5 5-5 5M15 4v12" />
                </svg>
              </button>
            )}
            {onTutup && (
              <button
                type="button"
                onClick={onTutup}
                aria-label="Tutup kartu kantor"
                title="Tutup kartu dan hapus rute"
                className="grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-panel-2 hover:text-text"
              >
                <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
                  <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            )}
          </div>
        )}
      </div>

      <Heading className="mt-3 text-[18px] leading-snug font-semibold text-balance">{k.nama}</Heading>
      <p className="mt-1 text-[14px] text-muted">{LAYANAN_KANTOR[k.jenis]}</p>

      <div className="mt-4 space-y-2">
        <StatusBuka status={k.statusBuka} />
        <RingkasIndeks k={k} />
        <WaktuProses k={k} />
        {transitPertama && (
          <p className="text-[13px] text-muted">
            Transit terdekat: <span className="text-text">{transitPertama.nama}</span> ({MODA_LABEL[transitPertama.moda]}, ±{formatJarak(transitPertama.jarakM)})
          </p>
        )}
      </div>

      {/* Pilihan rute dari lokasi warga (TJ+JakLingko, KRL/MRT/LRT, Motor, Mobil) saat "Terdekat dariku" aktif di /peta */}
      {ruteLokal && (ruteLokal.memuat || ruteLokal.opsi.length > 0) && (
        <section aria-label="Rute dari lokasimu" className="mt-4 space-y-2.5 rounded-[12px] border border-line bg-panel-2/70 p-3">
          <p className="text-[12.5px] font-semibold text-text">Rute ke sini dari lokasimu</p>
          <TabOpsiRute
            opsi={ruteLokal.opsi}
            idTerpilih={ruteLokal.idTerpilih}
            onPilih={ruteLokal.pilih}
            memuat={ruteLokal.memuat}
            luarJangkauanTransit={ruteLokal.luarJangkauanTransit}
            jarakJauh={ruteLokal.jarakJauh}
            ringkas
          />
          {ruteLokal.terpilih && (
            <DetailTahapRute
              opsi={ruteLokal.terpilih}
              tautanMaps={tautanGoogleMaps(
                [{ nama: k.nama, kotaLabel: labelKota(k.kota), lokasi: k.lokasi }],
                ruteLokal.terpilih.id === "motor" ? "two-wheeler" : ruteLokal.terpilih.id === "mobil" ? "driving" : "transit",
              )}
              tujuanNama={k.nama}
            />
          )}
        </section>
      )}

      <button
        type="button"
        aria-expanded={detail}
        aria-controls={idDetail}
        onClick={() => setDetail((v) => !v)}
        className="-ml-1 mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-1 text-[14px] font-medium text-accent-text underline-offset-4 hover:underline active:opacity-75"
      >
        {detail ? "Tutup detail" : "Lihat detail"}
        <motion.svg
          viewBox="0 0 16 16"
          className="size-4"
          aria-hidden="true"
          animate={{ rotate: detail ? 90 : 0 }}
          transition={reduce ? { duration: 0 } : { type: "spring", duration: 0.3, bounce: 0 }}
        >
          <path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </motion.svg>
      </button>

      <AnimatePresence initial={false}>
        {detail && (
          <motion.div
            id={idDetail}
            key="detail"
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0.12 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-line pt-4 text-[14px]">
              <dt className="text-muted">Jenis</dt>
              <dd>{JENIS_LABEL[k.jenis]}</dd>
              <dt className="text-muted">Tarif resmi</dt>
              <dd>
                <span className="font-medium">{k.tarif}</span>
                <span className="block text-[13px] text-muted">{k.catatanTarif}</span>
              </dd>
              <dt className="text-muted">Jam</dt>
              <dd>{k.jam}</dd>
              <dt className="text-muted">Alamat</dt>
              <dd>{k.alamat}</dd>
              <dt className="text-muted">Daring</dt>
              <dd>{k.layananDaring}</dd>
            </dl>
            <DaftarTransit transit={k.transit} className="mt-4" />
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Chip tone="simulasi">{k.simulasi ? "Data simulasi" : "Perkiraan, cek ke kantor"}</Chip>
            </div>
            <SourceNote sumber={k.sumber} dicekPada={k.dicekPada} className="mt-2" />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => onLapor(k.id)}>
          Lapor pengalaman
        </Button>
        <TombolHakWarga jenis={k.jenis} kantorId={k.id} />
        {onLihatPeta && (
          <Button variant="secondary" size="sm" onClick={() => onLihatPeta(k.id)}>
            Lihat di peta
          </Button>
        )}
        {tautanMaps && (
          <a
            href={tautanMaps}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass("secondary", "sm")}
          >
            Rute Maps ↗
            <span className="sr-only"> ke {k.nama} (tab baru)</span>
          </a>
        )}
        <Link href={`/peta/${k.id}`} transitionTypes={["nav-forward"]} className={buttonClass("secondary", "sm")}>
          Halaman kantor
        </Link>
      </div>
    </article>
  );
}
