/*
 * Mesin pencarian rute transportasi umum Jabodetabek 100% di browser (Zero-PII):
 * Mencari rute terbaik dari koordinat asal akurat ke kantor tujuan menggunakan graf statis
 * TransJakarta, Transjabodetabek, JakLingko (GTFS resmi CC BY 4.0), KRL, MRT, dan LRT.
 *
 * Modul murni tanpa React atau DOM browser; diuji dengan Vitest.
 */
import { jarakHaversineM, type Titik } from "./rute";

export type JenisModaSegmen = "jalan" | "tj" | "jak" | "krl" | "mrt" | "lrt";
export type ModaTransit = Exclude<JenisModaSegmen, "jalan">;
export type IdOpsiRute = "tj" | "rel" | "motor" | "mobil";

/** Bentuk berkas statis public/data/graf-transit.json */
export interface GrafTransit {
  sumber: string;
  dibuat: string;
  /** [nama, lat, lng, kodeModa: 0=tj, 1=jak, 2=krl, 3=mrt, 4=lrt] */
  stops: [string, number, number, number][];
  /** [kode, namaPanjang, kodeModa, urutanIndeksStop[]] */
  routes: [string, string, number, number[]][];
}

export interface SegmenRute {
  jenis: JenisModaSegmen;
  kode: string;
  label: string;
  dariNama: string;
  keNama: string;
  jarakM: number;
  menit: number;
  titik: Titik[];
}

export interface TitikHubRute {
  nama: string;
  peran: "naik" | "transit" | "turun";
  moda: ModaTransit;
  lokasi: Titik;
}

export interface OpsiPerjalanan {
  id: IdOpsiRute;
  judul: string;
  subJudul: string;
  ringkas: string;
  menitMin: number;
  menitMaks: number;
  jarakTotalM: number;
  tarifLabel: string;
  jumlahTransit: number;
  segmen: SegmenRute[];
  hubs: TitikHubRute[];
  sumber: "graf-lokal" | "osrm" | "estimasi";
}

const MODA_DARI_KODE: readonly ModaTransit[] = ["tj", "jak", "krl", "mrt", "lrt"];
const NAMA_MODA: Record<ModaTransit, string> = {
  tj: "TransJakarta",
  jak: "JakLingko",
  krl: "KRL",
  mrt: "MRT Jakarta",
  lrt: "LRT",
};

// Kecepatan rata-rata realistis Jabodetabek (meter per menit)
const KECEPATAN_MPM: Record<ModaTransit, number> = {
  tj: 350,   // ~21 km/jam (termasuk berhenti halte)
  jak: 280,  // ~17 km/jam (jalan lingkungan)
  krl: 580,  // ~35 km/jam
  mrt: 700,  // ~42 km/jam
  lrt: 630,  // ~38 km/jam
};

const UKURAN_SEL_DEG = 0.0045; // ~500 m
const JARAK_TRANSIT_MAKS_M = 380;

interface IndeksGraf {
  graf: GrafTransit;
  sel: Map<string, number[]>;
  ruteDiStop: Array<Array<{ r: number; pos: number }>>;
  jarakKumulatifRute: number[][];
  tetanggaCache: Map<number, Array<{ stop: number; jarakM: number }>>;
}

const cacheIndeks = new WeakMap<GrafTransit, IndeksGraf>();

function kunciSel(lat: number, lng: number): string {
  return `${Math.floor(lat / UKURAN_SEL_DEG)},${Math.floor(lng / UKURAN_SEL_DEG)}`;
}

