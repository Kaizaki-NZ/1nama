"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Chip, type ChipTone } from "@/components/ui/Chip";
import { PageHeading } from "@/components/ui/PageHeading";
import { useDiagnosis } from "@/features/cek/useDiagnosis";
import { LaporDialog } from "@/features/lapor/LaporDialog";
import { IkonKantor } from "@/features/peta/ikon-kantor";
import { kantorJenis, type KotaId } from "@/lib/data/kantor";
import { hapusDataSaya } from "@/lib/data-saya";
import { tanggalLokal } from "@/lib/lapor/model";
import {
  cocokAcuan,
  jumlahSelesai,
  LABEL_STATUS,
  langkahAktif,
  namaAcuan,
  namaTerkini,
  petaDokumen,
  RIWAYAT_STATUS,
  selesaiTerakhir,
  skorProgres,
  statusBerikut,
  URUTAN_STATUS,
  type LangkahProgres,
  type Progres,
  type StatusLangkah,
} from "@/lib/progres/model";
import { diagnose, DOCS } from "@/lib/rules";
import { useCek } from "@/stores/cek";
import { useProgres } from "@/stores/progres";
import { useCekHydrated } from "@/stores/use-hydrated";
import { ArtiStatus, IkonStatus, JalurStatus } from "./JalurStatus";
import { AKSI_STATUS, ARTI_STATUS, judulLangkah, tanggalPendek } from "./label";
import { PapanDokumen } from "./PapanDokumen";
import { TandaiSelesai } from "./TandaiSelesai";

/*
 * Pantau Progres (Figma 06), visual-first: satu papan dokumen yang menjawab "sudah berapa yang cocok",
 * lalu satu kartu per kantor dengan jalur lima status bergambar dan satu tombol untuk status berikutnya.
 * Mengubah status atau tanggal lewat panel tetap tersedia sebagai pilihan kedua.
 */

const NADA_STATUS: Record<StatusLangkah, ChipTone> = {
  belum: "neutral",
  disiapkan: "brand",
  diserahkan: "warn",
  diproses: "warn",
  selesai: "ok",
};

const namaKantor = (kota: string, l: Pick<LangkahProgres, "office">) => kantorJenis(kota as KotaId, l.office)?.nama ?? null;

export function ProgresView() {
  const ready = useCekHydrated();
  const progres = useProgres((s) => s.progres);
  const [pesan, setPesan] = useState<string | null>(null);

  if (!ready) {
    return (
      <div className="max-w-[640px]" aria-busy="true">
        <PageHeading sub="Progres disusun dari rute kantor hasil Cek Nama.">Pantau progres</PageHeading>
        <div className="mt-8 h-[154px] animate-pulse rounded-[16px] border border-dashed border-line bg-panel/60" aria-hidden="true" />
      </div>
    );
  }

  return (
    <>
      <p role="status" className="sr-only">
        {pesan}
      </p>
      {progres ? (
        <Pantau
          progres={progres}
          onKabar={setPesan}
          onHapus={() => {
            // Kosongkan store dulu (keduanya menulis ulang penyimpanan), lalu hapus semua kunci Satu Nama.
            useProgres.setState({ progres: null });
            useCek.getState().hapus();
            hapusDataSaya();
            setPesan("Semua data Satu Nama di perangkat ini sudah dihapus.");
          }}
        />
      ) : (
        <Mulai dihapus={pesan === "Semua data Satu Nama di perangkat ini sudah dihapus."} />
      )}
    </>
  );
}

/* ---------- Belum dimulai ---------- */

