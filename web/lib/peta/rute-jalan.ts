/*
 * Rute jalan raya nyata (Motor & Mobil) dari lokasi perangkat warga ke kantor tujuan via OSRM publik.
 * Hanya dipanggil secara eksplisit saat warga mengaktifkan fitur lokasi di peta; tidak pernah mengirim nama/NIK.
 * Bila jaringan dibatasi atau luring, otomatis jatuh kembali ke estimasi jarak lokal tanpa mematahkan antarmuka.
 */
import { dekodePolyline, jarakHaversineM, type Titik } from "./rute";
import type { OpsiPerjalanan } from "./rute-transit";

interface OsrmRoute {
  distance: number;
  duration: number;
  geometry: string;
}

interface OsrmResponse {
  code?: string;
  routes?: OsrmRoute[];
}

const bulatkan5 = (menit: number) => Math.max(5, Math.round(menit / 5) * 5);

function estimasiFallback(id: "motor" | "mobil", asal: Titik, tujuan: Titik, namaTujuan: string): OpsiPerjalanan {
  const lurusM = jarakHaversineM(asal, tujuan);
  const jarakJalanM = Math.round(lurusM * 1.32);
  const km = jarakJalanM / 1000;
  const antarPulau = lurusM > 600_000;
  // Kecepatan rata-rata: dalam kota macet vs antarkota (jarak > 80 km).
  const kecMotor = km > 80 ? 52 : 24;
  const kecMobil = km > 80 ? 65 : 20;
  const minMnt = bulatkan5((km / (id === "motor" ? kecMotor * 1.15 : kecMobil * 1.15)) * 60);
  const maksMnt = Math.max(minMnt + 5, bulatkan5((km / (id === "motor" ? kecMotor * 0.85 : kecMobil * 0.85)) * 60));
  const judul = id === "motor" ? "Motor" : "Mobil";

  return {
    id,
    judul,
    subJudul: antarPulau
      ? `±${Math.round(km).toLocaleString("id-ID")} km (jarak jauh)`
      : `±${km.toLocaleString("id-ID", { maximumFractionDigits: 1 })} km (perkiraan)`,
    ringkas: antarPulau
      ? `Lokasimu sangat jauh (±${Math.round(lurusM / 1000).toLocaleString("id-ID")} km) dari ${namaTujuan}. Gunakan Google Maps untuk opsi kereta antarkota, kapal, atau pesawat.`
      : `Estimasi perjalanan menuju ${namaTujuan} (router jalan sedang tidak terjangkau).`,
    menitMin: minMnt,
    menitMaks: maksMnt,
    jarakTotalM: jarakJalanM,
    tarifLabel: antarPulau ? "Jarak jauh" : id === "motor" ? "Non-tol" : "Jalan raya",
    jumlahTransit: 0,
    segmen: [
      {
        jenis: "jalan",
        kode: judul,
        label: antarPulau ? "Garis jarak menuju Jakarta" : `Perkiraan jalur ${judul.toLowerCase()}`,
        dariNama: "Lokasiku",
        keNama: namaTujuan,
        jarakM: jarakJalanM,
        menit: Math.round((minMnt + maksMnt) / 2),
        titik: [asal, tujuan],
      },
    ],
    hubs: [],
    sumber: "estimasi",
  };
}

function susunDariOsrm(
  id: "motor" | "mobil",
  rute: OsrmRoute,
  namaTujuan: string,
  labelSub: string,
): OpsiPerjalanan {
  const titik = dekodePolyline(rute.geometry);
  const jarakM = Math.round(rute.distance);
  // Faktor lalu lintas Jakarta atas durasi jalan lengang OSRM: motor ×1,6–×2,3; mobil ×2,0–×3,0.
  const minS = rute.duration * (id === "motor" ? 1.6 : 2.0);
  const maksS = rute.duration * (id === "motor" ? 2.3 : 3.0);
  const menitMin = bulatkan5(minS / 60);
  const menitMaks = Math.max(menitMin + 5, bulatkan5(maksS / 60));
  const judul = id === "motor" ? "Motor" : "Mobil";
  const kmTeks = `${(jarakM / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} km`;

  return {
    id,
    judul,
    subJudul: `${kmTeks} · ${labelSub}`,
    ringkas: `Jalur jalan raya (${kmTeks}) menuju ${namaTujuan}, waktu tempuh sudah memperhitungkan lalu lintas Jakarta.`,
    menitMin,
    menitMaks,
    jarakTotalM: jarakM,
    tarifLabel: labelSub,
    jumlahTransit: 0,
    segmen: [
      {
        jenis: id === "motor" ? "jak" : "tj",
        kode: judul,
        label: `Jalur jalan raya (${labelSub})`,
        dariNama: "Lokasiku",
        keNama: namaTujuan,
        jarakM,
        menit: Math.round((menitMin + menitMaks) / 2),
        titik,
      },
    ],
    hubs: [],
    sumber: "osrm",
  };
}

/**
 * Ambil rute jalan raya nyata untuk Motor & Mobil via OSRM publik (tanpa identitas pengguna).
 * Bila OSRM mengembalikan 2 alternatif, Mobil memakai rute tercepat dan Motor memakai rute lebih pendek/alternatif.
 */
export async function ambilRuteJalan(
  asal: Titik,
  tujuan: Titik,
  namaTujuan: string,
  signal?: AbortSignal,
): Promise<[OpsiPerjalanan, OpsiPerjalanan]> {
  const fallback: [OpsiPerjalanan, OpsiPerjalanan] = [
    estimasiFallback("motor", asal, tujuan, namaTujuan),
    estimasiFallback("mobil", asal, tujuan, namaTujuan),
  ];

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${asal[1]},${asal[0]};${tujuan[1]},${tujuan[0]}?overview=simplified&geometries=polyline&alternatives=true`;
    const timeout = AbortSignal.timeout(5000);
    const gabunganSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const res = await fetch(url, { credentials: "omit", signal: gabunganSignal });
    if (!res.ok) return fallback;

    const json = (await res.json()) as OsrmResponse;
    const daftar = (json.routes ?? []).filter((r) => r.geometry && Number.isFinite(r.distance) && Number.isFinite(r.duration));
    if (!daftar.length) return fallback;

    const tercepat = [...daftar].sort((a, b) => a.duration - b.duration)[0]!;
    const alternatifMotor =
      daftar.length > 1
        ? [...daftar].sort((a, b) => a.distance - b.distance)[0]!
        : tercepat;

    return [
      susunDariOsrm("motor", alternatifMotor, namaTujuan, daftar.length > 1 ? "Jalur pendek" : "Jalan raya"),
      susunDariOsrm("mobil", tercepat, namaTujuan, "Jalur utama"),
    ];
  } catch {
    return fallback;
  }
}
