import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { muatSkenarioA, periksaSkenario } from "./bantu";

/* Audit axe WCAG 2.2 AA di semua rute, tema terang dan gelap (plan/07 §4, AGENTS.md aturan 6). */

const RUTE_BEBAS = ["/", "/cek", "/peta", "/peta?tampil=daftar", "/peta/jakarta-timur-dukcapil", "/transparansi", "/lapor", "/progres", "/tentang", "/halaman-tidak-ada"];
// Rute ini kosong tanpa isian; diisi skenario A dulu supaya komparator, rute, dan draf ikut diperiksa.
const RUTE_SKENARIO = ["/cek/diagnosis", "/cek/rute", "/cek/berkas"];

async function audit(page: Page) {
  // Tunggu animasi masuk selesai agar kontras tidak diukur saat elemen masih transparan.
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1200);
  const hasil = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  return hasil.violations
    .map((v) =>
      // WCAG 2.5.8 pengecualian "Equivalent": pin yang bertumpuk (beberapa kantor di satu kompleks) punya padanan
      // di tampilan Daftar pada halaman yang sama, yang ikut diaudit lewat /peta?tampil=daftar.
      v.id === "target-size" ? { ...v, nodes: v.nodes.filter((n) => !n.target.join(" ").includes("leaflet-marker-icon")) } : v,
    )
    .filter((v) => v.nodes.length > 0)
    .map((v) => ({
    aturan: v.id,
    dampak: v.impact,
    ringkas: v.help,
    elemen: v.nodes.slice(0, 5).map((n) => n.target.join(" ")),
  }));
}

test.use({ reducedMotion: "reduce" });

for (const tema of ["terang", "gelap"] as const) {
  for (const rute of RUTE_BEBAS) {
    test(`axe ${rute} (${tema})`, async ({ page }) => {
      await page.goto(`${rute}${rute.includes("?") ? "&" : "?"}tema=${tema}`);
      expect(await audit(page)).toEqual([]);
    });
  }
  for (const rute of RUTE_SKENARIO) {
    test(`axe ${rute} skenario A (${tema})`, async ({ page }) => {
      await periksaSkenario(page, "a");
      await page.goto(`${rute}?tema=${tema}`);
      expect(await audit(page)).toEqual([]);
    });
  }
  // /progres tanpa isian hanya menampilkan keadaan kosong; periksa juga papan dokumen, kartu kantor aktif, dan kartu selesai.
  test(`axe /progres siap dan berjalan skenario A (${tema})`, async ({ page }) => {
    await muatSkenarioA(page);
    await page.goto(`/progres?tema=${tema}`);
    expect(await audit(page)).toEqual([]);
    await page.getByRole("button", { name: "Mulai pantau progres" }).click();
    for (const n of ["Berkas sudah siap", "Sudah diserahkan", "Sedang diproses", "Sudah selesai"]) {
      await page.getByRole("button", { name: n }).first().click();
    }
    await page.keyboard.type("Nur Hidayah");
    await page.getByRole("button", { name: "Simpan sebagai Selesai" }).click();
    await expect(page.getByText("Cocok dengan acuan")).toBeVisible();
    expect(await audit(page)).toEqual([]);
  });
}

test("tidak ada gulir mendatar dan input < 16px di ponsel @ponsel", async ({ page }) => {
  const cekLebarDanInput = async (rute: string) => {
    await page.waitForLoadState("networkidle");
    const { lebar, inputKecil } = await page.evaluate(() => {
      const ov = document.documentElement.scrollWidth - window.innerWidth;
      const kecil: string[] = [];
      for (const el of document.querySelectorAll("input, select, textarea")) {
        const s = getComputedStyle(el);
        if (s.display === "none" || s.visibility === "hidden") continue;
        if (el instanceof HTMLInputElement && ["checkbox", "radio", "file", "hidden"].includes(el.type)) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (parseFloat(s.fontSize) < 16) kecil.push(`${el.tagName.toLowerCase()}(${s.fontSize})`);
      }
      return { lebar: ov, inputKecil: kecil };
    });
    expect(lebar, `${rute} melebar ${lebar}px`).toBeLessThanOrEqual(0);
    expect(inputKecil, `${rute} punya input < 16px (memicu auto-zoom iOS)`).toEqual([]);
  };

  for (const rute of RUTE_BEBAS) {
    await page.goto(rute);
    await cekLebarDanInput(rute);
  }
  await periksaSkenario(page, "a");
  for (const rute of RUTE_SKENARIO) {
    await page.goto(rute);
    await cekLebarDanInput(rute);
  }
});

for (const tema of ["terang", "gelap"] as const) {
  test(`axe ponsel alur cek & rute utama (${tema}) @ponsel`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "ponsel", "khusus viewport ponsel");
    for (const rute of ["/", "/cek", "/peta?tampil=daftar", "/lapor", "/progres", "/transparansi"]) {
      await page.goto(`${rute}${rute.includes("?") ? "&" : "?"}tema=${tema}`);
      expect(await audit(page), `axe ponsel ${rute} (${tema})`).toEqual([]);
    }
    await periksaSkenario(page, "a");
    for (const rute of RUTE_SKENARIO) {
      await page.goto(`${rute}?tema=${tema}`);
      expect(await audit(page), `axe ponsel ${rute} (${tema})`).toEqual([]);
    }
  });
}
