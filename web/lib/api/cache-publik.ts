/*
 * Cache memori tingkat modul untuk data baca-saja dari API publik (statistik, cuaca, hak warga, detail kantor).
 * Dipisahkan dari use-data-publik.ts agar laporan.ts tetap bebas dari React dan impor melingkar.
 */
export const cacheDataPublik = new Map<string, Promise<unknown>>();

/**
 * Hapus entri cache agar halaman seperti /transparansi atau /peta/[id] mengambil data terbaru
 * setelah warga mengirim laporan baru. Tanpa argumen, menghapus seluruh cache.
 */
export function hapusCacheDataPublik(awalan?: string) {
  if (!awalan) {
    cacheDataPublik.clear();
    return;
  }
  for (const kunci of cacheDataPublik.keys()) {
    if (kunci.startsWith(awalan)) cacheDataPublik.delete(kunci);
  }
}
