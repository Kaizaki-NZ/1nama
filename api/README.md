# Satu Nama API

Backend publik anonim untuk **Satu Nama** (Techcomfest 2027 · SDG 16).
Kontrak API mengacu pada [../plan/api/openapi.yaml](../plan/api/openapi.yaml) versi `1.2.0`.

## Stack

- **Runtime & Framework**: Node.js + TypeScript + Hono + Zod
- **Basis data**: PostgreSQL (Neon / Supabase) via Drizzle ORM, dengan PGlite in-process untuk pengembangan lokal tanpa instal Postgres
- **Uji**: Vitest + Ajv OpenAPI contract validator

## Menjalankan secara lokal

```powershell
cd api
Copy-Item .env.example .env
npm install
npm run seed
npm run dev
```

Server berjalan di `http://localhost:8080`. Cek kesehatan: `GET http://localhost:8080/healthz`. Dokumentasi API interaktif (Scalar): `GET http://localhost:8080/docs` (spesifikasi OpenAPI: `/openapi.yaml`).

Secara bawaan `.env.example` memakai `DATABASE_URL=pglite://./data/local.pg` sehingga bisa langsung jalan tanpa Postgres eksternal. Untuk Postgres nyata (Neon, Supabase, atau Docker), isi `DATABASE_URL=postgresql://...` di `.env`.

## Perintah seed & reset data demo

- **Seed awal / idempoten** (memperbarui data kantor & berkas serta mereset baris simulasi sambil menjaga laporan nyata `simulasi=false`):
  ```powershell
  npm run seed
  ```
- **Reset penuh untuk demo juri** (mengembalikan `laporan` dan `rate_limit` ke keadaan seed awal: Sudin Dukcapil Jakarta Timur = 24 laporan, 92%, 4.0 hari):
  ```powershell
  npm run seed:reset
  ```

## Menjalankan uji

```powershell
npm run typecheck
npm test
```

Rangkaian uji mencakup:
- Uji unit rumus indeks warga (`24 -> 25` / `92% -> 88%`, `n < 5`, validasi bulan `Asia/Jakarta`).
- Uji unit domain v1.2 (`statusBuka` WIB & hari libur nasional, layanan cuaca BMKG dengan cache TTL 30 menit/singleflight/fallback, pencarian 42 kecamatan DKI, dan pengamanan sel CSV).
- Uji integrasi seluruh endpoint (`/v1/meta`, `/v1/wilayah`, `/v1/wilayah/kecamatan`, `/v1/kantor`, `/v1/berkas`, `/v1/cuaca`, `/v1/libur`, `/v1/statistik`, `/v1/ekspor`, `/v1/hak-warga`, `/v1/laporan`), validasi kolom tak dikenal (`400 VALIDASI`), Turnstile (`403 TURNSTILE_GAGAL`), kunci uji Turnstile ditolak di produksi, batas laju harian & per jam (`429 BATAS_HARIAN`, `429 TERLALU_SERING` + `Retry-After`), moderasi (`status = 'ditandai'`), dan audit privasi (`laporan` dan log bebas IP/UA/body).
- Uji kontrak otomatis langsung terhadap `../plan/api/openapi.yaml`.

## Variabel lingkungan

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `PORT` | Tidak (`8080`) | Port HTTP untuk mode Node/Coolify |
| `DATABASE_URL` | Ya (prod) | URI PostgreSQL (`postgresql://...`) atau `pglite://./data/local.pg` |
| `TURNSTILE_SECRET_KEY` | Ya (prod) | Secret key Cloudflare Turnstile; token diverifikasi ke `siteverify` sebelum laporan disimpan, gagal = `403 TURNSTILE_GAGAL`. Dev default: kunci uji yang selalu lolos. Di produksi kunci uji Cloudflare (`1x…`, `2x…`, `3x…`) ditolak saat server mulai |
| `CORS_ORIGINS` | Tidak | Daftar origin dipisah koma, mendukung wildcard (mis. `http://localhost:3000,https://*.vercel.app`) |
| `RATE_LIMIT_SALT` | Ya (prod) | String acak rahasia; dikombinasikan otomatis dengan tanggal WIB harian untuk HMAC-SHA256 |
| `TRUSTED_IP_HEADER` | Opsional | Header IP tepercaya dari proxy (`cf-connecting-ip`, `x-real-ip`, `x-vercel-forwarded-for`). Jangan gunakan `x-forwarded-for` mentah |
| `INDEKS_MIN_LAPORAN` | Tidak (`5`) | Jumlah minimal laporan sebelum indeks ditampilkan |
| `INDEKS_AMBANG_BEBAS_PUNGLI` | Tidak (`90`) | Ambang persen minimal untuk status `sesuai` |
| `DATA_DICEK_PADA` | Tidak (`2026-11-30`) | Tanggal cek data terakhir (`YYYY-MM-DD`) |

## Deploy

### Coolify / VPS (Docker)

1. Arahkan Coolify ke repositori dengan **Base Directory** = `/api` dan build pack **Dockerfile**.
2. Buat database **PostgreSQL** di Coolify (atau pakai Neon/Supabase) agar data tidak hilang saat redeploy.
3. Set variabel lingkungan di Coolify:
   - `NODE_ENV=production`
   - `PORT=8080`
   - `DATABASE_URL=postgresql://...`
   - `TURNSTILE_SECRET_KEY=...` (secret key asli dari dashboard Cloudflare; kunci uji ditolak bila `NODE_ENV=production`)
   - `RATE_LIMIT_SALT=...` (string acak rahasia minimal 32 karakter)
   - `CORS_ORIGINS=http://localhost:3000,https://*.vercel.app,https://domainmu.com`
   - `TRUSTED_IP_HEADER=cf-connecting-ip` (bila di belakang Cloudflare) atau `x-real-ip` (bila langsung di belakang Traefik/Caddy Coolify)
4. Setelah deploy pertama berhasil, buka terminal container di Coolify dan jalankan:
   ```sh
   npm run seed:prod
   ```
   (Untuk reset ulang data demo: `npm run seed:reset:prod`.)
5. Healthcheck sudah tersedia di `/healthz` (dan terpasang di `Dockerfile`).

### Vercel

1. Buat project Vercel dengan **Root Directory** = `api`.
2. Gunakan `DATABASE_URL` PostgreSQL eksternal (Neon/Supabase) — jangan gunakan `pglite://` di serverless Vercel.
3. Set `TRUSTED_IP_HEADER=x-vercel-forwarded-for` (atau `cf-connecting-ip` bila lewat Cloudflare).
4. Setelah deploy, jalankan `DATABASE_URL="postgresql://..." npm run seed` dari lokal untuk mengisi data awal.
