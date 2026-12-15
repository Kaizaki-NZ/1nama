/*
 * Satu Nama — mesin aturan diagnosis (rule-based, deterministik, berjalan di browser).
 * Port TypeScript dari prototype/js/rules.js. Tidak ada data yang dikirim ke server.
 * Modul ini murni: tanpa React, Next.js, window, document, atau fetch.
 *
 * Jalur:
 *   pembetulan — kesalahan redaksional; diurus di Dukcapil/instansi penerbit tanpa sidang
 *   perubahan  — perubahan nama substantif; perlu penetapan Pengadilan Negeri, lalu dicatat Dukcapil
 *                (UU 23/2006 Pasal 52: dilaporkan paling lambat 30 hari sejak salinan penetapan diterima)
 */

export type DocId = "akta" | "kk" | "ktp" | "ijazah" | "bpjs";
export type OfficeKind = "dukcapil" | "sekolah" | "pn" | "bpjs" | "mpp";
export type Kind = "cocok" | "gelar" | "spasi" | "tanda" | "ejaan" | "singkatan" | "huruf" | "kata" | "beda-jauh";
export type Path = "pembetulan" | "perubahan" | "selaras";
export type Needs = "konfirmasi-pemilik" | "pilih-nama";
export type CellState = "same" | "sub" | "ins" | "gap";

export interface DocDef {
  id: DocId;
  label: string;
  short: string;
  office: OfficeKind;
}

export interface Cell {
  ch: string;
  st: CellState;
  ref: string;
}

export interface Row {
  doc: DocDef;
  name: string;
  isReference?: boolean;
  kind: Kind | null;
  redaksional?: boolean;
  cells: Cell[];
}

export interface Step {
  office: OfficeKind;
  docs: DocId[];
  task: string;
}

export type Names = Partial<Record<DocId, string>>;

export interface DiagnoseOptions {
  choice?: "ikuti-acuan" | "ubah-acuan";
  owner?: "ya";
}

export interface Diagnosis {
  reference: DocId | null;
  referenceName?: string;
  rows: Row[];
  path: Path | null;
  needs: Needs | null;
  steps: Step[];
  summary: { present: number; matching: number; off: number } | null;
  /** R1: Akta dan KK sama-sama diisi tetapi berbeda. */
  guardrail: "acuan-tidak-selaras" | null;
  /** R1: selisih Akta–KK bukan salah tulis (kata / beda-jauh); sarankan Posbakum/LBH. */
  sarankanKonsultasi: boolean;
}

export const DOCS: DocDef[] = [
  { id: "akta", label: "Akta Kelahiran", short: "Akta", office: "dukcapil" },
  { id: "kk", label: "Kartu Keluarga", short: "KK", office: "dukcapil" },
  { id: "ktp", label: "KTP-el", short: "KTP", office: "dukcapil" },
  { id: "ijazah", label: "Ijazah", short: "Ijazah", office: "sekolah" },
  { id: "bpjs", label: "BPJS Kesehatan", short: "BPJS", office: "bpjs" },
];

// Urutan acuan: Akta adalah dasar pencatatan nama; bila kosong, KK; lalu KTP-el.
const REFERENCE_ORDER: DocId[] = ["akta", "kk", "ktp"];

export const KIND_LABEL: Record<Kind, string> = {
  cocok: "Cocok",
  gelar: "Beda gelar",
  spasi: "Spasi",
  tanda: "Tanda baca",
  ejaan: "Ejaan lama",
  singkatan: "Disingkat",
  huruf: "Salah huruf",
  kata: "Beda kata",
  "beda-jauh": "Beda jauh",
};

const REDAKSIONAL: Partial<Record<Kind, true>> = { spasi: true, tanda: true, ejaan: true, singkatan: true, huruf: true };

/**
 * Jenis yang dihitung sama dengan acuan: tidak ada yang perlu diurus.
 * "gelar": nama sama setelah gelar dilepas. Gelar pendidikan dan keagamaan bukan bagian nama; Permendagri 73/2022
 * mengatur pencantumannya terpisah dari nama dan membolehkannya di KK dan KTP-el. Ijazah perguruan tinggi
 * memang memuat gelar.
 */
export function sesuaiAcuan(kind: Kind | null | undefined): boolean {
  return kind === "cocok" || kind === "gelar";
}