function Mulai({ dihapus }: { dihapus: boolean }) {
  const d = useDiagnosis();
  const names = useCek((s) => s.names);
  const pilihan = useCek((s) => s.pilihan);
  const kota = useCek((s) => s.kota);
  const mulai = useProgres((s) => s.mulai);

  if (!d.steps.length) {
    return (
      <div className="max-w-[640px]">
        {dihapus && (
          <p className="mb-8 rounded-[12px] bg-ok-soft px-4 py-3 text-[15px] text-ok">Semua data Satu Nama di perangkat ini sudah dihapus.</p>
        )}
        <PageHeading sub="Progres disusun dari rute kantor hasil Cek Nama.">Belum ada progres</PageHeading>
        {/* Contoh tampilan kartu kantor, supaya warga tahu apa yang akan didapat. */}
        <figure className="mt-8 overflow-hidden rounded-[16px] border border-dashed border-steel bg-panel">
          <div className="flex items-center gap-3 bg-panel-2 px-4 py-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-[8px] bg-bg" aria-hidden="true">
              <IkonKantor jenis="dukcapil" className="size-5" />
            </span>
            <span className="min-w-0 flex-1 text-[17px] font-semibold">KTP-el · Dukcapil</span>
            <Chip tone="simulasi">Contoh</Chip>
          </div>
          <div className="p-4">
            <JalurStatus posisi={2} />
          </div>
          <figcaption className="sr-only">Contoh kartu kantor dengan status Diserahkan.</figcaption>
        </figure>
        <ButtonLink href="/cek" transitionTypes={["nav-forward"]} className="mt-8">
          Cek nama dulu
        </ButtonLink>
      </div>
    );
  }

  const s = diagnose(names, pilihan).summary;
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_auto_1fr] lg:gap-x-12">
      <div className="lg:col-start-1">
        <PageHeading sub="Satu kartu per kantor. Tandai setiap urusanmu maju; tanggalnya tercatat.">Pantau progres</PageHeading>
      </div>
      {s && (
        <div className="lg:col-start-1">
          <PapanDokumen dokumen={petaDokumen(names, pilihan)} cocok={s.matching} total={s.present} judul="Keselarasan nama sekarang" />
        </div>
      )}
      <aside className="space-y-4 lg:sticky lg:top-28 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:self-start">
        <div className="rounded-[16px] border border-line bg-panel p-5">
          <p className="flex items-center gap-3 text-[17px] font-semibold">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft">
              <IkonKunci />
            </span>
            Tersimpan di perangkat ini saja
          </p>
          <p className="mt-3 text-[15px] leading-[1.55] text-muted">
            Nama, status, dan tanggal tidak dikirim ke server. Kamu bisa menghapusnya kapan saja.
          </p>
          <Button
            className="mt-5 w-full"
            onClick={() => mulai(names, pilihan, d.steps, kota, tanggalLokal(new Date()))}
            style={{ viewTransitionName: "cta-lanjut" }}
          >
            Mulai pantau progres
          </Button>
        </div>
        <ArtiStatus className="hidden lg:block" />
      </aside>
      <section aria-labelledby="h-rute" className="lg:col-start-1">
        <h2 id="h-rute" className="text-[20px] font-semibold">
          Kantor yang akan dipantau
        </h2>
        <ol className="mt-4 space-y-3">
          {d.steps.map((st, i) => (
            <li key={st.office} className="overflow-hidden rounded-[16px] border border-line bg-panel">
              <div className="flex items-center gap-3 bg-panel-2 px-4 py-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-[8px] bg-bg" aria-hidden="true">
                  <IkonKantor jenis={st.office} className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-[17px] leading-tight font-semibold">
                    <span className="sr-only">Langkah {i + 1}: </span>
                    {judulLangkah(st)}
                  </h3>
                  <p className="mt-0.5 text-[13px] text-muted">{st.task}</p>
                </div>
              </div>
              <div className="p-4">
                <JalurStatus posisi={0} />
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

/* ---------- Sedang dipantau ---------- */

function Pantau({ progres, onHapus, onKabar }: { progres: Progres; onHapus: () => void; onKabar: (pesan: string) => void }) {
  const ubah = useProgres((s) => s.ubah);
  const selesai = useProgres((s) => s.selesai);
  const [tandai, setTandai] = useState<{ i: number; tanggal: string } | null>(null);
  const [lapor, setLapor] = useState<string | null>(null);
  const acuan = namaAcuan(progres);
  const aktif = langkahAktif(progres);
  const skor = skorProgres(progres);
  const n = jumlahSelesai(progres);
  const semua = n === progres.langkah.length;

  const gantiStatus = (i: number, status: StatusLangkah, tanggal: string) => {
    if (status === "selesai") return setTandai({ i, tanggal });
    ubah(i, status, tanggal);
    onKabar(`${judulLangkah(progres.langkah[i]!)}: ${LABEL_STATUS[status]}, ${tanggalPendek(tanggal)}.`);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
      <div className="min-w-0 space-y-6">
        <PageHeading sub="Ketuk tombol di kartu kantor setiap urusanmu maju.">Progres saya</PageHeading>
        <PapanDokumen
          dokumen={petaDokumen(namaTerkini(progres), progres.pilihan)}
          cocok={skor.sekarang}
          total={skor.total}
          catatan={
            <>
              {skor.sekarang > skor.awal && (
                <span className="rounded-full bg-accent px-3 py-1 font-semibold text-on-accent">
                  naik dari {skor.awal}
                </span>
              )}
              <span className="rounded-full bg-bg/15 px-3 py-1">
                {semua ? "Semua kantor selesai" : `${n} dari ${progres.langkah.length} kantor selesai`}
              </span>
            </>
          }
        />
        <section aria-labelledby="h-kantor">
          <h2 id="h-kantor" className="text-[20px] font-semibold">
            Urusan per kantor
          </h2>
          <LayoutGroup>
            <ol className="mt-4 space-y-4">
              {progres.langkah.map((l, i) => (
                <KartuLangkah
                  key={`${l.office}-${i}`}
                  l={l}
                  no={i + 1}
                  acuan={acuan}
                  aktif={i === aktif}
                  kantor={namaKantor(progres.kota, l)}
                  onUbah={(status, tanggal) => gantiStatus(i, status, tanggal)}
                />
              ))}
            </ol>
          </LayoutGroup>
        </section>
      </div>
      <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
        <Ajakan progres={progres} onLapor={setLapor} />
        <ArtiStatus className="hidden lg:block" />
        <p className="flex gap-3 rounded-[12px] bg-brand-soft p-4 text-[14px] leading-[1.55]">
          <IkonKunci />
          <span>Status ini kamu isi sendiri dan tersimpan di perangkat ini saja. Satu Nama tidak terhubung ke sistem instansi mana pun.</span>
        </p>
        <HapusData onHapus={onHapus} />
      </aside>

      <TandaiSelesai
        progres={progres}
        indeks={tandai?.i ?? null}
        acuan={acuan}
        onTutup={() => setTandai(null)}
        onSimpan={(i, nama) => {
          const tanggal = tandai?.tanggal ?? tanggalLokal(new Date());
          selesai(i, nama, tanggal);
          setTandai(null);
          onKabar(`${judulLangkah(progres.langkah[i]!)}: Selesai, ${tanggalPendek(tanggal)}.`);
        }}
      />
      <LaporDialog kantorId={lapor} onTutup={() => setLapor(null)} />
    </div>
  );
}

function KartuLangkah({
  l,
  no,
  acuan,
  aktif,
  kantor,
  onUbah,
}: {
  l: LangkahProgres;
  no: number;
  acuan: string;
  aktif: boolean;
  kantor: string | null;
  onUbah: (status: StatusLangkah, tanggal: string) => void;
}) {
  const [edit, setEdit] = useState(false);
  const idJudul = useId();
  const selesai = l.status === "selesai";
  const posisi = URUTAN_STATUS.indexOf(l.status);
  const berikut = statusBerikut(l.status);
  const judul = judulLangkah(l);
  const gelap = aktif && !selesai;

  return (
    <motion.li
      layout="position"
      className={`overflow-hidden rounded-[16px] border bg-panel ${gelap ? "border-brand-strong/40" : "border-line"}`}
    >
      {/* Kop kartu: kantor yang sedang dikerjakan digelapkan, yang selesai hijau muda. */}
      <div className={`flex items-center gap-3 px-4 py-3 transition-colors duration-300 ${selesai ? "bg-ok-soft" : gelap ? "bg-brand-strong text-bg" : "bg-panel-2"}`}>
        <span className="grid size-10 shrink-0 place-items-center rounded-[8px] bg-bg text-text" aria-hidden="true">
          {selesai ? <IkonStatus status="selesai" className="size-5 text-ok" /> : <IkonKantor jenis={l.office} className="size-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={idJudul} className="text-[17px] leading-tight font-semibold">
            <span className="sr-only">Langkah {no}: </span>
            {judul}
          </h3>
          {/* text-muted tidak cukup kontras di atas bg-ok-soft, jadi kop kartu selesai memakai warna teks penuh. */}
          {kantor && <p className={`mt-0.5 truncate text-[13px] ${gelap ? "opacity-80" : selesai ? "" : "text-muted"}`}>{kantor}</p>}
        </div>
        {gelap ? (
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-[13px] font-semibold text-on-accent">Sekarang</span>
        ) : (
          <Chip tone={NADA_STATUS[l.status]}>{LABEL_STATUS[l.status]}</Chip>
        )}
      </div>

      <div className="space-y-4 p-4">
        {selesai ? (
          <div className="space-y-2">
            {Object.entries(l.namaBaru).map(([id, nama]) => {
              const cocok = cocokAcuan(nama ?? "", acuan);
              const dok = DOCS.find((d) => d.id === id)?.short ?? id;
              return (
                <p key={id} className={`flex flex-wrap items-center gap-x-2 gap-y-1 rounded-[10px] px-3 py-2 text-[15px] ${cocok ? "bg-ok-soft" : "bg-warn-soft"}`}>
                  <span>Nama di {dok} baru</span>
                  <span className="font-mono font-medium">{nama}</span>
                  <span className={`ml-auto text-[13px] font-medium ${cocok ? "text-ok" : "text-warn"}`}>{cocok ? "Cocok dengan acuan" : "Masih beda dari acuan"}</span>
                </p>
              );
            })}
          </div>
        ) : (
          <>
            <p className="text-[15px]">{l.task}</p>
            <JalurStatus posisi={posisi} />
            <p className="text-[14px] text-muted">
              <span className="font-semibold text-text">
                <span className="sr-only">Status sekarang: </span>
                {LABEL_STATUS[l.status]}
              </span>{" "}
              · {ARTI_STATUS[l.status]}
            </p>
          </>
        )}

        {l.riwayat.length > 0 && (
          <ul className="space-y-1.5 border-l-2 border-line pl-4 text-[13px] text-muted" aria-label={`Riwayat ${judul}`}>
            {l.riwayat.map((r, k) => (
              <li key={k} className="relative">
                <span aria-hidden="true" className="absolute top-[5px] -left-[21px] size-2 rounded-full bg-steel" />
                {tanggalPendek(r.tanggal)} · {RIWAYAT_STATUS[r.status]}
              </li>
            ))}
          </ul>
        )}

        <AnimatePresence initial={false} mode="popLayout">
          {edit ? (
            <PilihStatus
              key="edit"
              kini={l.status}
              onBatal={() => setEdit(false)}
              onSimpan={(status, tanggal) => {
                setEdit(false);
                onUbah(status, tanggal);
              }}
            />
          ) : (
            <motion.div key="tombol" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {berikut && (
                <Button
                  variant={gelap ? "primary" : "secondary"}
                  aria-describedby={idJudul}
                  onClick={() => onUbah(berikut, tanggalLokal(new Date()))}
                >
                  <IkonStatus status={berikut} />
                  {AKSI_STATUS[berikut as Exclude<StatusLangkah, "belum">]}
                </Button>
              )}
              <button
                type="button"
                aria-describedby={idJudul}
                onClick={() => setEdit(true)}
                className="h-11 text-[14px] font-medium text-muted underline decoration-line underline-offset-4 transition-colors hover:text-text hover:decoration-current"
              >
                {selesai ? "Ubah status" : "Ubah status atau tanggal"}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.li>
  );
}

function PilihStatus({
  kini,
  onBatal,
  onSimpan,
}: {
  kini: StatusLangkah;
  onBatal: () => void;
  onSimpan: (status: StatusLangkah, tanggal: string) => void;
}) {
  const hariIni = tanggalLokal(new Date());
  const [status, setStatus] = useState<StatusLangkah>(kini);
  const [tanggal, setTanggal] = useState(hariIni);
  const idTanggal = useId();
  const reduce = useReducedMotion();

  return (
    <motion.fieldset
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="rounded-[12px] border border-line bg-panel-2 p-4"
    >
      <legend className="sr-only">Perbarui status</legend>
      <div role="radiogroup" aria-label="Status" className="flex flex-wrap gap-2">
        {URUTAN_STATUS.map((s) => {
          const on = s === status;
          return (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setStatus(s)}
              className={`relative flex h-11 items-center gap-1.5 rounded-full border px-3.5 text-[14px] font-medium transition-colors ${
                on ? "border-brand-strong text-bg" : "border-line bg-panel hover:border-steel"
              }`}
            >
              {on && <motion.span layoutId="pil-status" className="absolute inset-0 rounded-full bg-brand-strong" aria-hidden="true" />}
              <span className="relative">
                <IkonStatus status={s} />
              </span>
              <span className="relative">{LABEL_STATUS[s]}</span>
            </button>
          );
        })}
      </div>
      <label htmlFor={idTanggal} className="mt-4 block text-[14px] text-muted">
        Tanggal
      </label>
      <input
        id={idTanggal}
        type="date"
        value={tanggal}
        max={hariIni}
        onChange={(e) => setTanggal(e.target.value || hariIni)}
        className="mt-1 h-11 rounded-[10px] border border-field bg-panel px-3 text-[16px]"
      />
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="brand" disabled={status === kini} onClick={() => onSimpan(status, tanggal)}>
          {status === "selesai" ? "Lanjut tandai selesai" : "Simpan"}
        </Button>
        <Button size="sm" variant="secondary" onClick={onBatal}>
          Batal
        </Button>
      </div>
    </motion.fieldset>
  );
}

function Ajakan({ progres, onLapor }: { progres: Progres; onLapor: (id: string) => void }) {
  const i = selesaiTerakhir(progres);
  const k = i >= 0 ? kantorJenis(progres.kota as KotaId, progres.langkah[i]!.office) : null;
  if (!k) return null;
  return (
    <section aria-labelledby="h-ajakan" className="rounded-[16px] bg-panel-2 p-5">
      <h2 id="h-ajakan" className="flex items-start gap-3 text-[17px] leading-snug font-semibold">
        <span className="grid size-10 shrink-0 place-items-center rounded-[8px] bg-bg" aria-hidden="true">
          <IkonKantor jenis={k.jenis} className="size-5" />
        </span>
        Bagaimana pengalamanmu di {k.nama}?
      </h2>
      <p className="mt-2 text-[14px] text-muted">Lapor anonim dalam 30 detik. Membantu warga lain.</p>
      <Button variant="brand" size="sm" className="mt-4" onClick={() => onLapor(k.id)}>
        Beri laporan
      </Button>
    </section>
  );
}

function HapusData({ onHapus }: { onHapus: () => void }) {
  const [yakin, setYakin] = useState(false);
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {yakin ? (
        <motion.div
          key="yakin"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="rounded-[12px] border border-bad/40 bg-warn-soft p-4"
          role="alertdialog"
          aria-labelledby="h-hapus"
        >
          <p id="h-hapus" className="text-[15px] font-medium">
            Hapus nama, progres, dan centang berkas dari perangkat ini?
          </p>
          <p className="mt-1 text-[14px] text-muted">Data yang sudah dihapus tidak bisa dikembalikan.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="danger" size="sm" onClick={onHapus} autoFocus>
              Ya, hapus semua
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setYakin(false)}>
              Batal
            </Button>
          </div>
        </motion.div>
      ) : (
        <motion.button
          key="tombol"
          type="button"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setYakin(true)}
          className="h-12 w-full rounded-full bg-warn-soft text-[15px] font-medium text-bad transition-colors hover:bg-bad hover:text-bg"
        >
          Hapus semua data saya
        </motion.button>
      )}
    </AnimatePresence>
  );
}

/* ---------- Kecil ---------- */

function IkonKunci() {
  return (
    <svg viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
      <rect x="4" y="9" width="12" height="8.5" rx="2" />
      <path d="M7 9V6.5a3 3 0 0 1 6 0V9" />
    </svg>
  );
}
