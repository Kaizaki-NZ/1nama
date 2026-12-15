"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { PageHeading } from "@/components/ui/PageHeading";
import { SourceNote } from "@/components/ui/SourceNote";
import { DaftarTransit } from "@/features/peta/DaftarTransit";
import { kotaDari, labelKota } from "@/features/peta/data";
import { useIndeksKantor } from "@/features/peta/useIndeksKantor";
import { JENIS_LABEL, KOTA, kantorDi, kantorJenis } from "@/lib/data/kantor";
import { formatJarak, jarakHaversineM, ruteUrut, tautanGoogleMaps, type Titik } from "@/lib/peta/rute";
import { useLokasiWarga } from "@/lib/peta/use-lokasi-warga";
import { gabungMpp, liburTerlewati, perkiraanSelesai, shortOf, type OfficeKind } from "@/lib/rules";
import { useCek } from "@/stores/cek";
import { useCekHydrated } from "@/stores/use-hydrated";
import { LaporDialog } from "@/features/lapor/LaporDialog";
import { CuacaKantor } from "@/features/siap/Cuaca";
import { TombolHakWarga } from "@/features/siap/KartuHakWarga";
import { StatusBuka } from "@/features/siap/StatusBuka";
import { useLibur } from "@/features/siap/useLibur";
import { UnduhKalender } from "./UnduhKalender";
import { PanelRute } from "./PanelRute";
import type { Henti } from "./PetaRute";
import { useDiagnosis } from "./useDiagnosis";

/* Peta tampil di kolom kanan pada layar lebar, dan di bawah judul pada layar sempit; hanya satu yang dipasang. */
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
  const muat = useIndeksKantor(ready, versi);
  const lokasi = useLokasiWarga();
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

  // Pin diketuk: sorot langkahnya dan gulir kartunya ke layar.
  const pilihDariPeta = (nomor: number) => {
    setAktif(nomor);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`langkah-${nomor}`)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  };

  if (!ready) return <div className="min-h-[60vh]" aria-busy="true" />;

  // Tanggal hari ini hanya dibaca di klien (setelah hidrasi), bukan saat prerender.
  const hariIni = new Date();
  const selesai = perkiraanSelesai(hariIni, steps, slaMax, libur);
  const batas = tenggat ? new Date(`${tenggat}T00:00:00`) : null;
  const jumlahLibur = selesai && liburAktif ? liburTerlewati(hariIni, selesai, libur) : 0;

  if (!d.steps.length) {
    return (
      <div className="max-w-[560px] py-10">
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

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_440px] lg:gap-14">
      <div className="min-w-0">
        <PageHeading sub={`Urutan kunjungan untuk domisili ${namaKota}. Datangi sesuai nomor agar tidak bolak-balik.`}>
          {steps.length} langkah, {new Set(steps.map((s) => s.office)).size} kantor
        </PageHeading>

        {bisaHemat && (
          <label className="mt-6 flex cursor-pointer items-center justify-between gap-4 rounded-[12px] border border-line bg-panel p-4">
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
            className={`mt-4 rounded-[12px] p-4 text-[15px] leading-[1.55] ${selesai <= batas ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn"}`}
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
            <PanelRute
              henti={henti}
              aktif={aktif}
              onPilih={setAktif}
              lokasiWarga={lokasi.posisi}
              statusLokasi={lokasi.status}
              onAktifLokasi={lokasi.aktifkan}
              onMatikanLokasi={lokasi.matikan}
              perbandinganMpp={perbandinganMpp}
            />
          </div>
        )}

        <LayoutGroup>
          <ol className="mt-8 space-y-4">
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
                    className={`scroll-mt-28 rounded-card border bg-panel p-5 transition-[border-color,box-shadow] ${
                      aktif === i + 1 ? "border-accent shadow-card" : "border-line"
                    }`}
                  >
                    <div className="flex items-start gap-4">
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
                        <p className="text-[13px] text-muted">
                          Langkah {i + 1} · {JENIS_LABEL[s.office]}
                        </p>
                        <h2 className="mt-0.5 text-[18px] font-medium">{k?.nama ?? JENIS_LABEL[s.office]}</h2>
                        <p className="mt-1 text-[15px]">
                          {s.task} <span className="text-muted">({s.docs.map(shortOf).join(", ")})</span>
                        </p>
                        {k ? (
                          <>
                            <p className="mt-2 text-[14px] text-muted">{k.alamat}</p>
                            <dl className="mt-4 grid grid-cols-2 gap-3 text-[14px] sm:grid-cols-4">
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
                                <dd className="font-medium">{muat.status === "memuat"
                                    ? "memuat…"
                                    : indeks && indeks.status !== "kurang-data" && indeks.rataHari !== null
                                      ? `${indeks.rataHari.toLocaleString("id-ID")} hari`
                                      : muat.status === "galat"
                                        ? "gagal dimuat"
                                        : "kurang data"}</dd>
                                {/* Angka versi warga dari laporan contoh wajib berlabel (AGENTS.md aturan 4), sama seperti Peta dan Berkas. */}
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
      </div>

      <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start" aria-label="Peta dan langkah berikutnya">
        {lebar && (
          <PanelRute
            henti={henti}
            aktif={aktif}
            onPilih={pilihDariPeta}
            lokasiWarga={lokasi.posisi}
            statusLokasi={lokasi.status}
            onAktifLokasi={lokasi.aktifkan}
            onMatikanLokasi={lokasi.matikan}
            perbandinganMpp={perbandinganMpp}
          />
        )}
        <div className="rounded-card border border-line bg-panel-2 p-5">
          <p className="text-[14px] text-muted">Langkah berikutnya</p>
          <p className="mt-2 text-[17px] font-medium">Siapkan berkas dan draf surat untuk tiap kantor.</p>
          <Link
            href="/cek/berkas"
            transitionTypes={["nav-forward"]}
            style={{ viewTransitionName: "cta-lanjut" }}
            className="mt-5 flex h-12 items-center justify-center rounded-full bg-accent text-[15px] font-medium text-on-accent transition-transform hover:shadow-accent active:scale-[0.97]"
          >
            Siapkan berkas &amp; surat
          </Link>
        </div>
      </aside>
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