export function tidy(name: string | null | undefined): string {
  return String(name ?? "")
    .replace(/[‘’ʼ`´]/g, "'") // apostrof lengkung, modifier, aksen -> apostrof biasa
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

// Gelar depan yang dikenali. Huruf tunggal "H." hanya dilepas bila bertitik, agar inisial biasa tidak ikut hilang.
const GELAR_DEPAN = new Set(["PROF", "DR", "DRS", "DRA", "DRG", "DRH", "IR", "HJ", "KH", "HAJI", "HAJJAH", "USTADZ", "USTAZ"]);
// Gelar belakang tanpa koma, misal "S.KOM" atau "M.T.I.": huruf, titik, lalu huruf atau titik lagi.
const POLA_GELAR_BELAKANG = /^[A-Z]{1,3}\.[A-Z.]+$/;

/** Lepas gelar depan dan belakang. Bila semua kata ternyata gelar, nama dikembalikan apa adanya. */
export function lepasGelar(name: string): string {
  const koma = name.indexOf(",");
  const inti = (koma === -1 ? name : name.slice(0, koma)).trim();
  const kata = inti.split(" ").filter(Boolean);
  const gelarDepan = (w: string) => GELAR_DEPAN.has(w.replace(/\.$/, "")) || w === "H.";
  let a = 0;
  while (a < kata.length && gelarDepan(kata[a]!)) a++;
  let b = kata.length;
  while (b > a && POLA_GELAR_BELAKANG.test(kata[b - 1]!)) b--;
  // Tidak ada nama yang tersisa: berarti tebakan gelar keliru, kembalikan apa adanya.
  return a < b ? kata.slice(a, b).join(" ") : name;
}

function noPunct(s: string): string {
  return s.replace(/['.,\-]/g, "");
}

function noSpace(s: string): string {
  return s.replace(/\s/g, "");
}

// Ejaan lama -> ejaan baru (EYD). Urutan penting: gugus dua huruf dulu.
function canonSpelling(s: string, mapJtoY: boolean): string {
  let out = s.replace(/OE/g, "U").replace(/TJ/g, "C").replace(/SJ/g, "SY").replace(/NJ/g, "NY").replace(/CH/g, "KH");
  // "DJ" -> "J" harus sebelum J -> Y agar "DJOKO" tidak menjadi "DYOKO".
  out = out.replace(/DJ/g, "\u0000");
  if (mapJtoY) out = out.replace(/J/g, "Y");
  return out.replace(/\u0000/g, "J");
}

export function levenshtein(a: string, b: string): number {
  const n = b.length;
  let prev: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  let cur: number[] = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    cur[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
      cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + cost);
    }
    [prev, cur] = [cur, prev];
  }
  return prev[n]!;
}

/*
 * Penjajaran huruf untuk tampilan: setiap sel milik nama yang diperiksa (target) diberi status
 *   same | sub (huruf diganti) | ins (huruf tambahan) | gap (huruf acuan yang hilang di target)
 * Spasi diperlakukan sebagai karakter biasa sehingga spasi yang hilang tampil sebagai sel bertanda.
 */
export function align(target: string, ref: string): Cell[] {
  const a = target;
  const b = ref;
  const m = a.length;
  const n = b.length;
  const d: number[][] = [];
  for (let i = 0; i <= m; i++) {
    d[i] = new Array<number>(n + 1).fill(0);
    d[i]![0] = i;
  }
  for (let j = 0; j <= n; j++) d[0]![j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
      d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost);
    }
  }
  const cells: Cell[] = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    const same = a.charAt(i - 1) === b.charAt(j - 1);
    if (i > 0 && j > 0 && d[i]![j] === d[i - 1]![j - 1]! + (same ? 0 : 1)) {
      cells.push({ ch: a.charAt(i - 1), st: same ? "same" : "sub", ref: b.charAt(j - 1) });
      i--;
      j--;
    } else if (i > 0 && d[i]![j] === d[i - 1]![j]! + 1) {
      cells.push({ ch: a.charAt(i - 1), st: "ins", ref: "" });
      i--;
    } else {
      cells.push({ ch: "", st: "gap", ref: b.charAt(j - 1) });
      j--;
    }
  }
  return cells.reverse();
}

export interface Selisih {
  st: Exclude<CellState, "same">;
  /** Karakter di nama yang diperiksa (sub, ins) atau karakter acuan yang hilang (gap). */
  ch: string;
  /** Untuk sub: karakter acuan yang seharusnya. */
  ref: string;
  /**
   * Nomor huruf di nama yang diperiksa, dihitung tanpa spasi (cara orang menghitung huruf).
   * sub/ins: huruf itu sendiri. gap: huruf terakhir sebelum bagian yang hilang (0 = di awal).
   */
  ke: number;
}

/** Daftar selisih dari hasil align(), dengan nomor huruf yang tidak ikut menghitung sel gap atau spasi. */
export function daftarSelisih(cells: Cell[]): Selisih[] {
  const out: Selisih[] = [];
  let n = 0;
  for (const c of cells) {
    if (c.st === "gap") {
      out.push({ st: "gap", ch: c.ref, ref: c.ref, ke: n });
      continue;
    }
    if (c.ch !== " ") n++;
    if (c.st === "sub" || c.st === "ins") out.push({ st: c.st, ch: c.ch, ref: c.ref, ke: n });
  }
  return out;
}

// "Muhammad" punya banyak ejaan dan singkatan yang lazim di dokumen Indonesia.
const MUHAMMAD = /^M[UO]C?H?AM+[AE][DT]$/;
const SINGKATAN_MUHAMMAD = new Set(["M", "MOH", "MOCH", "MUH", "MUCH", "MHD", "MUHD", "MOHD"]);

function isAbbreviationOf(shortWord: string, longWord: string): boolean {
  const s = shortWord.replace(/\.$/, "");
  const l = longWord.replace(/\.$/, "");
  if (SINGKATAN_MUHAMMAD.has(s) && (MUHAMMAD.test(l) || (SINGKATAN_MUHAMMAD.has(l) && s !== l))) return true;
  return s.length >= 1 && s.length <= 3 && longWord.length > s.length && longWord.indexOf(s) === 0;
}

function isSubsequence(small: string[], big: string[]): boolean {
  if (small.length >= big.length) return false;
  let p = 0;
  for (let q = 0; q < big.length && p < small.length; q++) if (big[q] === small[p]) p++;
  return p === small.length;
}

export function classify(target: string, ref: string): Kind | null {
  const t0 = tidy(target);
  const r0 = tidy(ref);
  if (!t0 || !r0) return null;
  if (t0 === r0) return "cocok";
  // Gelar dilepas dulu; selisih lain dinilai pada nama tanpa gelar.
  const t = lepasGelar(t0);
  const r = lepasGelar(r0);
  if (t === r) return "gelar";
  if (noSpace(t) === noSpace(r)) return "spasi";
  if (noPunct(noSpace(t)) === noPunct(noSpace(r))) return "tanda";
  if (canonSpelling(t, false) === canonSpelling(r, false) || canonSpelling(t, true) === canonSpelling(r, true)) return "ejaan";

  const tw = t.split(" ");
  const rw = r.split(" ");
  if (tw.length === rw.length) {
    let abbrev = false;
    let ok = true;
    for (let k = 0; k < tw.length; k++) {
      const a = tw[k]!;
      const b = rw[k]!;
      if (a === b) continue;
      if (isAbbreviationOf(a, b) || isAbbreviationOf(b, a)) {
        abbrev = true;
        continue;
      }
      ok = false;
      break;
    }
    if (ok && abbrev) return "singkatan";
  }

  const dist = levenshtein(noSpace(t), noSpace(r));
  if (dist <= 2 && Math.abs(tw.length - rw.length) <= 1) return "huruf";

  // Satu daftar kata berisi seluruh kata daftar lain (urutan sama) -> kata ditambah/hilang.
  if (isSubsequence(tw, rw) || isSubsequence(rw, tw)) return "kata";

  const longest = Math.max(noSpace(t).length, noSpace(r).length);
  if (dist / longest <= 0.25) return "huruf";
  return "beda-jauh";
}

/*
 * Perbandingan per kata, untuk jenis yang selisihnya memang per kata (disingkat, beda kata, beda jauh).
 * Diff per huruf pada kasus ini menghasilkan sel campur aduk ("M." melawan "MUHAMMAD"), jadi tampilan dan
 * kalimat pembaca layar memakai hasil ini. Jenis lain (spasi, huruf, ejaan, tanda) tetap per huruf lewat align().
 */
export type JenisKata = "sama" | "singkatan" | "beda" | "tambah" | "hilang";

export interface KataBanding {
  jenis: JenisKata;
  /** Kata di nama yang diperiksa; kosong untuk "hilang". */
  kata: string;
  /** Kata acuan yang dipasangkan; kosong untuk "tambah". */
  acuan: string;
}

export function pakaiBandingKata(kind: Kind | null | undefined): boolean {
  return kind === "singkatan" || kind === "kata" || kind === "beda-jauh";
}

export function bandingKata(target: string, ref: string): KataBanding[] {
  const a = tidy(target).split(" ").filter(Boolean);
  const b = tidy(ref).split(" ").filter(Boolean);
  const biaya = (x: string, y: string) => (x === y ? 0 : isAbbreviationOf(x, y) || isAbbreviationOf(y, x) ? 0.4 : 1);
  // Jarak edit per kata: ganti kata 1 (0,4 bila singkatan), tambah atau hilang 1.
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + biaya(a[i - 1]!, b[j - 1]!));
  const out: KataBanding[] = [];
  let i = a.length;
  let j = b.length;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i]![j] === d[i - 1]![j - 1]! + biaya(a[i - 1]!, b[j - 1]!)) {
      const c = biaya(a[i - 1]!, b[j - 1]!);
      out.push({ jenis: c === 0 ? "sama" : c < 1 ? "singkatan" : "beda", kata: a[i - 1]!, acuan: b[j - 1]! });
      i--;
      j--;
    } else if (i > 0 && d[i]![j] === d[i - 1]![j]! + 1) {
      out.push({ jenis: "tambah", kata: a[i - 1]!, acuan: "" });
      i--;
    } else {
      out.push({ jenis: "hilang", kata: "", acuan: b[j - 1]! });
      j--;
    }
  }
  return out.reverse();
}

export interface FormatCheck {
  id: "kata" | "panjang" | "singkatan" | "tanda" | "gelar";
  label: string;
  /** Kalimat yang ditampilkan bila aturan tidak terpenuhi (bila beda dari label). */
  pesan?: string;
  ok: boolean;
  value: string;
}

/*
 * Aturan format nama (Permendagri No. 73 Tahun 2022): paling sedikit 2 kata, paling banyak 60 huruf termasuk spasi,
 * tidak disingkat, tanpa angka dan tanda baca, dan gelar pendidikan atau keagamaan tidak dicantumkan di akta.
 * Berlaku untuk pencatatan nama baru; dokumen lama tetap sah.
 *
 * Gelar dilepas dulu (lepasGelar) sebelum aturan kata, singkatan, dan tanda baca diperiksa, supaya "Dr. Budi Santoso"
 * dilaporkan sebagai gelar, bukan sebagai singkatan (T14). Apostrof dan tanda hubung termasuk tanda baca menurut
 * PUEBI, jadi "Ma'ruf" dan "Budi-Santoso" tidak lolos aturan tanda baca (T16); kata tetap dihitung per spasi.
 */
export function validateFormat(name: string): FormatCheck[] {
  const t = String(name ?? "").replace(/\s+/g, " ").trim();
  const rapi = tidy(t);
  const inti = rapi ? lepasGelar(rapi) : "";
  const adaGelar = !!rapi && inti !== rapi;
  const words = inti ? inti.split(" ") : [];
  return [
    { id: "kata", label: "Paling sedikit 2 kata", ok: words.length >= 2, value: `${words.length} kata` },
    { id: "panjang", label: "Paling banyak 60 huruf termasuk spasi", ok: t.length > 0 && t.length <= 60, value: `${t.length}/60` },
    { id: "singkatan", label: "Tidak disingkat", ok: !words.some((w) => /^[A-Z]{1,2}\.$/.test(w)), value: "" },
    { id: "tanda", label: "Tanpa angka dan tanda baca", ok: !/[0-9.,!?;:()"/\\'\-]/.test(inti), value: "" },
    { id: "gelar", label: "Tanpa gelar", pesan: "Gelar tidak dicantumkan di akta", ok: !adaGelar, value: "" },
  ];
}

/**
 * Karakter yang jarang ada di nama (T15): selain huruf (termasuk huruf beraksen), spasi, apostrof, tanda hubung,
 * titik, dan koma. Untuk peringatan ramah di formulir; nama tetap boleh diperiksa.
 */
export function karakterTakLazim(name: string | null | undefined): string[] {
  return [...new Set([...String(name ?? "")].filter((c) => !/[\p{L}\p{M}\s'‘’ʼ`´.,\-]/u.test(c)))];
}

