import { getWaktuWib } from "./libur.js";

export interface BmkgRawEntry {
  datetime?: string;
  local_datetime?: string;
  t?: number;
  hu?: number;
  tp?: number;
  ws?: number;
  weather?: number;
  weather_desc?: string;
  image?: string;
}

export interface BmkgRawResponse {
  lokasi?: {
    adm4?: string;
    desa?: string;
    kecamatan?: string;
    kotkab?: string;
  };
  data?: Array<{
    cuaca?: BmkgRawEntry[][];
  }>;
}

export type CuacaFetcher = (kodeAdm4: string) => Promise<BmkgRawResponse>;

export interface LokasiCuaca {
  kelurahan: string;
  kecamatan: string;
  kota: string;
}

export interface SlotCuaca {
  waktuLokal: string;
  suhuC: number;
  kelembapanPersen: number;
  kodeCuaca: number;
  kondisi: string;
  curahHujanMm: number;
  kecepatanAnginKmh: number;
  ikonUrl: string | null;
}

export interface PeringatanBerkas {
  bawaMapAntiAir: boolean;
  tingkat: "aman" | "waspada" | "tinggi";
  pesan: string;
}

export interface CuacaKantor {
  tersedia: boolean;
  kantorId: string | null;
  kota: string;
  kodeAdm4: string;
  lokasi: LokasiCuaca | null;
  saatIni: SlotCuaca | null;
  prakiraanHariIni: SlotCuaca[];
  peringatanBerkas: PeringatanBerkas | null;
  sumber: string;
  sumberUrl: string;
  diperbaruiPada: string;
}

const BMKG_BASE_URL = "https://api.bmkg.go.id/publik/prakiraan-cuaca";
const SUMBER_BMKG = "BMKG (Badan Meteorologi, Klimatologi, dan Geofisika)";
const SUMBER_BMKG_URL = "https://data.bmkg.go.id/";

