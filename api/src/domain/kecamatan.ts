export interface KecamatanItem {
  id: string;
  nama: string;
  kota: string;
  namaKota: string;
  kodeAdm3: string;
}

export interface KecamatanHasil extends KecamatanItem {
  kantorIds: string[];
}

/** Kode wilayah kelurahan Kemendagri/BMKG (ADM4) untuk seluruh 21 kantor layanan DKI Jakarta. */
export const KODE_ADM4_KANTOR: Record<string, string> = {
  "jakarta-timur-dukcapil": "31.75.07.1001", // Duren Sawit, Duren Sawit
  "jakarta-timur-sekolah": "31.75.06.1005", // Pulo Gebang, Cakung
  "jakarta-timur-pn": "31.75.06.1003", // Penggilingan, Cakung
  "jakarta-timur-bpjs": "31.75.02.1005", // Rawamangun, Pulo Gadung
  "jakarta-selatan-dukcapil": "31.74.07.1003", // Kramat Pela, Kebayoran Baru
  "jakarta-selatan-sekolah": "31.74.07.1008", // Petogogan, Kebayoran Baru
  "jakarta-selatan-pn": "31.74.04.1004", // Ragunan, Pasar Minggu
  "jakarta-selatan-bpjs": "31.74.08.1001", // Pancoran, Pancoran
  "jakarta-selatan-mpp": "31.74.02.1003", // Karet Kuningan, Setiabudi
  "jakarta-pusat-dukcapil": "31.71.01.1004", // Petojo Selatan, Gambir
  "jakarta-pusat-sekolah": "31.71.01.1004", // Petojo Selatan, Gambir
  "jakarta-pusat-pn": "31.71.03.1005", // Gunung Sahari Selatan, Kemayoran
  "jakarta-pusat-bpjs": "31.71.06.1002", // Pegangsaan, Menteng
  "jakarta-utara-dukcapil": "31.72.03.1004", // Rawa Badak Utara, Koja
  "jakarta-utara-sekolah": "31.72.03.1005", // Tugu Selatan, Koja
  "jakarta-utara-pn": "31.72.02.1006", // Sunter Agung, Tanjung Priok
  "jakarta-utara-bpjs": "31.72.03.1005", // Tugu Selatan, Koja
  "jakarta-barat-dukcapil": "31.73.08.1002", // Meruya Utara, Kembangan
  "jakarta-barat-sekolah": "31.73.08.1006", // Kembangan Selatan, Kembangan
  "jakarta-barat-pn": "31.73.07.1002", // Slipi, Palmerah
  "jakarta-barat-bpjs": "31.73.05.1004", // Kelapa Dua, Kebon Jeruk
};

/** Kelurahan acuan per kota administrasi untuk permintaan /v1/cuaca?kota=... */
export const KODE_ADM4_KOTA: Record<string, string> = {
  "jakarta-pusat": "31.71.01.1004",
  "jakarta-utara": "31.72.03.1004",
  "jakarta-barat": "31.73.08.1006",
  "jakarta-selatan": "31.74.02.1003",
  "jakarta-timur": "31.75.07.1001",
};

