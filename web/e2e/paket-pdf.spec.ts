import { expect, test } from "@playwright/test";
import { muatSkenarioA } from "./bantu";

/* Unduh paket berkas PDF (HANDOFF-fitur-v1.2-fe §3.2): dibuat di browser, nama tidak keluar ke jaringan. */
test("Unduh paket PDF: file PDF terunduh tanpa permintaan jaringan yang memuat nama", async ({ page }) => {
  await muatSkenarioA(page);
  await page.goto("/cek/berkas");
  const permintaan: string[] = [];
  page.on("request", (r) => permintaan.push(`${r.url()} ${r.postData() ?? ""}`));

  const unduhan = page.waitForEvent("download");
  await page.getByRole("button", { name: "Unduh paket PDF" }).click();
  const file = await unduhan;
  expect(file.suggestedFilename()).toBe("satu-nama-paket-berkas.pdf");
  const isi = await (await file.createReadStream()).toArray();
  expect(Buffer.concat(isi).subarray(0, 5).toString()).toBe("%PDF-");
  await expect(page.getByText("PDF tersimpan sebagai satu-nama-paket-berkas.pdf.")).toBeVisible();

  for (const p of permintaan) expect(decodeURIComponent(p)).not.toMatch(/Nur Hidayah|Nur\+Hidayah/);
});
