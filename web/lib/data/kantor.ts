import type { OfficeKind } from "@/lib/rules";
import type { Titik } from "@/lib/peta/rute";
import dataTransit from "./transit-kantor.json" with { type: "json" };

/*
 * Data kantor lima kota administrasi DKI Jakarta (plan/08 K-11).
 * Alamat, koordinat OpenStreetMap, dan sebagian jam layanan diambil dari sumber resmi / OSM (dicek 4 Des 2026),
 * simulasi: false. Semua masih terverifikasi: false karena SLA dan tarif belum dicocokkan penuh ke maklumat
 * standar pelayanan tiap kantor; UI memberi label "Perkiraan".
 * Nanti diganti GET /v1/kantor (plan/api/openapi.yaml); bentuknya sengaja dekat dengan kontrak.
 * Tarif Rp 0 untuk layanan Dukcapil mengikuti UU 24/2013 Pasal 79A.
 */

export const KOTA = [
  { id: "jakarta-pusat", label: "Jakarta Pusat" },
  { id: "jakarta-utara", label: "Jakarta Utara" },
  { id: "jakarta-barat", label: "Jakarta Barat" },
  { id: "jakarta-selatan", label: "Jakarta Selatan" },
  { id: "jakarta-timur", label: "Jakarta Timur" },
] as const;

export type KotaId = (typeof KOTA)[number]["id"];

export type ModaTransit = "transjakarta" | "krl" | "mrt" | "lrt";

export interface TitikTransit {
  nama: string;
  moda: ModaTransit;
  rute: string[];
  lokasi: Titik;
  jarakM: number;
}

export const SUMBER_TRANSIT = {
  sumber: dataTransit.sumber,
  dibuat: dataTransit.dibuat,
};

export interface Kantor {
  id: string;
  /** Kota letak kantor (kontrak: kota). MPP DKI ada di Jakarta Selatan walau melayani warga semua kota. */
  kota: KotaId;
  jenis: OfficeKind;
  nama: string;
  alamat: string;
  jam: string;
  layananDaring: string;
  slaHari: [number, number];
  tarif: string;
  catatanTarif: string;
  loket?: OfficeKind[];
  /** true hanya setelah tim mencocokkan semua isian ke sumber resmi (kontrak: terverifikasi). */
  terverifikasi: boolean;
  /** true untuk data contoh prototipe; false bila alamat dan lokasi diambil dari sumber nyata. */
  simulasi: boolean;
  /** Teks atau URL sumber; URL ditampilkan sebagai tautan. */
  sumber: string;
  dicekPada: string;
  /** [lat, lng]. Kota simulasi: dari prototype/js/data.js. Kota lain: OpenStreetMap. */
  lokasi: Titik;
  /** Daftar halte/stasiun angkutan umum terdekat (hingga 3 titik dalam 1,5 km). */
  transit: TitikTransit[];
}

type KantorTanpaLokasi = Omit<Kantor, "lokasi" | "transit">;

const LOKASI: Record<string, [number, number]> = {
  // OpenStreetMap (Nominatim), dicek 4 Des 2026. Kode osm di kolom sumber tiap kantor.
  "jakarta-timur-dukcapil": [-6.24785, 106.91744],
  "jakarta-timur-sekolah": [-6.21401, 106.94472],
  "jakarta-timur-pn": [-6.21157, 106.94026],
  "jakarta-timur-bpjs": [-6.19455, 106.88375],
  "jakarta-selatan-dukcapil": [-6.24816, 106.79284],
  "jakarta-selatan-sekolah": [-6.24785, 106.80774],
  "jakarta-selatan-pn": [-6.28178, 106.81947],
  "jakarta-selatan-bpjs": [-6.24949, 106.84321],
  "jakarta-selatan-mpp": [-6.2236, 106.831],
  "jakarta-pusat-dukcapil": [-6.17324, 106.81877],
  "jakarta-pusat-sekolah": [-6.17355, 106.81841],
  "jakarta-pusat-pn": [-6.1601, 106.83891],
  "jakarta-pusat-bpjs": [-6.20216, 106.85075],
  "jakarta-utara-dukcapil": [-6.11804, 106.89427],
  "jakarta-utara-sekolah": [-6.13168, 106.90772],
  "jakarta-utara-pn": [-6.12703, 106.85686],
  // Titik di ruas Jl. Plumpang Semper; gedung belum ada di OpenStreetMap.
  "jakarta-utara-bpjs": [-6.13, 106.905],
  "jakarta-barat-dukcapil": [-6.19809, 106.73705],
  "jakarta-barat-sekolah": [-6.18597, 106.73766],
  "jakarta-barat-pn": [-6.19322, 106.79788],
  // Titik di ruas Jl. Kelapa Dua Raya; gedung belum ada di OpenStreetMap.
  "jakarta-barat-bpjs": [-6.20694, 106.7693],
};