/** Seluruh 42 kecamatan di 5 Kota Administrasi DKI Jakarta (kode Kemendagri ADM3). */
export const KECAMATAN_DKI: readonly KecamatanItem[] = [
  // Jakarta Pusat (8)
  { id: "gambir", nama: "Gambir", kota: "jakarta-pusat", namaKota: "Jakarta Pusat", kodeAdm3: "31.71.01" },
  { id: "sawah-besar", nama: "Sawah Besar", kota: "jakarta-pusat", namaKota: "Jakarta Pusat", kodeAdm3: "31.71.02" },
  { id: "kemayoran", nama: "Kemayoran", kota: "jakarta-pusat", namaKota: "Jakarta Pusat", kodeAdm3: "31.71.03" },
  { id: "senen", nama: "Senen", kota: "jakarta-pusat", namaKota: "Jakarta Pusat", kodeAdm3: "31.71.04" },
  { id: "cempaka-putih", nama: "Cempaka Putih", kota: "jakarta-pusat", namaKota: "Jakarta Pusat", kodeAdm3: "31.71.05" },
  { id: "menteng", nama: "Menteng", kota: "jakarta-pusat", namaKota: "Jakarta Pusat", kodeAdm3: "31.71.06" },
  { id: "tanah-abang", nama: "Tanah Abang", kota: "jakarta-pusat", namaKota: "Jakarta Pusat", kodeAdm3: "31.71.07" },
  { id: "johar-baru", nama: "Johar Baru", kota: "jakarta-pusat", namaKota: "Jakarta Pusat", kodeAdm3: "31.71.08" },

  // Jakarta Utara (6)
  { id: "penjaringan", nama: "Penjaringan", kota: "jakarta-utara", namaKota: "Jakarta Utara", kodeAdm3: "31.72.01" },
  { id: "tanjung-priok", nama: "Tanjung Priok", kota: "jakarta-utara", namaKota: "Jakarta Utara", kodeAdm3: "31.72.02" },
  { id: "koja", nama: "Koja", kota: "jakarta-utara", namaKota: "Jakarta Utara", kodeAdm3: "31.72.03" },
  { id: "cilincing", nama: "Cilincing", kota: "jakarta-utara", namaKota: "Jakarta Utara", kodeAdm3: "31.72.04" },
  { id: "pademangan", nama: "Pademangan", kota: "jakarta-utara", namaKota: "Jakarta Utara", kodeAdm3: "31.72.05" },
  { id: "kelapa-gading", nama: "Kelapa Gading", kota: "jakarta-utara", namaKota: "Jakarta Utara", kodeAdm3: "31.72.06" },

  // Jakarta Barat (8)
  { id: "cengkareng", nama: "Cengkareng", kota: "jakarta-barat", namaKota: "Jakarta Barat", kodeAdm3: "31.73.01" },
  { id: "grogol-petamburan", nama: "Grogol Petamburan", kota: "jakarta-barat", namaKota: "Jakarta Barat", kodeAdm3: "31.73.02" },
  { id: "taman-sari", nama: "Taman Sari", kota: "jakarta-barat", namaKota: "Jakarta Barat", kodeAdm3: "31.73.03" },
  { id: "tambora", nama: "Tambora", kota: "jakarta-barat", namaKota: "Jakarta Barat", kodeAdm3: "31.73.04" },
  { id: "kebon-jeruk", nama: "Kebon Jeruk", kota: "jakarta-barat", namaKota: "Jakarta Barat", kodeAdm3: "31.73.05" },
  { id: "kalideres", nama: "Kalideres", kota: "jakarta-barat", namaKota: "Jakarta Barat", kodeAdm3: "31.73.06" },
  { id: "palmerah", nama: "Palmerah", kota: "jakarta-barat", namaKota: "Jakarta Barat", kodeAdm3: "31.73.07" },
  { id: "kembangan", nama: "Kembangan", kota: "jakarta-barat", namaKota: "Jakarta Barat", kodeAdm3: "31.73.08" },

  // Jakarta Selatan (10)
  { id: "tebet", nama: "Tebet", kota: "jakarta-selatan", namaKota: "Jakarta Selatan", kodeAdm3: "31.74.01" },
  { id: "setiabudi", nama: "Setiabudi", kota: "jakarta-selatan", namaKota: "Jakarta Selatan", kodeAdm3: "31.74.02" },
  { id: "mampang-prapatan", nama: "Mampang Prapatan", kota: "jakarta-selatan", namaKota: "Jakarta Selatan", kodeAdm3: "31.74.03" },
  { id: "pasar-minggu", nama: "Pasar Minggu", kota: "jakarta-selatan", namaKota: "Jakarta Selatan", kodeAdm3: "31.74.04" },
  { id: "kebayoran-lama", nama: "Kebayoran Lama", kota: "jakarta-selatan", namaKota: "Jakarta Selatan", kodeAdm3: "31.74.05" },
  { id: "cilandak", nama: "Cilandak", kota: "jakarta-selatan", namaKota: "Jakarta Selatan", kodeAdm3: "31.74.06" },
  { id: "kebayoran-baru", nama: "Kebayoran Baru", kota: "jakarta-selatan", namaKota: "Jakarta Selatan", kodeAdm3: "31.74.07" },
  { id: "pancoran", nama: "Pancoran", kota: "jakarta-selatan", namaKota: "Jakarta Selatan", kodeAdm3: "31.74.08" },
  { id: "jagakarsa", nama: "Jagakarsa", kota: "jakarta-selatan", namaKota: "Jakarta Selatan", kodeAdm3: "31.74.09" },
  { id: "pesanggrahan", nama: "Pesanggrahan", kota: "jakarta-selatan", namaKota: "Jakarta Selatan", kodeAdm3: "31.74.10" },

  // Jakarta Timur (10)
  { id: "matraman", nama: "Matraman", kota: "jakarta-timur", namaKota: "Jakarta Timur", kodeAdm3: "31.75.01" },
  { id: "pulo-gadung", nama: "Pulo Gadung", kota: "jakarta-timur", namaKota: "Jakarta Timur", kodeAdm3: "31.75.02" },
  { id: "jatinegara", nama: "Jatinegara", kota: "jakarta-timur", namaKota: "Jakarta Timur", kodeAdm3: "31.75.03" },
  { id: "kramat-jati", nama: "Kramat Jati", kota: "jakarta-timur", namaKota: "Jakarta Timur", kodeAdm3: "31.75.04" },
  { id: "pasar-rebo", nama: "Pasar Rebo", kota: "jakarta-timur", namaKota: "Jakarta Timur", kodeAdm3: "31.75.05" },
  { id: "cakung", nama: "Cakung", kota: "jakarta-timur", namaKota: "Jakarta Timur", kodeAdm3: "31.75.06" },
  { id: "duren-sawit", nama: "Duren Sawit", kota: "jakarta-timur", namaKota: "Jakarta Timur", kodeAdm3: "31.75.07" },
  { id: "makasar", nama: "Makasar", kota: "jakarta-timur", namaKota: "Jakarta Timur", kodeAdm3: "31.75.08" },
  { id: "ciracas", nama: "Ciracas", kota: "jakarta-timur", namaKota: "Jakarta Timur", kodeAdm3: "31.75.09" },
  { id: "cipayung", nama: "Cipayung", kota: "jakarta-timur", namaKota: "Jakarta Timur", kodeAdm3: "31.75.10" },
];

const normalisasiCari = (teks: string) => teks.toLowerCase().replace(/[^a-z0-9]/g, "");

export function cariKecamatan(params: {
  q?: string | null;
  kota?: string | null;
  kantorIdsByKota: ReadonlyMap<string, readonly string[]>;
}): KecamatanHasil[] {
  const queryNorm = params.q ? normalisasiCari(params.q) : "";
  return KECAMATAN_DKI.filter((item) => {
    if (params.kota && item.kota !== params.kota) return false;
    if (!queryNorm) return true;
    return (
      normalisasiCari(item.nama).includes(queryNorm) ||
      normalisasiCari(item.namaKota).includes(queryNorm) ||
      normalisasiCari(item.id).includes(queryNorm)
    );
  }).map((item) => {
    const kantorKota = [...(params.kantorIdsByKota.get(item.kota) ?? [])];
    if (!kantorKota.includes("jakarta-selatan-mpp")) {
      kantorKota.push("jakarta-selatan-mpp");
    }
    return {
      ...item,
      kantorIds: kantorKota,
    };
  });
}
