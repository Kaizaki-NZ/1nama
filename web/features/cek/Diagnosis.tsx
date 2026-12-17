"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { Chip, type ChipTone } from "@/components/ui/Chip";
import { PageHeading } from "@/components/ui/PageHeading";
import { NamaSorot } from "@/components/nama/NamaSorot";
import { labelBanding } from "@/components/nama/BarisHuruf";
import { NamaKata } from "@/components/nama/NamaKata";
import { kantorJenis } from "@/lib/data/kantor";
import { KIND_LABEL, daftarSelisih, pakaiBandingKata, sesuaiAcuan, skor, validateFormat, type DocId, type Kind, type Row } from "@/lib/rules";
import { useCek } from "@/stores/cek";
import { useCekHydrated } from "@/stores/use-hydrated";
import { useDiagnosis } from "./useDiagnosis";

const IKON: Record<DocId, string> = {
  akta: "/img/meja/dok-akta.svg",
  kk: "/img/fee/dok-kk.svg",
  ktp: "/img/meja/dok-ktp.svg",
  ijazah: "/img/meja/dok-ijazah.svg",
  bpjs: "/img/fee/dok-ktp.svg",
};

const KE: Record<DocId, string> = {
  akta: "Ke Sudin Dukcapil",
  kk: "Ke Sudin Dukcapil",
  ktp: "Ke Sudin Dukcapil",
  ijazah: "Ke Sekolah / Sudin Pendidikan",
  bpjs: "Ke BPJS Kesehatan",
};

function chipFor(r: Row): { tone: ChipTone; text: string } {
  if (r.isReference) return { tone: "ok", text: "Acuan" };
  if (r.kind === "cocok") return { tone: "ok", text: "Cocok" };
  if (r.kind === "gelar") return { tone: "ok", text: "Cocok, beda gelar" };
  if (r.kind === "kata") return { tone: "court", text: "Beda kata" };
  if (r.kind === "beda-jauh") return { tone: "bad", text: "Beda jauh" };
  return { tone: "warn", text: "Beda kecil" };
}

/** Penjelasan per jenis selisih, dengan huruf yang beda disebut langsung bila bisa. */
function jelaskan(r: Row): string {
  const sub = daftarSelisih(r.cells).find((c) => c.st === "sub" && c.ch !== " " && c.ref !== " ");
  const ijazahNote = r.doc.id === "ijazah" ? " Ijazah tidak diterbitkan ulang; sekolah membuat Surat Keterangan Kesalahan Penulisan." : "";
  switch (r.kind as Kind) {
    case "spasi":
      return `Spasi di nama ${r.doc.short} tidak sama dengan acuan. Sistem yang mencocokkan teks persis membaca ini sebagai nama orang lain.${ijazahNote}`;
    case "tanda":
      return `Tanda baca (apostrof, titik, koma, atau tanda hubung) di nama ${r.doc.short} tidak sama dengan acuan. Sistem yang mencocokkan teks persis membaca ini sebagai nama lain, jadi samakan penulisannya.${ijazahNote}`;
    case "ejaan":
      return `Ejaan lama (oe, dj, tj) dan ejaan baru dibaca sistem sebagai nama berbeda. Ini kesalahan tulis, cukup dibetulkan.${ijazahNote}`;
    case "singkatan":
      return `Ada kata yang disingkat. Permendagri 73/2022 meminta nama ditulis tanpa singkatan.${ijazahNote}`;
    case "huruf":
      return sub
        ? `Huruf ke-${sub.ke} tertulis ${sub.ch.toLowerCase()}, seharusnya ${sub.ref.toLowerCase()}.${ijazahNote}`
        : `Ada huruf yang tertulis beda dari acuan.${ijazahNote}`;
    case "kata":
      return "Ada kata yang ditambah atau hilang. Ini bukan salah tulis, jadi kamu perlu memilih nama mana yang dipakai.";
    case "beda-jauh":
      return "Nama ini jauh berbeda dari acuan. Pastikan dokumen ini memang milikmu sebelum melanjutkan.";
    default:
      return "";
  }
}

