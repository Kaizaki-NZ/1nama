"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { PageHeading } from "@/components/ui/PageHeading";
import { SourceNote } from "@/components/ui/SourceNote";
import { LaporDialog } from "@/features/lapor/LaporDialog";
import { DaftarTransit } from "@/features/peta/DaftarTransit";
import { kotaDari, labelKota } from "@/features/peta/data";
import { useIndeksKantor } from "@/features/peta/useIndeksKantor";
import { CuacaKantor } from "@/features/siap/Cuaca";
import { TombolHakWarga } from "@/features/siap/KartuHakWarga";
import { StatusBuka } from "@/features/siap/StatusBuka";
import { useLibur } from "@/features/siap/useLibur";
import { JENIS_LABEL, KOTA, kantorDi, kantorJenis } from "@/lib/data/kantor";
import { formatJarak, jarakHaversineM, ruteUrut, tautanGoogleMaps, type Titik } from "@/lib/peta/rute";
import { useLokasiWarga } from "@/lib/peta/use-lokasi-warga";
import { useRuteLokasiku } from "@/lib/peta/use-rute-lokasiku";
import { gabungMpp, liburTerlewati, perkiraanSelesai, shortOf, type OfficeKind } from "@/lib/rules";
import { useCek } from "@/stores/cek";
import { useCekHydrated } from "@/stores/use-hydrated";
import { PanelRute } from "./PanelRute";
import type { FokusPetaRute, Henti } from "./PetaRute";
import { UnduhKalender } from "./UnduhKalender";
import { useDiagnosis } from "./useDiagnosis";