const TRANSIT = dataTransit.transit as unknown as Record<string, TitikTransit[]>;

const denganLokasi = (daftar: KantorTanpaLokasi[]): Kantor[] =>
  daftar.map((k) => ({ ...k, lokasi: LOKASI[k.id]!, transit: TRANSIT[k.id] ?? [] }));

export const JENIS_LABEL: Record<OfficeKind, string> = {
  dukcapil: "Dukcapil",
  sekolah: "Sekolah / Sudin Pendidikan",
  pn: "Pengadilan Negeri",
  bpjs: "BPJS Kesehatan",
  mpp: "Mal Pelayanan Publik",
};

const CEK_NYATA = "2026-12-04";

const MPP: KantorTanpaLokasi = {
  id: "jakarta-selatan-mpp",
  kota: "jakarta-selatan",
  jenis: "mpp",
  nama: "Mal Pelayanan Publik DKI Jakarta",
  alamat: "Jl. H.R. Rasuna Said Kav. C-22, Karet Kuningan, Setiabudi",
  jam: "Sen–Kam 07.30–16.00, Jum 07.30–16.30",
  layananDaring: "Luring",
  slaHari: [1, 3],
  tarif: "Rp 0",
  catatanTarif: "Loket instansi di satu gedung.",
  loket: ["dukcapil", "bpjs"],
  terverifikasi: false,
  simulasi: false,
  sumber: "https://pelayanan.jakarta.go.id/",
  dicekPada: CEK_NYATA,
};

const OSM = (jenis: "way" | "relation", id: number) => `https://www.openstreetmap.org/${jenis}/${id}`;
// Daftar alamat kantor cabang BPJS Kesehatan di Jakarta (detik, 2023); bukan situs resmi, jadi tetap perkiraan.
const DETIK_BPJS = "https://finance.detik.com/moneter/d-7047763/2-cara-mencari-kantor-bpjs-kesehatan-terdekat-mudah-lho";
const JAM_UMUM = "Sen–Jum 08.00–15.00 (perkiraan)";

/** Isian yang belum punya sumber resmi; sama dengan kota simulasi dan diberi label perkiraan di UI. */
const BAKU: Record<Exclude<OfficeKind, "mpp">, Pick<Kantor, "layananDaring" | "slaHari" | "tarif" | "catatanTarif">> = {
  dukcapil: {
    layananDaring: "Sebagian layanan daring",
    slaHari: [1, 3],
    tarif: "Rp 0",
    catatanTarif: "Layanan dokumen kependudukan tidak dipungut biaya (UU 24/2013 Pasal 79A).",
  },
  sekolah: {
    layananDaring: "Luring",
    slaHari: [3, 7],
    tarif: "Rp 0",
    catatanTarif: "Surat keterangan dari satuan pendidikan; tanyakan biaya ke sekolah atau Sudin.",
  },
  pn: {
    layananDaring: "e-Court untuk sebagian perkara",
    slaHari: [14, 30],
    tarif: "Biaya panjar perkara",
    catatanTarif: "Ditetapkan pengadilan; minta rinciannya tertulis.",
  },
  bpjs: {
    layananDaring: "Aplikasi Mobile JKN",
    slaHari: [1, 1],
    tarif: "Rp 0",
    catatanTarif: "Perubahan data peserta tidak dipungut biaya.",
  },
};

