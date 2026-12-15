/*
 * Peta ilustrasi untuk cerita Beranda (Cerita.tsx). Bukan peta interaktif.
 * - Latar: jaringan jalan utama DKI Jakarta, SVG statis di public/img/peta/jalan-jakarta.svg (scripts/jalan-utama.mjs,
 *   data © kontributor OpenStreetMap). Dimuat sebagai gambar, jadi tidak menambah JavaScript.
 * - Pin: 21 kantor dari lib/data/kantor.ts. Rute contoh: garis OSRM dari lib/data/rute-kantor.json.
 * Proyeksi ekuirektangular di kotak lib/data/kotak-jakarta.json, sama persis dengan skrip pembuat SVG.
 * Murni: tanpa React atau API browser.
 */
import kotakJakarta from "@/lib/data/kotak-jakarta.json";
import { KOTA, kantorById, semuaKantor, type KotaId } from "@/lib/data/kantor";
import { ruasAntara, type Titik } from "@/lib/peta/rute";
import type { OfficeKind } from "@/lib/rules";

const [SELATAN, BARAT, UTARA, TIMUR] = kotakJakarta.kotak as [number, number, number, number];
export const LEBAR = kotakJakarta.lebar;
const SKALA = LEBAR / (TIMUR - BARAT);
export const TINGGI = Math.round((UTARA - SELATAN) * SKALA);
export const SRC_JALAN = "/img/peta/jalan-jakarta.svg";

export function proyeksi([la, ln]: Titik): [number, number] {
  return [(ln - BARAT) * SKALA, (UTARA - la) * SKALA];
}

const keD = (titik: Titik[]) =>
  titik
    .map(proyeksi)
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join("");

export interface PinPeta {
  id: string;
  jenis: OfficeKind;
  kota: KotaId;
  titik: [number, number];
}

/** Semua kantor, satu pin per kantor (MPP bersama hanya sekali). */
export const PIN_SEMUA: PinPeta[] = semuaKantor().flatMap(({ kota, kantor }) =>
  kantor.map((k) => ({ id: k.id, jenis: k.jenis, kota, titik: proyeksi(k.lokasi) })),
);

/**
 * Label kota: di tengah horizontal kantor-kantornya, di bawah ujung pin paling bawah. Pin digambar di atas titiknya
 * (ujung bawah = lokasi), jadi label di bawah titik terbawah tidak menimpa pin kota itu.
 */
export const LABEL_KOTA = KOTA.map((k) => {
  const pin = PIN_SEMUA.filter((p) => p.kota === k.id);
  const x = pin.reduce((s, p) => s + p.titik[0], 0) / Math.max(pin.length, 1);
  const y = Math.max(...pin.map((p) => p.titik[1]));
  return { kota: k.id, label: k.label, jumlah: pin.length, titik: [x, y] as [number, number] };
});

/** Rute Skenario A (docs/06): Sudin Dukcapil lalu Sudin Pendidikan, Jakarta Timur. */
const DARI = "jakarta-timur-dukcapil";
const KE = "jakarta-timur-sekolah";
const ruas = ruasAntara(DARI, KE);
export const RUTE_CONTOH = ruas ? keD(ruas.titik) : "";
export const JARAK_CONTOH_M = ruas?.jarakM ?? null;
export const HENTI_CONTOH = [
  { id: DARI, nomor: 1, jenis: "dukcapil" as const, titik: proyeksi(kantorById(DARI)!.lokasi) },
  { id: KE, nomor: 2, jenis: "sekolah" as const, titik: proyeksi(kantorById(KE)!.lokasi) },
];


interface Kotak {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

const kotakDari = (titik: [number, number][]): Kotak => ({
  minX: Math.min(...titik.map((t) => t[0])),
  maxX: Math.max(...titik.map((t) => t[0])),
  minY: Math.min(...titik.map((t) => t[1])),
  maxY: Math.max(...titik.map((t) => t[1])),
});

/** Kotak pembatas semua kantor, dan kotak rute contoh (garis jalannya, bukan hanya dua kantor). */
const KOTAK_KANTOR = kotakDari(PIN_SEMUA.map((p) => p.titik));
const KOTAK_RUTE = kotakDari(ruas ? ruas.titik.map(proyeksi) : HENTI_CONTOH.map((h) => h.titik));

/**
 * Bidang tempat isi peta harus terlihat, sebagai pecahan layar panggung: [kiri, kanan, atas, bawah].
 * Desktop: kanan layar (kiri tertutup panel judul, atas tertutup header). Ponsel: di bawah teks bab.
 */
const BIDANG = {
  desktop: [0.5, 0.96, 0.14, 0.94],
  ponsel: [0.05, 0.95, 0.4, 0.84],
} as const;

/** viewBox (rasio = lebar/tinggi panggung) sehingga `kotak` ditambah `ruang` pas di dalam bidang, di tengahnya. */
function bingkai(kotak: Kotak, rasio: number, bidang: readonly [number, number, number, number], ruang: number) {
  const [ki, ka, at, ba] = bidang;
  const bw = (kotak.maxX - kotak.minX) * ruang;
  const bh = (kotak.maxY - kotak.minY) * ruang;
  const lebar = Math.max(bw / (ka - ki), (bh / (ba - at)) * rasio);
  const tinggi = lebar / rasio;
  const cx = (kotak.minX + kotak.maxX) / 2;
  const cy = (kotak.minY + kotak.maxY) / 2;
  const x0 = cx - ((ki + ka) / 2) * lebar;
  const y0 = cy - ((at + ba) / 2) * tinggi;
  return { viewBox: `${x0.toFixed(1)} ${y0.toFixed(1)} ${lebar.toFixed(1)} ${tinggi.toFixed(1)}`, lebar };
}

/** viewBox yang membingkai rute contoh di tengah bingkai sendiri (Empat Langkah). */
export function bingkaiRute(rasio: number, ruang = 1.5) {
  return bingkai(KOTAK_RUTE, rasio, [0.08, 0.92, 0.12, 0.9], ruang);
}

/** Kamera cerita: seluruh kantor Jakarta, lalu rute contoh di Jakarta Timur. */
export function kamera(rasio: number, ponsel: boolean) {
  const bidang = ponsel ? BIDANG.ponsel : BIDANG.desktop;
  const jakarta = bingkai(KOTAK_KANTOR, rasio, bidang, 1.12);
  const timur = bingkai(KOTAK_RUTE, rasio, bidang, 2);
  return { jakarta: jakarta.viewBox, timur: timur.viewBox, lebarJakarta: jakarta.lebar, lebarTimur: timur.lebar };
}
