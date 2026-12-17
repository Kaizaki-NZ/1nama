"use client";

import { animate, AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Chip, type ChipTone } from "@/components/ui/Chip";
import { postLaporan, memakaiMock, type KodeGalat } from "@/lib/api/laporan";
import { KOTA, kantorById, semuaKantor } from "@/lib/data/kantor";
import { catatLapor, sudahLaporHariIni } from "@/lib/lapor/batas";
import {
  bulanPilihan,
  drafSp4n,
  KATEGORI,
  KISARAN,
  labelBulan,
  LAYANAN_LABEL,
  LAYANAN_SAH,
  type Indeks,
  type KategoriLaporan,
  type KisaranRp,
  type Layanan,
} from "@/lib/lapor/model";
import { useCekHydrated } from "@/stores/use-hydrated";
import { useMeta } from "@/stores/use-meta";
import { SiapkanBukti } from "./SiapkanBukti";
import { Turnstile } from "./Turnstile";

/*
 * Wizard Lapor (Figma 07 · Lapor): 1 Apa yang terjadi, 2 Detail, 3 Periksa, lalu Terkirim / Batas harian.
 * Hanya pilihan; tidak ada kolom teks bebas atau nama petugas (AGENTS.md aturan 3).
 * Dipakai di halaman /lapor dan di dialog dari kartu Rute.
 */

const TONE: Record<KategoriLaporan, ChipTone> = { pungli: "bad", lambat: "warn", baik: "ok" };

const PESAN_GALAT: Record<KodeGalat, string> = {
  VALIDASI: "Ada isian yang belum sesuai. Periksa lagi langkah 2.",
  TURNSTILE_GAGAL: "Verifikasi gagal. Muat ulang halaman dan coba lagi.",
  TIDAK_DITEMUKAN: "Kantor tidak ditemukan.",
  BATAS_HARIAN: "Kamu sudah melapor untuk kantor ini hari ini.",
  TERLALU_SERING: "Terlalu banyak laporan dari jaringan ini. Coba lagi nanti.",
  GALAT_SERVER: "Server sedang bermasalah. Draf SP4N-LAPOR! tetap bisa kamu salin.",
};

type View = 0 | 1 | 2 | "terkirim" | "batas" | "gagal";

