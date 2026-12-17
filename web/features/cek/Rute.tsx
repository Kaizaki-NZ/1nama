"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { Fragment, useMemo, useState, useSyncExternalStore } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeading } from "@/components/ui/PageHeading";
import { SourceNote } from "@/components/ui/SourceNote";
import { LaporDialog } from "@/features/lapor/LaporDialog";
import { DaftarTransit } from "@/features/peta/DaftarTransit";
import { DetailTahapRute, TabOpsiRute } from "@/features/peta/PanduanRuteLokal";
import { kotaDari, labelKota } from "@/features/peta/data";
import { useIndeksKantor } from "@/features/peta/useIndeksKantor";
import { CuacaKantor } from "@/features/siap/Cuaca";
import { TombolHakWarga } from "@/features/siap/KartuHakWarga";
import { useLibur } from "@/features/siap/useLibur";
import { JENIS_LABEL, KOTA, kantorDi, kantorJenis } from "@/lib/data/kantor";
import {
  formatDurasiMacet,
  formatJarak,
  jarakHaversineM,
  ruteUrut,
  tautanGoogleMaps,
  type Titik,
} from "@/lib/peta/rute";
import { useLokasiWarga } from "@/lib/peta/use-lokasi-warga";
import { useRuteLokasiku } from "@/lib/peta/use-rute-lokasiku";
import { gabungMpp, liburTerlewati, perkiraanSelesai, shortOf, type OfficeKind } from "@/lib/rules";
import { useCek } from "@/stores/cek";
import { useCekHydrated } from "@/stores/use-hydrated";
import { PanelRute } from "./PanelRute";
import type { FokusPetaRute, Henti } from "./PetaRute";
import { UnduhKalender } from "./UnduhKalender";
import { useDiagnosis } from "./useDiagnosis";

