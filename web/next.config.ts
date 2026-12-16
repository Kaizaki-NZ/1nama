import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Asal API (bila ada). Hanya asal ini dan situs sendiri yang boleh dihubungi skrip halaman.
const apiOrigin = (() => {
  const raw = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!raw) return "";
  try {
    return new URL(raw).origin;
  } catch {
    return "";
  }
})();

/*
 * CSP tanpa nonce (node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md): halaman tetap statis.
 * Yang terpenting untuk privasi adalah connect-src: skrip hanya boleh menghubungi situs ini dan API kontrak,
 * jadi nama warga tidak bisa terkirim ke tempat lain walau ada skrip yang keliru (AGENTS.md aturan 1).
 * Petak peta dari tile.openstreetmap.org dimuat sebagai gambar.
 * Cloudflare Turnstile (anti-spam laporan) butuh skrip, iframe, dan koneksi ke challenges.cloudflare.com; widget itu
 * hanya dipasang di langkah kirim Lapor dan tidak pernah menerima nama warga.
 */
const TURNSTILE = "https://challenges.cloudflare.com";
// Router jalan raya publik OSRM: hanya dihubungi saat warga mengaktifkan tombol "Pakai lokasiku" untuk menggambar
// rute Motor/Mobil (tidak pernah menerima nama, NIK, atau identitas). Rute angkutan umum 100% lokal di browser.
const OSRM = "https://router.project-osrm.org";
const csp = [
  "default-src 'self'",
  // 'wasm-unsafe-eval' hanya mengizinkan kompilasi WebAssembly (inti OCR Pindai di /ocr/), bukan eval JavaScript.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""} ${TURNSTILE}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https://tile.openstreetmap.org https://basemaps.cartocdn.com https://*.basemaps.cartocdn.com https://server.arcgisonline.com",
  "font-src 'self'",
  `frame-src ${TURNSTILE}`,
  `connect-src 'self'${apiOrigin ? ` ${apiOrigin}` : ""} ${TURNSTILE} ${OSRM}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  // Pindai (F11) memakai <input type="file" accept="image/*">: ponsel menawarkan aplikasi kamera bawaan atau galeri tanpa izin camera halaman,
  // jadi camera tetap ditutup. Lokasi dibuka untuk origin sendiri di peta rute & transparansi.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  // Coolify menjalankan image Docker; output standalone menyalin hanya berkas yang dibutuhkan server.
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      // Service worker selalu diambil ulang supaya versi baru cepat terpasang.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