function bangunIndeks(graf: GrafTransit): IndeksGraf {
  const ada = cacheIndeks.get(graf);
  if (ada) return ada;

  const sel = new Map<string, number[]>();
  const ruteDiStop: Array<Array<{ r: number; pos: number }>> = Array.from({ length: graf.stops.length }, () => []);

  for (let i = 0; i < graf.stops.length; i++) {
    const [, lat, lng] = graf.stops[i]!;
    const k = kunciSel(lat, lng);
    const arr = sel.get(k);
    if (arr) arr.push(i);
    else sel.set(k, [i]);
  }

  const jarakKumulatifRute: number[][] = [];
  for (let r = 0; r < graf.routes.length; r++) {
    const seq = graf.routes[r]![3];
    const kum = [0];
    for (let p = 0; p < seq.length; p++) {
      const stopIdx = seq[p]!;
      ruteDiStop[stopIdx]?.push({ r, pos: p });
      if (p > 0) {
        const a = graf.stops[seq[p - 1]!]!;
        const b = graf.stops[stopIdx]!;
        kum.push(kum[p - 1]! + jarakHaversineM([a[1], a[2]], [b[1], b[2]]));
      }
    }
    jarakKumulatifRute.push(kum);
  }

  const indeks: IndeksGraf = { graf, sel, ruteDiStop, jarakKumulatifRute, tetanggaCache: new Map() };
  cacheIndeks.set(graf, indeks);
  return indeks;
}

function cariStopTerdekat(
  indeks: IndeksGraf,
  titik: Titik,
  radiusM: number,
  modaDiizinkan: ReadonlySet<number>,
  maksJumlah: number,
): Array<{ stop: number; jarakM: number }> {
  const [lat, lng] = titik;
  const rentangSel = Math.ceil(radiusM / 480);
  const cLat = Math.floor(lat / UKURAN_SEL_DEG);
  const cLng = Math.floor(lng / UKURAN_SEL_DEG);
  const hasil: Array<{ stop: number; jarakM: number }> = [];

  for (let dLat = -rentangSel; dLat <= rentangSel; dLat++) {
    for (let dLng = -rentangSel; dLng <= rentangSel; dLng++) {
      const arr = indeks.sel.get(`${cLat + dLat},${cLng + dLng}`);
      if (!arr) continue;
      for (const idx of arr) {
        const s = indeks.graf.stops[idx]!;
        if (!modaDiizinkan.has(s[3])) continue;
        const j = jarakHaversineM(titik, [s[1], s[2]]);
        if (j <= radiusM) hasil.push({ stop: idx, jarakM: j });
      }
    }
  }

  hasil.sort((a, b) => a.jarakM - b.jarakM);
  return hasil.slice(0, maksJumlah);
}

function ambilTetanggaTransit(indeks: IndeksGraf, stopIdx: number): Array<{ stop: number; jarakM: number }> {
  const ada = indeks.tetanggaCache.get(stopIdx);
  if (ada) return ada;
  const s = indeks.graf.stops[stopIdx]!;
  const semuaModa = new Set([0, 1, 2, 3, 4]);
  const dekat = cariStopTerdekat(indeks, [s[1], s[2]], JARAK_TRANSIT_MAKS_M, semuaModa, 14).filter((x) => x.stop !== stopIdx);
  indeks.tetanggaCache.set(stopIdx, dekat);
  return dekat;
}

/** Estimasi waktu tempuh akses awal/akhir (jalan kaki bila <= 1,2 km; pengumpan/ojek bila lebih jauh). */
function menitAkses(jarakM: number): number {
  if (jarakM <= 1200) return Math.max(1, Math.round(jarakM / 75)); // ~4.5 km/jam jalan kaki
  return Math.round(16 + (jarakM - 1200) / 250); // pengumpan/ojek ~15 km/jam untuk jarak > 1,2 km
}

interface LabelPerjalanan {
  biaya: number;
  adaRel: boolean;
  stopAsal: number;
  jarakAksesM: number;
  tahap: Array<{ r: number; posMasuk: number; posKeluar: number; stopMasuk: number; stopKeluar: number }>;
}

/**
 * Pencarian gaya RAPTOR (maks 3 tahap / 2× transit) yang cepat (< 15 ms) dan deterministik.
 * Mendukung penelusuran dua arah di setiap koridor serta transit jalan kaki antarhalte/stasiun (<= 380 m).
 */