const MQ_LEBAR = "(min-width: 1024px)";
const langganLebar = (cb: () => void) => {
  const m = window.matchMedia(MQ_LEBAR);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

const EASE = [0.22, 1, 0.36, 1] as const;
const fmtSingkat = (d: Date) => d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export function Rute() {
  const ready = useCekHydrated();
  const d = useDiagnosis();
  const kota = useCek((s) => s.kota);
  const tenggat = useCek((s) => s.tenggat);
  const [hemat, setHemat] = useState(false);
  const [laporKantor, setLaporKantor] = useState<string | null>(null);
  const [versi, setVersi] = useState(0);
  const [aktif, setAktif] = useState<number | null>(1);
  // Langkah 1 terbuka secara default; langkah lainnya ringkas & terbuka saat diklik agar visual tetap lega.
  const [terbuka, setTerbuka] = useState<number | null>(1);
  const [fokus, setFokus] = useState<FokusPetaRute>("kantor");
  const [sinyalFokus, setSinyalFokus] = useState(0);
  const [panelBuka, setPanelBuka] = useState(true);

  const muat = useIndeksKantor(ready, versi);
  const lokasi = useLokasiWarga(() => {
    setFokus("semua");
    setSinyalFokus((n) => n + 1);
  });
  const { libur, aktif: liburAktif } = useLibur();
  const lebar = useSyncExternalStore(langganLebar, () => window.matchMedia(MQ_LEBAR).matches, () => false);

  const kantor = kantorDi(kota);
  const mpp = kantor?.find((k) => k.jenis === "mpp") ?? null;
  const bisaHemat = !!mpp && d.steps.some((s) => s.office === "dukcapil") && d.steps.some((s) => s.office === "bpjs");
  const steps = useMemo(() => (hemat && bisaHemat ? gabungMpp(d.steps, mpp!.loket ?? null) : d.steps), [hemat, bisaHemat, d.steps, mpp]);

  const slaMax = useMemo(() => {
    const out: Partial<Record<OfficeKind, number>> = {};
    kantor?.forEach((k) => (out[k.jenis] = k.slaHari[1]));
    return out;
  }, [kantor]);

  const henti = useMemo<Henti[]>(
    () =>
      steps.flatMap((s, i) => {
        const k = kantorJenis(kota, s.office);
        return k
          ? [
              {
                id: k.id,
                nomor: i + 1,
                nama: k.nama,
                kotaLabel: labelKota(kotaDari(k.id)),
                lokasi: k.lokasi,
                jenis: s.office,
                simulasi: k.simulasi,
                transit: k.transit,
              },
            ]
          : [];
      }),
    [steps, kota],
  );

  const ruas = useMemo(() => ruteUrut(henti.map((h) => h.id)), [henti]);
  const totalAntarkantor = useMemo(() => ruas.reduce((n, r) => n + (r.ruas?.jarakM ?? 0), 0), [ruas]);

  const ruteDariWarga = useRuteLokasiku(lokasi.posisi, henti[0]?.lokasi ?? null, henti[0]?.nama ?? "Langkah 1");

  const stepsDasar = d.steps;
  const hematJarakTeks = useMemo(() => {
    if (!bisaHemat || !lokasi.posisi || !mpp) return null;
    const hitung = (posisi: Titik, list: typeof stepsDasar) => {
      const daftar = list.flatMap((s) => {
        const k = kantorJenis(kota, s.office);
        return k ? [k] : [];
      });
      if (!daftar.length) return 0;
      const keAwal = jarakHaversineM(posisi, daftar[0]!.lokasi);
      const byId = new Map(daftar.map((k) => [k.id, k.lokasi]));
      const antar = ruteUrut(daftar.map((k) => k.id)).reduce(
        (sum, r) => sum + (r.ruas?.jarakM ?? jarakHaversineM(byId.get(r.dari)!, byId.get(r.ke)!)),
        0,
      );
      return keAwal + antar;
    };
    const biasa = hitung(lokasi.posisi, stepsDasar);
    const dgnMpp = hitung(lokasi.posisi, gabungMpp(stepsDasar, mpp.loket ?? null));
    const selisih = biasa - dgnMpp;
    return selisih > 300 ? `hemat ±${formatJarak(selisih)}` : null;
  }, [bisaHemat, lokasi.posisi, mpp, kota, stepsDasar]);

  const pilihFokus = (f: FokusPetaRute) => {
    setFokus(f);
    setSinyalFokus((n) => n + 1);
  };

  const pilihDariPeta = (nomor: number) => {
    setAktif(nomor);
    setTerbuka(nomor);
    if (lebar && !panelBuka) setPanelBuka(true);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => {
      document.getElementById(`langkah-${nomor}`)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
    });
  };

  const matikanLokasi = () => {
    lokasi.matikan();
    pilihFokus("kantor");
  };

  if (!ready) return <div className="min-h-[60vh]" aria-busy="true" />;

  if (!d.steps.length) {
    return (
      <div className="page-gutter page-max max-w-[560px] py-10 md:py-14">
        <PageHeading sub={d.path === "selaras" ? "Semua nama sudah sama, jadi tidak ada kantor yang perlu didatangi." : "Rute muncul setelah diagnosis selesai."}>
          {d.path === "selaras" ? "Tidak perlu ke kantor mana pun" : "Belum ada rute"}
        </PageHeading>
        <ButtonLink href={d.path === "selaras" ? "/" : "/cek"} transitionTypes={["nav-back"]} className="mt-8">
          {d.path === "selaras" ? "Kembali ke beranda" : "Mulai dari langkah 1"}
        </ButtonLink>
      </div>
    );
  }

  const hariIni = new Date();
  const selesai = perkiraanSelesai(hariIni, steps, slaMax, libur);
  const batas = tenggat ? new Date(`${tenggat}T00:00:00`) : null;
  const jumlahLibur = selesai && liburAktif ? liburTerlewati(hariIni, selesai, libur) : 0;
  const tampilTenggat = Boolean(batas && !steps.some((s) => s.office === "pn") && selesai);
  const keburu = Boolean(tampilTenggat && batas! >= hariIni && selesai! <= batas!);
  const lewat = Boolean(tampilTenggat && batas! < hariIni);
  const namaKota = KOTA.find((k) => k.id === kota)?.label ?? kota;
  const jumlahKantor = new Set(steps.map((s) => s.office)).size;

  const panelPetaProps = {
    henti,
    aktif,
    onPilih: pilihDariPeta,
    lokasiWarga: lokasi.posisi,
    statusLokasi: lokasi.status,
    onAktifLokasi: lokasi.aktifkan,
    onMatikanLokasi: matikanLokasi,
    opsiRute: ruteDariWarga.opsi,
    opsiTerpilih: ruteDariWarga.terpilih,
    idOpsiTerpilih: ruteDariWarga.idTerpilih,
    onPilihOpsi: (id: typeof ruteDariWarga.idTerpilih) => {
      ruteDariWarga.pilih(id);
      pilihFokus("semua");
    },
    memuatOpsi: ruteDariWarga.memuat,
    luarJangkauanTransit: ruteDariWarga.luarJangkauanTransit,
    jarakJauh: ruteDariWarga.jarakJauh,
    fokus,
    sinyalFokus,
    onFokus: pilihFokus,
  };

  const kepalaDaftar = (tampilMinimize: boolean) => (
    <div className="shrink-0 space-y-2 border-b border-line px-4 py-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h1
            style={{ viewTransitionName: "judul-layar" }}
            className="text-[22px] leading-tight font-semibold tracking-[-0.02em] text-text"
          >
            {steps.length} langkah, {jumlahKantor} kantor
          </h1>
          <p className="mt-0.5 text-[13px] text-muted tabular-nums">
            {namaKota}
            {totalAntarkantor >= 50 ? ` · ${formatJarak(totalAntarkantor)} antarkantor` : jumlahKantor > 1 ? " · satu kompleks" : ""}
          </p>
        </div>
        {tampilMinimize && (
          <button
            type="button"
            onClick={() => setPanelBuka(false)}
            aria-label="Sembunyikan daftar langkah ke kiri"
            title="Lihat peta penuh"
            className="-mt-1 -mr-1.5 grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-panel-2 hover:text-text"
          >
            <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 5l-5 5 5 5M5 4v12" />
            </svg>
          </button>
        )}
      </div>

      {/* Status tenggat 1 baris ringkas */}
      {tampilTenggat && selesai && batas && (
        <p
          role="note"
          title={`Dihitung dari batas atas hari kerja Senin–Jumat.${liburAktif ? ` Memperhitungkan libur nasional${jumlahLibur > 0 ? ` (${jumlahLibur} hari libur)` : ""}.` : ""}`}
          className={`flex items-center gap-2 rounded-[10px] px-3 py-2 text-[13px] leading-snug ${
            keburu ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn"
          }`}
        >
          <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${keburu ? "bg-ok" : "bg-warn"}`} />
          <span className="min-w-0">
            {lewat
              ? `Tenggat lewat (${fmtSingkat(batas)}).`
              : keburu
                ? `Keburu. Selesai ~${fmtSingkat(selesai)}`
                : `Mepet. Selesai ~${fmtSingkat(selesai)}`}
            {!lewat && <span> · tenggat {fmtSingkat(batas)}</span>}
          </span>
        </p>
      )}

      {/* Sakelar Rute Hemat 1 Lokasi ringkas */}
      {bisaHemat && mpp && (
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[10px] bg-panel-2/80 px-3 py-2.5">
          <span className="min-w-0">
            <span className="block text-[14px] font-medium text-text">Rute Hemat 1 Lokasi</span>
            <span className="block truncate text-[13px] text-muted">
              Gabung di {mpp.nama}
              {hematJarakTeks ? ` · ${hematJarakTeks}` : ""}
            </span>
          </span>
          <input type="checkbox" role="switch" checked={hemat} onChange={(e) => setHemat(e.target.checked)} className="peer sr-only" />
          <span
            aria-hidden="true"
            className="relative h-6 w-11 shrink-0 rounded-full bg-brand-soft transition-colors peer-checked:bg-ok peer-focus-visible:outline peer-focus-visible:outline-3"
          >
            <motion.span layout className={`absolute top-0.5 size-5 rounded-full bg-panel shadow-pin ${hemat ? "right-0.5" : "left-0.5"}`} />
          </span>
        </label>
      )}
    </div>
  );

  const isiTimeline = (
    <div className="space-y-4">
      <ol className="space-y-1">
        {steps.map((s, i) => {
          const nomor = i + 1;
          const k = kantorJenis(kota, s.office);
          const buka = terbuka === nomor;
          const disorot = aktif === nomor;
          const indeks = k && muat.status === "siap" ? muat.indeks[k.id] : undefined;
          const statusBuka = k && muat.status === "siap" ? muat.statusBuka[k.id] : null;
          const jarakDariWarga = k && lokasi.posisi ? jarakHaversineM(lokasi.posisi, k.lokasi) : null;
          const mapsLangkah = k
            ? tautanGoogleMaps([{ nama: k.nama, kotaLabel: labelKota(kotaDari(k.id)), lokasi: k.lokasi }], "transit")
            : null;
          const slaTeks = k
            ? k.slaHari[0] === k.slaHari[1]
              ? `${k.slaHari[0]} hari`
              : `${k.slaHari[0]}–${k.slaHari[1]} hari`
            : "";
          const versiWargaTeks =
            muat.status === "memuat"
              ? "memuat…"
              : indeks && indeks.status !== "kurang-data" && indeks.rataHari !== null
                ? `${indeks.rataHari.toLocaleString("id-ID")} hari`
                : muat.status === "galat"
                  ? "gagal"
                  : "kurang data";
          const ruasBerikut = ruas[i]?.ruas ?? null;

          return (
            <Fragment key={s.office}>
              <li
                id={`langkah-${nomor}`}
                className={`scroll-mt-4 rounded-[14px] transition-colors ${buka ? "bg-panel-2/65" : "hover:bg-panel-2/40"}`}
              >
                <button
                  type="button"
                  aria-expanded={buka}
                  onClick={() => {
                    const jadiBuka = buka ? null : nomor;
                    setTerbuka(jadiBuka);
                    setAktif(nomor);
                    if (k && jadiBuka !== null) pilihFokus(nomor);
                  }}
                  className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold shadow-pin transition-colors ${
                      disorot
                        ? "bg-accent text-on-accent"
                        : s.office === "pn"
                          ? "bg-court text-bg"
                          : "bg-brand-strong text-bg"
                    }`}
                  >
                    {nomor}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] text-muted">
                      Langkah {nomor} · {JENIS_LABEL[s.office]}
                    </span>
                    <span className="mt-0.5 block text-[15px] leading-snug font-semibold text-text">
                      {k?.nama ?? JENIS_LABEL[s.office]}
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] text-muted tabular-nums">
                      {s.task}
                      {jarakDariWarga !== null ? ` · ±${formatJarak(jarakDariWarga)}` : ""}
                      {!buka && k ? ` · ${k.tarif} · ${slaTeks}` : ""}
                    </span>
                  </span>
                  <svg
                    viewBox="0 0 16 16"
                    className={`mt-2 size-4 shrink-0 text-muted transition-transform duration-200 ${buka ? "rotate-180" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4 6l4 4 4-4" />
                  </svg>
                </button>

                <AnimatePresence initial={false}>
                  {buka && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1, transition: { duration: 0.22, ease: EASE } }}
                      exit={{ height: 0, opacity: 0, transition: { duration: 0.16, ease: EASE } }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-2 px-3 pt-0.5 pb-2.5 pl-[50px]">
                        {k ? (
                          <>
                            <p className="text-[13px] leading-[1.4] text-muted">{k.alamat}</p>

                            {/* 3 metrik kunci dalam 1 baris tipografi bersih */}
                            <dl className="grid grid-cols-3 gap-2 border-y border-line py-2">
                              <div>
                                <dt className="text-[13px] text-muted">Tarif</dt>
                                <dd className="mt-0.5 text-[14px] font-semibold text-text">{k.tarif}</dd>
                              </div>
                              <div>
                                <dt className="text-[13px] text-muted">Proses</dt>
                                <dd className="mt-0.5 text-[14px] font-semibold text-text tabular-nums">{slaTeks}</dd>
                              </div>
                              <div>
                                <dt className="text-[13px] text-muted">Versi warga</dt>
                                <dd className="mt-0.5 text-[14px] font-semibold text-text tabular-nums">
                                  {versiWargaTeks}
                                  {indeks?.simulasi && (
                                    <span className="block text-[13px] font-normal text-muted">Data simulasi</span>
                                  )}
                                </dd>
                              </div>
                            </dl>

                            {/* Baris status buka & jam layanan (teks polos + titik warna, tanpa tumpukan chip) */}
                            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-muted">
                              {statusBuka && (
                                <span className={`inline-flex items-center gap-1.5 font-medium ${statusBuka.buka ? "text-ok" : "text-text"}`}>
                                  <span aria-hidden="true" className={`size-2 rounded-full ${statusBuka.buka ? "bg-ok" : "bg-steel"}`} />
                                  {statusBuka.label}
                                </span>
                              )}
                              <span>{k.jam}</span>
                            </p>

                            {/* 2 aksi utama */}
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] font-medium">
                              <Link
                                href={`/cek/berkas?langkah=${nomor}`}
                                transitionTypes={["nav-forward"]}
                                className="inline-flex min-h-11 items-center text-text underline-offset-4 hover:underline md:min-h-9"
                              >
                                Berkas ({s.docs.map(shortOf).join(", ")}) →
                              </Link>
                              {mapsLangkah && (
                                <a
                                  href={mapsLangkah}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-11 items-center text-muted underline-offset-4 hover:text-text hover:underline md:min-h-9"
                                >
                                  Maps ↗
                                  <span className="sr-only"> ke {k.nama} (tab baru)</span>
                                </a>
                              )}
                            </div>

                            {/* Detail sekunder terlipat: cuaca, transit, hak warga, lapor, & sumber */}
                            <details className="group border-t border-line/70 pt-2">
                              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-[13px] font-medium text-muted hover:text-text md:min-h-9 [&::-webkit-details-marker]:hidden">
                                <span>Cuaca, transit &amp; hak warga</span>
                                <svg
                                  viewBox="0 0 16 16"
                                  className="size-3.5 transition-transform duration-200 group-open:rotate-180"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  aria-hidden="true"
                                >
                                  <path d="M4 6l4 4 4-4" />
                                </svg>
                              </summary>
                              <div className="mt-2.5 space-y-3">
                                <CuacaKantor kantorId={k.id} ringkas />
                                <DaftarTransit transit={k.transit} />
                                <div className="flex flex-wrap items-center gap-3">
                                  <TombolHakWarga jenis={s.office} kantorId={k.id} />
                                    <button
                                      type="button"
                                      onClick={() => setLaporKantor(k.id)}
                                      className="inline-flex min-h-11 items-center text-[13px] font-medium text-accent-text underline-offset-4 hover:underline md:min-h-9"
                                    >
                                      Lapor pengalaman
                                    </button>
                                </div>
                                <SourceNote sumber={k.sumber} dicekPada={k.dicekPada} />
                              </div>
                            </details>
                          </>
                        ) : (
                          <p className="text-[13px] text-warn">
                            Data kantor untuk {namaKota} belum tersedia. Cari Sudin {JENIS_LABEL[s.office]} di situs Pemprov DKI.
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>

              {/* Garis penghubung timeline + jarak antarkantor */}
              {i < steps.length - 1 && (
                <li aria-hidden="true" className="flex items-center gap-2.5 py-0.5 pl-[25px]">
                  <span className="h-4 border-l-2 border-dashed border-line" />
                  {ruasBerikut && ruasBerikut.jarakM >= 50 ? (
                    <span className="text-[13px] text-muted tabular-nums">
                      {formatJarak(ruasBerikut.jarakM)} · ±{formatDurasiMacet(ruasBerikut.durasiS)}
                    </span>
                  ) : (
                    <span className="text-[13px] text-muted">Satu kompleks</span>
                  )}
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>

      <p className="px-2 text-[13px] leading-relaxed text-muted">
        Rute dihitung lokal (OSRM &amp; GTFS Jabodetabek). Angka versi warga adalah contoh simulasi, bukan penilaian resmi.
      </p>
    </div>
  );

  const kakiCta = (
    <div className="shrink-0 border-t border-line bg-panel px-4 py-2.5">
      <div className="flex items-center gap-2">
        <Link
          href="/cek/berkas"
          transitionTypes={["nav-forward"]}
          style={{ viewTransitionName: "cta-lanjut" }}
          className="flex h-12 flex-1 items-center justify-center rounded-full bg-accent px-5 text-[15px] font-medium text-on-accent transition-transform hover:shadow-accent active:scale-[0.98]"
        >
          Siapkan berkas &amp; surat
        </Link>
        <UnduhKalender steps={steps} kota={kota} libur={libur} tenggat={tenggat} ikonSaja />
      </div>
    </div>
  );

  return (
    <>
      {lebar ? (
        /* Desktop: peta full-bleed (100% sisa layar) dengan kartu daftar langkah mengambang & bisa diminimize ke kiri. */
        <div className="relative h-[calc(100dvh-157px)] min-h-[480px] overflow-hidden border-t border-line">
          <div className="absolute inset-0">
            <PanelRute
              {...panelPetaProps}
              desktop
              sidebarBuka={panelBuka}
              slotKiriAtas={
                !panelBuka ? (
                  <button
                    type="button"
                    onClick={() => setPanelBuka(true)}
                    aria-label="Tampilkan daftar langkah"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-panel/95 px-3.5 text-[13px] font-medium text-text shadow-card backdrop-blur-md transition-colors hover:border-steel"
                  >
                    <span>
                      {steps.length} langkah · Daftar
                    </span>
                    <svg viewBox="0 0 20 20" className="size-4 text-muted" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M8 5l5 5-5 5" />
                    </svg>
                  </button>
                ) : undefined
              }
            />
          </div>

          <AnimatePresence initial={false}>
            {panelBuka && (
              <motion.aside
                key="sidebar-rute"
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0, transition: { duration: 0.24, ease: EASE } }}
                exit={{ opacity: 0, x: -24, transition: { duration: 0.16, ease: EASE } }}
                aria-label="Daftar langkah kunjungan"
                className="absolute top-3.5 bottom-3.5 left-3.5 z-[520] flex w-[380px] flex-col overflow-hidden rounded-card border border-line bg-panel/95 shadow-card backdrop-blur-md xl:w-[400px]"
              >
                {kepalaDaftar(true)}
                <div className="relative min-h-0 flex-1 overflow-y-auto px-3 py-3" data-lenis-prevent>
                  {isiTimeline}
                </div>
                {kakiCta}
              </motion.aside>
            )}
          </AnimatePresence>
        </div>
      ) : (
        /* Ponsel: peta besar langsung di atas (visual-first), diikuti ringkasan & timeline ringkas di bawah. */
        <div className="pb-6">
          <div className="h-[46dvh] min-h-[290px] max-h-[380px] border-y border-line">
            <PanelRute {...panelPetaProps} />
          </div>

          {lokasi.posisi && (ruteDariWarga.memuat || ruteDariWarga.opsi.length > 0) && (
            <div className="border-b border-line bg-panel-2/50 px-4 py-3">
              <TabOpsiRute
                opsi={ruteDariWarga.opsi}
                idTerpilih={ruteDariWarga.idTerpilih}
                onPilih={panelPetaProps.onPilihOpsi}
                memuat={ruteDariWarga.memuat}
                luarJangkauanTransit={ruteDariWarga.luarJangkauanTransit}
                jarakJauh={ruteDariWarga.jarakJauh}
              />
              {ruteDariWarga.terpilih && (
                <details className="group mt-2">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-[13px] font-medium text-text [&::-webkit-details-marker]:hidden">
                    <span>Detail tahap {ruteDariWarga.terpilih.judul}</span>
                    <svg
                      viewBox="0 0 16 16"
                      className="size-4 text-muted transition-transform duration-200 group-open:rotate-180"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 6l4 4 4-4" />
                    </svg>
                  </summary>
                  <div className="mt-2 rounded-[12px] border border-line bg-panel p-3">
                    <DetailTahapRute opsi={ruteDariWarga.terpilih} tujuanNama={henti[0]?.nama} />
                  </div>
                </details>
              )}
            </div>
          )}

          {kepalaDaftar(false)}
          <div className="px-3 py-4">{isiTimeline}</div>
          <div className="px-1">{kakiCta}</div>
        </div>
      )}

      <LaporDialog
        kantorId={laporKantor}
        onTutup={() => {
          setLaporKantor(null);
          setVersi((v) => v + 1);
        }}
      />
    </>
  );
}