type IsianNyata = Pick<Kantor, "nama" | "alamat" | "sumber"> & { jam?: string };

function kotaNyata(slug: KotaId, isi: Record<Exclude<OfficeKind, "mpp">, IsianNyata>): Kantor[] {
  const jenisUrut: Exclude<OfficeKind, "mpp">[] = ["dukcapil", "sekolah", "pn", "bpjs"];
  return [
    ...denganLokasi(
      jenisUrut.map((jenis) => ({
        id: `${slug}-${jenis}`,
        kota: slug,
        jenis,
        nama: isi[jenis].nama,
        alamat: isi[jenis].alamat,
        jam: isi[jenis].jam ?? JAM_UMUM,
        ...BAKU[jenis],
        terverifikasi: false,
        simulasi: false,
        sumber: isi[jenis].sumber,
        dicekPada: CEK_NYATA,
      })),
    ),
    // MPP DKI di Kuningan melayani warga semua kota (Rute Hemat).
    { ...MPP, lokasi: LOKASI[MPP.id]!, transit: TRANSIT[MPP.id] ?? [] },
  ];
}

const KANTOR: Partial<Record<KotaId, Kantor[]>> = {
  "jakarta-pusat": kotaNyata("jakarta-pusat", {
    dukcapil: {
      nama: "Sudin Dukcapil Jakarta Pusat",
      alamat: "Gedung Blok D Lt. 3, Kantor Walikota Jakarta Pusat, Jl. Tanah Abang I No. 1, Petojo Selatan, Gambir",
      jam: "Sen–Kam 07.30–16.00, Jum 07.30–16.30",
      sumber: "https://kependudukancapil.jakarta.go.id/sudin-jp/",
    },
    sekolah: {
      nama: "Sudin Pendidikan Wilayah I Jakarta Pusat",
      alamat: "Kompleks Kantor Walikota Jakarta Pusat, Jl. Kebon Jahe Kober V, Petojo Selatan, Gambir. Atau langsung ke sekolah asal",
      sumber: OSM("way", 496804898),
    },
    pn: {
      nama: "Pengadilan Negeri Jakarta Pusat",
      alamat: "Jl. Bungur Besar Raya No. 24-26-28, Gunung Sahari Selatan, Kemayoran",
      jam: "Sen–Kam 08.30–16.00, Jum 08.30–16.30",
      sumber: "https://pn-jakartapusat.go.id/",
    },
    bpjs: {
      nama: "BPJS Kesehatan Kantor Cabang Jakarta Pusat",
      alamat: "Jl. Proklamasi No. 94A, Pegangsaan, Menteng",
      sumber: OSM("way", 482206240),
    },
  }),
  "jakarta-utara": kotaNyata("jakarta-utara", {
    dukcapil: {
      nama: "Sudin Dukcapil Jakarta Utara",
      alamat: "Jl. Berdikari No. 2, Rawa Badak Utara, Koja",
      sumber: "https://kependudukancapil.jakarta.go.id/",
    },
    sekolah: {
      nama: "Sudin Pendidikan Wilayah II Jakarta Utara",
      alamat: "Jl. Bendungan Melayu Utara, Tugu Selatan, Koja. Atau langsung ke sekolah asal",
      sumber: OSM("way", 517664788),
    },
    pn: {
      nama: "Pengadilan Negeri Jakarta Utara",
      alamat: "Jl. Laksamana R.E. Martadinata No. 4, Sunter Agung, Tanjung Priok",
      jam: "Sen–Kam 08.00–15.30, Jum 07.30–15.30",
      sumber: "https://pn-jakartautara.go.id/",
    },
    bpjs: {
      nama: "BPJS Kesehatan Kantor Cabang Jakarta Utara",
      alamat: "Jl. Raya Plumpang Semper No. 6, Tugu Selatan, Koja",
      sumber: DETIK_BPJS,
    },
  }),
  "jakarta-barat": kotaNyata("jakarta-barat", {
    dukcapil: {
      nama: "Sudin Dukcapil Jakarta Barat",
      alamat: "Jl. Meruya Utara No. 5, Meruya Utara, Kembangan",
      sumber: "https://kependudukancapil.jakarta.go.id/",
    },
    sekolah: {
      nama: "Sudin Pendidikan Wilayah I Jakarta Barat",
      alamat: "Kantor Walikota Jakarta Barat, Gedung B Lt. 11, Jl. Kembangan Raya No. 2, Kembangan Selatan, Kembangan. Atau langsung ke sekolah asal",
      sumber: "https://barat.jakarta.go.id/",
    },
    pn: {
      nama: "Pengadilan Negeri Jakarta Barat",
      alamat: "Jl. Letjen S. Parman Kav. 71, Slipi, Palmerah",
      jam: "Sen–Kam 08.00–16.30, Jum 08.00–17.00",
      sumber: "https://www.pn-jakartabarat.go.id/",
    },
    bpjs: {
      nama: "BPJS Kesehatan Kantor Cabang Jakarta Barat",
      alamat: "Jl. Raya Kelapa Dua No. 9, Kebon Jeruk",
      sumber: DETIK_BPJS,
    },
  }),
  "jakarta-timur": kotaNyata("jakarta-timur", {
    dukcapil: {
      nama: "Sudin Dukcapil Jakarta Timur",
      alamat: "Jl. Laksamana Malahayati Kav. Agraria Blok E No. 5, Duren Sawit",
      jam: "Sen–Kam 07.30–16.00, Jum 07.30–16.30",
      sumber: "https://kependudukancapil.jakarta.go.id/",
    },
    sekolah: {
      nama: "Sudin Pendidikan Wilayah I Jakarta Timur",
      alamat: "Komplek Kantor Walikota Jakarta Timur, Jl. Dr. Sumarno, Pulogebang, Cakung. Atau langsung ke sekolah asal",
      sumber: "https://timur.jakarta.go.id/",
    },
    pn: {
      nama: "Pengadilan Negeri Jakarta Timur",
      alamat: "Jl. Dr. Sumarno No. 1 (Sentra Primer), Penggilingan, Cakung",
      jam: "Sen–Kam 08.00–15.30, Jum 07.30–15.30",
      sumber: "https://pn-jakartatimur.go.id/",
    },
    bpjs: {
      nama: "BPJS Kesehatan Kantor Cabang Jakarta Timur",
      alamat: "Jl. Sunan Giri No. 5B, Rawamangun, Pulo Gadung",
      sumber: OSM("way", 496252461),
    },
  }),
  "jakarta-selatan": kotaNyata("jakarta-selatan", {
    dukcapil: {
      nama: "Sudin Dukcapil Jakarta Selatan",
      alamat: "Jl. Radio V No. 1, Kramat Pela, Kebayoran Baru",
      jam: "Sen–Kam 07.30–16.00, Jum 07.30–16.30",
      sumber: "https://kependudukancapil.jakarta.go.id/",
    },
    sekolah: {
      nama: "Sudin Pendidikan Wilayah I Jakarta Selatan",
      alamat: "Kantor Walikota Jakarta Selatan, Gedung A Lt. 11, Jl. Prapanca Raya No. 9, Petogogan, Kebayoran Baru. Atau langsung ke sekolah asal",
      sumber: "https://disdik.jakarta.go.id/js1/",
    },
    pn: {
      nama: "Pengadilan Negeri Jakarta Selatan",
      alamat: "Jl. Ampera Raya No. 133, Ragunan, Pasar Minggu (layanan sementara Jl. Harsono RM No. 22A selama renovasi)",
      jam: "Sen–Kam 08.30–16.00, Jum 08.30–16.30",
      sumber: "https://pn-jakartaselatan.go.id/",
    },
    bpjs: {
      nama: "BPJS Kesehatan Kantor Cabang Jakarta Selatan",
      alamat: "Jl. Raya Pasar Minggu No. 17, Pancoran",
      sumber: OSM("way", 484854602),
    },
  }),
};

