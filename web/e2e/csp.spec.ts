import { expect, test } from "@playwright/test";
import { periksaSkenario } from "./bantu";

/* CSP (next.config.ts) tidak boleh dilanggar kode sendiri: setiap pelanggaran berarti fitur diam-diam diblokir. */

test("tidak ada pelanggaran CSP di semua rute", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __csp: string[] };
    w.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => w.__csp.push(`${e.violatedDirective} ${e.blockedURI} ${e.sourceFile}`));
  });
  const temuan: string[] = [];
  const ambil = async (rute: string) => {
    await page.waitForLoadState("networkidle");
    for (const v of await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)) temuan.push(`${rute}: ${v}`);
  };
  for (const rute of ["/", "/cek", "/peta", "/peta/jakarta-timur-dukcapil", "/transparansi", "/lapor", "/progres", "/tentang"]) {
    await page.goto(rute);
    await ambil(rute);
  }
  await periksaSkenario(page, "a");
  await ambil("/cek/diagnosis");
  for (const rute of ["/cek/rute", "/cek/berkas"]) {
    await page.goto(rute);
    await ambil(rute);
  }
  expect(temuan).toEqual([]);
});
