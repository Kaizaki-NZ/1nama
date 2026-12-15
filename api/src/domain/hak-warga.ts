import type { JenisKantor } from "./contract.js";

export interface PanduanLoket {
  situasi: string;
  langkah: string;
}

export interface KanalPengaduan {
  nama: string;
  url: string;
  keterangan: string;
}

export interface HakWarga {
  jenis: JenisKantor;
  judul: string;
  tarifResmi: string;
  dasarHukum: string;
  ringkasanHak: string;
  panduanLoket: PanduanLoket[];
  kanalPengaduan: KanalPengaduan[];
  sumber: string;
  dicekPada: string;
  terverifikasi: boolean;
}

const KANAL_UMUM: KanalPengaduan[] = [
  {
    nama: "SP4N-LAPOR!",
    url: "https://www.lapor.go.id/",
    keterangan: "Kanal pengaduan pelayanan publik nasional resmi (bisa pilih anonim).",
  },
  {
    nama: "Ombudsman RI",
    url: "https://ombudsman.go.id/",
    keterangan: "Pengawasan maladministrasi, penundaan berlarut, dan pungutan liar layanan publik.",
  },
];

const DICEK = "2026-12-15";

export const HAK_WARGA: readonly HakWarga[] = [
  {
    jenis: "dukcapil",
    judul: "Hak Warga di Dinas / Sudin Dukcapil",
    tarifResmi: "Rp 0 (Gratis)",
    dasarHukum: "UU No. 24 Tahun 2013 Pasal 79A & Permendagri No. 73 Tahun 2022",
    ringkasanHak:
      "Pengurusan dan penerbitan seluruh dokumen kependudukan (KTP-el, Kartu Keluarga, Akta Kelahiran, termasuk pembetulan salah tulis) tidak dipungut biaya apa pun.",
    panduanLoket: [
      {
        situasi: "Diminta biaya administrasi, fotokopi wajib di dalam, atau 'uang terima kasih'",
        langkah:
          "Tanyakan dasar hukum tarif resminya secara sopan dan tunjukkan UU 24/2013 Pasal 79A bahwa layanan Dukcapil Rp 0. Catat tanggal dan layanan, lalu laporkan lewat Satu Nama dan SP4N-LAPOR!.",
      },
      {
        situasi: "Ditawari calo di luar gedung agar proses lebih cepat",
        langkah:
          "Tolak tawaran perantara. Masuk langsung ke loket resmi dengan berkas asli dan formulir F-1.02 yang disediakan gratis di kantor.",
      },
      {
        situasi: "Salah tulis kecil diarahkan harus sidang Pengadilan Negeri",
        langkah:
          "Pastikan perbedaannya hanya salah eja/spasi dengan dokumen acuan jelas. Tanyakan mekanisme pembetulan akta/dokumen kependudukan sesuai asas peristiwa kependudukan sebelum menempuh jalur sidang.",
      },
    ],
    kanalPengaduan: [
      ...KANAL_UMUM,
      {
        nama: "Dukcapil DKI Jakarta",
        url: "https://kependudukancapil.jakarta.go.id/",
        keterangan: "Informasi layanan dan kanal resmi Dinas Dukcapil Provinsi DKI Jakarta.",
      },
    ],
    sumber: "https://peraturan.bpk.go.id/Details/38985/uu-no-24-tahun-2013",
    dicekPada: DICEK,
    terverifikasi: true,
  },
  {
    jenis: "sekolah",
    judul: "Hak Warga di Sekolah / Sudin Pendidikan",
    tarifResmi: "Rp 0 (Surat Keterangan Kesalahan Penulisan Ijazah)",
    dasarHukum: "Permendikbud No. 29 Tahun 2014 tentang Pengesahan Fotokopi Ijazah & Surat Keterangan Pengganti",
    ringkasanHak:
      "Ijazah yang sudah diterbitkan tidak dicetak ulang, melainkan diterbitkan Surat Keterangan Kesalahan Penulisan Ijazah oleh satuan pendidikan atau Dinas/Sudin Pendidikan jika sekolah asal sudah tutup.",
    panduanLoket: [
      {
        situasi: "Sekolah asal sudah tutup, berganti nama, atau bergabung dengan sekolah lain",
        langkah:
          "Ajukan penerbitan surat keterangan langsung ke Suku Dinas Pendidikan wilayah tempat sekolah asal dulu berdiri dengan membawa ijazah asli dan KTP/KK/Akta terbaru.",
      },
      {
        situasi: "Diminta biaya penerbitan surat keterangan di sekolah negeri atau Sudin",
        langkah:
          "Minta rincian biaya tertulis beserta dasar aturannya. Layanan surat keterangan di instansi pemerintah pada prinsipnya gratis; bila ada pungutan tanpa dasar resmi, laporkan ke SP4N-LAPOR!.",
      },
      {
        situasi: "Ijazah diterbitkan di luar DKI Jakarta",
        langkah:
          "Surat keterangan kesalahan penulisan tetap diterbitkan oleh sekolah asal atau Dinas Pendidikan kota penerbit ijazah, bukan Sudin DKI.",
      },
    ],
    kanalPengaduan: [
      ...KANAL_UMUM,
      {
        nama: "Dinas Pendidikan DKI Jakarta",
        url: "https://disdik.jakarta.go.id/",
        keterangan: "Portal resmi Dinas Pendidikan Provinsi DKI Jakarta.",
      },
    ],
    sumber: "https://peraturan.bpk.go.id/Details/139543/permendikbud-no-29-tahun-2014",
    dicekPada: DICEK,
    terverifikasi: true,
  },
  {
    jenis: "bpjs",
    judul: "Hak Peserta di BPJS Kesehatan",
    tarifResmi: "Rp 0 (Gratis)",
    dasarHukum: "Perpres No. 82 Tahun 2018 tentang Jaminan Kesehatan & Layanan PANDAWA/Mobile JKN",
    ringkasanHak:
      "Perubahan dan sinkronisasi data nama peserta BPJS Kesehatan agar cocok dengan NIK/KTP-el dan KK tidak dipungut biaya, dan dapat juga dilakukan secara daring melalui Mobile JKN atau PANDAWA.",
    panduanLoket: [
      {
        situasi: "Antrean kantor cabang panjang saat hanya ingin menyamakan nama",
        langkah:
          "Tanyakan loket perubahan data atau gunakan layanan resmi Mobile JKN / WhatsApp PANDAWA (0811-8165-165) setelah KTP-el dan KK sudah selaras.",
      },
      {
        situasi: "Diminta bayar oleh pihak tidak resmi untuk mengubah data peserta",
        langkah:
          "Jangan membayar di luar kanal resmi. Perubahan data identitas peserta gratis dan tidak memerlukan perantara.",
      },
      {
        situasi: "Nama di KTP-el sudah berubah tetapi sistem BPJS masih menampilkan nama lama",
        langkah:
          "Bawa KTP-el terbaru, KK terbaru, dan nomor kepesertaan agar petugas melakukan sinkronisasi ulang terhadap basis data Dukcapil.",
      },
    ],
    kanalPengaduan: [
      ...KANAL_UMUM,
      {
        nama: "BPJS Kesehatan Care Center 165",
        url: "https://www.bpjs-kesehatan.go.id/",
        keterangan: "Layanan informasi dan pengaduan resmi peserta JKN-KIS.",
      },
    ],
    sumber: "https://www.bpjs-kesehatan.go.id/",
    dicekPada: DICEK,
    terverifikasi: true,
  },
  {
    jenis: "pn",
    judul: "Hak Pemohon di Pengadilan Negeri",
    tarifResmi: "Biaya Panjar Perkara Resmi (via Bank/e-Court, ada kuitansi SKUM)",
    dasarHukum: "UU No. 24 Tahun 2013 Pasal 52 & PERMA e-Court Mahkamah Agung",
    ringkasanHak:
      "Perubahan nama (bukan sekadar salah ketik kecil) memerlukan penetapan Pengadilan Negeri. Seluruh biaya resmi berupa panjar perkara dibayarkan lewat bank yang ditunjuk dengan bukti setor resmi (SKUM), bukan tunai kepada perorangan.",
    panduanLoket: [
      {
        situasi: "Diminta pembayaran tunai tanpa bukti Surat Kuasa Untuk Membayar (SKUM)",
        langkah:
          "Tolak pembayaran tunai langsung ke petugas atau perantara. Minta rincian panjar perkara resmi dan bayar hanya melalui loket bank resmi atau Virtual Account e-Court.",
      },
      {
        situasi: "Tidak mampu membayar panjar perkara",
        langkah:
          "Tanyakan layanan Pos Bantuan Hukum (Posbakum) dan permohonan pembebasan biaya perkara (prodeo) di PTSP Pengadilan Negeri dengan melampirkan SKTM/DTKS.",
      },
      {
        situasi: "Setelah penetapan hakim terbit",
        langkah:
          "Bawa salinan penetapan pengadilan ke Sudin Dukcapil maksimal 30 hari sejak salinan diterima untuk dicatatkan pada catatan pinggir akta dan pembaruan KK/KTP-el.",
      },
    ],
    kanalPengaduan: [
      ...KANAL_UMUM,
      {
        nama: "SIWAS Mahkamah Agung RI",
        url: "https://siwas.mahkamahagung.go.id/",
        keterangan: "Sistem Informasi Pengawasan resmi Mahkamah Agung untuk laporan pungli/pelanggaran di pengadilan.",
      },
    ],
    sumber: "https://ecourt.mahkamahagung.go.id/",
    dicekPada: DICEK,
    terverifikasi: true,
  },
  {
    jenis: "mpp",
    judul: "Hak Warga di Mal Pelayanan Publik (MPP) DKI Jakarta",
    tarifResmi: "Rp 0 untuk loket Dukcapil & BPJS Kesehatan",
    dasarHukum: "Permenpan RB No. 92 Tahun 2021 tentang Penyelenggaraan Mal Pelayanan Publik",
    ringkasanHak:
      "MPP menyatukan berbagai loket instansi (termasuk Dukcapil dan BPJS Kesehatan) di satu gedung agar warga dapat mengurus beberapa dokumen sekaligus tanpa berpindah lokasi dan tanpa biaya tambahan.",
    panduanLoket: [
      {
        situasi: "Ingin mengurus Dukcapil dan BPJS di hari yang sama",
        langkah:
          "Selesaikan loket Dukcapil terlebih dahulu agar data NIK/KK terbarui, lalu lanjutkan ke loket BPJS Kesehatan di gedung yang sama dengan membawa bukti perubahan data.",
      },
      {
        situasi: "Antrean loket penuh atau memerlukan pendaftaran daring",
        langkah:
          "Cek informasi kuota antrean di portal pelayanan.jakarta.go.id sebelum berangkat dan datang di awal jam layanan.",
      },
      {
        situasi: "Diminta pungutan di luar tarif resmi instansi",
        langkah:
          "Tolak dan laporkan ke meja pengaduan MPP, Satu Nama, dan SP4N-LAPOR!.",
      },
    ],
    kanalPengaduan: [
      ...KANAL_UMUM,
      {
        nama: "DPMPTSP / MPP DKI Jakarta",
        url: "https://pelayanan.jakarta.go.id/",
        keterangan: "Informasi resmi layanan terpadu dan Mal Pelayanan Publik Provinsi DKI Jakarta.",
      },
    ],
    sumber: "https://pelayanan.jakarta.go.id/",
    dicekPada: DICEK,
    terverifikasi: true,
  },
];

export function ambilHakWarga(jenis?: JenisKantor | null): HakWarga[] {
  if (!jenis) return [...HAK_WARGA];
  return HAK_WARGA.filter((h) => h.jenis === jenis);
}
