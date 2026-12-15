/*
 * Rute jalan antarkantor untuk peta /cek/rute. Murni: tanpa React, Leaflet, atau API browser.
 * Garis jalan dipra-hitung oleh scripts/rute-kantor.mjs (OSRM, data OpenStreetMap), jadi tidak ada
 * panggilan ke layanan rute saat dipakai. Lokasi warga tidak pernah masuk ke sini.
 */
import data from "../data/rute-kantor.json";

export type Titik = [number, number];

export interface Ruas {
  dari: string;
  ke: string;
  jarakM: number;
  durasiS: number;
  titik: Titik[];
}

export const SUMBER_RUTE = { sumber: data.sumber, dibuat: data.dibuat };

const RUTE: Record<string, { jarakM: number; durasiS: number; garis: string }> = data.rute;

/** Dekoder polyline terenkode (algoritme Google, presisi 5) menjadi [lat, lng]. */
export function dekodePolyline(garis: string, presisi = 5): Titik[] {
  const faktor = 10 ** presisi;
  const hasil: Titik[] = [];
  let i = 0;
  let lat = 0;
  let lng = 0;
  const bacaAngka = () => {
    let geser = 0;
    let nilai = 0;
    let b: number;
    do {
      b = garis.charCodeAt(i++) - 63;
      nilai |= (b & 0x1f) << geser;
      geser += 5;
    } while (b >= 0x20);
    return nilai & 1 ? ~(nilai >> 1) : nilai >> 1;
  };
  while (i < garis.length) {
    lat += bacaAngka();
    lng += bacaAngka();
    hasil.push([lat / faktor, lng / faktor]);
  }
  return hasil;
}

/** Ruas jalan dari satu kantor ke kantor lain; null bila belum dipra-hitung (misalnya beda kota). */
export function ruasAntara(dari: string, ke: string): Ruas | null {
  if (dari === ke) return null;
  const maju = dari < ke;
  const r = RUTE[maju ? `${dari}|${ke}` : `${ke}|${dari}`];
  if (!r) return null;
  const titik = dekodePolyline(r.garis);
  return { dari, ke, jarakM: r.jarakM, durasiS: r.durasiS, titik: maju ? titik : titik.reverse() };
}

/**
 * Ruas berurutan untuk daftar kantor yang dikunjungi. Kantor yang sama berturut-turut dilewati.
 * Pasangan tanpa data rute menghasilkan null agar peta bisa menggambar garis lurus sebagai cadangan.
 */
export function ruteUrut(kantorId: string[]): ({ dari: string; ke: string } & ({ ruas: Ruas } | { ruas: null }))[] {
  const unik = kantorId.filter((id, i) => id !== kantorId[i - 1]);
  return unik.slice(1).map((ke, i) => ({ dari: unik[i]!, ke, ruas: ruasAntara(unik[i]!, ke) }));
}

export function formatJarak(m: number): string {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} km`;
}

/** Jarak garis lurus (meter) antara dua koordinat. Dipakai murni di browser tanpa permintaan jaringan. */
export function jarakHaversineM(a: Titik, b: Titik): number {
  const R = 6371000;
  const rad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * rad;
  const dLng = (b[1] - a[1]) * rad;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)));
}

/** Waktu berkendara tanpa macet, dibulatkan ke 5 menit, minimal 5 menit. */
export function formatDurasi(s: number): string {
  const menit = Math.max(5, Math.round(s / 300) * 5);
  if (menit < 60) return `${menit} menit`;
  const jam = Math.floor(menit / 60);
  const sisa = menit % 60;
  return sisa ? `${jam} jam ${sisa} menit` : `${jam} jam`;
}

/**
 * Rentang waktu tempuh yang memperhitungkan macet Jakarta: durasi OSRM (jalan lengang) ×2 sampai ×3, dibulatkan
 * ke 5 menit. "8,5 km ±10 menit" dari OSRM menjadi "20–30 menit".
 */
export function formatDurasiMacet(s: number): string {
  const ke5 = (x: number) => Math.max(5, Math.round(x / 300) * 5);
  const min = ke5(s * 2);
  const maks = Math.max(min, ke5(s * 3));
  if (maks < 60) return min === maks ? `${min} menit` : `${min}–${maks} menit`;
  return `${formatDurasi(min * 60)}–${formatDurasi(maks * 60)}`;
}

export type ModaNavigasi = "transit" | "two-wheeler" | "driving";

export interface TujuanMaps {
  nama: string;
  kotaLabel?: string;
  lokasi: Titik;
}

const formatTujuan = (t: TujuanMaps | Titik): string => {
  if (Array.isArray(t)) return `${t[0]},${t[1]}`;
  const nama = t.nama.trim();
  const bawah = nama.toLowerCase();
  if (bawah.includes("dki jakarta")) return nama;
  if (t.kotaLabel && !bawah.includes(t.kotaLabel.toLowerCase())) {
    return `${nama}, ${t.kotaLabel}, DKI Jakarta`;
  }
  return `${nama}, DKI Jakarta`;
};

/**
 * Tautan Google Maps Directions (URL publik, tanpa API key):
 * memakai nama resmi kantor + kota (bukan koordinat mentah yang kerap meleset di reverse-geocoding).
 * Untuk moda angkutan umum (`transit`), Google Maps tidak mendukung multi-waypoints sehingga
 * langsung menuju kantor target. Titik awal sengaja kosong agar lokasi perangkat hanya dibaca Google Maps.
 */
export function tautanGoogleMaps(tujuan: (TujuanMaps | Titik)[], moda: ModaNavigasi = "driving"): string | null {
  if (!tujuan.length) return null;
  const daftar: string[] = [];
  for (const item of tujuan) {
    const teks = formatTujuan(item);
    if (teks !== daftar[daftar.length - 1]) daftar.push(teks);
  }
  if (!daftar.length) return null;

  if (moda === "transit") {
    const p = new URLSearchParams({
      api: "1",
      destination: daftar[0]!,
      travelmode: "transit",
    });
    return `https://www.google.com/maps/dir/?${p.toString()}`;
  }

  const p = new URLSearchParams({
    api: "1",
    destination: daftar[daftar.length - 1]!,
    travelmode: moda,
  });
  if (daftar.length > 1) p.set("waypoints", daftar.slice(0, -1).join("|"));
  return `https://www.google.com/maps/dir/?${p.toString()}`;
}