function cariPerjalananTerbaik(
  indeks: IndeksGraf,
  asal: Titik,
  tujuan: Titik,
  opsi: {
    modaDiizinkan: ReadonlySet<number>;
    wajibRel: boolean;
    maksTahap: number;
    radiusAsalM: number;
    radiusTujuanM: number;
  },
): { label: LabelPerjalanan; jarakKeluarM: number; stopTujuan: number } | null {
  const { graf, jarakKumulatifRute } = indeks;
  const kandidatAsal = cariStopTerdekat(indeks, asal, opsi.radiusAsalM, opsi.modaDiizinkan, 32);
  const kandidatTujuan = cariStopTerdekat(indeks, tujuan, opsi.radiusTujuanM, opsi.modaDiizinkan, 28);
  if (!kandidatAsal.length || !kandidatTujuan.length) return null;

  const tujuanMap = new Map<number, number>(kandidatTujuan.map((x) => [x.stop, x.jarakM]));

  // State per stop per jumlah tahap: biaya terbaik untuk dua status (tanpa rel & sudah pakai rel).
  const terbaikTanpaRel = new Map<number, LabelPerjalanan>();
  const terbaikDenganRel = new Map<number, LabelPerjalanan>();
  const petaUntuk = (adaRel: boolean) => (adaRel ? terbaikDenganRel : terbaikTanpaRel);

  // Inisialisasi ronde 0: akses dari lokasi asal ke pemberhentian sekitar.
  let ditandai = new Set<number>();
  for (const { stop, jarakM } of kandidatAsal) {
    const biaya = menitAkses(jarakM);
    const label: LabelPerjalanan = { biaya, adaRel: false, stopAsal: stop, jarakAksesM: jarakM, tahap: [] };
    terbaikTanpaRel.set(stop, label);
    ditandai.add(stop);
  }

  let pemenang: { label: LabelPerjalanan; jarakKeluarM: number; stopTujuan: number; skor: number } | null = null;

  const cekSelesai = (stop: number, label: LabelPerjalanan) => {
    const jarakKeluarM = tujuanMap.get(stop);
    if (jarakKeluarM === undefined || label.tahap.length === 0) return;
    if (opsi.wajibRel && !label.adaRel) return;
    const skor = label.biaya + menitAkses(jarakKeluarM);
    if (!pemenang || skor < pemenang.skor) {
      pemenang = { label, jarakKeluarM, stopTujuan: stop, skor };
    }
  };

  for (let ronde = 1; ronde <= opsi.maksTahap; ronde++) {
    // Kumpulkan semua rute yang melewati stop yang ditandai pada ronde sebelumnya.
    const ruteKandidat = new Set<number>();
    for (const stop of ditandai) {
      for (const { r } of indeks.ruteDiStop[stop]!) {
        if (opsi.modaDiizinkan.has(graf.routes[r]![2])) {
          ruteKandidat.add(r);
        }
      }
    }

    const ditandaiBaru = new Set<number>();

    // Snapshot sumber ronde sebelumnya agar tidak menggandakan tahap dalam ronde yang sama.
    const sumberTanpa = new Map(terbaikTanpaRel);
    const sumberRel = new Map(terbaikDenganRel);

    for (const r of ruteKandidat) {
      const [, , modaKode, seq] = graf.routes[r]!;
      const moda = MODA_DARI_KODE[modaKode]!;
      const kecepatan = KECEPATAN_MPM[moda];
      const adalahRel = modaKode >= 2;
      const kum = jarakKumulatifRute[r]!;
      const penaltiNaik = ronde === 1 ? 6 : 8; // tunggu + transit

      // Telusuri dua arah (maju & mundur) di sepanjang urutan pemberhentian koridor.
      for (const arah of [1, -1] as const) {
        for (const sumberAdalahRel of [false, true] as const) {
          const petaSumber = sumberAdalahRel ? sumberRel : sumberTanpa;
          let naikPos = -1;
          let naikLabel: LabelPerjalanan | null = null;

          const start = arah === 1 ? 0 : seq.length - 1;
          const end = arah === 1 ? seq.length : -1;

          for (let p = start; p !== end; p += arah) {
            const stopIdx = seq[p]!;
            const dariSumber = petaSumber.get(stopIdx);

            // Jika sedang di atas kendaraan, evaluasi turun di stop ini.
            if (naikLabel && naikPos !== -1) {
              const jarakSegmenM = Math.abs(kum[p]! - kum[naikPos]!);
              const menitJalan = Math.max(2, jarakSegmenM / kecepatan);
              const biayaBaru = naikLabel.biaya + penaltiNaik + menitJalan;
              const statusRelBaru = sumberAdalahRel || adalahRel;
              const targetMap = petaUntuk(statusRelBaru);
              const lama = targetMap.get(stopIdx);

              // Hindari naik rute yang sama persis dua kali.
              const ruteSama = naikLabel.tahap.some((t) => t.r === r);
              if (!ruteSama && (!lama || biayaBaru + 0.5 < lama.biaya)) {
                const kandidat: LabelPerjalanan = {
                  biaya: biayaBaru,
                  adaRel: statusRelBaru,
                  stopAsal: naikLabel.stopAsal,
                  jarakAksesM: naikLabel.jarakAksesM,
                  tahap: [
                    ...naikLabel.tahap,
                    { r, posMasuk: naikPos, posKeluar: p, stopMasuk: seq[naikPos]!, stopKeluar: stopIdx },
                  ],
                };
                targetMap.set(stopIdx, kandidat);
                ditandaiBaru.add(stopIdx);
                cekSelesai(stopIdx, kandidat);
              }
            }

            // Cek apakah lebih murah naik di stop ini dibanding label yang sedang dibawa.
            if (dariSumber && dariSumber.tahap.length === ronde - 1) {
              if (!naikLabel) {
                naikPos = p;
                naikLabel = dariSumber;
              } else {
                const jarakBawa = Math.abs(kum[p]! - kum[naikPos]!);
                const biayaSaatIni = naikLabel.biaya + jarakBawa / kecepatan;
                if (dariSumber.biaya < biayaSaatIni) {
                  naikPos = p;
                  naikLabel = dariSumber;
                }
              }
            }
          }
        }
      }
    }

    // Relaksasi transit jalan kaki antarhalte/stasiun terdekat (<= 380 m) untuk ronde berikutnya.
    if (ronde < opsi.maksTahap) {
      const tambahanJalan = new Set<number>();
      for (const stop of ditandaiBaru) {
        const tetangga = ambilTetanggaTransit(indeks, stop);
        for (const statusRel of [false, true] as const) {
          const peta = petaUntuk(statusRel);
          const asalLabel = peta.get(stop);
          if (!asalLabel || asalLabel.tahap.length !== ronde) continue;
          for (const { stop: nb, jarakM } of tetangga) {
            if (!opsi.modaDiizinkan.has(graf.stops[nb]![3])) continue;
            const biayaJalan = asalLabel.biaya + Math.max(1.5, jarakM / 70);
            const lama = peta.get(nb);
            if (!lama || biayaJalan + 0.5 < lama.biaya) {
              peta.set(nb, { ...asalLabel, biaya: biayaJalan });
              tambahanJalan.add(nb);
            }
          }
        }
      }
      for (const x of tambahanJalan) ditandaiBaru.add(x);
    }

    ditandai = ditandaiBaru;
    if (ditandai.size === 0) break;
  }

  return pemenang;
}