export function LaporWizard({ kantorAwal, onTutup, judulId }: { kantorAwal?: string | null; onTutup: () => void; judulId: string }) {
  const ready = useCekHydrated();
  const kantorTetap = kantorById(kantorAwal);
  const bulanOpsi = useMemo(() => (ready ? bulanPilihan(new Date()) : []), [ready]);

  const [kantorPilihan, setKantorId] = useState<string>(kantorTetap?.id ?? "");
  const kantorId = kantorTetap?.id ?? kantorPilihan;
  const [viewState, setView] = useState<View>(() => (ready && kantorTetap && sudahLaporHariIni(kantorTetap.id) ? "batas" : 0));
  const view: View = viewState === 0 && ready && kantorTetap && sudahLaporHariIni(kantorTetap.id) ? "batas" : viewState;
  const [arah, setArah] = useState(1);
  const [kategori, setKategori] = useState<KategoriLaporan | null>(null);
  const [layanan, setLayanan] = useState<Layanan | null>(null);
  const [kisaran, setKisaran] = useState<KisaranRp | null>(null);
  const [lama, setLama] = useState("");
  const [bulanPilihanWarga, setBulan] = useState("");
  const bulan = bulanPilihanWarga || bulanOpsi[0]?.nilai || "";
  const [cobaLanjut, setCobaLanjut] = useState(false);
  const [mengirim, setMengirim] = useState(false);
  const [galat, setGalat] = useState<KodeGalat | null>(null);
  const [hasil, setHasil] = useState<{ sebelum: Indeks; sesudah: Indeks } | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ulangToken, setUlangToken] = useState(0);
  const tokenSiap = memakaiMock || !!token;

  const kantor = kantorById(kantorId);
  const layananOpsi = kantor ? LAYANAN_SAH[kantor.jenis] : [];
  const lamaHari = lama === "" ? null : Number(lama);
  const lamaSah = lamaHari !== null && Number.isInteger(lamaHari) && lamaHari >= 0 && lamaHari <= 365;

  const isian = kantor && kategori && layanan
    ? { kantorId: kantor.id, kategori, layanan, bulan, lamaHari: kategori === "pungli" ? (lamaSah ? lamaHari : null) : lamaHari, kisaranRp: kategori === "pungli" ? kisaran : null }
    : null;

  const langkah1Siap = !!kantor && !!kategori;
  const langkah2Siap = !!layanan && (kategori === "pungli" ? !!kisaran : lamaSah);

  function ke(v: View, maju: boolean) {
    setArah(maju ? 1 : -1);
    setCobaLanjut(false);
    setView(v);
  }

  function lanjut1() {
    if (!langkah1Siap) return setCobaLanjut(true);
    if (sudahLaporHariIni(kantor!.id)) return ke("batas", true);
    if (layanan && !layananOpsi.includes(layanan)) setLayanan(null);
    ke(1, true);
  }

  async function kirim() {
    if (!isian) return;
    setMengirim(true);
    setGalat(null);
    // Mode mock tidak punya server untuk memverifikasi; token Turnstile hanya dipakai saat ada API.
    const r = await postLaporan({ ...isian, turnstileToken: memakaiMock ? "mock" : token! });
    setMengirim(false);
    // Token Turnstile sekali pakai: minta yang baru bila laporan perlu dikirim ulang.
    if (!r.ok && !memakaiMock) setUlangToken((n) => n + 1);
    if (r.ok) {
      catatLapor(isian.kantorId);
      setHasil({ sebelum: r.indeksSebelum, sesudah: r.indeks });
      return ke("terkirim", true);
    }
    if (r.kode === "BATAS_HARIAN") {
      catatLapor(isian.kantorId);
      return ke("batas", true);
    }
    if (r.kode === "GALAT_SERVER") return ke("gagal", true);
    setGalat(r.kode);
  }

  const judul =
    view === 2 ? "Periksa sebelum kirim" : view === "terkirim" ? "Laporan terkirim" : view === "gagal" ? "Laporan belum terkirim" : "Lapor pengalaman";

  return (
    <div className="flex flex-col">
      <div className="flex items-start justify-between gap-4">
        <h2 id={judulId} className="text-[22px] leading-tight tracking-[-0.01em]">
          {judul}
        </h2>
        <button
          type="button"
          onClick={onTutup}
          aria-label="Tutup"
          className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-panel-2 hover:text-text"
        >
          <svg viewBox="0 0 16 16" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
          </svg>
        </button>
      </div>

      {typeof view === "number" && <Stepper aktif={view} />}

      <div className="relative mt-5">
        <AnimatePresence mode="wait" initial={false} custom={arah}>
          <motion.div
            key={String(view)}
            custom={arah}
            variants={{
              masuk: (d: number) => ({ opacity: 0, x: 28 * d }),
              tampil: { opacity: 1, x: 0 },
              keluar: (d: number) => ({ opacity: 0, x: -28 * d }),
            }}
            initial="masuk"
            animate="tampil"
            exit="keluar"
            transition={{ type: "spring", visualDuration: 0.32, bounce: 0.1 }}
          >
            {view === 0 && (
              <Langkah1
                kantorTetap={!!kantorTetap}
                kantorId={kantorId}
                setKantorId={setKantorId}
                kategori={kategori}
                setKategori={setKategori}
                cobaLanjut={cobaLanjut}
                onLanjut={lanjut1}
              />
            )}
            {view === 1 && kategori && (
              <section aria-label="Langkah 2 dari 3: detail">
                <Chip tone={TONE[kategori]}>{KATEGORI.find((k) => k.id === kategori)!.judul}</Chip>
                <Pilihan
                  judul="Layanan yang diurus"
                  nama="layanan"
                  opsi={layananOpsi.map((l) => ({ id: l, label: LAYANAN_LABEL[l] }))}
                  nilai={layanan}
                  onPilih={setLayanan}
                  galat={cobaLanjut && !layanan ? "Pilih layanan yang kamu urus." : null}
                />
                {kategori === "pungli" ? (
                  <Pilihan
                    judul="Berapa yang diminta?"
                    nama="kisaran"
                    opsi={KISARAN.map((k) => ({ id: k.id, label: k.label }))}
                    nilai={kisaran}
                    onPilih={setKisaran}
                    galat={cobaLanjut && !kisaran ? "Pilih kisaran jumlah yang diminta." : null}
                  />
                ) : (
                  <LamaHari nilai={lama} onUbah={setLama} galat={cobaLanjut && !lamaSah ? "Isi lama proses 0–365 hari." : null} />
                )}
                <PilihBulan nilai={bulan} onUbah={setBulan} opsi={bulanOpsi} />
                <Callout>Tidak ada kolom nama petugas atau cerita bebas, supaya laporan objektif dan pelapor terlindungi.</Callout>
                <Aksi>
                  <Button variant="secondary" onClick={() => ke(0, false)}>
                    Kembali
                  </Button>
                  <Button onClick={() => (langkah2Siap ? ke(2, true) : setCobaLanjut(true))}>Lanjut</Button>
                </Aksi>
              </section>
            )}
            {view === 2 && isian && kantor && (
              <section aria-label="Langkah 3 dari 3: periksa">
                <dl className="grid gap-2.5 rounded-card border border-line bg-panel-2 p-5 text-[15px]">
                  <Baris k="Kantor" v={kantor.nama} />
                  <Baris k="Kategori" v={KATEGORI.find((x) => x.id === isian.kategori)!.judul} />
                  <Baris k="Layanan" v={LAYANAN_LABEL[isian.layanan]} />
                  {isian.kisaranRp && <Baris k="Jumlah" v={KISARAN.find((x) => x.id === isian.kisaranRp)!.label} />}
                  {isian.lamaHari !== null && <Baris k="Lama proses" v={`${isian.lamaHari} hari`} />}
                  <Baris k="Bulan" v={labelBulan(isian.bulan)} />
                </dl>
                <Callout>Laporan anonim. Identitasmu tidak disimpan. Batas 1 laporan per kantor per hari.</Callout>
                {galat && (
                  <p role="alert" className="mt-4 rounded-[12px] bg-warn-soft p-4 text-[15px] text-warn">
                    {PESAN_GALAT[galat]}
                  </p>
                )}
                {!memakaiMock && (
                  <div className="mt-4">
                    <Turnstile onToken={setToken} reset={ulangToken} />
                  </div>
                )}
                <Aksi>
                  <Button variant="secondary" onClick={() => ke(1, false)} disabled={mengirim}>
                    Kembali
                  </Button>
                  <Button onClick={kirim} disabled={mengirim || !tokenSiap} aria-busy={mengirim}>
                    {mengirim ? "Mengirim…" : tokenSiap ? "Kirim laporan" : "Memeriksa anti-spam…"}
                  </Button>
                </Aksi>
                {memakaiMock && (
                  <p className="mt-3 flex items-center gap-2 text-[13px] text-muted">
                    <Chip tone="simulasi">Data simulasi</Chip> Laporan disimpan di perangkat ini sampai API tim siap.
                  </p>
                )}
              </section>
            )}
            {(view === "terkirim" || view === "gagal") && isian && kantor && (
              <Terkirim
                gagal={view === "gagal"}
                namaKantor={kantor.nama}
                hasil={hasil}
                draf={drafSp4n(isian, { nama: kantor.nama, tarif: kantor.tarif, slaHari: kantor.jenis === "pn" ? null : kantor.slaHari })}
              />
            )}
            {view === "batas" && (
              <section>
                <p role="status" className="flex gap-3 rounded-[12px] border border-warn/50 bg-warn-soft p-4 text-[15px] leading-[1.55] text-text">
                  <IkonAwas />
                  Kamu sudah melapor untuk kantor ini hari ini. Terima kasih! Kamu bisa melapor lagi besok.
                </p>
                <Button variant="secondary" onClick={onTutup} className="mt-5 w-full">
                  Tutup
                </Button>
              </section>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function Stepper({ aktif }: { aktif: number }) {
  return (
    <div className="mt-4 grid grid-cols-4 gap-1.5" role="progressbar" aria-label="Langkah" aria-valuemin={1} aria-valuemax={3} aria-valuenow={aktif + 1} aria-valuetext={`Langkah ${aktif + 1} dari 3`}>
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className="h-1 overflow-hidden rounded-full bg-brand-soft">
          <motion.span
            className="block h-full origin-left rounded-full bg-accent"
            initial={false}
            animate={{ scaleX: i <= aktif ? 1 : 0 }}
            transition={{ type: "spring", visualDuration: 0.4, bounce: 0, delay: i === aktif ? 0.08 : 0 }}
          />
        </span>
      ))}
    </div>
  );
}

