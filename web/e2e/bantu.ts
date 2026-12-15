import { expect, type Page } from "@playwright/test";

/** Isi skenario demo lewat ?contoh= lalu tekan "Periksa nama". Berakhir di /cek/diagnosis. */
export async function periksaSkenario(page: Page, id: "a" | "b" | "c") {
  await page.goto(`/cek?contoh=${id}`);
  const tombol = page.locator("form").getByRole("button", { name: /Periksa nama/ });
  await expect(tombol).toHaveAttribute("aria-disabled", "false");
  await tombol.click();
  await expect(page).toHaveURL(/\/cek\/diagnosis$/);
}

export async function bacaClipboard(page: Page): Promise<string> {
  return page.evaluate(() => navigator.clipboard.readText());
}
