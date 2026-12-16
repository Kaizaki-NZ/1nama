/*
 * Generator graf jaringan transportasi umum Jabodetabek untuk pencarian rute lokal di browser (Zero-PII):
 * - Seluruh rute & pemberhentian aktif TransJakarta, Transjabodetabek (Tangerang, Tangsel, Depok, Bekasi),
 *   dan JakLingko Mikrotrans (JAK.*) dari GTFS resmi TransJakarta (CC BY 4.0)
 * - Jaringan rel Jabodetabek terurut: KRL Commuter Line (Tangerang, Rangkasbitung, Bogor, Cikarang, Priok),
 *   MRT Jakarta Utara–Selatan, LRT Jabodebek (Cibubur & Bekasi), dan LRT Jakarta
 *
 * Keluaran: public/data/graf-transit.json (dimuat lazy hanya saat warga mengaktifkan lokasi).
 * Jalankan: npm run graf-transit
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { inflateRawSync } from "node:zlib";

const GTFS_URL = "https://gtfs.transjakarta.co.id/files/file_gtfs.zip";
const KELUARAN = new URL("../public/data/graf-transit.json", import.meta.url);

// Cakupan Jabodetabek penuh (DKI Jakarta, Kota/Kab. Bogor, Depok, Kota/Kab. Bekasi–Cikarang, Tangerang, Tangsel).
const BBOX = { minLat: -6.70, maxLat: -6.00, minLng: 106.45, maxLng: 107.22 };

// Kode moda ringkas untuk ukuran berkas JSON minimal:
// 0 = tj (TransJakarta & Transjabodetabek), 1 = jak (JakLingko Mikrotrans), 2 = krl, 3 = mrt, 4 = lrt
const MODA = { tj: 0, jak: 1, krl: 2, mrt: 3, lrt: 4 };

/** Daftar stasiun & jalur rel Jabodetabek terurut (KRL Commuter Line, MRT Jakarta, LRT Jabodebek, LRT Jakarta). */
const JALUR_REL = [
  {
    kode: "KRL Tangerang",
    nama: "KRL Tangerang – Duri",
    moda: MODA.krl,
    stasiun: [
      ["Stasiun Tangerang", -6.1763, 106.6327],
      ["Stasiun Tanah Tinggi", -6.1755, 106.6478],
      ["Stasiun Batu Ceper", -6.1726, 106.6657],
      ["Stasiun Poris", -6.1695, 106.6812],
      ["Stasiun Kalideres", -6.1656, 106.7037],
      ["Stasiun Rawa Buaya", -6.1628, 106.7236],
      ["Stasiun Bojong Indah", -6.1599, 106.7367],
      ["Stasiun Taman Kota", -6.1581, 106.7564],
      ["Stasiun Pesing", -6.1613, 106.7717],
      ["Stasiun Grogol", -6.1620, 106.7885],
      ["Stasiun Duri", -6.1558, 106.8012],
    ],
  },
  {
    kode: "KRL Rangkasbitung",
    nama: "KRL Parung Panjang / Serpong / Tangsel – Tanah Abang",
    moda: MODA.krl,
    stasiun: [
      ["Stasiun Parung Panjang", -6.3446, 106.5692],
      ["Stasiun Cicayur", -6.3314, 106.6227],
      ["Stasiun Cisauk", -6.3256, 106.6410],
      ["Stasiun Serpong", -6.3204, 106.6649],
      ["Stasiun Rawa Buntu", -6.3145, 106.6763],
      ["Stasiun Sudimara", -6.2971, 106.7126],
      ["Stasiun Jurangmangu", -6.2889, 106.7295],
      ["Stasiun Pondok Ranji", -6.2768, 106.7448],
      ["Stasiun Kebayoran", -6.2372, 106.7825],
      ["Stasiun Palmerah", -6.2073, 106.7975],
      ["Stasiun Tanah Abang", -6.1857, 106.8109],
    ],
  },
  {
    kode: "KRL Bogor",
    nama: "KRL Bogor / Depok – Jakarta Kota",
    moda: MODA.krl,
    stasiun: [
      ["Stasiun Bogor", -6.5955, 106.7905],
      ["Stasiun Cilebut", -6.5306, 106.8007],
      ["Stasiun Bojong Gede", -6.4932, 106.7949],
      ["Stasiun Citayam", -6.4488, 106.8024],
      ["Stasiun Depok", -6.4049, 106.8174],
      ["Stasiun Depok Baru", -6.3914, 106.8216],
      ["Stasiun Pondok Cina", -6.3690, 106.8323],
      ["Stasiun Universitas Indonesia", -6.3606, 106.8318],
      ["Stasiun Universitas Pancasila", -6.3388, 106.8344],
      ["Stasiun Lenteng Agung", -6.3306, 106.8349],
      ["Stasiun Tanjung Barat", -6.3078, 106.8388],
      ["Stasiun Pasar Minggu", -6.2844, 106.8447],
      ["Stasiun Pasar Minggu Baru", -6.2627, 106.8517],
      ["Stasiun Duren Kalibata", -6.2553, 106.8551],
      ["Stasiun Cawang", -6.2426, 106.8589],
      ["Stasiun Tebet", -6.2261, 106.8584],
      ["Stasiun Manggarai", -6.2099, 106.8502],
      ["Stasiun Cikini", -6.1984, 106.8414],
      ["Stasiun Gondangdia", -6.1859, 106.8325],
      ["Stasiun Juanda", -6.1667, 106.8304],
      ["Stasiun Sawah Besar", -6.1605, 106.8277],
      ["Stasiun Mangga Besar", -6.1497, 106.8269],
      ["Stasiun Jayakarta", -6.1415, 106.8232],
      ["Stasiun Jakarta Kota", -6.1376, 106.8146],
    ],
  },
  {
    kode: "KRL Nambo / Cibinong",
    nama: "KRL Nambo – Cibinong – Citayam – Depok",
    moda: MODA.krl,
    stasiun: [
      ["Stasiun Nambo", -6.4622, 106.9242],
      ["Stasiun Cibinong", -6.4647, 106.8548],
      ["Stasiun Citayam", -6.4488, 106.8024],
      ["Stasiun Depok", -6.4049, 106.8174],
    ],
  },
  {
    kode: "KRL Cikarang (Manggarai)",
    nama: "KRL Cikarang / Bekasi – Manggarai – Tanah Abang – Duri",
    moda: MODA.krl,
    stasiun: [
      ["Stasiun Cikarang", -6.2554, 107.1453],
      ["Stasiun Metland Telagamurni", -6.2547, 107.1128],
      ["Stasiun Cibitung", -6.2617, 107.0837],
      ["Stasiun Tambun", -6.2615, 107.0566],
      ["Stasiun Bekasi Timur", -6.2406, 107.0191],
      ["Stasiun Bekasi", -6.2362, 106.9994],
      ["Stasiun Kranji", -6.2244, 106.9793],
      ["Stasiun Cakung", -6.2194, 106.9520],
      ["Stasiun Klender Baru", -6.2176, 106.9401],
      ["Stasiun Buaran", -6.2158, 106.9231],
      ["Stasiun Klender", -6.2134, 106.8996],
      ["Stasiun Jatinegara", -6.2150, 106.8704],
      ["Stasiun Matraman", -6.2122, 106.8594],
      ["Stasiun Manggarai", -6.2099, 106.8502],
      ["Stasiun Sudirman", -6.2024, 106.8235],
      ["Stasiun Karet", -6.2027, 106.8157],
      ["Stasiun Tanah Abang", -6.1857, 106.8109],
      ["Stasiun Duri", -6.1558, 106.8012],
      ["Stasiun Angke", -6.1449, 106.8007],
      ["Stasiun Kampung Bandan", -6.1325, 106.8286],
    ],
  },
  {
    kode: "KRL Cikarang (Pasar Senen)",
    nama: "KRL Bekasi – Jatinegara – Pasar Senen – Kampung Bandan",
    moda: MODA.krl,
    stasiun: [
      ["Stasiun Jatinegara", -6.2150, 106.8704],
      ["Stasiun Pondok Jati", -6.2102, 106.8632],
      ["Stasiun Kramat", -6.1939, 106.8565],
      ["Stasiun Gang Sentiong", -6.1862, 106.8508],
      ["Stasiun Pasar Senen", -6.1743, 106.8444],
      ["Stasiun Kemayoran", -6.1614, 106.8415],
      ["Stasiun Rajawali", -6.1450, 106.8367],
      ["Stasiun Kampung Bandan", -6.1325, 106.8286],
    ],
  },
  {
    kode: "KRL Tanjung Priok",
    nama: "KRL Jakarta Kota – Ancol – JIS – Tanjung Priok",
    moda: MODA.krl,
    stasiun: [
      ["Stasiun Jakarta Kota", -6.1376, 106.8146],
      ["Stasiun Kampung Bandan", -6.1325, 106.8286],
      ["Stasiun Ancol", -6.1278, 106.8454],
      ["Stasiun Jakarta International Stadium", -6.1228, 106.8614],
      ["Stasiun Tanjung Priok", -6.1105, 106.8815],
    ],
  },
  {
    kode: "MRT Utara–Selatan",
    nama: "MRT Jakarta Lebak Bulus – Bundaran HI",
    moda: MODA.mrt,
    stasiun: [
      ["Stasiun MRT Lebak Bulus", -6.2894, 106.7749],
      ["Stasiun MRT Fatmawati", -6.2925, 106.7926],
      ["Stasiun MRT Cipete Raya", -6.2784, 106.7973],
      ["Stasiun MRT Haji Nawi", -6.2667, 106.7973],
      ["Stasiun MRT Blok A", -6.2557, 106.7971],
      ["Stasiun MRT Blok M BCA", -6.2444, 106.7981],
      ["Stasiun MRT ASEAN", -6.2388, 106.7984],
      ["Stasiun MRT Senayan", -6.2267, 106.8025],
      ["Stasiun MRT Istora Mandiri", -6.2224, 106.8086],
      ["Stasiun MRT Bendungan Hilir", -6.2150, 106.8179],
      ["Stasiun MRT Setiabudi Astra", -6.2089, 106.8217],
      ["Stasiun MRT Dukuh Atas BNI", -6.2008, 106.8228],
      ["Stasiun MRT Bundaran HI", -6.1919, 106.8230],
    ],
  },
  {
    kode: "LRT Jabodebek Cibubur",
    nama: "LRT Jabodebek Harjamukti – Cawang – Dukuh Atas",
    moda: MODA.lrt,
    stasiun: [
      ["Stasiun LRT Harjamukti", -6.3736, 106.8953],
      ["Stasiun LRT Ciracas", -6.3237, 106.8862],
      ["Stasiun LRT Kampung Rambutan", -6.3095, 106.8834],
      ["Stasiun LRT TMII", -6.2927, 106.8825],
      ["Stasiun LRT Cawang", -6.2459, 106.8712],
      ["Stasiun LRT Cikoko", -6.2433, 106.8586],
      ["Stasiun LRT Pancoran", -6.2421, 106.8385],
      ["Stasiun LRT Kuningan", -6.2287, 106.8332],
      ["Stasiun LRT Rasuna Said", -6.2214, 106.8323],
      ["Stasiun LRT Setiabudi", -6.2092, 106.8301],
      ["Stasiun LRT Dukuh Atas", -6.2046, 106.8258],
    ],
  },
  {
    kode: "LRT Jabodebek Bekasi",
    nama: "LRT Jabodebek Jatimulya – Bekasi Barat – Cawang – Dukuh Atas",
    moda: MODA.lrt,
    stasiun: [
      ["Stasiun LRT Jatimulya", -6.2621, 107.0185],
      ["Stasiun LRT Bekasi Barat", -6.2535, 106.9912],
      ["Stasiun LRT Cikunir 2", -6.2547, 106.9630],
      ["Stasiun LRT Cikunir 1", -6.2564, 106.9522],
      ["Stasiun LRT Jatibening Baru", -6.2577, 106.9355],
      ["Stasiun LRT Halim", -6.2462, 106.8856],
      ["Stasiun LRT Cawang", -6.2459, 106.8712],
      ["Stasiun LRT Cikoko", -6.2433, 106.8586],
      ["Stasiun LRT Pancoran", -6.2421, 106.8385],
      ["Stasiun LRT Kuningan", -6.2287, 106.8332],
      ["Stasiun LRT Rasuna Said", -6.2214, 106.8323],
      ["Stasiun LRT Setiabudi", -6.2092, 106.8301],
      ["Stasiun LRT Dukuh Atas", -6.2046, 106.8258],
    ],
  },
  {
    kode: "LRT Jakarta",
    nama: "LRT Jakarta Pegangsaan Dua – Velodrome – Rawamangun",
    moda: MODA.lrt,
    stasiun: [
      ["Stasiun LRT Pegangsaan Dua", -6.1666, 106.9154],
      ["Stasiun LRT Boulevard Utara", -6.1586, 106.9060],
      ["Stasiun LRT Boulevard Selatan", -6.1695, 106.9016],
      ["Stasiun LRT Pulomas", -6.1780, 106.8950],
      ["Stasiun LRT Equestrian", -6.1856, 106.8902],
      ["Stasiun LRT Velodrome", -6.1912, 106.8891],
      ["Stasiun LRT Rawamangun", -6.1931, 106.8825],
    ],
  },
];