function Langkah1({
  kantorTetap,
  kantorId,
  setKantorId,
  kategori,
  setKategori,
  cobaLanjut,
  onLanjut,
}: {
  kantorTetap: boolean;
  kantorId: string;
  setKantorId: (v: string) => void;
  kategori: KategoriLaporan | null;
  setKategori: (k: KategoriLaporan) => void;
  cobaLanjut: boolean;
  onLanjut: () => void;
}) {
  const pilihId = useId();
  const kantor = kantorById(kantorId);
  return (
    <section aria-label="Langkah 1 dari 3: apa yang terjadi">
      {kantorTetap && kantor ? (
        <p className="text-[15px]">
          <span className="text-muted">Kantor:</span> <span className="font-medium">{kantor.nama}</span>
        </p>
      ) : (
        <div>
          <label htmlFor={pilihId} className="text-[15px] font-medium">
            Kantor yang kamu datangi
          </label>
          <PilihWrap>
            <select
              id={pilihId}
              value={kantorId}
              onChange={(e) => setKantorId(e.target.value)}
              aria-invalid={cobaLanjut && !kantor}
              className="h-12 w-full appearance-none rounded-[12px] border border-field bg-panel pl-4 pr-10 text-[16px]"
            >
              <option value="">Pilih kantor</option>
              {semuaKantor().map(({ kota, kantor: daftar }) => (
                <optgroup key={kota} label={KOTA.find((k) => k.id === kota)?.label ?? kota}>
                  {daftar.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </PilihWrap>
          {cobaLanjut && !kantor && <PesanGalat>Pilih kantor dulu.</PesanGalat>}
          <p className="mt-2 text-[13px] text-muted">Kantor di lima kota DKI Jakarta. Alamat dan koordinat sudah dicek; indeks laporan awal masih menggunakan data simulasi.</p>
        </div>
      )}

      <fieldset className="mt-5">
        <legend className="text-[17px] font-medium">Apa yang terjadi?</legend>
        <div className="mt-3 grid gap-2.5">
          {KATEGORI.map((k) => {
            const on = kategori === k.id;
            const gaya = !on
              ? "border-line bg-panel hover:border-steel"
              : k.id === "pungli"
                ? "border-bad bg-bad/10"
                : k.id === "lambat"
                  ? "border-warn bg-warn-soft"
                  : "border-ok bg-ok-soft";
            return (
              <motion.label
                key={k.id}
                whileTap={{ scale: 0.985 }}
                className={`block cursor-pointer rounded-card border-[1.5px] p-4 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 ${gaya}`}
              >
                <input type="radio" name="kategori" value={k.id} checked={on} onChange={() => setKategori(k.id)} className="sr-only" />
                <span className={`block font-medium ${on && k.id === "pungli" ? "text-bad" : on && k.id === "lambat" ? "text-warn" : on ? "text-ok" : ""}`}>
                  {k.judul}
                </span>
                <span className="mt-1 block text-[14px] text-muted">{k.sub}</span>
              </motion.label>
            );
          })}
        </div>
        {cobaLanjut && !kategori && <PesanGalat>Pilih salah satu.</PesanGalat>}
      </fieldset>
      <Button onClick={onLanjut} className="mt-5 w-full">
        Lanjut
      </Button>
    </section>
  );
}

function Pilihan<T extends string>({
  judul,
  nama,
  opsi,
  nilai,
  onPilih,
  galat,
}: {
  judul: string;
  nama: string;
  opsi: { id: T; label: string }[];
  nilai: T | null;
  onPilih: (v: T) => void;
  galat: string | null;
}) {
  return (
    <fieldset className="mt-5">
      <legend className="text-[15px] font-medium">{judul}</legend>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {opsi.map((o) => {
          const on = nilai === o.id;
          return (
            <label
              key={o.id}
              className={`relative inline-flex h-11 cursor-pointer items-center rounded-full border px-4 text-[14px] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 ${
                on ? "border-transparent text-bg" : "border-line bg-panel text-text hover:border-steel"
              }`}
            >
              {on && <motion.span layoutId={`lapor-${nama}`} className="absolute inset-0 rounded-full bg-brand-strong" aria-hidden="true" />}
              <input type="radio" name={nama} value={o.id} checked={on} onChange={() => onPilih(o.id)} className="sr-only" />
              <span className="relative">{o.label}</span>
            </label>
          );
        })}
      </div>
      {galat && <PesanGalat>{galat}</PesanGalat>}
    </fieldset>
  );
}

function LamaHari({ nilai, onUbah, galat }: { nilai: string; onUbah: (v: string) => void; galat: string | null }) {
  const id = useId();
  return (
    <div className="mt-5">
      <label htmlFor={id} className="text-[15px] font-medium">
        Berapa hari prosesnya?
      </label>
      <div className="mt-2 flex items-center gap-3">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          max={365}
          step={1}
          value={nilai}
          onChange={(e) => onUbah(e.target.value.replace(/\D/g, "").slice(0, 3))}
          aria-invalid={!!galat}
          className="h-12 w-28 rounded-[12px] border border-field bg-panel px-4 text-[16px]"
        />
        <span className="text-muted">hari</span>
      </div>
      {galat && <PesanGalat>{galat}</PesanGalat>}
    </div>
  );
}

function PilihBulan({ nilai, onUbah, opsi }: { nilai: string; onUbah: (v: string) => void; opsi: { nilai: string; label: string }[] }) {
  const id = useId();
  return (
    <div className="mt-5">
      <label htmlFor={id} className="text-[15px] font-medium">
        Bulan kunjungan
      </label>
      <PilihWrap>
        <select
          id={id}
          value={nilai}
          onChange={(e) => onUbah(e.target.value)}
          className="h-12 w-full appearance-none rounded-[12px] border border-field bg-panel pl-4 pr-10 text-[16px]"
        >
          {opsi.map((b) => (
            <option key={b.nilai} value={b.nilai}>
              {b.label}
            </option>
          ))}
        </select>
      </PilihWrap>
    </div>
  );
}

function Terkirim({ gagal, namaKantor, hasil, draf }: { gagal: boolean; namaKantor: string; hasil: { sebelum: Indeks; sesudah: Indeks } | null; draf: string }) {
  const [tersalin, setTersalin] = useState(false);
  async function salin() {
    try {
      await navigator.clipboard.writeText(draf);
      setTersalin(true);
      setTimeout(() => setTersalin(false), 2400);
    } catch {
      setTersalin(false);
    }
  }
  return (
    <section>
      {gagal ? (
        <p role="alert" className="flex gap-3 rounded-[12px] border border-warn/50 bg-warn-soft p-4 text-[15px] leading-[1.55]">
          <IkonAwas />
          {PESAN_GALAT.GALAT_SERVER}
        </p>
      ) : (
        <p role="status" className="flex gap-3 rounded-[12px] bg-ok-soft p-4 text-[15px] leading-[1.55]">
          <IkonCentang />
          Terima kasih. Indeks kantor ini langsung diperbarui.
        </p>
      )}

      {hasil && <PerubahanIndeks namaKantor={namaKantor} sebelum={hasil.sebelum} sesudah={hasil.sesudah} />}

      <div className="mt-5 border-t border-line pt-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[17px] font-medium">Draf untuk SP4N-LAPOR!</h3>
          <Chip tone="brand">Siap salin</Chip>
        </div>
        <p className="mt-3 rounded-[12px] border border-line bg-panel-2 p-4 text-[15px] leading-[1.6]">{draf}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button variant="brand" onClick={salin}>
            <span aria-live="polite">{tersalin ? "Draf disalin" : "Salin draf"}</span>
          </Button>
          <a href="https://www.lapor.go.id" target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center justify-center rounded-full border border-line bg-panel px-4 text-[15px] font-medium hover:border-steel">
            Buka lapor.go.id
          </a>
        </div>
        <p className="mt-3 text-[13px] leading-[1.5] text-muted">Satu Nama tidak mengirim laporan ke SP4N-LAPOR!. Kamu yang menempelkan draf ini.</p>
      </div>

      <SiapkanBukti />
    </section>
  );
}

function PerubahanIndeks({ namaKantor, sebelum, sesudah }: { namaKantor: string; sebelum: Indeks; sesudah: Indeks }) {
  const { indeksMinLaporan } = useMeta();
  if (sesudah.persenTidakDiminta === null) {
    return (
      <p className="mt-5 text-[15px] text-muted">
        {namaKantor} sekarang punya {sesudah.n} laporan. Indeks tampil setelah minimal {indeksMinLaporan} laporan.
      </p>
    );
  }
  return (
    <div className="mt-5">
      <p className="text-[15px]">{namaKantor} · tidak diminta bayar</p>
      <p className="mt-1 flex items-baseline gap-3">
        {sebelum.persenTidakDiminta !== null && (
          <>
            <span className="text-[24px] text-muted line-through decoration-2">{sebelum.persenTidakDiminta}%</span>
            <span aria-hidden="true" className="text-muted">
              →
            </span>
          </>
        )}
        <Angka dari={sebelum.persenTidakDiminta ?? sesudah.persenTidakDiminta} ke={sesudah.persenTidakDiminta} />
        <span className="text-[14px] text-muted">dari {sesudah.n} laporan</span>
      </p>
    </div>
  );
}

/** Angka persen bergulir dari nilai lama ke nilai baru; langsung ke akhir bila pengguna memilih kurangi gerak. */
function Angka({ dari, ke }: { dari: number; ke: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const kurangiGerak = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || kurangiGerak || dari === ke) return;
    const c = animate(dari, ke, { duration: 0.9, delay: 0.35, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => (el.textContent = `${Math.round(v)}%`) });
    return () => c.stop();
  }, [dari, ke, kurangiGerak]);
  return (
    <span ref={ref} className="text-[34px] font-medium leading-none text-accent-text">
      {ke}%
    </span>
  );
}

function Baris({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{k}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  );
}

function Callout({ children }: { children: ReactNode }) {
  return (
    <p className="mt-5 flex gap-3 rounded-[12px] bg-brand-soft p-4 text-[14px] leading-[1.55]">
      <svg viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
        <circle cx="8" cy="8" r="6.5" />
        <path d="M8 7.2v4M8 4.9v.1" strokeLinecap="round" />
      </svg>
      {children}
    </p>
  );
}

function Aksi({ children }: { children: ReactNode }) {
  return <div className="mt-6 flex justify-end gap-3 [&>*]:flex-1 sm:[&>*]:flex-none">{children}</div>;
}

function PilihWrap({ children }: { children: ReactNode }) {
  return (
    <div className="relative mt-2">
      {children}
      <svg viewBox="0 0 16 16" className="pointer-events-none absolute right-4 top-1/2 size-3.5 -translate-y-1/2 text-muted" fill="currentColor" aria-hidden="true">
        <path d="M4 6l4 4 4-4z" />
      </svg>
    </div>
  );
}

function PesanGalat({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-[14px] text-bad">{children}</p>;
}

function IkonAwas() {
  return (
    <svg viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0 text-warn" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 1.8 15 14H1z" />
      <path d="M8 6.4v3.4M8 11.6v.1" strokeLinecap="round" />
    </svg>
  );
}

function IkonCentang() {
  return (
    <svg viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0 text-ok" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" />
      <motion.path d="m5 8.2 2.1 2.1L11 6.2" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.2 }} />
    </svg>
  );
}