function bangunTarif(segmen: readonly SegmenRute[]): string {
  const moda = new Set(segmen.map((s) => s.jenis).filter((j) => j !== "jalan"));
  const adaTj = moda.has("tj");
  const adaJak = moda.has("jak");
  const adaKrl = moda.has("krl");
  const adaMrt = moda.has("mrt");
  const adaLrt = moda.has("lrt");

  if (!adaTj && !adaKrl && !adaMrt && !adaLrt && adaJak) return "Rp 0 (JakLingko)";
  if ((adaTj || adaJak) && !adaKrl && !adaMrt && !adaLrt) return "Rp 3.500 (TJ/JakLingko)";
  if (adaKrl && !adaMrt && !adaLrt) {
    return adaTj ? "±Rp 6.500–8.500 (KRL+TJ)" : "±Rp 3.000–5.000 (KRL)";
  }
  if (adaMrt || adaLrt) {
    return "±Rp 5.000–14.000";
  }
  return "Tarif standar angkutan umum";
}

function bulatkan5(menit: number): number {
  return Math.max(5, Math.round(menit / 5) * 5);
}

function formatHasilTransit(
  id: "tj" | "rel",
  indeks: IndeksGraf,
  asal: Titik,
  tujuan: Titik,
  namaTujuan: string,
  hasil: { label: LabelPerjalanan; jarakKeluarM: number; stopTujuan: number },
): OpsiPerjalanan {
  const { graf, jarakKumulatifRute } = indeks;
  const segmen: SegmenRute[] = [];
  const hubs: TitikHubRute[] = [];

  const pertama = hasil.label.tahap[0]!;
  const stopMasukPertama = graf.stops[pertama.stopMasuk]!;
  const jarakAwalM = jarakHaversineM(asal, [stopMasukPertama[1], stopMasukPertama[2]]);
  if (jarakAwalM >= 40) {
    segmen.push({
      jenis: "jalan",
      kode: jarakAwalM > 1200 ? "Ke Halte/St." : "Jalan",
      label: jarakAwalM > 1200 ? "Menuju pemberhentian awal (ojek/jalan)" : "Jalan kaki",
      dariNama: "Lokasiku",
      keNama: stopMasukPertama[0],
      jarakM: jarakAwalM,
      menit: menitAkses(jarakAwalM),
      titik: [asal, [stopMasukPertama[1], stopMasukPertama[2]]],
    });
  }

  for (let i = 0; i < hasil.label.tahap.length; i++) {
    const t = hasil.label.tahap[i]!;
    const [kode, namaPanjang, modaKode, seq] = graf.routes[t.r]!;
    const moda = MODA_DARI_KODE[modaKode]!;
    const stopMasuk = graf.stops[t.stopMasuk]!;
    const stopKeluar = graf.stops[t.stopKeluar]!;

    // Jika transit antar-stop berbeda, tambahkan segmen jalan kaki penghubung
    if (i > 0) {
      const prevKeluar = graf.stops[hasil.label.tahap[i - 1]!.stopKeluar]!;
      const jarakPindah = jarakHaversineM([prevKeluar[1], prevKeluar[2]], [stopMasuk[1], stopMasuk[2]]);
      if (jarakPindah >= 35) {
        segmen.push({
          jenis: "jalan",
          kode: "Transit",
          label: "Pindah halte/stasiun",
          dariNama: prevKeluar[0],
          keNama: stopMasuk[0],
          jarakM: jarakPindah,
          menit: Math.max(1, Math.round(jarakPindah / 70)),
          titik: [
            [prevKeluar[1], prevKeluar[2]],
            [stopMasuk[1], stopMasuk[2]],
          ],
        });
      }
    }

    // Potong urutan titik halte sepanjang rute
    const titikSegmen: Titik[] = [];
    const langkah = t.posMasuk <= t.posKeluar ? 1 : -1;
    for (let p = t.posMasuk; p !== t.posKeluar + langkah; p += langkah) {
      const st = graf.stops[seq[p]!]!;
      titikSegmen.push([st[1], st[2]]);
    }

    const kum = jarakKumulatifRute[t.r]!;
    const jarakM = Math.max(200, Math.abs(kum[t.posKeluar]! - kum[t.posMasuk]!));
    const menit = Math.max(3, Math.round(jarakM / KECEPATAN_MPM[moda]));

    segmen.push({
      jenis: moda,
      kode: moda === "tj" && !kode.toUpperCase().startsWith("TJ") ? `TJ ${kode}` : kode,
      label: `${NAMA_MODA[moda]} ${kode}${namaPanjang && namaPanjang !== kode ? ` (${namaPanjang})` : ""}`,
      dariNama: stopMasuk[0],
      keNama: stopKeluar[0],
      jarakM,
      menit,
      titik: titikSegmen,
    });

    hubs.push({
      nama: stopMasuk[0],
      peran: i === 0 ? "naik" : "transit",
      moda,
      lokasi: [stopMasuk[1], stopMasuk[2]],
    });
    if (i === hasil.label.tahap.length - 1) {
      hubs.push({
        nama: stopKeluar[0],
        peran: "turun",
        moda,
        lokasi: [stopKeluar[1], stopKeluar[2]],
      });
    }
  }

  const terakhir = hasil.label.tahap[hasil.label.tahap.length - 1]!;
  const stopAkhir = graf.stops[terakhir.stopKeluar]!;
  const jarakAkhirM = jarakHaversineM([stopAkhir[1], stopAkhir[2]], tujuan);
  if (jarakAkhirM >= 40) {
    segmen.push({
      jenis: "jalan",
      kode: jarakAkhirM > 1200 ? "Ke Kantor" : "Jalan",
      label: jarakAkhirM > 1200 ? "Menuju kantor tujuan" : "Jalan kaki",
      dariNama: stopAkhir[0],
      keNama: namaTujuan,
      jarakM: jarakAkhirM,
      menit: menitAkses(jarakAkhirM),
      titik: [[stopAkhir[1], stopAkhir[2]], tujuan],
    });
  }

  const jarakTotalM = segmen.reduce((s, x) => s + x.jarakM, 0);
  const menitDasar = Math.round(hasil.label.biaya + menitAkses(jarakAkhirM));
  const menitMin = bulatkan5(menitDasar * (id === "rel" ? 0.92 : 0.9));
  const menitMaks = Math.max(menitMin + 5, bulatkan5(menitDasar * (id === "rel" ? 1.15 : 1.25)));

  const kodeTransit = segmen.filter((s) => s.jenis !== "jalan").map((s) => s.kode);
  const jumlahTransit = Math.max(0, kodeTransit.length - 1);
  const subJudul = kodeTransit.join(" → ");
  const judul = id === "tj" ? "TJ + JakLingko" : "KRL / MRT / LRT";
  const ringkas =
    jumlahTransit === 0
      ? `Langsung naik ${kodeTransit[0]} dari ${stopMasukPertama[0]} ke ${stopAkhir[0]}.`
      : `Naik ${kodeTransit[0]} dari ${stopMasukPertama[0]}, transit ${jumlahTransit}× (${subJudul}), turun di ${stopAkhir[0]}.`;

  return {
    id,
    judul,
    subJudul,
    ringkas,
    menitMin,
    menitMaks,
    jarakTotalM,
    tarifLabel: bangunTarif(segmen),
    jumlahTransit,
    segmen,
    hubs,
    sumber: "graf-lokal",
  };
}