function pickReference(names: Names): DocId | null {
  for (const id of REFERENCE_ORDER) if (tidy(names[id])) return id;
  for (const doc of DOCS) if (tidy(names[doc.id])) return doc.id;
  return null;
}

export function shortOf(id: DocId): string {
  return DOCS.find((d) => d.id === id)?.short ?? id;
}

function rowsHas(rows: Row[], id: DocId): boolean {
  return rows.some((r) => r.doc.id === id && r.name);
}

function buildSteps(rows: Row[], ref: DocId, path: Path | null): Step[] {
  if (path === "selaras" || !path) return [];
  const offIds = rows.filter((r) => r.name && !sesuaiAcuan(r.kind)).map((r) => r.doc.id);
  const steps: Step[] = [];

  if (path === "perubahan") {
    steps.push({ office: "pn", docs: [ref], task: "Permohonan penetapan ganti nama" });
    // Setelah penetapan, Dukcapil mencatat perubahan pada Akta, lalu KK dan KTP-el mengikuti.
    steps.push({
      office: "dukcapil",
      docs: (["akta", "kk", "ktp"] as DocId[]).filter((d) => rowsHas(rows, d)),
      task: "Catat perubahan nama (maks. 30 hari setelah penetapan)",
    });
    if (rowsHas(rows, "ijazah")) steps.push({ office: "sekolah", docs: ["ijazah"], task: "Surat keterangan perubahan nama pada ijazah" });
    if (rowsHas(rows, "bpjs")) steps.push({ office: "bpjs", docs: ["bpjs"], task: "Perbarui data peserta" });
    return steps;
  }

  const order: DocId[] = ["akta", "kk", "ktp"];
  const dukcapilDocs = offIds.filter((id) => order.includes(id)).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  if (dukcapilDocs.length) {
    // KK dibetulkan lebih dulu; KTP-el dicetak ulang dari data KK yang benar.
    steps.push({ office: "dukcapil", docs: dukcapilDocs, task: `Pembetulan ${dukcapilDocs.map(shortOf).join(" + ")}` });
  }
  if (offIds.includes("ijazah")) steps.push({ office: "sekolah", docs: ["ijazah"], task: "Surat Keterangan Kesalahan Penulisan Ijazah" });
  if (offIds.includes("bpjs")) steps.push({ office: "bpjs", docs: ["bpjs"], task: "Sesuaikan nama peserta dengan NIK" });
  return steps;
}

