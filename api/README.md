# Satu Nama API

Backend publik anonim untuk **Satu Nama** (Techcomfest 2027 · Smart Governance & Public Service · SDG 16).  
Seluruh endpoint mengikuti kontrak OpenAPI 3.1 versi **`1.3.0`** ([openapi.yaml](openapi.yaml), sinkron dengan [../plan/api/openapi.yaml](../plan/api/openapi.yaml)).

- **Dokumentasi Interaktif (Scalar):** `GET /docs`
- **Spesifikasi OpenAPI:** `GET /openapi.yaml`
- **Health Check:** `GET /healthz`

---

## Stack & Arsitektur

- **Runtime & Framework:** Node.js 22+, TypeScript, Hono, Zod
- **Basis Data:** PostgreSQL (Supabase / Neon di produksi) via Drizzle ORM, dengan **PGlite** in-process untuk pengembangan & pengujian lokal tanpa instalasi Postgres
- **Pengujian:** Vitest + Ajv OpenAPI 3.1 contract validator

### Prinsip Privasi & Keamanan

- **Zero-PII:** Server tidak pernah meminta, menerima, atau menyimpan nama warga, NIK, nomor KK, alamat rumah, foto dokumen, ataupun teks bebas. Permintaan dengan kolom atau parameter query tak dikenal ditolak dengan `400 VALIDASI`.
- **Log & Database Bersih:** Log HTTP hanya mencatat `METODE PATH STATUS DURASI` tanpa IP, `User-Agent`, token, atau isi body.
- **Anti-Spam Berlapis:** Verifikasi token **Cloudflare Turnstile** (`403 TURNSTILE_GAGAL`; kunci uji Cloudflare ditolak saat `NODE_ENV=production`) dengan timeout 5 detik, dilanjutkan **rate limiter atomik** berbasis HMAC-SHA256 bergaram harian WIB (`1 laporan/kantor/hari` dan `10 laporan/jam/jaringan`).
- **Ambang Anonimitas:** Indeks kantor dan agregasi statistik hanya menampilkan persentase/lama rata-rata jika jumlah laporan memenuhi ambang minimal (`INDEKS_MIN_LAPORAN`, default `5`).
- **Keandalan & Keamanan Respons:** Proxy BMKG memakai cache TTL 30 menit, *singleflight deduplication*, *backoff* 60 detik saat upstream error, dan fallback `tersedia: false`. Endpoint dinamis (`/v1/kantor*`, `/v1/statistik`, `/v1/ekspor`) mengirim `Cache-Control: no-store` agar pembaruan indeks dan status buka WIB selalu segar; ekspor CSV dilindungi dari *formula injection*; seluruh respons memuat `X-Content-Type-Options: nosniff` dan `Referrer-Policy: no-referrer`.

---

## Daftar Endpoint

| Metode & Path | Parameter Query | Deskripsi |
| --- | --- | --- |
| `GET /healthz` | — | Cek konektivitas server dan basis data (`{ ok: true }`) |
| `GET /docs` | — | Dokumentasi API interaktif Scalar |
| `GET /openapi.yaml` | — | Spesifikasi OpenAPI 3.1 (`1.3.0`) |
| `GET /v1/meta` | — | Metadata tanggal cek data, ambang indeks, dan penanda simulasi |
| `GET /v1/wilayah` | — | Daftar 5 kota administrasi DKI Jakarta beserta titik pusat |
| `GET /v1/wilayah/kecamatan` | `q`, `kota` | Pencarian 42 kecamatan DKI Jakarta yang dipetakan ke kota & `kantorIds` (termasuk MPP) |
| `GET /v1/kantor` | `kota`, `jenis` (berulang) | Daftar 21 kantor DKI + indeks warga, titik transit (TJ/KRL/MRT/LRT), kode `ADM4`, dan `statusBuka` WIB real-time |
| `GET /v1/kantor/{id}` | — | Detail satu kantor layanan termasuk indeks & `statusBuka` WIB |
| `GET /v1/berkas` | `jenis` (wajib), `jalur`, `kota` | Checklist berkas persyaratan per instansi (termasuk gabungan Dukcapil + BPJS untuk `mpp`) |
| `GET /v1/cuaca` | `kantorId` **atau** `kota` | Prakiraan cuaca **BMKG** per kelurahan (`ADM4`) + peringatan map kedap air (`peringatanBerkas`) |
| `GET /v1/libur` | `tahun` (`2026` / `2027`) | Kalender hari libur nasional & cuti bersama **SKB 3 Menteri** |
| `GET /v1/statistik` | `kota`, `jenis` (berulang) | Agregasi anonim SDG 16 (`ringkasan`, `perKota`, `perJenis` vs SLA resmi, `sebaranPungli`, `trenBulanan`) |
| `GET /v1/ekspor` | `format` (`json` / `csv`), `kota`, `jenis` | Ekspor Open Data indeks per kantor berlisensi **CC BY 4.0** |
| `GET /v1/hak-warga` | `jenis` | Kartu Hak Warga per instansi (tarif resmi, dasar hukum, panduan loket, kanal pengaduan) |
| `POST /v1/laporan` | Body JSON ketat | Kirim laporan pengalaman warga anonim (Turnstile + rate limit) dan kembalikan perubahan indeks sebelum/sesudah |

---

## Menjalankan Secara Lokal

```powershell
cd api
Copy-Item .env.example .env
npm install
npm run seed
npm run dev
```