/** Kantor per kota. Kota tanpa data mengembalikan null; UI menampilkan "data belum tersedia". */
export function kantorDi(kota: KotaId): Kantor[] | null {
  return KANTOR[kota] ?? null;
}

export function kantorJenis(kota: KotaId, jenis: OfficeKind): Kantor | null {
  return kantorDi(kota)?.find((k) => k.jenis === jenis) ?? null;
}

/**
 * Semua kantor dikelompokkan menurut letaknya (field `kota`), masing-masing sekali. MPP DKI dipakai bersama
 * di rute semua kota tetapi letaknya di Jakarta Selatan, jadi hanya muncul di kelompok itu.
 */
export function semuaKantor(): { kota: KotaId; kantor: Kantor[] }[] {
  // Setiap kantor ada di daftar kota letaknya, jadi menyaring per kota sudah menghasilkan tiap kantor tepat sekali.
  return KOTA.filter((k) => KANTOR[k.id]).map((k) => ({ kota: k.id, kantor: (KANTOR[k.id] ?? []).filter((x) => x.kota === k.id) }));
}

export function kantorById(id: string | null | undefined): Kantor | null {
  if (!id) return null;
  for (const daftar of Object.values(KANTOR)) {
    const k = daftar?.find((x) => x.id === id);
    if (k) return k;
  }
  return null;
}

