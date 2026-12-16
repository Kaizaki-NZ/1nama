/*
 * Pemrosesan foto bukti lokal di browser untuk lampiran SP4N-LAPOR!.
 * Foto digambar ulang ke elemen <canvas> sehingga seluruh metadata EXIF (koordinat GPS, merek HP, waktu asli)
 * terhapus otomatis. Tidak ada data atau berkas yang pernah dikirim ke server.
 */

/** Area sensor ternormalisasi (0..1 terhadap lebar & tinggi gambar). */
export interface KotakSensor {
  x: number;
  y: number;
  w: number;
  h: number;
}

const jepit = (v: number) => Math.max(0, Math.min(1, v));

/** Normalisasi dua titik seret menjadi kotak 0..1; null bila terlalu kecil (ketukan tidak sengaja). */
export function normalisasiKotak(ax: number, ay: number, bx: number, by: number, minUkuran = 0.015): KotakSensor | null {
  const x1 = jepit(Math.min(ax, bx));
  const y1 = jepit(Math.min(ay, by));
  const x2 = jepit(Math.max(ax, bx));
  const y2 = jepit(Math.max(ay, by));
  const w = x2 - x1;
  const h = y2 - y1;
  if (w < minUkuran || h < minUkuran) return null;
  return { x: x1, y: y1, w, h };
}

/** Hitung ukuran ekspor proporsional agar berkas bukti ringan untuk diunggah ke lapor.go.id. */
export function hitungUkuranEkspor(lebar: number, tinggi: number, maksSisi = 1600): { lebar: number; tinggi: number } {
  if (lebar <= 0 || tinggi <= 0) return { lebar: 1, tinggi: 1 };
  const terbesar = Math.max(lebar, tinggi);
  if (terbesar <= maksSisi) return { lebar: Math.round(lebar), tinggi: Math.round(tinggi) };
  const skala = maksSisi / terbesar;
  return {
    lebar: Math.max(1, Math.round(lebar * skala)),
    tinggi: Math.max(1, Math.round(tinggi * skala)),
  };
}

/** Nama berkas anonim tanpa sisa nama berkas asli dari perangkat warga. */
export function namaBerkasBukti(tanggal: Date = new Date()): string {
  const y = tanggal.getFullYear();
  const m = String(tanggal.getMonth() + 1).padStart(2, "0");
  const d = String(tanggal.getDate()).padStart(2, "0");
  return `bukti-sp4n-lapor-${y}${m}${d}.jpg`;
}

/** Gambar ulang foto dan kotak sensor pada kanvas; ekspor JPEG bersih tanpa metadata EXIF. */
export async function eksporBuktiBersih(
  sumber: CanvasImageSource,
  lebarAsli: number,
  tinggiAsli: number,
  kotak: readonly KotakSensor[],
  maksSisi = 1600,
): Promise<Blob> {
  const { lebar, tinggi } = hitungUkuranEkspor(lebarAsli, tinggiAsli, maksSisi);
  const canvas = document.createElement("canvas");
  canvas.width = lebar;
  canvas.height = tinggi;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Kanvas tidak tersedia di peramban ini.");

  ctx.fillStyle = "rgb(255, 255, 255)";
  ctx.fillRect(0, 0, lebar, tinggi);
  ctx.drawImage(sumber, 0, 0, lebar, tinggi);

  ctx.fillStyle = "rgb(15, 23, 42)";
  for (const k of kotak) {
    ctx.fillRect(k.x * lebar, k.y * tinggi, k.w * lebar, k.h * tinggi);
  }

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Gagal menyiapkan berkas gambar."));
      },
      "image/jpeg",
      0.88,
    );
  });
}