/**
 * Cari opsi rute angkutan umum dari koordinat akurat warga ke kantor tujuan menggunakan graf lokal Jabodetabek.
 * Mengembalikan hingga 2 opsi berbeda: (1) TransJakarta + JakLingko, dan (2) KRL / MRT / LRT + pengumpan.
 */
export function cariOpsiTransit(
  graf: GrafTransit,
  asal: Titik,
  tujuan: Titik,
  namaTujuan: string,
): OpsiPerjalanan[] {
  const indeks = bangunIndeks(graf);
  const hasil: OpsiPerjalanan[] = [];

  // 1) Opsi TransJakarta & JakLingko
  const modaBus = new Set([0, 1]);
  const bus =
    cariPerjalananTerbaik(indeks, asal, tujuan, {
      modaDiizinkan: modaBus,
      wajibRel: false,
      maksTahap: 3,
      radiusAsalM: 1800,
      radiusTujuanM: 1600,
    }) ??
    cariPerjalananTerbaik(indeks, asal, tujuan, {
      modaDiizinkan: modaBus,
      wajibRel: false,
      maksTahap: 3,
      radiusAsalM: 6000,
      radiusTujuanM: 2500,
    });
  if (bus) {
    hasil.push(formatHasilTransit("tj", indeks, asal, tujuan, namaTujuan, bus));
  }

  // 2) Opsi KRL / MRT / LRT (+ pengumpan TJ/JakLingko bila perlu)
  const semuaModa = new Set([0, 1, 2, 3, 4]);
  const rel = cariPerjalananTerbaik(indeks, asal, tujuan, {
    modaDiizinkan: semuaModa,
    wajibRel: true,
    maksTahap: 3,
    radiusAsalM: 6000,
    radiusTujuanM: 2800,
  });
  if (rel) {
    hasil.push(formatHasilTransit("rel", indeks, asal, tujuan, namaTujuan, rel));
  }

  return hasil;
}
