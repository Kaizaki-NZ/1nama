"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { PageHeading } from "@/components/ui/PageHeading";
import { ambilStatistik, tautanEkspor, type Statistik } from "@/lib/api/data-publik";
import { memakaiMock } from "@/lib/api/laporan";
import { useDataPublik } from "@/lib/api/use-data-publik";
import { KOTA } from "@/lib/data/kantor";
import type { OfficeKind } from "@/lib/rules";
import { useMeta } from "@/stores/use-meta";
import { JENIS_SINGKAT } from "./data";

/*
 * Dashboard transparansi se-DKI (GET /v1/statistik) dan unduhan data terbuka (GET /v1/ekspor).
 * Grafik CSS/SVG tanpa pustaka. Tiap grafik satu seri dan satu sumbu, dengan tabel padanan di bawahnya.
 * Isinya agregat anonim; tidak ada laporan satuan atau identitas pelapor.
 */

const fmt = (n: number, digit = 1) => n.toLocaleString("id-ID", { maximumFractionDigits: digit });
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const fmtBulan = (b: string) => `${BULAN[Number(b.slice(5, 7)) - 1]} ${b.slice(2, 4)}`;
const KISARAN: { id: keyof Statistik["sebaranPungli"]; label: string }[] = [
  { id: "lt50rb", label: "< Rp 50 rb" },
  { id: "50-150rb", label: "Rp 50–150 rb" },
  { id: "150-500rb", label: "Rp 150–500 rb" },
  { id: "gt500rb", label: "> Rp 500 rb" },
];
const JENIS: OfficeKind[] = ["dukcapil", "mpp", "sekolah", "pn", "bpjs"];

export function DashboardTransparansi() {
  const [kota, setKota] = useState<string | null>(null);
  const [jenis, setJenis] = useState<OfficeKind | null>(null);
  const muat = useDataPublik(`statistik:${kota ?? ""}:${jenis ?? ""}`, () => ambilStatistik(kota, jenis));

  return (
    <div>
      <PageHeading sub="Rangkuman anonim laporan warga untuk 21 kantor layanan di lima kota DKI Jakarta: berapa yang tidak diminta bayar di luar tarif, dan berapa lama prosesnya dibanding janji resmi.">
        Statistik transparansi DKI
      </PageHeading>

      {memakaiMock ? (
        <div className="mt-8 max-w-[560px] rounded-card border border-line bg-panel p-5">
          <p className="font-medium">Statistik butuh server data Satu Nama.</p>
          <p className="mt-1 text-[15px] text-muted">Versi ini berjalan tanpa server. Indeks tiap kantor tetap bisa dilihat di Peta Transparansi.</p>
          <Link href="/peta" className={buttonClass("secondary", "sm", "mt-4")}>
            Buka Peta Transparansi
          </Link>
        </div>
      ) : (
        <>
          <Filter kota={kota} jenis={jenis} onKota={setKota} onJenis={setJenis} />
          {muat.status === "memuat" && <div className="mt-8 h-[480px] animate-pulse rounded-card bg-panel-2" aria-busy="true" />}
          {muat.status === "kosong" && (
            <p role="alert" className="mt-8 max-w-[560px] rounded-card bg-warn-soft px-4 py-3 text-[15px] text-warn">
              Statistik belum bisa dimuat. Coba muat ulang halaman sebentar lagi.
            </p>
          )}
          {muat.status === "siap" && <Isi s={muat.data} kota={kota} jenis={jenis} />}
        </>
      )}
    </div>
  );
}

