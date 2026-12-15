import { jarakHaversineM } from "./rute";

/*
 * Pin kantor di satu kompleks (misalnya Sudin Dukcapil dan Sudin Pendidikan di kompleks Walikota yang sama) jatuh di
 * koordinat yang hampir sama, sehingga pin di bawah tertutup dan tidak bisa diklik (T12). Kantor yang berjarak di bawah
 * ambang dikelompokkan, lalu tiap pin digeser mendatar dalam piksel layar. Pergeseran piksel (bukan koordinat) membuat
 * jaraknya tetap sama di setiap zoom; koordinat kantor sendiri tidak diubah.
 */

export const JARAK_PIN_PX = 34;

/** id kantor -> geser mendatar (px, negatif ke kiri). Kantor yang tidak berdekatan tidak ada di hasil. */
export function geserPinBerdekatan(kantor: { id: string; lokasi: [number, number] }[], ambangM = 60): Map<string, number> {
  const kelompok: (typeof kantor)[] = [];
  for (const k of kantor) {
    const g = kelompok.find((x) => x.some((y) => jarakHaversineM(y.lokasi, k.lokasi) < ambangM));
    if (g) g.push(k);
    else kelompok.push([k]);
  }
  const geser = new Map<string, number>();
  for (const g of kelompok) {
    if (g.length < 2) continue;
    // Urutan tetap (menurut id) supaya posisi pin tidak berganti saat filter atau urutan data berubah.
    [...g].sort((a, b) => a.id.localeCompare(b.id)).forEach((k, i) => geser.set(k.id, Math.round((i - (g.length - 1) / 2) * JARAK_PIN_PX)));
  }
  return geser;
}
