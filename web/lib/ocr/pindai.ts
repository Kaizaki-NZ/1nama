/*
 * OCR di perangkat dengan tesseract.js (PRD F11). Modul ini hanya diimpor dinamis saat warga memilih foto,
 * jadi tidak menambah JS awal /cek. Worker, inti WASM, dan data bahasa Indonesia dimuat dari /ocr/ di situs
 * sendiri (disalin scripts/salin-ocr.mjs); tidak ada permintaan ke CDN. Gambar tidak dikirim ke mana pun dan
 * kanvas sementara dikosongkan setelah dipakai.
 */
import { createWorker, OEM } from "tesseract.js";

const SISI_MAKS = 2000;

/** Perkecil foto kamera yang sangat besar supaya OCR cepat di ponsel. Mengembalikan Blob PNG sementara. */
async function perkecil(gambar: Blob): Promise<Blob> {
  const bmp = await createImageBitmap(gambar);
  try {
    const skala = Math.min(1, SISI_MAKS / Math.max(bmp.width, bmp.height));
    if (skala === 1) return gambar;
    const kanvas = document.createElement("canvas");
    kanvas.width = Math.round(bmp.width * skala);
    kanvas.height = Math.round(bmp.height * skala);
    kanvas.getContext("2d")!.drawImage(bmp, 0, 0, kanvas.width, kanvas.height);
    const hasil = await new Promise<Blob | null>((ok) => kanvas.toBlob(ok, "image/png"));
    kanvas.width = kanvas.height = 0;
    return hasil ?? gambar;
  } finally {
    bmp.close();
  }
}

export async function bacaTeks(gambar: Blob, onProgres: (persen: number) => void): Promise<string> {
  const kecil = await perkecil(gambar);
  const worker = await createWorker("ind", OEM.LSTM_ONLY, {
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr",
    langPath: "/ocr",
    gzip: true,
    // Worker dari URL situs sendiri, bukan blob:, supaya CSP tidak perlu dibuka untuk blob.
    workerBlobURL: false,
    logger: (m) => {
      if (m.status === "recognizing text") onProgres(Math.round(m.progress * 100));
    },
  });
  try {
    const { data } = await worker.recognize(kecil);
    return data.text;
  } finally {
    await worker.terminate();
  }
}
