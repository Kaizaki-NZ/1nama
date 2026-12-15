import { expect, test } from "@playwright/test";
import { muatSkenarioA } from "./bantu";

/* PWA & luring (HANDOFF-fitur-v1.2-fe §3.3): manifest, service worker, dan berkas yang tetap bisa dibuka tanpa sinyal. */

test("manifest bisa dipasang: nama, start_url, ikon 192 dan 512", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.ok()).toBe(true);
  const m = await res.json();
  expect(m.name).toBe("Satu Nama");
  expect(m.start_url).toBe("/");
  expect(m.display).toBe("standalone");
  const ukuran = m.icons.map((i: { sizes: string }) => i.sizes);
  expect(ukuran).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  for (const ikon of m.icons) expect((await request.get(ikon.src)).ok()).toBe(true);
});

test("luring: berkas & surat dan Tentang tetap terbuka, dengan pemberitahuan luring", async ({ page, context }) => {
  await muatSkenarioA(page);
  // Tunggu service worker memegang halaman dan halaman dasar tersimpan.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    const tunggu = () => caches.match("/cek/berkas");
    for (let i = 0; i < 50 && !(await tunggu()); i++) await new Promise((r) => setTimeout(r, 100));
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await page.goto("/cek/berkas");
  await expect(page.getByRole("heading", { name: "Berkas & surat" })).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Berkas & surat" })).toBeVisible();
  await expect(page.getByText("Hal: Permohonan pembetulan nama")).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Kamu sedang luring" })).toBeVisible();

  await page.goto("/tentang");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // Halaman yang belum pernah dibuka: pemberitahuan luring, bukan isi halaman lain.
  await page.goto("/peta/jakarta-timur-dukcapil");
  await expect(page.getByRole("heading", { name: "Kamu sedang luring" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Berkas & surat" })).toBeVisible();
  await context.setOffline(false);
});

test("service worker tidak menyimpan respons API atau POST", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  const kunci = await page.evaluate(async () => {
    const semua: string[] = [];
    for (const nama of await caches.keys()) for (const r of await (await caches.open(nama)).keys()) semua.push(new URL(r.url).pathname);
    return semua;
  });
  expect(kunci.some((p) => p.startsWith("/v1/"))).toBe(false);
});
