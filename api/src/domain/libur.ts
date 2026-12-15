import type { JamLayananRow } from "../db/schema.js";

export type JenisHariLibur = "libur-nasional" | "cuti-bersama";

export interface HariLibur {
  tanggal: string;
  nama: string;
  jenis: JenisHariLibur;
}

export interface KalenderLibur {
  tahun: number;
  sumber: string;
  dicekPada: string;
  catatan: string;
  hari: HariLibur[];
}

export interface StatusBuka {
  buka: boolean;
  label: string;
  alasanLibur: string | null;
  tutupPada: string | null;
  bukaBerikutnya: string | null;
}

export const SUMBER_LIBUR = "https://www.setneg.go.id/";
export const DICEK_PADA_LIBUR = "2026-12-15";
export const CATATAN_LIBUR =
  "Hari libur nasional dan cuti bersama mengacu pada SKB 3 Menteri. Tanggal hari raya keagamaan Islam dapat menyesuaikan hasil sidang Isbat resmi pemerintah.";

export const LIBUR_PER_TAHUN: Record<number, readonly HariLibur[]> = {
  2026: [
    { tanggal: "2026-01-01", nama: "Tahun Baru 2026 Masehi", jenis: "libur-nasional" },
    { tanggal: "2026-01-16", nama: "Isra Mikraj Nabi Muhammad SAW", jenis: "libur-nasional" },
    { tanggal: "2026-02-16", nama: "Cuti Bersama Tahun Baru Imlek 2577 Kongzili", jenis: "cuti-bersama" },
    { tanggal: "2026-02-17", nama: "Tahun Baru Imlek 2577 Kongzili", jenis: "libur-nasional" },
    { tanggal: "2026-03-18", nama: "Cuti Bersama Hari Suci Nyepi (Tahun Baru Saka 1948)", jenis: "cuti-bersama" },
    { tanggal: "2026-03-19", nama: "Hari Suci Nyepi (Tahun Baru Saka 1948)", jenis: "libur-nasional" },
    { tanggal: "2026-03-21", nama: "Hari Raya Idulfitri 1447 Hijriah", jenis: "libur-nasional" },
    { tanggal: "2026-03-22", nama: "Hari Raya Idulfitri 1447 Hijriah", jenis: "libur-nasional" },
    { tanggal: "2026-03-23", nama: "Cuti Bersama Hari Raya Idulfitri 1447 Hijriah", jenis: "cuti-bersama" },
    { tanggal: "2026-03-24", nama: "Cuti Bersama Hari Raya Idulfitri 1447 Hijriah", jenis: "cuti-bersama" },
    { tanggal: "2026-03-25", nama: "Cuti Bersama Hari Raya Idulfitri 1447 Hijriah", jenis: "cuti-bersama" },
    { tanggal: "2026-03-27", nama: "Cuti Bersama Hari Raya Idulfitri 1447 Hijriah", jenis: "cuti-bersama" },
    { tanggal: "2026-04-03", nama: "Wafat Yesus Kristus", jenis: "libur-nasional" },
    { tanggal: "2026-04-05", nama: "Kebangkitan Yesus Kristus (Paskah)", jenis: "libur-nasional" },
    { tanggal: "2026-05-01", nama: "Hari Buruh Internasional", jenis: "libur-nasional" },
    { tanggal: "2026-05-14", nama: "Kenaikan Yesus Kristus", jenis: "libur-nasional" },
    { tanggal: "2026-05-15", nama: "Cuti Bersama Kenaikan Yesus Kristus", jenis: "cuti-bersama" },
    { tanggal: "2026-05-27", nama: "Hari Raya Iduladha 1447 Hijriah", jenis: "libur-nasional" },
    { tanggal: "2026-05-28", nama: "Cuti Bersama Hari Raya Iduladha 1447 Hijriah", jenis: "cuti-bersama" },
    { tanggal: "2026-05-31", nama: "Hari Raya Waisak 2570 BE", jenis: "libur-nasional" },
    { tanggal: "2026-06-01", nama: "Hari Lahir Pancasila", jenis: "libur-nasional" },
    { tanggal: "2026-06-16", nama: "Tahun Baru Islam 1448 Hijriah", jenis: "libur-nasional" },
    { tanggal: "2026-08-17", nama: "Proklamasi Kemerdekaan Republik Indonesia", jenis: "libur-nasional" },
    { tanggal: "2026-08-24", nama: "Maulid Nabi Muhammad SAW", jenis: "libur-nasional" },
    { tanggal: "2026-12-24", nama: "Cuti Bersama Kelahiran Yesus Kristus", jenis: "cuti-bersama" },
    { tanggal: "2026-12-25", nama: "Kelahiran Yesus Kristus (Natal)", jenis: "libur-nasional" },
  ],
  2027: [
    { tanggal: "2027-01-01", nama: "Tahun Baru 2027 Masehi", jenis: "libur-nasional" },
    { tanggal: "2027-01-05", nama: "Isra Mikraj Nabi Muhammad SAW 1448 H", jenis: "libur-nasional" },
    { tanggal: "2027-02-05", nama: "Cuti Bersama Tahun Baru Imlek 2578 Kongzili", jenis: "cuti-bersama" },
    { tanggal: "2027-02-06", nama: "Tahun Baru Imlek 2578 Kongzili", jenis: "libur-nasional" },
    { tanggal: "2027-03-08", nama: "Hari Suci Nyepi (Tahun Baru Saka 1949)", jenis: "libur-nasional" },
    { tanggal: "2027-03-09", nama: "Cuti Bersama Hari Raya Idulfitri 1448 Hijriah", jenis: "cuti-bersama" },
    { tanggal: "2027-03-10", nama: "Hari Raya Idulfitri 1448 Hijriah", jenis: "libur-nasional" },
    { tanggal: "2027-03-11", nama: "Hari Raya Idulfitri 1448 Hijriah", jenis: "libur-nasional" },
    { tanggal: "2027-03-12", nama: "Cuti Bersama Hari Raya Idulfitri 1448 Hijriah", jenis: "cuti-bersama" },
    { tanggal: "2027-03-15", nama: "Cuti Bersama Hari Raya Idulfitri 1448 Hijriah", jenis: "cuti-bersama" },
    { tanggal: "2027-03-25", nama: "Cuti Bersama Wafat Yesus Kristus", jenis: "cuti-bersama" },
    { tanggal: "2027-03-26", nama: "Wafat Yesus Kristus", jenis: "libur-nasional" },
    { tanggal: "2027-03-28", nama: "Kebangkitan Yesus Kristus (Paskah)", jenis: "libur-nasional" },
    { tanggal: "2027-05-01", nama: "Hari Buruh Internasional", jenis: "libur-nasional" },
    { tanggal: "2027-05-06", nama: "Kenaikan Yesus Kristus", jenis: "libur-nasional" },
    { tanggal: "2027-05-17", nama: "Hari Raya Iduladha 1448 Hijriah", jenis: "libur-nasional" },
    { tanggal: "2027-05-18", nama: "Cuti Bersama Hari Raya Iduladha 1448 Hijriah", jenis: "cuti-bersama" },
    { tanggal: "2027-05-20", nama: "Hari Raya Waisak 2571 BE", jenis: "libur-nasional" },
    { tanggal: "2027-06-01", nama: "Hari Lahir Pancasila", jenis: "libur-nasional" },
    { tanggal: "2027-06-06", nama: "Tahun Baru Islam 1449 Hijriah", jenis: "libur-nasional" },
    { tanggal: "2027-08-17", nama: "Proklamasi Kemerdekaan Republik Indonesia", jenis: "libur-nasional" },
    { tanggal: "2027-09-04", nama: "Maulid Nabi Muhammad SAW", jenis: "libur-nasional" },
    { tanggal: "2027-12-24", nama: "Cuti Bersama Kelahiran Yesus Kristus", jenis: "cuti-bersama" },
    { tanggal: "2027-12-25", nama: "Kelahiran Yesus Kristus (Natal)", jenis: "libur-nasional" },
  ],
};

