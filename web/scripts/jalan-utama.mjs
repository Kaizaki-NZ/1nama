/*
 * Pra-gambar jaringan jalan utama DKI Jakarta untuk peta ilustrasi Beranda (components/beranda/peta-selam.ts).
 *
 * Meminta jalan motorway, trunk, primary, dan secondary di kotak lib/data/kotak-jakarta.json ke Overpass API
 * (data © kontributor OpenStreetMap, ODbL), menipiskan titiknya, memproyeksikannya dengan rumus yang sama dengan
 * peta-selam.ts, lalu menulis satu SVG statis ke public/img/peta/jalan-jakarta.svg. SVG itu dimuat sebagai gambar,
 * jadi tidak menambah JavaScript, dan web tidak pernah memanggil Overpass saat dipakai warga.
 * Yang dikirim hanya kotak koordinat kota; tidak ada data warga.
 *
 * Jalankan ulang bila ingin memperbarui data:  npm run jalan
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";

const OVERPASS = "https://overpass-api.de/api/interpreter";
const KELUARAN = new URL("../public/img/peta/jalan-jakarta.svg", import.meta.url);
const { kotak, lebar: LEBAR } = JSON.parse(await readFile(new URL("../lib/data/kotak-jakarta.json", import.meta.url), "utf8"));
const [SELATAN, BARAT, UTARA, TIMUR] = kotak;
const SKALA = LEBAR / (TIMUR - BARAT);
const TINGGI = Math.round((UTARA - SELATAN) * SKALA);

const query = `[out:json][timeout:90];way["highway"~"^(motorway|trunk|primary|secondary)$"](${kotak.join(",")});out geom;`;
const res = await fetch(OVERPASS, {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "satu-nama-prototipe/0.1" },
  body: `data=${encodeURIComponent(query)}`,
});
if (!res.ok) throw new Error(`Overpass HTTP ${res.status}`);
const json = await res.json();

const proyeksi = ([lat, lng]) => [(lng - BARAT) * SKALA, (UTARA - lat) * SKALA];

function jarakRuas(p, a, b) {
  const [x, y] = p;
  const [x1, y1] = a;
  const [x2, y2] = b;
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (dx === 0 && dy === 0) return Math.hypot(x - x1, y - y1);
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
}

/** Douglas-Peucker dalam satuan SVG. Lebar 1000 = 0,295° ≈ 32,8 km, jadi 1 satuan ≈ 33 m; toleransi 0,35 ≈ 11 m. */
function tipiskan(titik, tol = 0.35) {
  if (titik.length < 3) return titik;
  let maks = 0;
  let idx = 0;
  for (let i = 1; i < titik.length - 1; i++) {
    const d = jarakRuas(titik[i], titik[0], titik.at(-1));
    if (d > maks) {
      maks = d;
      idx = i;
    }
  }
  if (maks <= tol) return [titik[0], titik.at(-1)];
  return [...tipiskan(titik.slice(0, idx + 1), tol).slice(0, -1), ...tipiskan(titik.slice(idx), tol)];
}

const d = (titik) => titik.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
const kelas = { besar: [], utama: [], sedang: [] };
for (const w of json.elements ?? []) {
  if (w.type !== "way" || !w.geometry?.length) continue;
  const h = w.tags?.highway;
  const k = h === "motorway" || h === "trunk" ? "besar" : h === "primary" ? "utama" : "sedang";
  kelas[k].push(d(tipiskan(w.geometry.map((g) => proyeksi([g.lat, g.lon])))));
}

// Warna netral yang terbaca di tema terang dan gelap (SVG sebagai gambar tidak bisa membaca token CSS halaman).
const gaya = {
  sedang: 'stroke="#8a9bab" stroke-opacity="0.38" stroke-width="0.45"',
  utama: 'stroke="#8a9bab" stroke-opacity="0.6" stroke-width="0.8"',
  besar: 'stroke="#8a9bab" stroke-opacity="0.8" stroke-width="1.3"',
};
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LEBAR} ${TINGGI}" width="${LEBAR}" height="${TINGGI}">
<!-- Jalan utama DKI Jakarta. Data © kontributor OpenStreetMap (ODbL), lewat Overpass API, ${new Date().toISOString().slice(0, 10)}. Dibuat oleh scripts/jalan-utama.mjs. -->
<g fill="none" stroke-linecap="round" stroke-linejoin="round">
${(["sedang", "utama", "besar"]).map((k) => `<path ${gaya[k]} d="${kelas[k].join("")}"/>`).join("\n")}
</g>
</svg>
`;
await mkdir(new URL(".", KELUARAN), { recursive: true });
await writeFile(KELUARAN, svg);
console.log(`Jalan: ${Object.entries(kelas).map(([k, v]) => `${k} ${v.length}`).join(", ")}; SVG ${(svg.length / 1024).toFixed(0)} KB, ${LEBAR}×${TINGGI}`);