export function createLiveBmkgFetcher(): CuacaFetcher {
  return async (kodeAdm4: string) => {
    const url = `${BMKG_BASE_URL}?adm4=${encodeURIComponent(kodeAdm4)}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "satu-nama-api/1.2" },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      throw new Error(`BMKG HTTP ${res.status}`);
    }
    return (await res.json()) as BmkgRawResponse;
  };
}

function parseSlot(entry: BmkgRawEntry): SlotCuaca | null {
  const waktuLokal = entry.local_datetime?.trim();
  if (!waktuLokal) return null;
  const suhuC = typeof entry.t === "number" && Number.isFinite(entry.t) ? entry.t : 0;
  const kelembapanPersen =
    typeof entry.hu === "number" && Number.isFinite(entry.hu)
      ? Math.max(0, Math.min(100, Math.round(entry.hu)))
      : 0;
  const kodeCuaca = typeof entry.weather === "number" && Number.isFinite(entry.weather) ? Math.round(entry.weather) : 0;
  const kondisi = entry.weather_desc?.trim() || "Tidak diketahui";
  const curahHujanMm = typeof entry.tp === "number" && Number.isFinite(entry.tp) ? Math.max(0, entry.tp) : 0;
  const kecepatanAnginKmh = typeof entry.ws === "number" && Number.isFinite(entry.ws) ? Math.max(0, entry.ws) : 0;
  const ikonUrl = entry.image?.trim() ? encodeURI(entry.image.trim()) : null;
  return {
    waktuLokal,
    suhuC,
    kelembapanPersen,
    kodeCuaca,
    kondisi,
    curahHujanMm,
    kecepatanAnginKmh,
    ikonUrl,
  };
}

function parseWaktuLokalWibMs(waktuLokal: string): number {
  const iso = waktuLokal.replace(" ", "T") + "+07:00";
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function klasifikasiHujan(slot: SlotCuaca): "tinggi" | "waspada" | "aman" {
  const desc = slot.kondisi.toLowerCase();
  if (
    slot.kodeCuaca >= 95 ||
    slot.kodeCuaca === 63 ||
    desc.includes("petir") ||
    desc.includes("lebat") ||
    slot.curahHujanMm >= 5
  ) {
    return "tinggi";
  }
  if (slot.kodeCuaca >= 60 || desc.includes("hujan") || slot.curahHujanMm >= 0.5) {
    return "waspada";
  }
  return "aman";
}

function buatPeringatanBerkas(
  lokasi: LokasiCuaca | null,
  saatIni: SlotCuaca | null,
  prakiraanHariIni: readonly SlotCuaca[],
): PeringatanBerkas | null {
  if (!saatIni) return null;
  const area = lokasi?.kelurahan || lokasi?.kecamatan || "area kantor";
  const semuaSlot = [saatIni, ...prakiraanHariIni];

  let tingkatTertinggi: "aman" | "waspada" | "tinggi" = "aman";
  let kondisiPemicu = saatIni.kondisi;
  for (const s of semuaSlot) {
    const t = klasifikasiHujan(s);
    if (t === "tinggi") {
      tingkatTertinggi = "tinggi";
      kondisiPemicu = s.kondisi;
      break;
    }
    if (t === "waspada" && tingkatTertinggi === "aman") {
      tingkatTertinggi = "waspada";
      kondisiPemicu = s.kondisi;
    }
  }

  if (tingkatTertinggi === "tinggi") {
    return {
      bawaMapAntiAir: true,
      tingkat: "tinggi",
      pesan: `Potensi ${kondisiPemicu.toLowerCase()} di ${area}. Simpan Akta, KK, dan Ijazah asli dalam map plastik kedap air serta siapkan payung atau jas hujan.`,
    };
  }
  if (tingkatTertinggi === "waspada") {
    return {
      bawaMapAntiAir: true,
      tingkat: "waspada",
      pesan: `Diperkirakan ${kondisiPemicu.toLowerCase()} hari ini di ${area}. Lindungi Akta, KK, dan Ijazah asli dengan map plastik kedap air.`,
    };
  }
  return {
    bawaMapAntiAir: false,
    tingkat: "aman",
    pesan: `Prakiraan ${saatIni.kondisi.toLowerCase()} di ${area}. Tetap bawa dokumen asli dalam map rapi agar tidak terlipat.`,
  };
}

interface CacheEntry {
  lokasi: LokasiCuaca | null;
  semuaSlot: SlotCuaca[];
  diperbaruiPada: string;
  kedaluwarsaMs: number;
}

export interface BmkgServiceOptions {
  fetcher?: CuacaFetcher;
  ttlMs?: number;
  errorBackoffMs?: number;
  now?: () => Date;
}

export interface BmkgService {
  ambilCuaca(params: { kantorId: string | null; kota: string; kodeAdm4: string }): Promise<CuacaKantor>;
}

/**
 * Layanan cuaca BMKG dengan cache TTL 30 menit, penggabungan permintaan serentak (singleflight),
 * jeda ulang (backoff) saat BMKG membatasi laju, serta cadangan data terakhir (stale-while-error).
 */
export function createBmkgService(options: BmkgServiceOptions = {}): BmkgService {
  const fetcher = options.fetcher ?? createLiveBmkgFetcher();
  const ttlMs = options.ttlMs ?? 30 * 60 * 1000;
  const errorBackoffMs = options.errorBackoffMs ?? 60 * 1000;
  const nowFn = options.now ?? (() => new Date());

  const cache = new Map<string, CacheEntry>();
  const backoffUntil = new Map<string, number>();
  const inflight = new Map<string, Promise<CacheEntry | null>>();

  function susunRespon(
    entry: CacheEntry | null,
    params: { kantorId: string | null; kota: string; kodeAdm4: string },
    now: Date,
  ): CuacaKantor {
    if (!entry || entry.semuaSlot.length === 0) {
      return {
        tersedia: false,
        kantorId: params.kantorId,
        kota: params.kota,
        kodeAdm4: params.kodeAdm4,
        lokasi: entry?.lokasi ?? null,
        saatIni: null,
        prakiraanHariIni: [],
        peringatanBerkas: null,
        sumber: SUMBER_BMKG,
        sumberUrl: SUMBER_BMKG_URL,
        diperbaruiPada: now.toISOString(),
      };
    }

    const nowMs = now.getTime();
    const tanggalWib = getWaktuWib(now).tanggal;

    let saatIni = entry.semuaSlot[0]!;
    let selisihMin = Infinity;
    for (const s of entry.semuaSlot) {
      const diff = Math.abs(parseWaktuLokalWibMs(s.waktuLokal) - nowMs);
      if (diff < selisihMin) {
        selisihMin = diff;
        saatIni = s;
      }
    }

    const slotHariIni = entry.semuaSlot.filter((s) => s.waktuLokal.startsWith(tanggalWib));
    const prakiraanHariIni = (slotHariIni.length > 0 ? slotHariIni : entry.semuaSlot).slice(0, 8);

    return {
      tersedia: true,
      kantorId: params.kantorId,
      kota: params.kota,
      kodeAdm4: params.kodeAdm4,
      lokasi: entry.lokasi,
      saatIni,
      prakiraanHariIni,
      peringatanBerkas: buatPeringatanBerkas(entry.lokasi, saatIni, prakiraanHariIni),
      sumber: SUMBER_BMKG,
      sumberUrl: SUMBER_BMKG_URL,
      diperbaruiPada: entry.diperbaruiPada,
    };
  }

  async function muatAtauCache(kodeAdm4: string): Promise<CacheEntry | null> {
    const now = nowFn();
    const nowMs = now.getTime();
    const cached = cache.get(kodeAdm4);
    if (cached && cached.kedaluwarsaMs > nowMs) {
      return cached;
    }

    const blockedUntil = backoffUntil.get(kodeAdm4) ?? 0;
    if (blockedUntil > nowMs) {
      return cached ?? null;
    }

    const existing = inflight.get(kodeAdm4);
    if (existing) {
      return existing;
    }

    const task = (async (): Promise<CacheEntry | null> => {
      try {
        const raw = await fetcher(kodeAdm4);
        const rawLokasi = raw.lokasi;
        const lokasi: LokasiCuaca | null =
          rawLokasi?.desa || rawLokasi?.kecamatan || rawLokasi?.kotkab
            ? {
                kelurahan: rawLokasi.desa ?? "",
                kecamatan: rawLokasi.kecamatan ?? "",
                kota: rawLokasi.kotkab ?? "",
              }
            : null;
        const semuaSlot = (raw.data?.[0]?.cuaca ?? [])
          .flat()
          .map(parseSlot)
          .filter((s): s is SlotCuaca => s !== null);

        const fresh: CacheEntry = {
          lokasi,
          semuaSlot,
          diperbaruiPada: nowFn().toISOString(),
          kedaluwarsaMs: nowFn().getTime() + ttlMs,
        };
        cache.set(kodeAdm4, fresh);
        backoffUntil.delete(kodeAdm4);
        return fresh;
      } catch {
        backoffUntil.set(kodeAdm4, nowFn().getTime() + errorBackoffMs);
        return cache.get(kodeAdm4) ?? null;
      } finally {
        inflight.delete(kodeAdm4);
      }
    })();

    inflight.set(kodeAdm4, task);
    return task;
  }

  return {
    async ambilCuaca(params) {
      const entry = await muatAtauCache(params.kodeAdm4);
      return susunRespon(entry, params, nowFn());
    },
  };
}