export const TAHUN_LIBUR_DIDUKUNG = Object.keys(LIBUR_PER_TAHUN).map(Number);

const INDEKS_LIBUR = new Map<string, HariLibur>();
for (const daftar of Object.values(LIBUR_PER_TAHUN)) {
  for (const h of daftar) {
    INDEKS_LIBUR.set(h.tanggal, h);
  }
}

const NAMA_HARI_ISO: Record<number, string> = {
  1: "Senin",
  2: "Selasa",
  3: "Rabu",
  4: "Kamis",
  5: "Jumat",
  6: "Sabtu",
  7: "Minggu",
};

const WIB_PARTS_FMT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function getWaktuWib(now: Date): {
  tahun: number;
  tanggal: string;
  isoHari: number;
  menit: number;
} {
  const parts = WIB_PARTS_FMT.formatToParts(now);
  const get = (t: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === t)?.value ?? "00";
  const y = Number(get("year"));
  const m = Number(get("month"));
  const d = Number(get("day"));
  const rawHour = Number(get("hour"));
  const h = rawHour === 24 ? 0 : rawHour;
  const min = Number(get("minute"));
  const utcDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const isoHari = utcDay === 0 ? 7 : utcDay;
  const tanggal = `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  return { tahun: y, tanggal, isoHari, menit: h * 60 + min };
}

function tambahHariTanggal(tanggal: string, delta: number): { tanggal: string; isoHari: number } {
  const [y, m, d] = tanggal.split("-").map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d! + delta));
  const isoTanggal = dt.toISOString().slice(0, 10);
  const utcDay = dt.getUTCDay();
  return { tanggal: isoTanggal, isoHari: utcDay === 0 ? 7 : utcDay };
}

function parseJamKeMenit(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function formatJamTitik(hhmm: string): string {
  return hhmm.replace(":", ".");
}

export function cariLibur(tanggalWib: string): HariLibur | null {
  return INDEKS_LIBUR.get(tanggalWib) ?? null;
}

export function ambilKalenderLibur(tahun: number): KalenderLibur | null {
  const hari = LIBUR_PER_TAHUN[tahun];
  if (!hari) return null;
  return {
    tahun,
    sumber: SUMBER_LIBUR,
    dicekPada: DICEK_PADA_LIBUR,
    catatan: CATATAN_LIBUR,
    hari: [...hari],
  };
}

function cariJadwalBerikutnya(
  jamLayanan: readonly JamLayananRow[],
  tanggalMulai: string,
  mulaiDariDelta: number,
): { tanggal: string; isoHari: number; buka: string; delta: number } | null {
  for (let delta = mulaiDariDelta; delta <= 14; delta++) {
    const { tanggal, isoHari } = tambahHariTanggal(tanggalMulai, delta);
    if (cariLibur(tanggal)) continue;
    const slot = jamLayanan.find((j) => j.hari.includes(isoHari));
    if (slot) {
      return { tanggal, isoHari, buka: slot.buka, delta };
    }
  }
  return null;
}

/** Menghitung status buka/tutup real-time berdasarkan waktu WIB, jam layanan, dan kalender libur nasional. */
export function hitungStatusBuka(jamLayanan: readonly JamLayananRow[], now: Date = new Date()): StatusBuka {
  const wib = getWaktuWib(now);
  const liburHariIni = cariLibur(wib.tanggal);

  if (liburHariIni) {
    const berikut = cariJadwalBerikutnya(jamLayanan, wib.tanggal, 1);
    return {
      buka: false,
      label: `Tutup · ${liburHariIni.nama}`,
      alasanLibur: liburHariIni.nama,
      tutupPada: null,
      bukaBerikutnya: berikut ? `${berikut.tanggal} ${berikut.buka} WIB` : null,
    };
  }

  const slotHariIni = jamLayanan.find((j) => j.hari.includes(wib.isoHari));
  if (slotHariIni) {
    const bukaMin = parseJamKeMenit(slotHariIni.buka);
    const tutupMin = parseJamKeMenit(slotHariIni.tutup);
    if (wib.menit >= bukaMin && wib.menit < tutupMin) {
      return {
        buka: true,
        label: `Buka sekarang · tutup pukul ${formatJamTitik(slotHariIni.tutup)} WIB`,
        alasanLibur: null,
        tutupPada: slotHariIni.tutup,
        bukaBerikutnya: null,
      };
    }
    if (wib.menit < bukaMin) {
      return {
        buka: false,
        label: `Belum buka · buka hari ini pukul ${formatJamTitik(slotHariIni.buka)} WIB`,
        alasanLibur: null,
        tutupPada: null,
        bukaBerikutnya: `${wib.tanggal} ${slotHariIni.buka} WIB`,
      };
    }
  }

  const berikut = cariJadwalBerikutnya(jamLayanan, wib.tanggal, 1);
  if (!berikut) {
    return {
      buka: false,
      label: "Tutup saat ini",
      alasanLibur: null,
      tutupPada: null,
      bukaBerikutnya: null,
    };
  }

  const hariTeks = berikut.delta === 1 ? "besok" : NAMA_HARI_ISO[berikut.isoHari] ?? berikut.tanggal;
  return {
    buka: false,
    label: `Tutup · buka ${hariTeks} pukul ${formatJamTitik(berikut.buka)} WIB`,
    alasanLibur: null,
    tutupPada: null,
    bukaBerikutnya: `${berikut.tanggal} ${berikut.buka} WIB`,
  };
}
