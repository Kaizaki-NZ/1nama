import { expect, test } from "@playwright/test";
import { muatSkenarioA } from "./bantu";

/* Pantau Progres (Figma 06, PRD F8): mulai, maju satu status per ketuk, tandai selesai, simpan, hapus. */

test("Progres: papan dokumen, tombol status berikutnya, tandai selesai, dan hapus data @ponsel", async ({ page }) => {
  const urlTerkirim: string[] = [];
  page.on("request", (r) => urlTerkirim.push(r.url()));

  await muatSkenarioA(page);
  await page.goto("/progres");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pantau progres");
  await expect(page.getByRole("progressbar", { name: "Keselarasan nama sekarang" })).toHaveAttribute("aria-valuenow", "2");
  await expect(page.getByRole("heading", { name: /KTP-el · Dukcapil/ })).toBeVisible();

  await page.getByRole("button", { name: "Mulai pantau progres" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Progres saya");
  const skor = page.getByRole("progressbar", { name: "Keselarasan nama" });
  await expect(skor).toHaveAttribute("aria-valuenow", "2");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

  // Satu ketuk per status; tiap perubahan tercatat bertanggal di riwayat kartu.
  const ktp = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: /KTP-el · Dukcapil/ }) });
  await ktp.getByRole("button", { name: "Berkas sudah siap" }).click();
  await expect(ktp.getByText("Disiapkan · Berkas sedang dikumpulkan")).toBeVisible();
  await expect(ktp.getByRole("list", { name: /Riwayat KTP-el/ }).getByRole("listitem")).toHaveCount(1);
  await ktp.getByRole("button", { name: "Sudah diserahkan" }).click();
  await ktp.getByRole("button", { name: "Sedang diproses" }).click();
  await ktp.getByRole("button", { name: "Sudah selesai" }).click();

  // Lembar "Tandai selesai": fokus langsung di kolom nama, jadi mengetik (termasuk spasi) tidak menutup lembar.
  const lembar = page.getByRole("dialog", { name: /KTP-el sudah selesai/ });
  await expect(lembar).toBeVisible();
  await expect(lembar.getByRole("textbox")).toBeFocused();
  await page.keyboard.type("Nur Hidayah");
  await expect(lembar.getByText("Cocok", { exact: true })).toBeVisible();
  await lembar.getByRole("button", { name: "Simpan sebagai Selesai" }).click();
  await expect(lembar).toBeHidden();

  await expect(skor).toHaveAttribute("aria-valuenow", "3");
  await expect(page.getByText("naik dari 2")).toBeVisible();
  await expect(ktp.getByText("Cocok dengan acuan")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Bagaimana pengalamanmu di/ })).toBeVisible();

  // Tersimpan di perangkat: bertahan setelah muat ulang.
  await page.reload();
  await expect(page.getByRole("progressbar", { name: "Keselarasan nama" })).toHaveAttribute("aria-valuenow", "3");

  await page.getByRole("button", { name: "Hapus semua data saya" }).click();
  await page.getByRole("button", { name: "Ya, hapus semua" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Belum ada progres");
  expect(await page.evaluate(() => localStorage.getItem("satunama:v1:progres"))).toBeNull();
  expect(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage))).not.toMatch(/hidayah/i);

  expect(urlTerkirim.filter((u) => /hidayah/i.test(u))).toEqual([]);
});