/* Peta tampil di kolom kanan (terkunci penuh tinggi layar) pada desktop, dan di atas daftar pada layar sempit. */
const MQ_LEBAR = "(min-width: 1024px)";
const langganLebar = (cb: () => void) => {
  const m = window.matchMedia(MQ_LEBAR);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

const fmtTanggal = (d: Date) => d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

export function Rute() {
  const ready = useCekHydrated();
  const d = useDiagnosis();
  const kota = useCek((s) => s.kota);
  const tenggat = useCek((s) => s.tenggat);
  const [hemat, setHemat] = useState(false);
  const [laporKantor, setLaporKantor] = useState<string | null>(null);
  const [versi, setVersi] = useState(0);
  const [aktif, setAktif] = useState<number | null>(null);
  const [fokus, setFokus] = useState<FokusPetaRute>("kantor");
  const [sinyalFokus, setSinyalFokus] = useState(0);
  const [petaPenuh, setPetaPenuh] = useState(false);

  const muat = useIndeksKantor(ready, versi);
  const lokasi = useLokasiWarga(() => {
    setFokus("semua");
    setSinyalFokus((n) => n + 1);
  });
  const { libur, aktif: liburAktif } = useLibur();
  const lebar = useSyncExternalStore(langganLebar, () => window.matchMedia(MQ_LEBAR).matches, () => true);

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

  // Rute multi-moda (TJ + JakLingko, KRL/MRT/LRT, Motor, Mobil) dari titik GPS akurat ke Langkah 1.
  const ruteDariWarga = useRuteLokasiku(lokasi.posisi, henti[0]?.lokasi ?? null, henti[0]?.nama ?? "Langkah 1");

  const stepsDasar = d.steps;
  const perbandinganMpp = useMemo(() => {
    if (!bisaHemat || !lokasi.posisi || !mpp) return null;
    const totalRute = (posisi: Titik, list: typeof stepsDasar) => {
      const daftarKantor = list.flatMap((s) => {
        const k = kantorJenis(kota, s.office);
        return k ? [k] : [];
      });
      if (!daftarKantor.length) return 0;
      const keAwal = jarakHaversineM(posisi, daftarKantor[0]!.lokasi);
      const byId = new Map(daftarKantor.map((k) => [k.id, k.lokasi]));
      const antar = ruteUrut(daftarKantor.map((k) => k.id)).reduce(
        (sum, r) => sum + (r.ruas?.jarakM ?? jarakHaversineM(byId.get(r.dari)!, byId.get(r.ke)!)),
        0,
      );
      return keAwal + antar;
    };
    return {
      jarakBiasaM: totalRute(lokasi.posisi, stepsDasar),
      jarakMppM: totalRute(lokasi.posisi, gabungMpp(stepsDasar, mpp.loket ?? null)),
      hematAktif: hemat,
      namaMpp: mpp.nama,
    };
  }, [bisaHemat, lokasi.posisi, mpp, kota, stepsDasar, hemat]);

  const pilihFokus = (f: FokusPetaRute) => {
    setFokus(f);
    setSinyalFokus((n) => n + 1);
  };

  const pilihDariPeta = (nomor: number) => {
    setAktif(nomor);
    if (petaPenuh) setPetaPenuh(false);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`langkah-${nomor}`)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  };

  const matikanLokasi = () => {
    lokasi.matikan();
    pilihFokus("kantor");
  };

  if (!ready) return <div className="min-h-[60vh]" aria-busy="true" />;

  const hariIni = new Date();
  const selesai = perkiraanSelesai(hariIni, steps, slaMax, libur);
  const batas = tenggat ? new Date(`${tenggat}T00:00:00`) : null;
  const jumlahLibur = selesai && liburAktif ? liburTerlewati(hariIni, selesai, libur) : 0;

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

  const namaKota = KOTA.find((k) => k.id === kota)?.label ?? kota;

  const panelPetaProps = {
    henti,
    aktif,
    onPilih: lebar ? pilihDariPeta : setAktif,
    lokasiWarga: lokasi.posisi,
    statusLokasi: lokasi.status,
    onAktifLokasi: lokasi.aktifkan,
    onMatikanLokasi: matikanLokasi,
    perbandinganMpp,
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

  return (
    /* Desktop (lg+): split-screen terkunci pas setinggi sisa layar (TopBar 73 + LangkahAlur 88 + mt-5 20 = 181 px).
       Kelas `relative` pada wadah dan kolom gulir menahan elemen `sr-only` (position: absolute) agar tidak bocor ke <html>. */
    <div className="mt-4 border-t border-line lg:relative lg:mt-5 lg:flex lg:h-[calc(100dvh-181px)] lg:min-h-[460px] lg:overflow-hidden">
      {/* Kolom Kiri: Daftar Langkah (scroll mandiri di desktop) */}
      <div
        className={`relative min-w-0 px-5 py-6 sm:px-7 lg:shrink-0 lg:overflow-y-auto lg:px-7 lg:py-6 xl:px-8 ${
          petaPenuh ? "lg:hidden" : "lg:w-[450px] xl:w-[490px]"
        }`}
        data-lenis-prevent
      >
        <PageHeading sub={`Urutan kunjungan untuk domisili ${namaKota}. Datangi sesuai nomor agar tidak bolak-balik.`}>
          {steps.length} langkah, {new Set(steps.map((s) => s.office)).size} kantor
        </PageHeading>

        {bisaHemat && (
          <label className="mt-5 flex cursor-pointer items-center justify-between gap-4 rounded-[12px] border border-line bg-panel p-4">
            <span>
              <span className="block font-medium">Rute Hemat 1 Lokasi</span>
              <span className="block text-[14px] text-muted">Urus Dukcapil dan BPJS sekaligus di {mpp!.nama}.</span>
            </span>
            <input type="checkbox" role="switch" checked={hemat} onChange={(e) => setHemat(e.target.checked)} className="peer sr-only" />
            <span
              aria-hidden="true"
              className="relative h-7 w-12 shrink-0 rounded-full bg-brand-soft transition-colors peer-checked:bg-ok peer-focus-visible:outline peer-focus-visible:outline-3"
            >
              <motion.span layout className={`absolute top-1 size-5 rounded-full bg-panel shadow-pin ${hemat ? "right-1" : "left-1"}`} />
            </span>
          </label>
        )}

        {batas && !steps.some((s) => s.office === "pn") && selesai && (
          <p
            role="note"
            className={`mt-4 rounded-[12px] p-4 text-[14.5px] leading-[1.55] ${selesai <= batas ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn"}`}
          >
            {batas < new Date()
              ? "Tenggatmu sudah lewat. Tanyakan ke instansi tujuan apakah ada perpanjangan."
              : selesai <= batas
                ? `Keburu. Perkiraan selesai ${fmtTanggal(selesai)}, sebelum tenggat ${fmtTanggal(batas)}.`
                : `Mepet. Perkiraan selesai ${fmtTanggal(selesai)}, lewat dari tenggat ${fmtTanggal(batas)}. Datang di hari pertama dengan berkas lengkap.`}
            <span className="mt-1 block text-[13px]">
              Dihitung dari batas atas waktu proses tiap kantor, hari kerja Senin–Jumat.{" "}
              {liburAktif
                ? `Sudah memperhitungkan libur nasional & cuti bersama (SKB 3 Menteri)${jumlahLibur > 0 ? `; melewati ${jumlahLibur} hari libur` : ""}.`
                : "Libur nasional belum dihitung."}
            </span>
          </p>
        )}

        <UnduhKalender steps={steps} kota={kota} libur={libur} tenggat={tenggat} className="mt-4" />

        {!lebar && (
          <div className="mt-6">
            <PanelRute {...panelPetaProps} />
          </div>
        )}

        <LayoutGroup>
          <ol className="mt-6 space-y-4">
            <AnimatePresence mode="popLayout" initial={false}>
              {steps.map((s, i) => {
                const k = kantorJenis(kota, s.office);
                const indeks = k && muat.status === "siap" ? muat.indeks[k.id] : undefined;
                const jarakDariWarga = k && lokasi.posisi ? jarakHaversineM(lokasi.posisi, k.lokasi) : null;
                const mapsLangkah = k
                  ? tautanGoogleMaps([{ nama: k.nama, kotaLabel: labelKota(kotaDari(k.id)), lokasi: k.lokasi }], "transit")
                  : null;
                return (
                  <motion.li
                    key={s.office}
                    id={`langkah-${i + 1}`}
                    layout
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className={`scroll-mt-6 rounded-card border bg-panel p-5 transition-[border-color,box-shadow] ${
                      aktif === i + 1 ? "border-accent shadow-card" : "border-line"
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <motion.span
                        layout="position"
                        className={`grid size-9 shrink-0 place-items-center rounded-full font-medium shadow-pin ${
                          s.office === "pn" ? "bg-court text-bg" : i === 0 ? "bg-accent text-on-accent" : "bg-brand-strong text-bg"
                        }`}
                        aria-hidden="true"
                      >
                        {i + 1}
                      </motion.span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[13px] text-muted">
                            Langkah {i + 1} · {JENIS_LABEL[s.office]}
                          </p>
                          {k && (
                            <button
                              type="button"
                              onClick={() => {
                                setAktif(i + 1);
                                pilihFokus(i + 1);
                              }}
                              className="text-[12.5px] font-medium text-accent-text underline-offset-4 hover:underline"
                            >
                              Fokus di peta
                            </button>
                          )}
                        </div>
                        <h2 className="mt-0.5 text-[18px] font-medium">{k?.nama ?? JENIS_LABEL[s.office]}</h2>
                        <p className="mt-1 text-[15px]">
                          {s.task} <span className="text-muted">({s.docs.map(shortOf).join(", ")})</span>
                        </p>
                        {k ? (
                          <>
                            <p className="mt-2 text-[14px] text-muted">{k.alamat}</p>

                            {/* Ringkasan rute terpilih dari lokasi warga khusus Langkah 1 */}
                            {i === 0 && lokasi.posisi && ruteDariWarga.terpilih && (
                              <div className="mt-3 rounded-[10px] border border-line bg-panel-2 px-3 py-2.5 text-[13px]">
                                <div className="flex flex-wrap items-center justify-between gap-1">
                                  <span className="font-semibold text-text">
                                    Rute dari lokasimu ({ruteDariWarga.terpilih.judul})
                                  </span>
                                  <span className="font-medium text-accent-text tabular-nums">
                                    ±{ruteDariWarga.terpilih.menitMin}–{ruteDariWarga.terpilih.menitMaks} mnt
                                  </span>
                                </div>
                                <p className="mt-1 leading-[1.45] text-muted">{ruteDariWarga.terpilih.ringkas}</p>
                              </div>
                            )}

                            <dl className="mt-4 grid grid-cols-2 gap-3 text-[14px]">
                              <div>
                                <dt className="text-muted">Tarif resmi</dt>
                                <dd className="font-medium">{k.tarif}</dd>
                              </div>
                              <div>
                                <dt className="text-muted">Janji proses</dt>
                                <dd className="font-medium">
                                  {k.slaHari[0] === k.slaHari[1] ? k.slaHari[0] : `${k.slaHari[0]}–${k.slaHari[1]}`} hari
                                </dd>
                              </div>
                              <div>
                                <dt className="text-muted">Versi warga</dt>
                                <dd className="font-medium">
                                  {muat.status === "memuat"
                                    ? "memuat…"
                                    : indeks && indeks.status !== "kurang-data" && indeks.rataHari !== null
                                      ? `${indeks.rataHari.toLocaleString("id-ID")} hari`
                                      : muat.status === "galat"
                                        ? "gagal dimuat"
                                        : "kurang data"}
                                </dd>
                                {indeks?.simulasi && (
                                  <dd className="mt-1">
                                    <Chip tone="simulasi">Data simulasi</Chip>
                                  </dd>
                                )}
                              </div>
                              <div>
                                <dt className="text-muted">Jam</dt>
                                <dd className="font-medium">{k.jam}</dd>
                              </div>
                            </dl>

                            <div className="mt-4 flex flex-wrap items-center gap-2">
                              {i === 0 ? <Chip tone="ok">Bisa dimulai</Chip> : <Chip tone="neutral">Setelah langkah {i}</Chip>}
                              <StatusBuka status={muat.status === "siap" ? muat.statusBuka[k.id] : null} />
                              {jarakDariWarga !== null && <Chip tone="brand">±{formatJarak(jarakDariWarga)} darimu</Chip>}
                              <Chip tone="simulasi">{k.simulasi ? "Data simulasi" : "Perkiraan, cek ke kantor"}</Chip>
                            </div>
                            {indeks?.simulasi && (
                              <p className="mt-2 text-[12px] text-muted">
                                Angka versi warga adalah contoh simulasi demonstrasi, bukan tuduhan terhadap instansi mana pun.
                              </p>
                            )}
                            <CuacaKantor kantorId={k.id} ringkas className="mt-4" />
                            <DaftarTransit transit={k.transit} className="mt-4" />
                            <TombolHakWarga jenis={s.office} kantorId={k.id} className="mt-4" />
                            <div className="mt-4 flex flex-wrap gap-3 text-[14px] font-medium">
                              <Link
                                href={`/cek/berkas?langkah=${i + 1}`}
                                transitionTypes={["nav-forward"]}
                                className="inline-flex min-h-[32px] items-center underline-offset-4 hover:underline"
                              >
                                Berkas untuk langkah ini →
                              </Link>
                              {mapsLangkah && (
                                <a
                                  href={mapsLangkah}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[32px] items-center underline-offset-4 hover:underline"
                                >
                                  Rute umum di Google Maps ↗
                                  <span className="sr-only"> ke {k.nama} (tab baru)</span>
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => setLaporKantor(k.id)}
                                className="inline-flex min-h-[32px] items-center text-accent-text underline-offset-4 hover:underline"
                              >
                                Lapor pengalaman
                              </button>
                            </div>
                            <SourceNote sumber={k.sumber} dicekPada={k.dicekPada} className="mt-4" />
                          </>
                        ) : (
                          <p className="mt-3 text-[14px] text-warn">
                            Data kantor untuk {namaKota} belum tersedia. Cari Sudin {JENIS_LABEL[s.office]} di situs resmi Pemprov DKI.
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ol>
        </LayoutGroup>

        {/* CTA Langkah Berikutnya di Bawah Daftar Langkah */}
        <div className="mt-6 rounded-card border border-line bg-panel-2 p-5">
          <p className="text-[14px] text-muted">Langkah berikutnya</p>
          <p className="mt-1.5 text-[17px] font-medium">Siapkan berkas dan draf surat untuk tiap kantor.</p>
          <Link
            href="/cek/berkas"
            transitionTypes={["nav-forward"]}
            style={{ viewTransitionName: "cta-lanjut" }}
            className="mt-4 flex h-12 items-center justify-center rounded-full bg-accent text-[15px] font-medium text-on-accent transition-transform hover:shadow-accent active:scale-[0.97]"
          >
            Siapkan berkas &amp; surat
          </Link>
        </div>
      </div>

      {/* Kolom Kanan (Desktop): Peta Terkunci Penuh Tinggi Layar (selalu stay saat kiri di-scroll) */}
      {lebar && (
        <aside className="relative min-w-0 lg:h-full lg:flex-1" aria-label="Peta rute interaktif">
          <PanelRute
            {...panelPetaProps}
            penuh={petaPenuh}
            onTogglePenuh={() => setPetaPenuh((v) => !v)}
            isiPenuhTinggi
          />
        </aside>
      )}

      <LaporDialog
        kantorId={laporKantor}
        onTutup={() => {
          setLaporKantor(null);
          setVersi((v) => v + 1);
        }}
      />
    </div>
  );
}
