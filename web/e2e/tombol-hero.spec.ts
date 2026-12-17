import { expect, test } from "@playwright/test";

/*
 * Gerak aktif (bukan reduced motion): semua lapis panggung Cerita ditumpuk selayar penuh dan yang belum tampil
 * hanya transparan. Lapis di atas hero (kartu dokumen z-index 35, bab biaya z-index 40) dulu menangkap klik,
 * sehingga "Coba contoh" dan "Periksa namaku" tidak bisa ditekan. click() Playwright gagal bila elemen lain
 * menerima klik di titik itu, jadi uji ini menjaga keduanya.
 */
for (const [label, tujuan] of [
  ["Coba contoh", /\/cek\/diagnosis\?contoh=a$/],
  ["Periksa namaku", /\/cek$/],
] as const) {
  test(`tombol hero "${label}" bisa ditekan @ponsel`, async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("section.cerita")).toHaveClass(/cerita-aktif/);
    await page.locator("[data-bab-hero]").getByRole("link", { name: label }).click({ timeout: 5000 });
    await expect(page).toHaveURL(tujuan);
  });
}