/** Indeks warga simulasi (dihitung dari baris laporan di prototipe). ID mengikuti kontrak: <kota>-<jenis>. */
export const INDEKS_SIMULASI: Record<string, { laporan: number; rataHari: number; tanpaBayarPersen: number }> = {
  "jakarta-timur-dukcapil": { laporan: 24, rataHari: 4.0, tanpaBayarPersen: 92 },
  "jakarta-timur-sekolah": { laporan: 7, rataHari: 6.6, tanpaBayarPersen: 86 },
  "jakarta-timur-bpjs": { laporan: 9, rataHari: 1.3, tanpaBayarPersen: 100 },
  "jakarta-selatan-mpp": { laporan: 8, rataHari: 2.1, tanpaBayarPersen: 100 },
  "jakarta-selatan-dukcapil": { laporan: 12, rataHari: 3.1, tanpaBayarPersen: 92 },
};

export const CHECKLIST: Record<Exclude<OfficeKind, "mpp">, string[]> = {
  dukcapil: [
    "KTP-el asli",
    "Kartu Keluarga asli",
    "Akta Kelahiran asli (dokumen acuan nama)",
    "Dokumen pendukung yang memuat nama benar, misal ijazah atau surat nikah",
    "Formulir permohonan dari loket (F-1.02)",
    "SPTJM kebenaran data bila dokumen pendukung kurang",
  ],
  sekolah: [
    "Ijazah asli yang salah tulis",
    "Fotokopi KTP-el dan KK yang sudah benar",
    "Fotokopi Akta Kelahiran",
    "Surat permohonan kepada kepala sekolah",
  ],
  bpjs: ["KTP-el yang sudah benar", "Kartu Keluarga yang sudah benar", "Kartu peserta BPJS Kesehatan atau nomor peserta"],
  pn: [
    "Surat permohonan penetapan ganti nama",
    "Fotokopi KTP-el, KK dan Akta Kelahiran",
    "Alasan perubahan nama dan bukti pendukung",
    "Dua orang saksi yang mengenal pemohon",
  ],
};