function Filter({
  kota,
  jenis,
  onKota,
  onJenis,
}: {
  kota: string | null;
  jenis: OfficeKind | null;
  onKota: (k: string | null) => void;
  onJenis: (j: OfficeKind | null) => void;
}) {
  const pilih = "h-11 rounded-[12px] border border-field bg-panel px-3 text-[16px] text-text";
  return (
    <div className="mt-8 flex flex-wrap items-end gap-3" role="group" aria-label="Saring statistik">
      <label className="block">
        <span className="mb-1 block text-[13px] text-muted">Kota</span>
        <select value={kota ?? ""} onChange={(e) => onKota(e.target.value || null)} className={pilih}>
          <option value="">Semua kota</option>
          {KOTA.map((k) => (
            <option key={k.id} value={k.id}>
              {k.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="mb-1 block text-[13px] text-muted">Jenis kantor</span>
        <select value={jenis ?? ""} onChange={(e) => onJenis((e.target.value || null) as OfficeKind | null)} className={pilih}>
          <option value="">Semua jenis</option>
          {JENIS.map((j) => (
            <option key={j} value={j}>
              {JENIS_SINGKAT[j]}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function Isi({ s, kota, jenis }: { s: Statistik; kota: string | null; jenis: OfficeKind | null }) {
  const r = s.ringkasan;
  const csv = tautanEkspor("csv", kota, jenis);
  const json = tautanEkspor("json", kota, jenis);
  const maksPungli = Math.max(1, ...KISARAN.map((k) => s.sebaranPungli[k.id]));
  const totalPungli = KISARAN.reduce((n, k) => n + s.sebaranPungli[k.id], 0);
  const maksHari = Math.max(1, ...s.perJenis.flatMap((j) => [j.rataHariWarga ?? 0, j.rataSlaResmiMax ?? 0]));

  return (
    <>
      <div className="mt-6 space-y-2.5">
        {r.simulasi && (
          <p role="note" className="rounded-[12px] border border-line bg-panel-2 px-4 py-3 text-[13.5px] leading-[1.55] text-muted">
            <Chip tone="simulasi" className="mr-2 align-middle">
              Data simulasi demo
            </Chip>
            Angka awal pada dashboard ini merupakan contoh simulasi untuk demonstrasi Techcomfest 2027 dan{" "}
            <strong className="font-medium text-text">bukan tuduhan maupun penilaian resmi terhadap instansi mana pun</strong>. Laporan nyata warga yang masuk akan memperbarui statistik secara otomatis.
          </p>
        )}
        <p className="text-[13px] text-muted">
          Persentase dan lama rata-rata baru ditampilkan setelah memenuhi ambang minimal laporan; kantor di bawah ambang tercatat &quot;belum cukup laporan&quot;.
        </p>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Angka label="Laporan warga" nilai={fmt(r.totalLaporan, 0)} sub={`${r.totalKantor} kantor`} />
        <Angka
          label="Tidak diminta bayar"
          nilai={r.rataPersenBebasPungli === null ? "–" : `${r.rataPersenBebasPungli}%`}
          sub="tampil setelah minimal laporan terpenuhi"
        />
        <Angka label="Lama proses versi warga" nilai={r.rataLamaHari === null ? "–" : `${fmt(r.rataLamaHari)} hr`} sub="rata-rata hari kerja" />
        <Angka
          label="Kantor sesuai janji"
          nilai={`${r.kantorSesuai} dari ${r.kantorCukupData}`}
          sub={`${r.kantorPerhatian} perlu perhatian · ${r.kantorKurangData} belum cukup laporan`}
        />
      </dl>

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <Grafik
          judul="Tidak diminta bayar, per kota"
          ket="Rata-rata persen laporan tanpa pungutan di luar tarif. Kota tanpa laporan tidak berbatang."
          tabel={{
            kepala: ["Kota", "Bebas pungli", "Laporan", "Lama rata-rata"],
            baris: s.perKota.map((k) => [
              k.nama,
              k.rataPersenBebasPungli === null ? "–" : `${k.rataPersenBebasPungli}%`,
              fmt(k.totalLaporan, 0),
              k.rataLamaHari === null ? "–" : `${fmt(k.rataLamaHari)} hr`,
            ]),
          }}
        >
          <ul className="space-y-3">
            {s.perKota.map((k) => (
              <BarisBatang
                key={k.kota}
                label={k.nama}
                nilai={k.rataPersenBebasPungli}
                maks={100}
                teks={
                  k.rataPersenBebasPungli === null
                    ? k.totalLaporan > 0
                      ? `belum cukup laporan (${k.totalLaporan})`
                      : "belum ada laporan"
                    : `${k.rataPersenBebasPungli}% · ${k.totalLaporan} laporan`
                }
              />
            ))}
          </ul>
        </Grafik>

        <Grafik
          judul="Lama proses: versi warga dan janji resmi"
          ket="Batang: rata-rata hari kerja menurut laporan warga. Garis tegak: batas atas janji resmi (SLA). Pengadilan Negeri tanpa janji resmi."
          tabel={{
            kepala: ["Jenis", "Versi warga", "Janji resmi", "Bebas pungli"],
            baris: s.perJenis.map((j) => [
              JENIS_SINGKAT[j.jenis],
              j.rataHariWarga === null ? "–" : `${fmt(j.rataHariWarga)} hr`,
              j.rataSlaResmiMax === null ? "–" : `${fmt(j.rataSlaResmiMax)} hr`,
              j.persenBebasPungli === null ? "–" : `${j.persenBebasPungli}%`,
            ]),
          }}
        >
          <ul className="space-y-3">
            {s.perJenis.map((j) => (
              <BarisBatang
                key={j.jenis}
                label={JENIS_SINGKAT[j.jenis]}
                nilai={j.rataHariWarga}
                maks={maksHari}
                penanda={j.rataSlaResmiMax}
                teks={
                  j.rataHariWarga === null
                    ? j.totalLaporan > 0
                      ? `belum cukup laporan (${j.totalLaporan})`
                      : "belum ada laporan"
                    : `${fmt(j.rataHariWarga)} hr${j.rataSlaResmiMax === null ? "" : ` · janji ${fmt(j.rataSlaResmiMax)} hr`}`
                }
              />
            ))}
          </ul>
        </Grafik>

        <Grafik
          judul="Besar pungutan yang dilaporkan"
          ket={`${fmt(totalPungli, 0)} laporan pungli menurut kisaran nominal. Satu Nama tidak mencatat nominal persis.`}
          tabel={{ kepala: ["Kisaran", "Laporan"], baris: KISARAN.map((k) => [k.label, fmt(s.sebaranPungli[k.id], 0)]) }}
        >
          <ul className="space-y-3">
            {KISARAN.map((k) => (
              <BarisBatang key={k.id} label={k.label} nilai={s.sebaranPungli[k.id]} maks={maksPungli} teks={`${fmt(s.sebaranPungli[k.id], 0)} laporan`} />
            ))}
          </ul>
        </Grafik>

        <Grafik
          judul="Tren bulanan: tidak diminta bayar"
          ket="Persen laporan tanpa pungutan per bulan laporan. Garis putus-putus: ambang status sesuai janji."
          tabel={{
            kepala: ["Bulan", "Bebas pungli", "Laporan", "Pungli", "Lama rata-rata"],
            baris: s.trenBulanan.map((t) => [
              fmtBulan(t.bulan),
              `${t.persenBebasPungli}%`,
              fmt(t.totalLaporan, 0),
              fmt(t.laporanPungli, 0),
              t.rataLamaHari === null ? "–" : `${fmt(t.rataLamaHari)} hr`,
            ]),
          }}
        >
          {s.trenBulanan.length > 1 ? <GrafikTren tren={s.trenBulanan} /> : <p className="text-[14px] text-muted">Belum cukup bulan untuk tren.</p>}
        </Grafik>
      </div>

      <section aria-labelledby="judul-unduh" className="mt-12 rounded-card border border-line bg-panel p-5 md:p-6">
        <h2 id="judul-unduh" className="text-[18px] font-semibold">
          Unduh data terbuka
        </h2>
        <p className="mt-1 max-w-[620px] text-[15px] text-muted">
          Indeks per kantor sesuai saringan di atas, lisensi CC BY 4.0. Hanya angka agregat per kantor, tanpa laporan satuan atau identitas pelapor.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {csv && (
            <a href={csv} download className={buttonClass("secondary", "sm")}>
              Unduh CSV
            </a>
          )}
          {json && (
            <a href={json} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
              Buka JSON ↗<span className="sr-only"> (tab baru)</span>
            </a>
          )}
        </div>
      </section>
    </>
  );
}

function Angka({ label, nilai, sub }: { label: string; nilai: string; sub: string }) {
  return (
    <div className="rounded-card border border-line bg-panel p-4">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="mt-1 text-[26px] leading-tight font-semibold tracking-[-0.02em] tabular-nums">{nilai}</dd>
      <dd className="mt-1 text-[13px] text-muted">{sub}</dd>
    </div>
  );
}

function Grafik({ judul, ket, tabel, children }: { judul: string; ket: string; tabel: { kepala: string[]; baris: string[][] }; children: ReactNode }) {
  const id = useId();
  return (
    <figure aria-labelledby={id} className="min-w-0">
      <h2 id={id} className="text-[17px] font-semibold">
        {judul}
      </h2>
      <figcaption className="mt-1 text-[14px] text-muted">{ket}</figcaption>
      <div className="mt-5" aria-hidden="true">
        {children}
      </div>
      <details className="mt-4 text-[14px]">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-accent-text">Lihat sebagai tabel</summary>
        <div className="overflow-x-auto">
          <table className="mt-2 w-full text-left tabular-nums">
            <thead>
              <tr className="border-b border-line text-muted">
                {tabel.kepala.map((k) => (
                  <th key={k} scope="col" className="py-2 pr-4 font-medium">
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tabel.baris.map((b) => (
                <tr key={b[0]} className="border-b border-line last:border-0">
                  {b.map((sel, i) =>
                    i === 0 ? (
                      <th key={i} scope="row" className="py-2 pr-4 font-normal">
                        {sel}
                      </th>
                    ) : (
                      <td key={i} className="py-2 pr-4">
                        {sel}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

/** Batang horizontal satu seri, berpangkal di kiri, ujung data membulat 4px. `penanda`: garis tegak pembanding (janji resmi). */
function BarisBatang({ label, nilai, maks, teks, penanda = null }: { label: string; nilai: number | null; maks: number; teks: string; penanda?: number | null }) {
  const persen = (v: number) => `${Math.min(100, (v / maks) * 100)}%`;
  return (
    <li className="grid grid-cols-[96px_1fr] items-center gap-3 sm:grid-cols-[120px_1fr]">
      <span className="text-[14px]">{label}</span>
      <span className="min-w-0">
        <span className="relative block h-3 border-l border-steel">
          {nilai !== null && nilai > 0 && <span className="absolute inset-y-0 left-0 rounded-r-[4px] bg-brand-strong" style={{ width: persen(nilai) }} />}
          {penanda !== null && (
            <span className="absolute -inset-y-1 w-0.5 rounded-full bg-text ring-2 ring-panel" style={{ left: `calc(${persen(penanda)} - 1px)` }} />
          )}
        </span>
        <span className="mt-1 block text-[13px] text-muted tabular-nums">{teks}</span>
      </span>
    </li>
  );
}

/** Garis persen bebas pungli per bulan, sumbu 0–100%, dengan garis ambang dan tooltip saat kursor di atas grafik. */
function GrafikTren({ tren }: { tren: Statistik["trenBulanan"] }) {
  const { indeksAmbangBebasPungli: ambang } = useMeta();
  const [aktif, setAktif] = useState<number | null>(null);
  const L = 600;
  const T = 220;
  const kiri = 36;
  const kanan = 12;
  const atas = 12;
  const bawah = 28;
  const x = (i: number) => kiri + (i / (tren.length - 1)) * (L - kiri - kanan);
  const y = (v: number) => atas + (1 - v / 100) * (T - atas - bawah);
  const titik = tren.map((t, i) => `${x(i)},${y(t.persenBebasPungli)}`).join(" ");
  const a = aktif === null ? null : tren[aktif]!;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${L} ${T}`}
        className="w-full overflow-visible"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * L;
          const i = Math.round(((px - kiri) / (L - kiri - kanan)) * (tren.length - 1));
          setAktif(Math.max(0, Math.min(tren.length - 1, i)));
        }}
        onPointerLeave={() => setAktif(null)}
      >
        {[0, 50, 100].map((v) => (
          <g key={v}>
            <line x1={kiri} x2={L - kanan} y1={y(v)} y2={y(v)} className="stroke-line" strokeWidth="1" />
            <text x={kiri - 8} y={y(v)} dy="0.32em" textAnchor="end" className="fill-muted text-[12px]">
              {v}%
            </text>
          </g>
        ))}
        <line x1={kiri} x2={L - kanan} y1={y(ambang)} y2={y(ambang)} className="stroke-steel" strokeWidth="1" strokeDasharray="4 4" />
        <text x={L - kanan} y={y(ambang) - 6} textAnchor="end" className="fill-muted text-[12px]">
          ambang {ambang}%
        </text>
        {tren.map((t, i) => (
          <text key={t.bulan} x={x(i)} y={T - 6} textAnchor="middle" className="fill-muted text-[12px]">
            {i === 0 || i === tren.length - 1 || tren.length <= 6 ? fmtBulan(t.bulan) : ""}
          </text>
        ))}
        {a && aktif !== null && <line x1={x(aktif)} x2={x(aktif)} y1={atas} y2={T - bawah} className="stroke-steel" strokeWidth="1" />}
        <polyline points={titik} fill="none" className="stroke-brand-strong" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {tren.map((t, i) => (
          <circle key={t.bulan} cx={x(i)} cy={y(t.persenBebasPungli)} r={aktif === i ? 5 : 4} className="fill-brand-strong stroke-panel" strokeWidth="2" />
        ))}
      </svg>
      {a && aktif !== null && (
        <div
          className="pointer-events-none absolute top-0 z-10 w-max max-w-[220px] -translate-x-1/2 rounded-[10px] border border-line bg-panel px-3 py-2 text-[13px] shadow-card"
          style={{ left: `${(x(aktif) / L) * 100}%` }}
        >
          <p className="font-medium">{fmtBulan(a.bulan)}</p>
          <p className="tabular-nums">{a.persenBebasPungli}% tidak diminta bayar</p>
          <p className="text-muted tabular-nums">
            {a.totalLaporan} laporan · {a.laporanPungli} pungli
          </p>
        </div>
      )}
    </div>
  );
}