Server berjalan di `http://localhost:8080`.  
Secara bawaan `.env.example` menggunakan `DATABASE_URL=pglite://./data/local.pg` sehingga dapat langsung dijalankan tanpa menginstal PostgreSQL. Untuk PostgreSQL nyata (Supabase/Neon/Docker), isi `DATABASE_URL=postgresql://...` di `.env`.

### Perintah Seed & Reset Data Demo

- **Seed idempoten** (memperbarui data wilayah, 21 kantor, transit, ADM4, berkas, dan baris simulasi sambil mempertahankan laporan nyata `simulasi=false`):
  ```powershell
  npm run seed        # lokal (tsx)
  npm run seed:prod   # produksi (dist/db/seed.js)
  ```
- **Reset penuh untuk demo juri** (mengembalikan tabel `laporan` dan `rate_limit` ke keadaan seed awal: Sudin Dukcapil Jakarta Timur = 24 laporan, 92%, 4,0 hari, tersebar 4 bulan):
  ```powershell
  npm run seed:reset       # lokal
  npm run seed:reset:prod  # produksi
  ```

---

## Pengujian

```powershell
npm run typecheck
npm run build
npm test
```

Rangkaian pengujian terdiri dari **5 berkas uji (38 kasus uji)**:
- `indeks.test.ts`: rumus indeks warga (`24 -> 25` / `92% -> 88%`, `n < 5`, validasi bulan WIB).
- `config.test.ts`: validasi env produksi dan penolakan kunci uji Turnstile saat `NODE_ENV=production`.
- `domain-v12.test.ts`: `statusBuka` WIB & hari libur nasional, layanan cuaca BMKG (cache TTL, singleflight, fallback), pencarian 42 kecamatan, dan anti-injeksi CSV.
- `app.test.ts`: integrasi seluruh 11 endpoint `/v1/*`, header keamanan & cache (`no-store`), penolakan kolom/query tak dikenal (`400 VALIDASI`), Turnstile (`403 TURNSTILE_GAGAL`), rate limit harian/per jam + uji paralel atomik (`429`), ambang privasi statistik (`n < 5`), moderasi (`ditandai`), dan audit privasi log & DB.
- `contract.test.ts`: paritas byte-for-byte `openapi.yaml` dengan `../plan/api/openapi.yaml` serta validasi respons terhadap skema OpenAPI 1.3.0 via Ajv.

---

## Variabel Lingkungan

| Variabel | Wajib | Default | Keterangan |
| --- | --- | --- | --- |
| `NODE_ENV` | Tidak | `development` | `development`, `test`, atau `production` |
| `PORT` | Tidak | `8080` | Port HTTP untuk Node / Coolify |
| `DATABASE_URL` | Ya (prod) | `pglite://./data/local.pg` | URI PostgreSQL (`postgresql://...`) atau `pglite://` |
| `TURNSTILE_SECRET_KEY` | Ya (prod) | Kunci uji Cloudflare | Secret key Turnstile asli wajib di produksi; kunci uji (`1x…`/`2x…`/`3x…`) ditolak saat startup produksi |
| `CORS_ORIGINS` | Tidak | `http://localhost:3000,https://*.vercel.app` | Daftar origin dipisah koma (mendukung wildcard `*`) |
| `RATE_LIMIT_SALT` | Ya (prod) | Salt dev | String acak rahasia minimal 32 karakter untuk HMAC-SHA256 harian |
| `TRUSTED_IP_HEADER` | Opsional | *(kosong)* | Header IP proxy tepercaya (`cf-connecting-ip`, `x-real-ip`, `x-vercel-forwarded-for`). Jangan pakai `x-forwarded-for` mentah |
| `INDEKS_MIN_LAPORAN` | Tidak | `5` | Jumlah laporan minimal sebelum indeks dan persentase statistik tampil |
| `INDEKS_AMBANG_BEBAS_PUNGLI` | Tidak | `90` | Ambang persentase bebas pungli minimal untuk status `sesuai` |
| `DATA_DICEK_PADA` | Tidak | `2026-12-15` | Tanggal verifikasi data terakhir (`YYYY-MM-DD`) |

---

## Deploy

### Coolify / VPS (Docker)

1. Arahkan Coolify ke repositori dengan **Base Directory** `/api` dan build pack **Dockerfile**.
2. Sambungkan ke database **PostgreSQL** (Coolify Postgres, Supabase, atau Neon).
3. Isi variabel lingkungan produksi: `NODE_ENV=production`, `PORT=8080`, `DATABASE_URL`, `TURNSTILE_SECRET_KEY` (asli), `RATE_LIMIT_SALT` (acak ≥ 32 karakter), `CORS_ORIGINS`, dan `TRUSTED_IP_HEADER` (`cf-connecting-ip` atau `x-real-ip`).
4. Setelah deploy berhasil, jalankan `npm run seed:prod` (atau `npm run seed:reset:prod` untuk reset demo) dari terminal container atau lokal dengan `DATABASE_URL` produksi.
5. Health check otomatis tersedia di `/healthz` (terpasang di `Dockerfile`).

### Vercel

1. Buat project Vercel dengan **Root Directory** `api`.
2. Gunakan `DATABASE_URL` PostgreSQL eksternal (jangan gunakan `pglite://` di serverless).
3. Set `TRUSTED_IP_HEADER=x-vercel-forwarded-for` (atau `cf-connecting-ip` di belakang Cloudflare) serta seluruh variabel wajib produksi.
4. Jalankan `npm run seed` dari lokal mengarah ke `DATABASE_URL` produksi.
