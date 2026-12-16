import { afterEach, describe, expect, it, vi } from "vitest";
import type { Titik } from "./rute";
import { cuplikTitikJalan, haluskanSegmenTransit } from "./rute-jalan";
import type { OpsiPerjalanan } from "./rute-transit";

function encodePolyline(points: readonly Titik[]): string {
  const enc = (val: number) => {
    let v = Math.round(val * 1e5) << 1;
    if (val < 0) v = ~v;
    let out = "";
    while (v >= 0x20) {
      out += String.fromCharCode((0x20 | (v & 0x1f)) + 63);
      v >>= 5;
    }
    return out + String.fromCharCode(v + 63);
  };
  let prevLat = 0;
  let prevLng = 0;
  let out = "";
  for (const [lat, lng] of points) {
    out += enc(lat - prevLat) + enc(lng - prevLng);
    prevLat = lat;
    prevLng = lng;
  }
  return out;
}

function buatOpsiContoh(segmen: OpsiPerjalanan["segmen"]): OpsiPerjalanan {
  return {
    id: "tj",
    judul: "TJ + JakLingko",
    subJudul: "JAK.51",
    ringkas: "Contoh rute uji",
    menitMin: 20,
    menitMaks: 30,
    jarakTotalM: 3200,
    tarifLabel: "Rp 0 (JakLingko)",
    jumlahTransit: 0,
    segmen,
    hubs: [],
    sumber: "graf-lokal",
  };
}

describe("cuplikTitikJalan", () => {
  it("mempertahankan awal dan akhir serta menyaring halte yang terlalu rapat", () => {
    const titik: Titik[] = [
      [-6.224, 106.731],
      [-6.2241, 106.7311], // < 20 m dari awal, harus disaring
      [-6.22, 106.733],
      [-6.215, 106.735],
      [-6.21, 106.737],
    ];
    const hasil = cuplikTitikJalan(titik, 10, 150);
    expect(hasil[0]).toEqual(titik[0]);
    expect(hasil[hasil.length - 1]).toEqual(titik[titik.length - 1]);
    expect(hasil).toHaveLength(4);
  });

  it("membatasi jumlah waypoint secara merata saat halte sangat banyak", () => {
    const titik: Titik[] = Array.from({ length: 25 }, (_, i) => [-6.25 + i * 0.003, 106.75 + i * 0.001]);
    const hasil = cuplikTitikJalan(titik, 8, 150);
    expect(hasil).toHaveLength(8);
    expect(hasil[0]).toEqual(titik[0]);
    expect(hasil[hasil.length - 1]).toEqual(titik[titik.length - 1]);
  });
});

describe("haluskanSegmenTransit", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("menghaluskan segmen bus dan jalan kaki panjang, membiarkan rel KRL dan jalan pendek tetap utuh", async () => {
    const lekukanBus: Titik[] = [
      [-6.224, 106.731],
      [-6.221, 106.7325],
      [-6.218, 106.7332],
      [-6.215, 106.734],
    ];
    const lekukanJalan: Titik[] = [
      [-6.23, 106.73],
      [-6.227, 106.7305],
      [-6.224, 106.731],
    ];

    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      const adalahJalan = url.includes("106.73000,-6.23000");
      const geom = encodePolyline(adalahJalan ? lekukanJalan : lekukanBus);
      return {
        ok: true,
        json: async () => ({
          code: "Ok",
          routes: [{ distance: adalahJalan ? 750 : 1350, duration: 180, geometry: geom }],
        }),
      };
    });
    vi.stubGlobal("fetch", fetchMock);

    const opsi = buatOpsiContoh([
      {
        jenis: "jalan",
        kode: "Jalan",
        label: "Jalan kaki",
        dariNama: "Lokasiku",
        keNama: "Halte A",
        jarakM: 680,
        menit: 9,
        titik: [
          [-6.23, 106.73],
          [-6.224, 106.731],
        ],
      },
      {
        jenis: "jak",
        kode: "JAK.51",
        label: "JakLingko JAK.51",
        dariNama: "Halte A",
        keNama: "Halte B",
        jarakM: 1100,
        menit: 5,
        titik: [
          [-6.224, 106.731],
          [-6.215, 106.734],
        ],
      },
      {
        jenis: "krl",
        kode: "KRL-TNG",
        label: "KRL Tangerang",
        dariNama: "Rawa Buaya",
        keNama: "Duri",
        jarakM: 7000,
        menit: 14,
        titik: [
          [-6.163, 106.723],
          [-6.155, 106.801],
        ],
      },
      {
        jenis: "jalan",
        kode: "Jalan",
        label: "Jalan kaki",
        dariNama: "Stasiun",
        keNama: "Kantor",
        jarakM: 60,
        menit: 1,
        titik: [
          [-6.155, 106.801],
          [-6.1554, 106.8012],
        ],
      },
    ]);

    const hasil = await haluskanSegmenTransit(opsi);
    // Hanya 2 segmen (jalan panjang + jak) yang memanggil OSRM; KRL & jalan < 90m dilewati
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(hasil.segmen[0]!.titik.length).toBeGreaterThan(2);
    expect(hasil.segmen[1]!.titik.length).toBeGreaterThan(2);
    expect(hasil.segmen[2]!.titik).toEqual(opsi.segmen[2]!.titik);
    expect(hasil.segmen[3]!.titik).toEqual(opsi.segmen[3]!.titik);

    // Panggilan kedua memakai cache tanpa fetch tambahan
    await haluskanSegmenTransit(opsi);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("menolak rute OSRM jalan kaki yang memutar terlalu jauh (mis. menyeberang jalan tol/JPO) dan jatuh kembali ke garis asli", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        code: "Ok",
        routes: [
          {
            distance: 2400, // putar balik mobil terlalu jauh untuk jalan kaki 150 m
            duration: 300,
            geometry: encodePolyline([
              [-6.191, 106.821],
              [-6.199, 106.825],
              [-6.192, 106.822],
            ]),
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const titikAsli: Titik[] = [
      [-6.191, 106.821],
      [-6.192, 106.822],
    ];
    const opsi = buatOpsiContoh([
      {
        jenis: "jalan",
        kode: "Jalan",
        label: "Menyeberang ke halte",
        dariNama: "Lokasiku",
        keNama: "Halte Seberang",
        jarakM: 150,
        menit: 2,
        titik: titikAsli,
      },
    ]);

    const hasil = await haluskanSegmenTransit(opsi);
    expect(hasil.segmen[0]!.titik).toEqual(titikAsli);
  });
});