/**
 * diagnose(names, opts)
 *   names: { akta, kk, ktp, ijazah, bpjs } — string boleh kosong (dokumen tidak dimiliki)
 *   opts.choice: "ikuti-acuan" | "ubah-acuan" — jawaban warga bila ada selisih "kata"
 *   opts.owner:  "ya" — warga memastikan dokumen yang namanya jauh berbeda memang miliknya
 */
export function diagnose(names: Names, opts: DiagnoseOptions = {}): Diagnosis {
  const ref = pickReference(names);
  if (!ref) {
    return { reference: null, rows: [], path: null, needs: null, steps: [], summary: null, guardrail: null, sarankanKonsultasi: false };
  }
  const refName = tidy(names[ref]);

  const rows: Row[] = DOCS.map((doc) => {
    const v = tidy(names[doc.id]);
    if (!v) return { doc, name: "", kind: null, cells: [] };
    const kind: Kind | null = doc.id === ref ? "cocok" : classify(v, refName);
    return {
      doc,
      name: v,
      isReference: doc.id === ref,
      kind,
      redaksional: kind ? !!REDAKSIONAL[kind] : false,
      cells: align(v, refName),
    };
  });

  const present = rows.filter((r) => r.name);
  const off = present.filter((r) => !sesuaiAcuan(r.kind));
  const hasFar = off.some((r) => r.kind === "beda-jauh");
  const hasWord = off.some((r) => r.kind === "kata");

  let needs: Needs | null = null;
  if (hasFar && opts.owner !== "ya") needs = "konfirmasi-pemilik";
  else if (hasWord && !opts.choice) needs = "pilih-nama";

  let path: Path | null = null;
  if (!off.length) path = "selaras";
  else if (hasWord && opts.choice === "ubah-acuan") path = "perubahan";
  else if (!needs) path = "pembetulan";

  // R1 (plan/03 §7, keputusan K-06): Akta dan KK harus selaras dulu sebelum dokumen lain.
  const kkRow = rows.find((r) => r.doc.id === "kk");
  const guardrailOn = ref === "akta" && !!kkRow?.name && !sesuaiAcuan(kkRow.kind);

  return {
    reference: ref,
    referenceName: refName,
    rows,
    path,
    needs,
    steps: needs ? [] : buildSteps(rows, ref, path),
    summary: { present: present.length, matching: present.length - off.length, off: off.length },
    guardrail: guardrailOn ? "acuan-tidak-selaras" : null,
    sarankanKonsultasi: guardrailOn && (kkRow?.kind === "kata" || kkRow?.kind === "beda-jauh"),
  };
}

