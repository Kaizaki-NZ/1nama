import { expect, test, type Request } from "@playwright/test";
import { periksaSkenario } from "./bantu";

/*
 * AGENTS.md aturan 1: nama warga tidak pernah meninggalkan browser.
 * Rekam semua permintaan jaringan (URL, header, body) ke host mana pun, termasuk server Next sendiri,
 * lalu gagal bila memuat nama yang diketik dalam bentuk asli, huruf besar/kecil, atau ter-encode URL.
 */

const NAMA = ["Wiryawan Kusumadinata", "Wiryawan Kusumadinatha"];

function bentuk(nama: string): string[] {
  const kata = nama.split(" ").filter((k) => k.length >= 6);
  const utuh = [nama, nama.toUpperCase(), nama.toLowerCase()];
  return [...new Set([...utuh, ...utuh.map(encodeURIComponent), ...utuh.map((s) => s.replace(/ /g, "+")), ...kata, ...kata.map((k) => k.toUpperCase())])];
}

const DILARANG = [...new Set(NAMA.flatMap(bentuk))];

async function isiRequest(r: Request): Promise<string> {
  const header = await r.allHeaders().catch(() => ({}));
  return [r.url(), JSON.stringify(header), r.postData() ?? ""].join("\n");
}

test("nama yang diketik tidak muncul di permintaan jaringan mana pun", async ({ page }) => {
  const rekaman: Promise<{ url: string; isi: string }>[] = [];
  page.on("request", (r) => rekaman.push(isiRequest(r).then((isi) => ({ url: r.url(), isi }))));

  await page.goto("/cek");
  await page.getByLabel("Akta Kelahiran").fill(NAMA[0]);
  await page.getByLabel("Kartu Keluarga").fill(NAMA[0]);
  await page.getByLabel("KTP-el").fill(NAMA[1]);
  await page.getByLabel("Ijazah terakhir").fill(NAMA[0]);
  await page.getByRole("checkbox", { name: /Saya setuju nama saya diproses/ }).check();
  await page.locator("form").getByRole("button", { name: /Periksa nama/ }).click();
  await expect(page).toHaveURL(/\/cek\/diagnosis$/);
  await expect(page.getByText(/WIRYAWAN KUSUMADINATHA/).first()).toBeAttached();

  for (const tautan of [/Lihat rute & peta/, /Siapkan berkas & surat/]) {
    await page.getByRole("link", { name: tautan }).click();
    await page.waitForLoadState("networkidle");
    expect(page.url()).not.toMatch(/wiryawan|kusumadinat/i);
  }
  await page.getByRole("button", { name: "Salin draf" }).click().catch(() => {});
  for (const rute of ["/progres", "/peta", "/tentang", "/"]) {
    await page.goto(rute);
    await page.waitForLoadState("networkidle");
  }

  const semua = await Promise.all(rekaman);
  expect(semua.length).toBeGreaterThan(5);
  const bocor = semua.filter((r) => DILARANG.some((d) => r.isi.includes(d))).map((r) => r.url);
  expect(bocor, `Nama terkirim lewat: ${bocor.join(", ")}`).toEqual([]);
});

test("Coba sendiri di Beranda tidak mengirim nama dan tidak menaruhnya di URL atau judul", async ({ page }) => {
  const rekaman: Promise<{ url: string; isi: string }>[] = [];
  page.on("request", (r) => rekaman.push(isiRequest(r).then((isi) => ({ url: r.url(), isi }))));

  await page.goto("/");
  await page.getByLabel("Nama di Akta Kelahiran").fill(NAMA[0]);
  await page.getByRole("textbox", { name: "Nama di", exact: true }).fill(NAMA[1]);
  await expect(page.locator("#coba [aria-live]")).toContainText("Salah huruf");
  await page.getByRole("button", { name: /Lanjut periksa/ }).click();
  await expect(page).toHaveURL(/\/cek$/);
  for (const n of NAMA) expect(await page.title()).not.toContain(n);
  expect(page.url()).not.toMatch(/wiryawan|kusumadinat/i);
  await page.waitForLoadState("networkidle");

  const semua = await Promise.all(rekaman);
  const bocor = semua.filter((r) => DILARANG.some((d) => r.isi.includes(d))).map((r) => r.url);
  expect(bocor, `Nama terkirim lewat: ${bocor.join(", ")}`).toEqual([]);
});

test("skenario demo hanya memakai ID di URL, bukan nama", async ({ page }) => {
  const url: string[] = [];
  page.on("request", (r) => url.push(r.url()));
  await periksaSkenario(page, "a");
  expect(url.filter((u) => /hidayah|hidayat/i.test(decodeURIComponent(u)))).toEqual([]);
});

/*
 * Pindai dokumen (F11, HANDOFF-fitur-v1.2-fe §3.1): OCR berjalan di perangkat. Semua permintaan, termasuk dari
 * worker OCR, hanya ke situs sendiri (0 CDN luar), tidak ada POST, dan nama hasil pindai tidak terkirim.
 */
test("Pindai dokumen: 0 permintaan ke luar situs, tanpa unggah gambar, nama hasil pindai tidak terkirim", async ({ page, context, baseURL }) => {
  const asal = new URL(baseURL!).origin;
  const rekaman: Promise<{ url: string; metode: string; isi: string }>[] = [];
  context.on("request", (r) => rekaman.push(isiRequest(r).then((isi) => ({ url: r.url(), metode: r.method(), isi }))));

  await page.goto("/cek");
  const tombol = page.getByRole("button", { name: "Pindai dokumen KTP-el" });
  await tombol.locator("xpath=preceding-sibling::input[@type='file']").setInputFiles("e2e/fixtures/ktp-sintetis.png");
  await expect(page.getByLabel("KTP-el", { exact: true })).toHaveValue("NUR HIDAYA", { timeout: 60_000 });
  await expect(page.getByText("Hasil pindai bisa keliru. Cocokkan huruf per huruf.")).toBeVisible();

  const semua = await Promise.all(rekaman);
  expect(semua.some((r) => r.url.includes("/ocr/ind.traineddata.gz"))).toBe(true);
  expect(semua.filter((r) => !r.url.startsWith(asal) && !r.url.startsWith("data:") && !r.url.startsWith("blob:"))).toEqual([]);
  expect(semua.filter((r) => r.metode !== "GET")).toEqual([]);
  for (const r of semua) expect(r.isi).not.toMatch(/NUR(\s|%20|\+)HIDAYA/i);
});
