/*
 * Service worker Satu Nama (HANDOFF-fitur-v1.2-fe §3.3). Sengaja kecil dan tanpa pustaka.
 *
 * - Hanya permintaan GET ke situs sendiri yang disentuh. API, petak peta, dan semua POST (termasuk /v1/laporan)
 *   lewat langsung ke jaringan, jadi data dari server tidak pernah disimpan di sini.
 * - Halaman: jaringan dulu, salinan tersimpan bila sinyal hilang. Disimpan per path tanpa query.
 * - Halaman yang belum pernah dibuka saat luring: halaman pemberitahuan kecil, bukan HTML halaman lain.
 * - /_next/static dan /ocr/ (aset Pindai, hanya setelah dipakai): simpan sekali. Naikkan VERSI bila tesseract.js diperbarui.
 * - Gambar, ikon, font: salinan tersimpan dulu, diperbarui di belakang.
 * - Respons dengan Cache-Control no-store tidak pernah disimpan.
 * Isian warga (nama, centang, progres) ada di localStorage, bukan di cache ini.
 */
const VERSI = "satunama-v2";
const HALAMAN = `${VERSI}-halaman`;
const STATIS = `${VERSI}-statis`;
const DASAR = ["/", "/cek", "/cek/diagnosis", "/cek/rute", "/cek/berkas", "/peta", "/progres", "/lapor", "/tentang"];
const BATAS_TUNGGU_MS = 4000;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(HALAMAN).then((cache) =>
      // Satu halaman gagal tidak boleh menggagalkan pemasangan.
      Promise.allSettled(DASAR.map((p) => fetch(p, { cache: "no-cache" }).then((r) => (bolehSimpan(r) ? cache.put(p, r) : null)))),
    ),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((kunci) => Promise.all(kunci.filter((k) => !k.startsWith(VERSI)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function bolehSimpan(res) {
  if (!res || !res.ok || res.type !== "basic") return false;
  return !/no-store/i.test(res.headers.get("Cache-Control") || "");
}

/** Payload RSC Next.js berbeda per header permintaan; biarkan Next yang menangani dan mencoba ulang. */
function permintaanRsc(req, url) {
  return req.headers.get("RSC") === "1" || req.headers.has("Next-Router-Prefetch") || url.searchParams.has("_rsc");
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js" || permintaanRsc(req, url)) return;

  if (req.mode === "navigate") {
    event.respondWith(halaman(req, url));
  } else if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/ocr/")) {
    event.respondWith(simpanSekali(req));
  } else if (/\.(png|jpe?g|webp|avif|svg|ico|woff2?)$/.test(url.pathname) || url.pathname === "/manifest.webmanifest") {
    event.respondWith(tersimpanLaluPerbarui(event, req));
  }
});

async function halaman(req, url) {
  const cache = await caches.open(HALAMAN);
  const kunci = url.pathname;
  const jaringan = fetch(req).then((res) => {
    if (bolehSimpan(res)) cache.put(kunci, res.clone());
    return res;
  });
  try {
    return await Promise.race([jaringan, new Promise((_, gagal) => setTimeout(() => gagal(new Error("lambat")), BATAS_TUNGGU_MS))]);
  } catch {
    // Lambat atau putus: pakai salinan bila ada. Bila belum ada, tetap tunggu jaringan; halaman luring hanya bila benar-benar gagal.
    const simpanan = await cache.match(kunci);
    if (simpanan) return simpanan;
    return jaringan.catch(() => halamanLuring());
  }
}

/** Dipakai bila halaman itu belum pernah dibuka. Teks statis; gaya inline diizinkan CSP situs (style-src 'unsafe-inline'). */
function halamanLuring() {
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sedang luring · Satu Nama</title></head>
<body style="font-family:system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1.25rem;line-height:1.6;color:#1d2c36;background:#f7fbfd">
<h1 style="font-size:1.4rem">Kamu sedang luring</h1>
<p>Halaman ini belum pernah dibuka di perangkat ini, jadi belum tersimpan. Halaman yang sudah pernah dibuka tetap bisa dipakai:</p>
<ul><li><a href="/cek/berkas">Berkas &amp; surat</a></li><li><a href="/cek/rute">Rute kantor</a></li><li><a href="/progres">Progres saya</a></li><li><a href="/">Beranda</a></li></ul>
<p>Coba lagi setelah ada sinyal.</p></body></html>`;
  return new Response(html, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

async function simpanSekali(req) {
  const cache = await caches.open(STATIS);
  const ada = await cache.match(req);
  if (ada) return ada;
  const res = await fetch(req);
  if (bolehSimpan(res)) cache.put(req, res.clone());
  return res;
}

async function tersimpanLaluPerbarui(event, req) {
  const cache = await caches.open(STATIS);
  const ada = await cache.match(req);
  const baru = fetch(req)
    .then((res) => {
      if (bolehSimpan(res)) cache.put(req, res.clone());
      return res;
    })
    .catch(() => null);
  if (ada) {
    event.waitUntil(baru);
    return ada;
  }
  return (await baru) || Response.error();
}
