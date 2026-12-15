// Raster ringan dari peta jalan Jakarta (public/img/peta/jalan-jakarta.svg) untuk placeholder /peta sebelum Leaflet siap.
// Raster WebP di-decode di luar main thread (SVG aslinya ±1 s main thread di CPU ponsel) dan cukup besar untuk menjadi
// elemen LCP, sehingga ubin OSM yang dimuat belakangan tidak lagi menjadi LCP. Jalankan ulang setelah `npm run jalan`.
// Pakai: node scripts/pratinjau-peta.mjs
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const sumber = fileURLToPath(new URL("../public/img/peta/jalan-jakarta.svg", import.meta.url));
const tujuan = fileURLToPath(new URL("../public/img/peta/pratinjau-peta.webp", import.meta.url));
const UKURAN = 1000;

const info = await sharp(sumber, { density: (72 * UKURAN) / 1000 })
  .resize(UKURAN, UKURAN)
  .webp({ quality: 50, alphaQuality: 50, effort: 6 })
  .toFile(tujuan);
console.log(`pratinjau-peta.webp ${info.width}×${info.height}, ${Math.round(info.size / 1024)} KB`);
