import { expect, test } from "@playwright/test";
import { bacaClipboard, periksaSkenario } from "./bantu";

/* Skenario demo juri (docs/06, plan/07 §4). */

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

test("A: Nur Hidayah → Dukcapil + Sekolah, tenggat keburu, draf surat @ponsel", async ({ page }) => {
  await periksaSkenario(page, "a");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ada 2 dokumen yang perlu dibetulkan. Semua bisa diurus tanpa sidang.");
  await expect(page.getByText("2 dari 4 cocok")).toBeVisible();
  // Komparator punya kalimat lengkap untuk pembaca layar.
  await expect(page.getByText("KTP-el: NURHIDAYAH. Beda kecil, kurang spasi setelah huruf ke-3.")).toBeAttached();

  await page.getByRole("link", { name: /Lihat rute & peta/ }).click();
  await expect(page).toHaveURL(/\/cek\/rute$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("2 langkah, 2 kantor");
  await expect(page.getByText(/^Keburu\./)).toBeVisible();
  await expect(page.getByText("Langkah 1 · Dukcapil")).toBeVisible();
  await expect(page.getByText("Langkah 2 · Sekolah / Sudin Pendidikan")).toBeVisible();
  // Angka "Versi warga" dari indeks contoh selalu berlabel Data simulasi (T4).
  await expect(page.locator("dl").filter({ hasText: "Versi warga" }).first()).toContainText("Data simulasi");

  await page.getByRole("link", { name: /Siapkan berkas & surat/ }).click();
  await expect(page).toHaveURL(/\/cek\/berkas$/);
  await expect(page.getByText("Hal: Permohonan pembetulan nama")).toBeVisible();
  await expect(page.getByText(/tertulis NURHIDAYAH, seharusnya NUR HIDAYAH sesuai Akta Kelahiran/)).toBeVisible();
  await expect(page.getByText("Data simulasi").first()).toBeVisible();

  await page.getByRole("button", { name: "Salin draf" }).click();
  expect(await bacaClipboard(page)).toContain("seharusnya NUR HIDAYAH");
});

test("B: Dewi Lestari → pilih nama, PN, Rute Hemat, ganti ke ikuti acuan", async ({ page }) => {
  await periksaSkenario(page, "b");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nama di beberapa dokumen beda kata. Pilih nama yang mau kamu pakai.");

  await page.getByText("Pakai Dewi Ayu Lestari").click();
  await expect(page.getByRole("radio", { name: /Pakai Dewi Ayu Lestari/ })).toBeChecked();
  await page.getByRole("link", { name: /Lihat rute & peta/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("4 langkah, 4 kantor");
  await expect(page.getByText("Langkah 1 · Pengadilan Negeri")).toBeVisible();

  const hemat = page.getByRole("switch", { name: /Rute Hemat/ });
  await page.getByText("Rute Hemat 1 Lokasi").click();
  await expect(hemat).toBeChecked();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("3 langkah, 3 kantor");
  await expect(page.getByText(/Langkah \d · Mal Pelayanan Publik/)).toBeVisible();

  // Draf PN memuat nama lama dan nama baru.
  await page.getByRole("link", { name: /Siapkan berkas & surat/ }).click();
  await expect(page.getByText(/dari DEWI LESTARI menjadi DEWI AYU LESTARI/)).toBeVisible();

  // Ganti pilihan ke ikuti Akta: jalur PN hilang.
  await page.goto("/cek/diagnosis");
  await page.getByText("Ikuti Akta: Dewi Lestari").click();
  await expect(page.getByRole("radio", { name: /Ikuti Akta/ })).toBeChecked();
  await page.getByRole("link", { name: /Lihat rute & peta/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(/4 langkah/);
  await expect(page.getByText(/Langkah \d · Pengadilan Negeri/)).toHaveCount(0);
});

test("C: lapor pungli, indeks 92% → 88%, batas harian, salin draf", async ({ page }) => {
  await page.goto("/lapor?kantor=jakarta-timur-dukcapil");
  await expect(page.getByText("Kantor: Sudin Dukcapil Jakarta Timur")).toBeVisible();

  // Form hanya pilihan: tidak ada kolom teks bebas (AGENTS.md aturan 3).
  await expect(page.locator("main textarea, main input[type=text]")).toHaveCount(0);

  await page.getByText("Diminta bayar / pungli").click();
  await page.getByRole("button", { name: "Lanjut" }).click();
  await page.getByText("Pembetulan KTP", { exact: true }).click();
  await page.getByText("Rp 50–150 rb", { exact: true }).click();
  await page.getByRole("button", { name: "Lanjut" }).click();
  await page.getByRole("button", { name: "Kirim laporan" }).click();

  await expect(page.getByText("Laporan terkirim")).toBeVisible();
  // Angka lama dicoret, angka baru bergulir dari 92 ke 88.
  await expect(page.locator(".line-through", { hasText: "92%" })).toBeVisible();
  await expect(page.getByText("88%", { exact: true })).toBeVisible();
  await expect(page.getByText("92%", { exact: true })).toHaveCount(1);
  await expect(page.getByText("dari 25 laporan")).toBeVisible();

  await page.getByRole("button", { name: "Salin draf" }).click();
  await expect(page.getByText("Draf disalin")).toBeVisible();
  expect(await bacaClipboard(page)).toContain("di Sudin Dukcapil Jakarta Timur");

  await page.reload();
  await expect(page.getByText("Kamu sudah melapor untuk kantor ini hari ini.")).toBeVisible();
});
