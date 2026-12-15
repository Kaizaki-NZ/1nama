import { expect, test } from "@playwright/test";

/*
 * plan/10 §4.5: dengan prefers-reduced-motion, cerita Beranda tidak menempel dan tampil sebagai keadaan akhir tiap bab:
 * keempat judul bab terbaca berurutan, peta dan pin rute tampil, dan bab biaya Rp 0 terlihat.
 */
test.use({ reducedMotion: "reduce" });

test("gerak dikurangi: cerita Beranda tampil lengkap tanpa menempel", async ({ page }) => {
  await page.goto("/");
  const cerita = page.locator("section.cerita");
  await expect(cerita).not.toHaveClass(/cerita-aktif/);
  await expect(cerita.locator(".cerita-panggung")).not.toHaveCSS("position", "sticky");

  const bab = cerita.locator("[data-bab]");
  await expect(bab).toHaveCount(4);
  for (let i = 0; i < 4; i++) await expect(bab.nth(i)).toHaveCSS("opacity", "1");
  await expect(cerita.locator("[data-cerita-peta]")).toHaveCSS("opacity", "1");
  await expect(cerita.locator("[data-pin-contoh]")).toHaveCount(2);
  await expect(cerita.locator("[data-cerita-hitung]")).toHaveText("0");
  await expect(cerita.locator("[data-cerita-biaya]")).toHaveCSS("opacity", "1");
});

test("gerak dikurangi: Empat langkah menampilkan visual di setiap langkah, tanpa panel menempel", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#langkah");
  const langkah = page.locator("#langkah ol > li");
  await expect(langkah).toHaveCount(4);
  for (let i = 0; i < 4; i++) await expect(langkah.nth(i).locator("[aria-hidden='true'].rounded-card")).toBeVisible();
});
