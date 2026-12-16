# Satu Nama · Web (Frontend)

Aplikasi web **Satu Nama** berbasis **Next.js 16 (App Router)**, **React 19**, dan **Tailwind CSS 4** untuk Techcomfest 2027 (SDG 16).  
Seluruh analisis nama, pindai OCR dokumen, pembuatan draf surat & paket PDF, jadwal `.ics`, progres pribadi, dan lokasi GPS diproses sepenuhnya di browser — tidak pernah dikirim ke server mana pun.

---

## Stack Utama

- **Framework & Styling:** Next.js 16 (`output: standalone`, Cache Components), React 19, TypeScript, Tailwind CSS 4
- **State & Validasi:** Zustand (`localStorage`), Zod 4 (`jitless` agar patuh CSP ketat tanpa `eval`)
- **Peta & Navigasi:** Leaflet + `react-leaflet`, garis jalan pra-hitung OSRM, data transit GTFS TransJakarta + KRL/MRT/LRT
- **Pemrosesan Lokal di Browser:** `tesseract.js` + `@tesseract.js-data/ind` (OCR Web Worker dari aset lokal `/ocr/`), `pdf-lib` (paket berkas PDF A4), generator kalender RFC 5545 (`.ics`), Service Worker PWA (`public/sw.js`)
- **Animasi & Aksesibilitas:** Motion, GSAP + Lenis (menghormati `prefers-reduced-motion`), standar **WCAG 2.2 AA**

---

## Peta Rute

| Rute | Fungsi |
| --- | --- |
| `/` | Beranda interaktif (narasi gulir peta 21 kantor DKI, coba perbandingan nama langsung, alur 4 langkah, tanya jawab & dasar hukum) |
| `/cek` | Kartu dokumen visual (Akta, KK, KTP-el, Ijazah, BPJS), perbandingan huruf/kata langsung, pencarian 42 kecamatan DKI, dan Pindai OCR lokal |
| `/cek/diagnosis` | Diagnosis selisih huruf/kata, validasi Permendagri 73/2022, guardrail Akta ≠ KK, penentuan jalur (Dukcapil vs Pengadilan Negeri), skor keselarasan |
| `/cek/rute` | Urutan kantor di peta, estimasi jarak & waktu tempuh, perbandingan Rute Hemat MPP, transit terdekat, lokasi GPS lokal, status buka WIB, cuaca BMKG, Kartu Hak Warga, kalkulator tenggat sadar hari libur nasional, dan ekspor `.ics` |
| `/cek/berkas` | Checklist berkas per kantor, draf Surat Permohonan & SPTJM siap salin/cetak, Kartu Hak Warga, dan **Unduh Paket PDF** |
| `/progres` | Papan keselarasan dokumen + pelacak status 5 tahap per kantor dengan riwayat bertanggal |
| `/peta` | Peta Transparansi 21 kantor DKI Jakarta (pin berikon + tampilan daftar + filter + urut terdekat) |
| `/peta/[id]` | Halaman detail tiap kantor (indeks warga, status buka WIB, cuaca BMKG, transit, Kartu Hak Warga, bagikan tautan) |
| `/transparansi` | Dashboard statistik transparansi DKI (SDG 16) + unduh Open Data CSV & JSON (CC BY 4.0) |
| `/lapor` | Wizard laporan pengalaman warga anonim (pilihan terstruktur, Cloudflare Turnstile, draf SP4N-LAPOR!) |
| `/tentang` | Metodologi skor & indeks warga, rujukan regulasi resmi, privasi, dan atribusi kredit |

---

## Menjalankan Secara Lokal

```powershell
cd web
Copy-Item .env.example .env.local
npm install
npm run dev
```

Aplikasi berjalan di `http://localhost:3000`.  
Skrip `predev` dan `prebuild` otomatis menyalin worker & data bahasa Indonesia Tesseract.js ke `public/ocr/` (`scripts/salin-ocr.mjs`, tidak di-commit ke git).

### Variabel Lingkungan

Buat `web/.env.local` (diabaikan oleh `.gitignore`):

| Variabel | Keterangan |
| --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | URL dasar backend (mis. `http://localhost:8080` atau `https://api-1nama.xevora.me`). Jika kosong, frontend berjalan penuh dalam mode mock lokal (fitur khusus server seperti cuaca, statistik, dan kecamatan disembunyikan halus). |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Site key publik **Cloudflare Turnstile** dari dashboard Cloudflare (harus berpasangan dengan `TURNSTILE_SECRET_KEY` di backend). Jika kosong di lokal, dipakai site key uji Cloudflare. |

> Kedua variabel `NEXT_PUBLIC_*` ditanam saat `next build`, sehingga perubahan nilai memerlukan build ulang.

---

## Perintah Pengembangan & Pengujian

```powershell
npm run dev          # Server pengembangan di http://localhost:3000
npm run lint         # ESLint
npm run typecheck    # next typegen && tsc --noEmit
npm run test         # Vitest (149 uji unit: mesin aturan, OCR, bukti lokal, graf transit, PDF, .ics, skema API, peta)
npm run test:e2e     # Playwright E2E (52 uji: skenario A/B/C, privasi, CSP, PWA, axe WCAG 2.2 AA)
npm run build        # Build produksi (output standalone)
```

> Secara bawaan `npm run test:e2e` menggunakan Microsoft Edge (`channel: msedge`) melawan build produksi mode mock di port `3100`. Di lingkungan tanpa Edge, jalankan dengan `PW_CHANNEL=chromium` setelah `npx playwright install chromium`.

### Skrip Pembaruan Data

```powershell
npm run rute         # Hitung ulang garis jalan OSRM antarkantor ke lib/data/rute-kantor.json
npm run transit      # Ekstrak halte TransJakarta (GTFS) & stasiun rel terdekat ke lib/data/transit-kantor.json
npm run graf-transit # Bangun graf jaringan transit Jabodetabek (TJ, JakLingko, KRL, MRT, LRT) ke public/data/graf-transit.json
npm run seed         # Sinkronkan 21 kantor ke ../plan/api/seed-kantor-dki.json
npm run jalan        # Perbarui SVG jalan utama Jakarta untuk peta Beranda
npm run peeps        # Susun ulang sprite ilustrasi warga
```

---

## Deploy (Docker / Coolify)

`web/Dockerfile` membangun image produksi standalone (Node 24, port `3000`):

1. Di Coolify, pilih Build Pack **Dockerfile**, **Base Directory** `/web`, **Dockerfile Location** `/Dockerfile`, port `3000`.
2. Pasang `NEXT_PUBLIC_API_BASE_URL` dan `NEXT_PUBLIC_TURNSTILE_SITE_KEY` sebagai **Build Variable** (bukan runtime-only).
3. Pastikan domain frontend terdaftar di `CORS_ORIGINS` pada backend (`api/`).
4. Jika menggunakan proxy Cloudflare, nonaktifkan *"Managed robots.txt"* agar `app/robots.ts` dan sitemap tampil bersih di audit SEO.
