import { expect, test } from "@playwright/test";

/*
 * Gerak aktif (bukan reduced motion): bab cerita yang belum digulir transparan tetapi isinya tetap bisa difokus.
 * Pengguna keyboard yang menekan Tab sampai tautan di bab biaya harus melihat bab itu (WCAG 2.4.7, 2.4.11).
 */
test("Tab ke tautan bab biaya membuat bab itu terlihat", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("section.cerita")).toHaveClass(/cerita-aktif/);
  const tautan = page.locator("[data-cerita-biaya] a", { hasText: "Laporkan tanpa nama" });

  let ketemu = false;
  for (let i = 0; i < 40 && !ketemu; i++) {
    await page.keyboard.press("Tab");
    ketemu = await tautan.evaluate((el) => el === document.activeElement);
  }
  expect(ketemu, "tautan bab biaya tidak tercapai dengan Tab").toBe(true);
  await expect.poll(async () => Number(await page.locator("[data-cerita-biaya]").evaluate((el) => getComputedStyle(el).opacity)), { timeout: 4000 }).toBeGreaterThan(0.9);
  await expect(tautan).toBeInViewport();
});