function jarakHaversineM(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLng = (lng2 - lng1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function dalamBbox(lat, lng) {
  return lat >= BBOX.minLat && lat <= BBOX.maxLat && lng >= BBOX.minLng && lng <= BBOX.maxLng;
}

function ekstrakBerkasZip(buffer, targetNama) {
  const targetSet = new Set(targetNama);
  const hasil = new Map();
  let eocdOffset = -1;
  const batasCari = Math.max(0, buffer.length - 65558);
  for (let i = buffer.length - 22; i >= batasCari; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) throw new Error("Header ZIP GTFS tidak ditemukan");

  const cdCount = buffer.readUInt16LE(eocdOffset + 10);
  let cdOffset = buffer.readUInt32LE(eocdOffset + 16);

  for (let i = 0; i < cdCount; i++) {
    if (buffer.readUInt32LE(cdOffset) !== 0x02014b50) break;
    const method = buffer.readUInt16LE(cdOffset + 10);
    const compressedSize = buffer.readUInt32LE(cdOffset + 20);
    const fileNameLen = buffer.readUInt16LE(cdOffset + 28);
    const extraLen = buffer.readUInt16LE(cdOffset + 30);
    const commentLen = buffer.readUInt16LE(cdOffset + 32);
    const localHeaderOffset = buffer.readUInt32LE(cdOffset + 42);
    const nama = buffer.toString("utf8", cdOffset + 46, cdOffset + 46 + fileNameLen);
    const namaDasar = nama.split("/").pop() ?? nama;

    if (targetSet.has(namaDasar)) {
      const lhNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
      const lhExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
      const raw = buffer.subarray(dataStart, dataStart + compressedSize);
      const data = method === 0 ? raw : method === 8 ? inflateRawSync(raw) : null;
      if (!data) throw new Error(`Metode kompresi ZIP ${method} tidak didukung untuk ${nama}`);
      hasil.set(namaDasar, data.toString("utf8"));
    }
    cdOffset += 46 + fileNameLen + extraLen + commentLen;
  }
  return hasil;
}

function uraiCsv(teks, onBaris) {
  const bersih = teks.charCodeAt(0) === 0xfeff ? teks.slice(1) : teks;
  let i = 0;
  const n = bersih.length;
  let headers = null;
  let baris = [];
  let kolom = "";
  let dalamKutip = false;

  const selesai = () => {
    baris.push(kolom);
    kolom = "";
    if (!headers) {
      headers = baris.map((h) => h.trim());
    } else if (baris.length > 1 || baris[0] !== "") {
      const obj = {};
      for (let c = 0; c < headers.length; c++) obj[headers[c]] = baris[c] ?? "";
      onBaris(obj);
    }
    baris = [];
  };

  while (i < n) {
    const ch = bersih[i];
    if (dalamKutip) {
      if (ch === '"') {
        if (bersih[i + 1] === '"') {
          kolom += '"';
          i += 2;
          continue;
        }
        dalamKutip = false;
      } else kolom += ch;
      i++;
    } else if (ch === '"') {
      dalamKutip = true;
      i++;
    } else if (ch === ",") {
      baris.push(kolom);
      kolom = "";
      i++;
    } else if (ch === "\r") {
      if (bersih[i + 1] === "\n") i++;
      selesai();
      i++;
    } else if (ch === "\n") {
      selesai();
      i++;
    } else {
      kolom += ch;
      i++;
    }
  }
  if (kolom !== "" || baris.length > 0) selesai();
}

function bersihkanNama(nama) {
  return nama.replace(/\s+/g, " ").trim();
}

function kunciNama(nama) {
  return bersihkanNama(nama)
    .toLowerCase()
    .replace(/^(sbr\.?|seberang|dpn\.?|depan|simpan?g)\s+/i, "")
    .replace(/\b(halte|stasiun|bus stop|pengumpan|pintu)\b/g, "")
    .replace(/\barah\s+(utara|selatan|timur|barat)\b/g, "")
    .replace(/\s+\d+[a-z]?$/i, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function klasifikasiModaGtfs(kode, namaPanjang) {
  const k = kode.toUpperCase();
  const p = namaPanjang.toUpperCase();
  if (k.startsWith("JAK") || p.includes("MIKROTRANS") || p.includes("JAKLINGKO")) return MODA.jak;
  return MODA.tj;
}

// Registri pemberhentian terdeduplikasi: menggabungkan halte seberang-seberangan dengan nama dasar sama (<= 180 m).
const stops = [];
const indeksNama = new Map();

function daftarStop(namaAsli, lat, lng, modaCode) {
  const nama = bersihkanNama(namaAsli);
  const key = `${modaCode}:${kunciNama(nama) || nama.toLowerCase()}`;
  const kandidat = indeksNama.get(key);
  if (kandidat) {
    for (const idx of kandidat) {
      const s = stops[idx];
      if (jarakHaversineM(s[1], s[2], lat, lng) <= 200) {
        return idx;
      }
    }
  }
  const idx = stops.length;
  stops.push([nama, Number(lat.toFixed(4)), Number(lng.toFixed(4)), modaCode]);
  if (kandidat) kandidat.push(idx);
  else indeksNama.set(key, [idx]);
  return idx;
}

function hapusBerulangBerurutan(arr) {
  const out = [];
  for (const x of arr) {
    if (out[out.length - 1] !== x) out.push(x);
  }
  return out;
}

async function main() {
  console.log("Mengunduh GTFS resmi TransJakarta (Jabodetabek)...");
  const res = await fetch(GTFS_URL, { headers: { "User-Agent": "satu-nama/1.3" } });
  if (!res.ok) throw new Error(`Gagal mengunduh GTFS: HTTP ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  const berkas = ekstrakBerkasZip(buffer, ["stops.txt", "routes.txt", "trips.txt", "stop_times.txt"]);

  const rawStops = new Map();
  uraiCsv(berkas.get("stops.txt"), (s) => {
    const lat = Number(s.stop_lat);
    const lng = Number(s.stop_lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !dalamBbox(lat, lng)) return;
    const id = s.stop_id?.trim();
    const nama = bersihkanNama(s.stop_name || "");
    if (!id || !nama || /^pool\b/i.test(nama)) return;
    rawStops.set(id, { nama, lat, lng });
  });

  const rawRoutes = new Map();
  uraiCsv(berkas.get("routes.txt"), (r) => {
    const id = r.route_id?.trim();
    const kode = bersihkanNama(r.route_short_name || "");
    const nama = bersihkanNama(r.route_long_name || kode);
    if (!id || (!kode && !nama)) return;
    // Abaikan rute wisata / tidak berjadwal reguler
    if (/^(BW|M\d|AMARI)/i.test(kode)) return;
    rawRoutes.set(id, { kode: kode || nama, nama, moda: klasifikasiModaGtfs(kode, nama) });
  });

  // Kelompokkan trip per (route_id, direction_id) lalu ambil 1 trip representatif terpanjang per arah.
  const tripMeta = new Map();
  uraiCsv(berkas.get("trips.txt"), (t) => {
    const tripId = t.trip_id?.trim();
    const routeId = t.route_id?.trim();
    if (!tripId || !routeId || !rawRoutes.has(routeId)) return;
    tripMeta.set(tripId, { routeId, dir: (t.direction_id || "0").trim() });
  });

  const stopSeqByTrip = new Map();
  uraiCsv(berkas.get("stop_times.txt"), (st) => {
    const tripId = st.trip_id?.trim();
    if (!tripMeta.has(tripId)) return;
    const stopId = st.stop_id?.trim();
    if (!rawStops.has(stopId)) return;
    const seq = Number(st.stop_sequence) || 0;
    let list = stopSeqByTrip.get(tripId);
    if (!list) {
      list = [];
      stopSeqByTrip.set(tripId, list);
    }
    list.push([seq, stopId]);
  });

  const bestTripByRouteDir = new Map();
  for (const [tripId, list] of stopSeqByTrip.entries()) {
    const meta = tripMeta.get(tripId);
    const key = `${meta.routeId}:${meta.dir}`;
    const prev = bestTripByRouteDir.get(key);
    if (!prev || list.length > prev.length) {
      bestTripByRouteDir.set(key, list);
    }
  }

  // Susun daftar rute akhir (urutkan berdasarkan kode)
  const routes = [];
  const dilihatRute = new Map(); // routeId -> array of stopIndex arrays

  for (const [key, seqList] of bestTripByRouteDir.entries()) {
    const routeId = key.split(":")[0];
    const info = rawRoutes.get(routeId);
    seqList.sort((a, b) => a[0] - b[0]);
    const idxList = hapusBerulangBerurutan(
      seqList.map(([, stopId]) => {
        const s = rawStops.get(stopId);
        return daftarStop(s.nama, s.lat, s.lng, info.moda);
      }),
    );
    if (idxList.length < 2) continue;

    // Jika arah balik hampir identik dengan arah berangkat (>65% stop sama), cukup simpan 1 urutan (router menelusuri dua arah).
    const sudah = dilihatRute.get(routeId) ?? [];
    const setBaru = new Set(idxList);
    const mirip = sudah.some((lama) => {
      let irisan = 0;
      for (const id of lama) if (setBaru.has(id)) irisan++;
      return irisan / Math.max(lama.length, idxList.length) >= 0.65;
    });
    if (mirip) continue;

    sudah.push(idxList);
    dilihatRute.set(routeId, sudah);
    routes.push([info.kode, info.nama, info.moda, idxList]);
  }

  // Tambahkan seluruh jalur rel Jabodetabek (KRL, MRT, LRT)
  for (const rel of JALUR_REL) {
    const idxList = hapusBerulangBerurutan(rel.stasiun.map(([nama, lat, lng]) => daftarStop(nama, lat, lng, rel.moda)));
    routes.push([rel.kode, rel.nama, rel.moda, idxList]);
  }

  // Hitung ringkasan per moda untuk log verifikasi
  const hitungModa = [0, 0, 0, 0, 0];
  for (const r of routes) hitungModa[r[2]]++;

  const keluaran = {
    sumber: "GTFS Resmi TransJakarta (CC BY 4.0) & Jaringan Rel Jabodetabek",
    dibuat: new Date().toISOString().slice(0, 10),
    stops,
    routes,
  };

  await mkdir(dirname(KELUARAN.pathname.replace(/^\/([A-Za-z]:)/, "$1")), { recursive: true });
  const jsonText = JSON.stringify(keluaran);
  await writeFile(KELUARAN, jsonText);
  console.log(
    `Graf transit selesai: ${stops.length} pemberhentian, ${routes.length} jalur (TJ: ${hitungModa[0]}, JakLingko: ${hitungModa[1]}, KRL: ${hitungModa[2]}, MRT: ${hitungModa[3]}, LRT: ${hitungModa[4]}), ukuran ${(jsonText.length / 1024).toFixed(1)} KB.`,
  );
}

main().catch((err) => {
  console.error("Gagal membangun graf transit:", err);
  process.exit(1);
});