export function Diagnosis() {
  const ready = useCekHydrated();
  const d = useDiagnosis();
  const kota = useCek((s) => s.kota);
  const pilihan = useCek((s) => s.pilihan);
  const set = useCek((s) => s.set);
  const setName = useCek((s) => s.setName);

  if (!ready) return <div className="min-h-[60vh]" aria-busy="true" />;

  if (!d.reference || (d.summary?.present ?? 0) < 2) {
    return (
      <div className="max-w-[560px] py-10">
        <PageHeading sub="Isi nama di paling sedikit dua dokumen dulu. Data yang kamu ketik hanya ada di tab ini.">Belum ada nama untuk dibandingkan</PageHeading>
        <ButtonLink href="/cek" transitionTypes={["nav-back"]} className="mt-8">
          Mulai dari langkah 1
        </ButtonLink>
      </div>
    );
  }

  const present = d.rows.filter((r) => r.name);
  const off = present.filter((r) => !sesuaiAcuan(r.kind));
  const gelarRows = present.filter((r) => r.kind === "gelar");
  const s = skor(d);
  const format = validateFormat(d.referenceName ?? "");
  const kantorN = new Set(d.steps.map((x) => x.office)).size;
  const sla = d.steps.reduce(
    (acc, st) => {
      const k = kantorJenis(kota, st.office);
      return k ? [acc[0] + k.slaHari[0], acc[1] + k.slaHari[1]] : acc;
    },
    [0, 0],
  );
  const adaPn = d.steps.some((x) => x.office === "pn");

  const judul =
    d.needs === "konfirmasi-pemilik" ? (
      <>Ada nama yang jauh berbeda. Pastikan dokumennya milikmu.</>
    ) : d.needs === "pilih-nama" ? (
      <>Nama di beberapa dokumen beda kata. Pilih nama yang mau kamu pakai.</>
    ) : d.path === "selaras" ? (
      <>
        Semua nama sudah <span className="text-ok">sama</span>. Tidak ada yang perlu diurus.
      </>
    ) : d.path === "perubahan" ? (
      <>
        Perubahan nama perlu <span className="text-court-text">penetapan Pengadilan Negeri</span> dulu.
      </>
    ) : (
      <>
        Ada {off.length} dokumen yang perlu dibetulkan. Semua bisa diurus <span className="text-ok">tanpa sidang</span>.
      </>
    );

  const kataRows = off.filter((r) => r.kind === "kata");
  const jauhRows = off.filter((r) => r.kind === "beda-jauh");

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_340px] lg:gap-14">
      <div className="min-w-0">
        <PageHeading className="max-w-[760px]">{judul}</PageHeading>

        {/* Komparator. Bermorf dari Meja Huruf di Beranda (nama view-transition yang sama). */}
        <figure className="mt-8 overflow-hidden rounded-card border border-line bg-panel" style={{ viewTransitionName: "komparator" }}>
          <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line px-5 py-3 text-[13px] text-muted">
            <span>
              <span aria-hidden="true" className="font-mono">␣</span> = spasi
            </span>
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true" className="rounded bg-accent px-1 font-mono text-on-accent shadow-[inset_0_-2px_0_var(--c-bad)]">a</span> huruf beda
            </span>
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true" className="rounded border-[1.5px] border-dashed border-on-accent bg-accent/70 px-1 font-mono text-on-accent">a</span> kurang
            </span>
            {/* Tambahan memakai warna lain (ungu), bukan kuning seperti huruf beda, agar keduanya tidak tertukar. */}
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true" className="rounded bg-court-soft px-1 font-mono text-court-text underline decoration-court decoration-2">a</span> tambahan
            </span>
          </figcaption>
          <ul>
            {present.map((r, i) => {
              const c = chipFor(r);
              const acuanSama = r.isReference || (sesuaiAcuan(r.kind) && ["akta", "kk"].includes(r.doc.id));
              return (
                <motion.li
                  key={r.doc.id}
                  layout
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.07 }}
                  className={`grid grid-cols-[auto_1fr_auto] items-center gap-4 border-b border-line px-5 py-4 last:border-b-0 md:grid-cols-[200px_1fr_auto] ${
                    acuanSama ? "bg-brand-soft/60" : ""
                  }`}
                >
                  {/* Kalimat untuk pembaca layar; bagian visual di bawah disembunyikan agar tidak dibacakan dua kali. */}
                  <span className="sr-only">
                    {`${r.doc.label}: ${r.name}. ${c.text}${r.isReference || sesuaiAcuan(r.kind) ? "" : `, ${labelBanding(r.kind, r.name, d.referenceName ?? "", r.cells)}`}.`}
                  </span>
                  <span className="flex items-center gap-3" aria-hidden="true">
                    <span className="relative">
                      <Image src={IKON[r.doc.id]} alt="" width={34} height={30} unoptimized className="h-7 w-8 object-contain" />
                      <span className={`absolute -right-1 -top-1 size-2.5 rounded-full ${sesuaiAcuan(r.kind) ? "bg-ok" : "bg-bad"}`} />
                    </span>
                    <span className="hidden md:block">
                      <span className="block text-[15px] font-medium">{r.doc.id === "ijazah" ? "Ijazah terakhir" : r.doc.label}</span>
                      <span className={`block text-[13px] ${acuanSama ? "text-text" : "text-muted"}`}>{r.isReference ? "acuan" : r.kind === "cocok" ? "sama" : r.kind === "gelar" ? "sama, tanpa gelar" : KIND_LABEL[r.kind!].toLowerCase()}</span>
                    </span>
                  </span>
                  <span className="min-w-0" aria-hidden="true">
                    <span className={`mb-1 block text-[13px] md:hidden ${acuanSama ? "text-text" : "text-muted"}`}>{r.doc.short}</span>
                    {pakaiBandingKata(r.kind) ? (
                      <NamaKata nama={r.name} acuan={d.referenceName ?? ""} kind={r.kind} />
                    ) : (
                      <NamaSorot cells={r.cells} nama={titleCaseName(r.name)} />
                    )}
                  </span>
                  <span aria-hidden="true">
                    <Chip tone={c.tone}>{c.text}</Chip>
                  </span>
                </motion.li>
              );
            })}
          </ul>
        </figure>

        {gelarRows.length > 0 && (
          <p className="mt-3 text-[14px] leading-[1.55] text-muted">
            Gelar di {gelarRows.map((r) => r.doc.short).join(" dan ")} tidak dihitung sebagai beda nama. Gelar pendidikan dan keagamaan bukan
            bagian nama dan boleh dicantumkan di KK dan KTP-el (Permendagri 73/2022).
          </p>
        )}

        {/* R1: Akta dan KK harus selaras dulu */}
        {d.guardrail && (
          <div role="note" className="mt-6 rounded-[12px] border border-warn/40 bg-warn-soft p-5 text-[15px] leading-[1.55]">
            <p className="font-medium text-warn">Akta dan KK belum sama.</p>
            <p className="mt-1">
              KK harus mengikuti Akta Kelahiran sebelum dokumen lain dibetulkan. Langkah pertamamu ke Sudin Dukcapil.
              {d.sarankanKonsultasi && " Selisihnya bukan sekadar salah tulis, jadi sebaiknya konsultasi dulu ke Posbakum di Pengadilan Negeri atau LBH terdekat."}
            </p>
          </div>
        )}

        {/* Keputusan warga: pilih nama (selisih kata) */}
        <AnimatePresence mode="popLayout">
          {kataRows.length > 0 && jauhRows.length === 0 && (
            <motion.fieldset
              key="pilih"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mt-8 rounded-card border border-line bg-panel p-5 md:p-6"
            >
              <legend className="px-1 text-[17px] font-medium">Nama mana yang mau kamu pakai?</legend>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {(
                  [
                    {
                      v: "ikuti-acuan",
                      t: `Ikuti ${d.rows.find((r) => r.isReference)!.doc.short}: ${titleCaseName(d.referenceName!)}`,
                      s: `Betulkan ${kataRows.map((r) => r.doc.short).join(" dan ")}. Tanpa sidang.`,
                    },
                    {
                      v: "ubah-acuan",
                      t: `Pakai ${titleCaseName(kataRows[0]!.name)}`,
                      s: "Ubah nama di Akta lewat penetapan Pengadilan Negeri, lalu catat di Dukcapil.",
                    },
                  ] as const
                ).map((o) => {
                  const on = pilihan.choice === o.v;
                  return (
                    <label
                      key={o.v}
                      className={`relative cursor-pointer rounded-[12px] border p-4 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-3 ${
                        on ? "border-brand-strong" : "border-line hover:border-steel"
                      }`}
                    >
                      <input
                        type="radio"
                        name="pilihan"
                        className="sr-only"
                        checked={on}
                        onChange={() => set({ pilihan: { ...pilihan, choice: o.v } })}
                      />
                      <span className="flex items-start gap-3">
                        <span className={`mt-1 grid size-4 shrink-0 place-items-center rounded-full border-2 ${on ? "border-brand-strong" : "border-steel"}`}>
                          {on && <motion.span layoutId="pilihan-dot" className="size-1.5 rounded-full bg-brand-strong" />}
                        </span>
                        <span>
                          <span className="block font-medium">{o.t}</span>
                          <span className="mt-1 block text-[14px] text-muted">{o.s}</span>
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </motion.fieldset>
          )}

          {/* Keputusan warga: konfirmasi pemilik (beda jauh) */}
          {d.needs === "konfirmasi-pemilik" && (
            <motion.div
              key="pemilik"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mt-8 rounded-card border border-line bg-panel p-5 md:p-6"
            >
              <p className="text-[17px] font-medium">
                Apakah {jauhRows.map((r) => r.doc.label).join(" dan ")} atas nama {jauhRows.map((r) => titleCaseName(r.name)).join(", ")} milikmu?
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => set({ pilihan: { ...pilihan, owner: "ya" } })}
                  className="h-11 rounded-full bg-brand-strong px-5 text-[15px] font-medium text-bg"
                >
                  Ya, ini milikku
                </button>
                <button
                  type="button"
                  onClick={() => jauhRows.forEach((r) => setName(r.doc.id, ""))}
                  className="h-11 rounded-full border border-line bg-panel px-5 text-[15px] font-medium"
                >
                  Bukan, keluarkan dari perbandingan
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Penjelasan per dokumen yang berbeda */}
        <ul className="mt-10">
          {off.map((r, i) => (
            <motion.li
              key={r.doc.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.08 }}
              className="border-b border-line py-6"
            >
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-[20px] tracking-[-0.01em]">{r.doc.id === "ijazah" ? "Ijazah terakhir" : r.doc.label}</h2>
                <Chip tone={chipFor(r).tone}>{KIND_LABEL[r.kind!]}</Chip>
              </div>
              <p className="mt-3 max-w-[720px] text-[15px] leading-[1.6]">{jelaskan(r)}</p>
              <p className="mt-4 flex flex-wrap gap-2">
                {r.redaksional || (r.kind === "kata" && pilihan.choice === "ikuti-acuan") ? (
                  <Chip tone="ok">Pembetulan · tanpa sidang</Chip>
                ) : r.kind === "kata" && pilihan.choice === "ubah-acuan" ? (
                  <Chip tone="court">Perubahan · Pengadilan Negeri</Chip>
                ) : null}
                <Chip tone="brand">{KE[r.doc.id]}</Chip>
              </p>
              <details className="group mt-4 text-[15px]">
                <summary className="w-fit cursor-pointer list-none font-medium">
                  Dasar aturan <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90">›</span>
                </summary>
                <p className="mt-2 max-w-[720px] text-[14px] leading-[1.6] text-muted">
                  {r.redaksional
                    ? "Kesalahan tulis (redaksional) cukup dibetulkan di instansi penerbit tanpa sidang pengadilan (Dukcapil Kemendagri). Layanan dokumen kependudukan tidak dipungut biaya (UU 24/2013 Pasal 79A)."
                    : r.kind === "kata"
                      ? "Menambah atau mengganti kata adalah perubahan nama dan memerlukan penetapan Pengadilan Negeri. Setelah penetapan, perubahan wajib dilaporkan ke Dukcapil paling lambat 30 hari (UU 23/2006 Pasal 52)."
                      : "Dokumen dengan nama yang jauh berbeda diperiksa petugas instansi penerbit. Bawa dokumen pendukung yang memuat nama benar."}
                </p>
              </details>
            </motion.li>
          ))}
        </ul>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start" aria-label="Ringkasan">
        <div className="border-b border-line pb-6">
          <p className="text-[14px] text-muted">Keselarasan nama</p>
          <p className="mt-2 text-[26px] font-medium tracking-[-0.01em]">
            {s.cocok} dari {s.total} cocok
          </p>
          <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-brand-soft" role="presentation">
            <motion.div
              className="h-full origin-left rounded-full bg-accent"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: s.total ? s.cocok / s.total : 0 }}
              transition={{ type: "spring", visualDuration: 0.8, bounce: 0.1, delay: 0.3 }}
            />
          </div>
          <p className="mt-4 text-[14px] text-muted">
            {s.cocok} dari {s.total} dokumen sudah sama dengan acuan.
          </p>
        </div>

        <div className="border-b border-line pb-6">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-medium">Cek aturan nama</p>
            <p className="text-[13px] text-muted">Permendagri 73/2022</p>
          </div>
          <ul className="mt-3 space-y-2 text-[15px]">
            {format.map((f) => (
              <li key={f.id} className="flex items-center gap-2.5">
                <span aria-hidden="true" className={f.ok ? "text-ok" : "text-bad"}>
                  {f.ok ? "✓" : "✕"}
                </span>
                <span>
                  {f.id === "panjang" ? `${(d.referenceName ?? "").length} dari maks. 60 karakter` : !f.ok && f.pesan ? f.pesan : f.label}
                  <span className="sr-only">{f.ok ? ", terpenuhi" : ", belum terpenuhi"}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[13px] leading-[1.5] text-muted">Aturan ini berlaku untuk pencatatan baru; dokumen lama tetap sah.</p>
        </div>

        <div className="rounded-card border border-line bg-panel-2 p-5">
          <p className="text-[14px] text-muted">Langkah berikutnya</p>
          {d.needs ? (
            <p className="mt-2 text-[17px] font-medium">Jawab pertanyaan di kiri dulu.</p>
          ) : d.path === "selaras" ? (
            <p className="mt-2 text-[17px] font-medium">Tidak perlu ke kantor mana pun.</p>
          ) : (
            <p className="mt-2 text-[19px] font-medium">
              {kantorN} kantor{adaPn ? ", mulai dari Pengadilan Negeri" : sla[1] ? `, ±${sla[0]}–${sla[1]} hari kerja` : ""}
              {adaPn ? "" : ", Rp 0"}
            </p>
          )}
          <Link
            href="/cek/rute"
            transitionTypes={["nav-forward"]}
            aria-disabled={!!d.needs || d.path === "selaras"}
            tabIndex={d.needs || d.path === "selaras" ? -1 : undefined}
            style={{ viewTransitionName: "cta-lanjut" }}
            className={`mt-5 flex h-12 items-center justify-center rounded-full text-[15px] font-medium transition-transform active:scale-[0.97] ${
              d.needs || d.path === "selaras" ? "pointer-events-none bg-accent/40 text-on-accent/60" : "bg-accent text-on-accent hover:shadow-accent"
            }`}
          >
            Lihat rute &amp; peta
          </Link>
        </div>
      </aside>
    </div>
  );
}

function titleCaseName(n: string) {
  return n.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase());
}
