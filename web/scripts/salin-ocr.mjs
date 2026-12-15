/*
 * Salin aset OCR (worker tesseract.js, inti WASM LSTM, dan data bahasa Indonesia) ke public/ocr/ supaya Pindai
 * tidak pernah menghubungi CDN luar (HANDOFF-fitur-v1.2-fe §3.1). Dijalankan otomatis sebelum `dev` dan `build`.
 * Folder public/ocr/ tidak di-commit (±13 MB); sumbernya paket npm yang terkunci di package-lock.json.
 */
import { copyFileSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const akar = join(dirname(fileURLToPath(import.meta.url)), "..");
const tujuan = join(akar, "public", "ocr");
mkdirSync(tujuan, { recursive: true });

const dirPaket = (nama) => dirname(require.resolve(`${nama}/package.json`));
const core = dirPaket("tesseract.js-core");
const salinan = [
  [join(dirPaket("tesseract.js"), "dist", "worker.min.js"), "worker.min.js"],
  // Hanya model LSTM yang dipakai; tesseract.js memilih varian sesuai dukungan SIMD perangkat.
  ...["tesseract-core-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js"].map((f) => [join(core, f), f]),
  [join(dirPaket("@tesseract.js-data/ind"), "4.0.0_best_int", "ind.traineddata.gz"), "ind.traineddata.gz"],
];

for (const [dari, nama] of salinan) {
  const ke = join(tujuan, nama);
  let sama = false;
  try {
    const a = statSync(dari);
    const b = statSync(ke);
    sama = a.size === b.size && b.mtimeMs >= a.mtimeMs;
  } catch {
    /* belum ada */
  }
  if (!sama) copyFileSync(dari, ke);
}
console.log(`aset OCR siap di public/ocr (${salinan.length} file)`);