/** R3: skor keselarasan "x dari y cocok" (acuan ikut dihitung). */
export function skor(d: Diagnosis): { cocok: number; total: number } {
  return d.summary ? { cocok: d.summary.matching, total: d.summary.present } : { cocok: 0, total: 0 };
}

/**
 * R4: Rute Hemat 1 Lokasi. Bila rute memuat Dukcapil dan BPJS dan kota punya MPP dengan kedua loket,
 * keduanya diganti satu langkah MPP di posisi langkah Dukcapil. Langkah PN tetap pertama.
 */
export function gabungMpp(steps: Step[], loketMpp: OfficeKind[] | null): Step[] {
  if (!loketMpp || !loketMpp.includes("dukcapil") || !loketMpp.includes("bpjs")) return steps;
  const di = steps.findIndex((s) => s.office === "dukcapil");
  const bi = steps.findIndex((s) => s.office === "bpjs");
  if (di === -1 || bi === -1) return steps;
  const d = steps[di]!;
  const b = steps[bi]!;
  const mpp: Step = { office: "mpp", docs: [...d.docs, ...b.docs], task: `${d.task} + ${b.task}` };
  return steps.filter((_, k) => k !== bi).map((s, k) => (k === di ? mpp : s));
}

/** Tanggal kalender setempat sebagai "yyyy-mm-dd" (bukan toISOString, yang bergeser ke UTC). */
export function isoTanggal(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const t = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${t}`;
}

const akhirPekan = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

/**
 * Tambah n hari kerja: Senin–Jumat, sama seperti addWorkdays di prototipe, dan melompati tanggal di `libur`
 * (libur nasional dan cuti bersama SKB 3 Menteri, GET /v1/libur). Tanpa `libur` hanya akhir pekan yang dilompati.
 */
export function tambahHariKerja(dari: Date, n: number, libur: ReadonlySet<string> = new Set()): Date {
  const d = new Date(dari.getFullYear(), dari.getMonth(), dari.getDate());
  let added = 0;
  while (added < n) {
    d.setDate(d.getDate() + 1);
    if (!akhirPekan(d) && !libur.has(isoTanggal(d))) added++;
  }
  return d;
}

/** Jumlah tanggal libur yang jatuh di hari kerja sesudah `dari` sampai dan termasuk `sampai`. */
export function liburTerlewati(dari: Date, sampai: Date, libur: ReadonlySet<string>): number {
  const d = new Date(dari.getFullYear(), dari.getMonth(), dari.getDate());
  const akhir = new Date(sampai.getFullYear(), sampai.getMonth(), sampai.getDate());
  let n = 0;
  while (d < akhir) {
    d.setDate(d.getDate() + 1);
    if (!akhirPekan(d) && libur.has(isoTanggal(d))) n++;
  }
  return n;
}

/**
 * R5: perkiraan selesai = hari ini + jumlah batas atas waktu proses resmi tiap langkah, dalam hari kerja
 * (tanpa akhir pekan dan tanpa tanggal di `libur`).
 * null bila ada langkah Pengadilan Negeri (waktunya tidak bisa diperkirakan).
 */
export function perkiraanSelesai(
  hariIni: Date,
  steps: Step[],
  slaMax: Partial<Record<OfficeKind, number | null>>,
  libur: ReadonlySet<string> = new Set(),
): Date | null {
  if (!steps.length || steps.some((s) => s.office === "pn")) return null;
  let total = 0;
  for (const s of steps) {
    const v = slaMax[s.office];
    if (v == null) return null;
    total += v;
  }
  return tambahHariKerja(hariIni, total, libur);
}
