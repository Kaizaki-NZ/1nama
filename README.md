# Satu Nama

Platform penyelarasan nama dokumen kependudukan & pendidikan serta peta transparansi layanan publik DKI Jakarta.  
Dibangun untuk **Techcomfest 2027** — Kategori *Web Application*, Sub-Tema 1: **Smart Governance & Public Service (SDG 16)**.

- **Aplikasi Live:** [https://1nama.xevora.me](https://1nama.xevora.me)
- **Dokumentasi API Interaktif (Scalar):** [https://api-1nama.xevora.me/docs](https://api-1nama.xevora.me/docs)
- **Spesifikasi OpenAPI 3.1 (v1.3.0):** [https://api-1nama.xevora.me/openapi.yaml](https://api-1nama.xevora.me/openapi.yaml)

---

## Mengapa Satu Nama Dibangun?

Perbedaan satu huruf, spasi, singkatan, atau ejaan lama antara **Akta Kelahiran, Kartu Keluarga, KTP-el, Ijazah, dan BPJS Kesehatan** sering membuat warga gagal daftar sekolah, CPNS, beasiswa, atau layanan kesehatan. Karena alurnya tidak jelas, banyak warga salah mengira semua perbedaan nama harus sidang Pengadilan Negeri, bolak-balik antarinstansi, hingga rentan diminta pungutan liar atau menggunakan jasa calo.

**Satu Nama** membantu warga mengetahui perbedaan nama secara presisi, menentukan jalur hukum yang tepat tanpa bingung, merencanakan kunjungan kantor secara efisien, memahami hak layanan gratis, dan ikut mengawasi kualitas pelayanan publik secara anonim.

---

## Fitur Utama

| Modul | Rute | Ringkasan Kemampuan |
| --- | --- | --- |
| **Cek Nama & Pindai Lokal** | `/cek` | Kartu dokumen visual (Akta, KK, KTP-el, Ijazah, BPJS), perbandingan huruf/kata langsung, pencarian **42 kecamatan DKI Jakarta**, dan **Pindai Dokumen (OCR)** berbasis `tesseract.js` lokal di browser (tanpa unggah foto). |
| **Diagnosis & Mesin Aturan** | `/cek/diagnosis` | Validasi format nama (**Permendagri 73/2022**), *guardrail* bila Akta ≠ KK, pemisahan otomatis jalur **Pembetulan Dukcapil (Rp 0, tanpa sidang)** vs **Perubahan Nama (Pengadilan Negeri)**, serta skor keselarasan dokumen. |
| **Rute, Peta & Siap Berangkat** | `/cek/rute` | Layout split-screen dengan peta terkunci (*stay*), 4 layer tile peta (**Standar**, **Bersih**, **Gelap**, **Satelit**), tombol fokus kamera anti-numpuk, garis jalan OSRM antarkantor, perbandingan **Rute Biasa vs Rute Hemat via MPP DKI**, **4 opsi rute dari lokasi akurat warga** (**TransJakarta + JakLingko** dan **KRL/MRT/LRT se-Jabodetabek** 100% lokal dari graf GTFS + rel hingga Bogor, Depok, Bekasi, Cikarang, Tangerang, & Tangsel, plus fallback **Motor/Mobil** untuk luar Jabodetabek), **status buka real-time WIB**, **cuaca BMKG per kelurahan** + saran map kedap air, kalkulator tenggat sadar **hari libur nasional & cuti bersama SKB 3 Menteri (2026–2027)**, serta ekspor pengingat kalender **`.ics`**. |
| **Berkas, Surat & Hak Warga** | `/cek/berkas` | Checklist berkas per instansi, draf **Surat Permohonan** dan **SPTJM** siap cetak, **Unduh Paket Berkas PDF (A4)** yang dibuat sepenuhnya di browser (`pdf-lib`), dan **Kartu Hak Warga** lengkap dengan pasal hukum serta kanal pengaduan resmi. |
| **Pantau Progres & PWA** | `/progres` | Papan keselarasan dokumen + pelacak 5 tahap progres per kantor (tersimpan di `localStorage` perangkat) dan dukungan **PWA** untuk akses luring. |
| **Peta Transparansi & Statistik** | `/peta`, `/peta/[id]`, `/transparansi` | Peta interaktif **21 kantor layanan di 5 kota DKI Jakarta** lengkap dengan rute angkutan umum (TJ, JakLingko, KRL/MRT/LRT) & kendaraan dari lokasi warga saat *"Terdekat dariku"* aktif, halaman detail tiap kantor, dashboard agregasi transparansi **SDG 16**, dan unduh **Open Data CC BY 4.0 (CSV & JSON)**. |
| **Lapor Anonim & SP4N-LAPOR!** | `/lapor` | Wizard laporan pilihan terstruktur tanpa teks bebas, dilindungi **Cloudflare Turnstile** dan batas laju harian/per jam, langsung memperbarui indeks kantor, menyiapkan draf resmi siap salin ke **SP4N-LAPOR! (`lapor.go.id`)**, plus alat lokal **Siapkan Foto Bukti** (hapus metadata EXIF & sensor cepat di browser). |

---

## Arsitektur *Privacy by Design* (Zero-PII)

Privasi warga adalah prinsip utama sejak perancangan:

- **100% di Perangkat Warga (Browser):** Seluruh nama dokumen, hasil perbandingan huruf, foto pindai OCR (`tesseract.js` Web Worker dari aset self-hosted `/ocr/`), draf surat/SPTJM, pembuatan PDF (`pdf-lib`), file `.ics`, progres pribadi (`localStorage`), dan titik GPS browser **tidak pernah dikirim ke server mana pun** — diperkuat dengan *Content Security Policy* (`connect-src`) yang ketat.
- **Laporan Anonim Tanpa Teks Bebas:** Backend hanya menerima pilihan terstruktur (`kantorId`, `kategori`, `layanan`, `bulan`, `lamaHari`, `kisaranRp`, `turnstileToken`) dan menolak kolom asing dengan `400 VALIDASI`.
- **Perlindungan Identitas Pelapor:** Tidak ada login, tidak ada IP/User-Agent yang disimpan di tabel `laporan` maupun log server. Pembatasan anti-spam (`1 laporan/kantor/hari WIB` & `10/jam/jaringan`) memakai hash **HMAC-SHA256** dengan garam harian (`RATE_LIMIT_SALT + tanggal WIB`) dan terhapus otomatis saat kedaluwarsa. Indeks kantor dan statistik hanya ditampilkan setelah memenuhi ambang minimal **5 laporan**.

---

## Arsitektur & Tech Stack

```text
Browser Warga (Next.js 16 + React 19 + Tailwind CSS 4)
├── Mesin aturan nama, diff huruf/kata, OCR lokal, PDF, .ics, GPS lokal (100% di browser)
└── Panggilan baca/tulis ketat via OpenAPI 1.3.0 (tanpa PII, credentials: omit)
        │
        ▼
Backend Publik Anonim (Node.js + TypeScript + Hono + Zod + Drizzle ORM)
├── PostgreSQL (Supabase / Neon di produksi · PGlite in-process untuk lokal)
├── Proxy Cuaca BMKG (cache TTL 30 mnt, singleflight, backoff, fallback aman)
├── Kalender Libur Nasional SKB 3 Menteri (2026–2027) & status buka WIB
└── Anti-spam Cloudflare Turnstile + HMAC Rate Limiter atomik
```

| Lapisan | Teknologi |
| --- | --- |
| **Frontend (`web/`)** | Next.js 16 (App Router, `output: standalone`), React 19, TypeScript, Tailwind CSS 4, Zustand, Leaflet + `react-leaflet`, `tesseract.js` + `@tesseract.js-data/ind`, `pdf-lib`, Motion, GSAP, Lenis, PWA (`sw.js`) |
| **Backend (`api/`)** | Node.js 22+, TypeScript, Hono, Zod, Drizzle ORM, PostgreSQL (`pg`) / PGlite, Scalar API Reference |
| **Data Terbuka & Peta** | OpenStreetMap (ODbL), OSRM, GTFS TransJakarta (CC BY 4.0), BMKG Open Data (`api.bmkg.go.id`), SKB 3 Menteri |
| **Pengujian** | Vitest (unit & integrasi), Ajv (validasi kontrak OpenAPI 3.1), Playwright (E2E, privasi jaringan, CSP, offline/PWA), `@axe-core/playwright` (WCAG 2.2 AA) |
| **Deployment** | Docker multi-stage (`web/Dockerfile`, `api/Dockerfile`) di Coolify + PostgreSQL Cloud (Supabase) |

---

## Struktur Repositori

```text
SatuNama/
├── README.md                 # Dokumen utama ini
├── web/                      # Aplikasi frontend Next.js 16 (lihat web/README.md)
├── api/                      # Backend API Hono + Drizzle + OpenAPI 1.3.0 (lihat api/README.md)
├── plan/                     # Dokumen PRD, arsitektur, kontrak OpenAPI, & data seed
│   ├── api/openapi.yaml      # Kontrak OpenAPI 3.1 (v1.3.0)
│   └── api/seed-kantor-dki.json
├── docs/                     # Product brief, user flow, spesifikasi rule engine, skenario demo juri
├── design/                   # Dokumentasi sistem desain & rujukan evolusi antarmuka
├── prototype/                # Arsip prototipe statis awal (HTML/JS)
└── Konsep MVP Web ... 2027.md # Konsep awal tim
```

---

## Menjalankan Secara Lokal

Prasyarat: **Node.js 22+** dan **npm 10+**.

### 1. Jalankan Backend (`api/`)

Secara bawaan `.env.example` memakai **PGlite** lokal sehingga backend bisa langsung berjalan tanpa instalasi PostgreSQL eksternal:

```powershell
cd api
Copy-Item .env.example .env
npm install
npm run seed
npm run dev
```

Backend aktif di `http://localhost:8080` (Dokumentasi Scalar: `http://localhost:8080/docs`, health check: `http://localhost:8080/healthz`).  
Detail konfigurasi PostgreSQL, reset data demo, dan deploy ada di [api/README.md](api/README.md).

### 2. Jalankan Frontend (`web/`)

Di terminal baru:

```powershell
cd web
Copy-Item .env.example .env.local
# Isi NEXT_PUBLIC_API_BASE_URL=http://localhost:8080 di web/.env.local
npm install
npm run dev
```

Frontend aktif di `http://localhost:3000`. Jika `NEXT_PUBLIC_API_BASE_URL` dikosongkan, frontend tetap dapat dijalankan penuh dalam mode mock lokal. Detail perintah dan skrip data ada di [web/README.md](web/README.md).

---

## Skenario Demo Juri

Tersedia 3 skenario praisi yang dapat langsung dibuka melalui tautan berikut (panduan naskah lengkap ada di [docs/06-skenario-demo-juri.md](docs/06-skenario-demo-juri.md)):

1. **Skenario A — Pembetulan tanpa sidang (Dukcapil + Sekolah):** `/cek?contoh=a`  
   Beda spasi dan 1 huruf (*Nur Hidayah* vs *Nurhidayah* / *Nur Hidayat*), jalur Rp 0 di Dukcapil + Surat Keterangan Sekolah, perbandingan Rute Hemat MPP, cuaca BMKG, Kartu Hak Warga, paket PDF, dan pengingat `.ics`.
2. **Skenario B — Beda kata / Perubahan Nama (Pengadilan Negeri):** `/cek?contoh=b`  
   Warga dapat memilih menyelaraskan ke Akta atau menempuh penetapan Pengadilan Negeri lengkap dengan biaya panjar resmi dan panduan Posbakum.
3. **Skenario C — Ejaan lama di Ijazah & Lapor Anonim:** `/cek?contoh=c`  
   Ejaan lama (*Soekarno* vs *Sukarno*) → dilanjutkan ke `/peta`, `/transparansi`, dan simulasi kirim laporan di `/lapor` (Sudin Dukcapil Jakarta Timur langsung berubah dari `24 laporan · 92%` menjadi `25 laporan · 88%` dan menghasilkan draf SP4N-LAPOR!).

---

## Pengujian & Jaminan Mutu

| Cakupan | Perintah | Cakupan Uji |
| --- | --- | --- |
| **Backend (`api/`)** | `cd api; npm run typecheck; npm test` | 38 uji Vitest (rumus indeks, domain WIB/libur/BMKG/kecamatan/CSV, integrasi 11 endpoint, keamanan privasi log & DB, rate limit paralel atomik, guard produksi Turnstile, serta validasi otomatis terhadap OpenAPI 1.3.0 via Ajv). |
| **Frontend Unit (`web/`)** | `cd web; npm run typecheck; npm run lint; npm test` | 150 uji Vitest (mesin aturan Permendagri 73/2022, diff huruf/kata, ekstraksi nama OCR, alat bukti lokal hapus EXIF, graf rute transit se-Jabodetabek, generator PDF & `.ics`, validasi skema Zod & URL aman, util peta/rute/transit, invalidasi cache). |
| **Frontend E2E (`web/`)** | `cd web; npm run test:e2e` | 52 uji Playwright (skenario A/B/C, audit privasi jaringan 0 kebocoran termasuk Pindai OCR, CSP, tema terang/gelap, PWA luring, unduh PDF, dan **0 pelanggaran WCAG 2.2 AA** via `axe-core`). |

---

## Atribusi Data & Disclaimer

- **Bukan Situs Resmi Pemerintah:** Satu Nama adalah purwarupa lomba Techcomfest 2027 untuk informasi publik dan bukan nasihat hukum maupun situs resmi instansi pemerintah. Persyaratan dan tarif resmi selalu dikonfirmasi ke instansi tujuan.
- **Data Simulasi & Verifikasi:** Alamat, koordinat, dan jam layanan 21 kantor DKI Jakarta telah dicocokkan terhadap rujukan resmi/OpenStreetMap, sementara indeks laporan awal ditandai jelas dengan label **"Data simulasi"** untuk keperluan demonstrasi.
- **Kredit & Lisensi Terbuka:** Peta © kontributor OpenStreetMap (ODbL); Data cuaca publik dari BMKG; Data halte dari GTFS TransJakarta (CC BY 4.0); Foto suasana layanan dari Wikimedia Commons (CC BY-SA 4.0); Figur warga dari Open Peeps oleh Pablo Stanley (CC0); Huruf Onest & JetBrains Mono (SIL OFL).
