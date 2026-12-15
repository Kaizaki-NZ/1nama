# Serah terima frontend · 15 Desember 2026

Dokumen ini untuk teman yang melanjutkan `web/` sementara. Isinya: keadaan kode di `main` per 15 Des 2026, termasuk Beranda baru dari [plan/10](10-penyampaian-dan-gulir.md) (lihat §10; keputusan K-17 sampai K-19 masih terbuka), cara menjalankan, apa yang sudah jalan, apa yang belum, dan jebakan yang sudah ditemukan. Aturan proyek tetap di [AGENTS.md](../AGENTS.md); dokumen ini tidak menggantikannya.

**Dokumen ini diperbarui di setiap perubahan.** Siapa pun yang mengubah `web/` (atau data yang dipakai `web/`) memperbarui bagian yang terdampak di sini, termasuk kepala dokumen dan jumlah uji, lalu menambah satu baris di §10, pada akhir setiap pekerjaan dan dalam commit yang sama. Pekerjaan yang belum di-commit tetap dicatat di §10 dengan keterangan cabangnya.

## 1. Mulai dari sini

Baca berurutan, kira-kira satu jam:

1. [AGENTS.md](../AGENTS.md): tujuh aturan yang tidak boleh dilanggar (privasi nama, mesin aturan murni, Lapor tanpa teks bebas, data bersumber, bukan situs resmi, WCAG 2.2 AA, kontrak dulu).
2. Dokumen ini.
3. [01-prd.md](01-prd.md) bagian 4–5, lalu [02-arsitektur-informasi.md](02-arsitektur-informasi.md) untuk rute dan state per layar.
4. [08-keputusan.md](08-keputusan.md) untuk keputusan yang sudah diambil. Jangan mengubah hal yang sudah berstatus "Diputuskan" tanpa bicara dengan pemilik proyek.
5. [07-roadmap-dan-dod.md](07-roadmap-dan-dod.md) §3 untuk definisi selesai.

## 2. Menjalankan

```powershell
cd web; npm install
cd web; npm run dev          # http://localhost:3000
cd web; npm run test         # Vitest, saat ini 115 uji lulus
cd web; npm run lint
cd web; npm run typecheck
cd web; npm run build        # build produksi (output standalone untuk Docker)
```

Variabel lingkungan ada satu, `NEXT_PUBLIC_API_BASE_URL`. Buat sendiri `web/.env.local` berisi `NEXT_PUBLIC_API_BASE_URL=https://api-1nama.xevora.me` (staging API teman backend). Bila dikosongkan, frontend memakai mock di `lib/api/` dan tetap bisa dipakai penuh. File env **tidak pernah** di-commit; `.gitignore` sudah menolak `.env*`, `*.env`, `env`, dan `env (*)`.

Skenario demo juri bisa dimuat lewat URL: `/cek?contoh=a`, `/cek?contoh=b`, `/cek?contoh=c` (lihat [docs/06](../docs/06-skenario-demo-juri.md)).

## 3. Peta kode

| Folder | Isi |
| --- | --- |
| `web/app/page.tsx` | Beranda. Sejak 15 Des 2026 (plan/10): `Cerita` (hero Figma + bab peta, dokumen, rute, biaya dalam satu panggung menempel) → `CobaSendiri` → `EmpatLangkah` (panel visual menempel) → `PertanyaanWarga` → `IstilahTanya` → ajakan, plus `IndeksBagian`. Seksi lama (Lima Dokumen + Meja Huruf, pita tarif, Tiga Jalan, Marquee) tidak dipasang tetapi filenya tetap |
| `web/app/(alat)/` | Semua halaman alat dengan header `TopBar`: `cek`, `cek/diagnosis`, `cek/rute`, `cek/berkas`, `peta`, `lapor`, `progres`, `tentang` |
| `web/features/<fitur>/` | Komponen per fitur: `cek`, `peta`, `lapor`, `progres`. Di `progres`: `ProgresView` (tiga keadaan: kosong, siap mulai, berjalan), `PapanDokumen` (papan keselarasan berupa ubin dokumen), `JalurStatus` (lima status berikon, ikon status, legenda "Arti tiap status"), `TandaiSelesai`. Gambar dokumen bersama di `components/nama/ikon-dok.ts` |
| `web/components/ui/` | Komponen bersama. Navigasi: `nav.tsx` (satu-satunya daftar menu, dipakai desktop dan Tab Bar), `NavUtama`, `TabBar`, `TombolKembali`, `LangkahAlur` (empat tombol langkah Cek Nama di awal isi halaman alur; langkah 2–4 terkunci sampai ada nama di dua dokumen dan persetujuan dicentang) |
| `web/components/beranda/` | Bagian-bagian Beranda. Gerak gulir semuanya di `BerandaScroll.tsx` (GSAP, dibaca dari atribut `data-*`). `KartuIntip.tsx`: kartu KK yang bisa diintip menjadi KTP-el |
| `web/lib/rules/` | Mesin aturan nama. Murni, tanpa React atau API browser. Setiap perubahan perilaku membawa uji di `rules.test.ts` |
| `web/lib/data/kantor.ts` | Data 21 kantor lima kota, koordinat (`LOKASI`), checklist, indeks simulasi. Tiap kantor punya `kota` (letaknya); `kantorDi(kota)` memuat MPP DKI untuk rute semua kota, sedangkan `semuaKantor()` mengelompokkan per letak (MPP hanya di Jakarta Selatan) |
| `web/lib/data/rute-kantor.json` | Garis jalan antarkantor, hasil `npm run rute` (OSRM). Jangan diedit tangan |
| `web/lib/api/` | Klien `GET /v1/kantor` dan `POST /v1/laporan`, beserta mock saat env kosong |
| `web/lib/peta/rute.ts` | Dekoder polyline, `ruasAntara`, `ruteUrut`, tautan Google Maps |
| `web/stores/` | Zustand: `cek.ts` (isian Cek Nama, kunci `satunama:v1:cek`), `progres.ts`. Semua hanya di `localStorage` perangkat warga |
| `web/scripts/` | `rute-kantor.mjs` (`npm run rute`), `seed-kantor.mts` (`npm run seed`), `jalan-utama.mjs` (`npm run jalan`: SVG jalan utama Jakarta untuk peta Beranda), `build-peeps.mjs` |
| `plan/api/openapi.yaml` | Kontrak API. Frontend hanya memanggil endpoint yang ada di sini |
| `plan/api/seed-kantor-dki.json` | 21 kantor lima kota untuk dimasukkan teman backend (hasil `npm run seed`) |

## 4. Yang sudah jalan

| Fitur | Rute | Catatan |
| --- | --- | --- |
| Beranda | `/` | Hero (benang Nur Hidayah ke logo), Lima Dokumen dengan KartuIntip (lensa cair), Meja Huruf, pita tarif (hitung turun Rp 150.000 → Rp 0, alur tiga langkah bila diminta bayar), tiga jalan, ajakan. Seksi Lima Dokumen, Biaya, dan Tiga Jalan masing-masing setinggi satu layar |
| Data & dokumen | `/cek` | Visual-first sejak 15 Des 2026 (tanpa wizard): kartu dokumen yang menyerupai dokumennya (kop; baris NIK/No. KK terkunci "tidak diminta"; baris Nama tempat mengetik), huruf yang beda menyala langsung di kartu dibanding acuan, Letak nama dan "Diterbitkan di luar Jakarta" per kartu, BPJS opsional, lalu baris domisili/keperluan/tenggat berikon dan bilah aksi (menempel di desktop). `?contoh=` dan tombol Skenario A/B/C mengisi semuanya |
| Diagnosis | `/cek/diagnosis` | Komparator huruf, jalur, guardrail Akta ≠ KK (R1), skor (R3) |
| Rute & peta | `/cek/rute` | Urutan kantor bernomor, garis jalan OSRM, jarak dan waktu per ruas, Rute Hemat lewat MPP (R4), cek tenggat (R5), tombol Google Maps |
| Berkas & surat | `/cek/berkas` | Checklist per kantor, draf surat permohonan, cetak |
| Peta Transparansi | `/peta` | 21 kantor, pin berikon per jenis dan berwarna per status indeks, legenda, filter, tampilan daftar |
| Lapor | `/lapor` dan dialog dari kartu kantor | Wizard pilihan saja, batas harian, draf SP4N-LAPOR!, widget Turnstile (tak terlihat kecuali perlu tantangan) sebelum Kirim |
| Pantau progres | `/progres` | Visual-first sejak 15 Des 2026: papan dokumen gelap di atas (angka besar "x dari y dokumen cocok", ubin Akta/KK/KTP/Ijazah bertanda Acuan, ✓ Cocok, atau ≠ Masih beda, yang berganti saat nama baru disimpan), lalu satu kartu per kantor (ikon kantor, nama kantor kota domisili; kartu yang sedang dikerjakan berkop gelap "Sekarang", yang selesai hijau) dengan jalur lima status berikon dan satu tombol status berikutnya ("Berkas sudah siap", "Sudah diserahkan", "Sedang diproses", "Sudah selesai"); "Ubah status atau tanggal" untuk koreksi atau tanggal mundur. Riwayat bertanggal per kartu, lembar Tandai selesai, ajakan lapor, legenda status (desktop), hapus data. Keadaan siap mulai menampilkan papan dan kartu kantor yang akan dipantau |
| Tentang & sumber | `/tentang` | Daftar rujukan resmi |
| Tema | semua | Terang/gelap, tanpa kedip |
| Deploy | `web/Dockerfile` | Image standalone untuk Coolify; lihat §7 |

## 5. Yang belum, urut prioritas

1. ~~Draf SPTJM~~ Selesai 4 Des 2026: `lib/surat/model.ts` + `features/cek/DrafBerkas.tsx` (surat permohonan, SPTJM, salin, cetak).
2. ~~Playwright~~ Terpasang 4 Des 2026: `web/e2e/` (43 uji per 15 Des 2026: skenario A/B/C, Pantau Progres (mulai, maju per status, tandai selesai, muat ulang, hapus), privasi termasuk "Coba sendiri", tema, offline ubin peta, CSP, axe terang dan gelap, gerak dikurangi, fokus Tab ke bab cerita). Belum tercakup: uji offline "API mati → data cadangan" (butuh build dengan `NEXT_PUBLIC_API_BASE_URL`) dan uji kontrak terhadap staging.
3. ~~Audit axe dan Lighthouse~~ Dijalankan 4 Des 2026. axe: 0 pelanggaran di 10 rute × 2 tema (pin peta bertumpuk memakai pengecualian WCAG 2.5.8 "Equivalent", padanannya tampilan Daftar). Lighthouse ponsel: aksesibilitas/praktik/SEO 96–100, CLS 0. Sisa: performa Beranda 63–73 (bundel gsap + lenis + ilustrasi ±150 KB, TBT 0,4–0,8 s) dan peta 69–87 (LCP adalah ubin OSM).
4. **Endpoint kontrak yang belum dipakai**: `GET /v1/wilayah`, `GET /v1/kantor/{id}`. (`/v1/meta` dan `/v1/berkas` sudah dipakai sejak 4 Des 2026 lewat `lib/api/meta.ts`, `lib/api/berkas.ts`, skema Zod di `lib/api/skema.ts`; cadangan lokal bila server gagal.) Detail kantor juga masih dari file lokal; dari API baru indeksnya.
5. ~~"Letak nama di dokumen"~~ Selesai 4 Des 2026: `components/nama/LetakNama.tsx`, data di `lib/data/letak-nama.ts`. Bagan perlu dicocokkan dengan blanko asli.
6. ~~Turnstile asli~~ Kode terpasang 15 Des 2026 (T3). Tinggal mengisi `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (frontend, saat build) dan `TURNSTILE_SECRET_KEY` (backend) dari dashboard Cloudflare. Tanpa site key, frontend memakai site key uji yang tokennya ditolak backend ber-secret asli; backend ber-`NODE_ENV=production` menolak start bila secret masih kunci uji.
7. **Data kantor**. Sejak 4 Des 2026 (`b1858e2`) alamat, jam layanan, dan koordinat OpenStreetMap 21 kantor di lima kota sudah dicek dan `simulasi: false`. Semua masih `terverifikasi: false` karena SLA dan tarif belum dicocokkan ke maklumat standar pelayanan tiap kantor; UI memberi label "Perkiraan". Setelah mengubah koordinat, jalankan `npm run rute`, lalu `npm run seed`.
8. **Angka skala masalah (T9)**: pemilik proyek mengisi `angka`, `keterangan`, `sumber`, `dicekPada` di `lib/data/skala-masalah.ts` dari sumber yang bisa diverifikasi. Blok Beranda baru tampil di produksi setelah semua butir lengkap.
9. Pindai OCR (F11, P2, opsional).
9. Uji di ponsel asli (satu Android, satu iPhone), termasuk tekan-dan-tahan KartuIntip di Beranda.
10. **Seksi Beranda di ponsel**: Lima Dokumen setinggi ±1.010 px di layar 812 px, jadi di ponsel satu seksi masih lebih dari satu layar. Di laptop dan desktop (1280×720 ke atas) sudah pas.
11. **Performa Beranda** (T8, 15 Des 2026): Lighthouse ponsel lokal 71. Langkah berikut yang paling berpengaruh: memuat GSAP/Lenis lewat `import()` setelah LCP dan mengurangi 384 elemen SVG di panggung Cerita (21 pin, label, rute). Keduanya berisiko pada transisi hero → peta, jadi belum dilakukan.
12. **Performa KartuIntip** belum diukur di Lighthouse; lensa memakai filter SVG per bingkai saat kursor bergerak (loop berhenti sendiri saat diam).

## 6. Jebakan yang sudah ditemukan

- **Leaflet dan halaman yang dibuka lagi.** Next 16 menyimpan halaman yang ditinggalkan dalam keadaan tersembunyi lalu menampilkannya lagi. react-leaflet gagal dengan "Map container is being reused". Setiap peta wajib dibungkus `usePetaTerpasang()` (lihat `features/peta/usePetaTerpasang.ts`, dipakai `PetaLeaflet` dan `PetaRute`).
- **`hidden md:inline-flex` tidak bekerja pada `Button`.** Kelas `.inline-flex` dari gaya dasar tombol muncul setelah `.hidden` di CSS. Pakai `max-md:hidden` atau `max-xl:hidden`.
- **Tinggi header tetap**: 64 px di ponsel, 72 px mulai `md`. Tinggi layar Peta Transparansi dihitung dari angka ini; ubah keduanya bersamaan.
- **`NEXT_PUBLIC_API_BASE_URL` ditanam saat build**, bukan dibaca saat server jalan. Mengubahnya butuh build ulang.
- **CSS HMR kadang basi** (kelas baru tidak muncul, garis rute jadi biru bawaan Leaflet). Matikan dan jalankan ulang `npm run dev`.
- **Warna hanya lewat token** (`bg-panel`, `text-muted`, `fill-accent`). Tidak ada hex di komponen. Logo "Satu S" di `components/ui/Logo.tsx` juga memakai token, jadi ikut tema.
- **Header sama di semua halaman.** Menu diambil dari `components/ui/nav.tsx`. Jangan membuat menu khusus per halaman; dulu itu membingungkan pengguna.
- **Logo dan menu tidak boleh bergeser antarhalaman.** `SiteHeader` (Beranda) dan `TopBar` (halaman lain) memakai grid yang sama: `grid-cols-[1fr_auto]`, mulai `md` `grid-cols-[1fr_auto_1fr]`. Logo selalu paling kiri; tombol Kembali di TopBar ada di kanan logo setelah garis pemisah. Mengubah salah satu header berarti mengubah keduanya.
- **ScrollTrigger `snap` bentrok dengan Lenis.** Snap menulis posisi gulir sendiri sementara Lenis masih menuju targetnya, sehingga posisi ditarik balik ke tahap sebelumnya. Panggung `Cerita` sengaja tanpa snap. Saat menguji gulir dengan skrip, `window.scrollTo` biasa juga dilawan Lenis; uji dengan gulir roda atau lewat `scrollToTarget`.
- **Garis SVG dengan `vector-effect: non-scaling-stroke` tidak bisa digambar dengan `getTotalLength()`.** Panjang terukur tidak cocok dengan dash. Pakai `pathLength={1}` lalu animasikan `strokeDashoffset` 1 → 0 (`Cerita`).
- **Pin di dalam SVG lain tidak boleh memakai `pin-terpilih`.** Kelas itu memasang `transform: scale(1.3)` dengan titik asal 18 px 44 px; di `<svg>` bersarang titik asal itu dihitung dalam koordinat peta induk, sehingga pin terlempar keluar layar. Pakai `pin-sorot` (warna saja) untuk pin di peta ilustrasi Beranda.
- **Kamera `Cerita` diukur dari jendela, bukan dari panggung.** Saat efek pertama jalan, kelas `cerita-aktif` belum terpasang dan panggung masih kolom statis yang tinggi, jadi rasionya salah. Panggung aktif selalu 100svh selebar layar.
- **CSS global sering tidak ter-reload saat `npm run dev`** setelah `globals.css` diubah (kelas baru tidak ada di `document.styleSheets`). Matikan dan jalankan ulang server dev.
- **Animasi CSS yang tak terlihat tetap membebani gulir.** Animasi `peep-bob` kerumunan hero membuat gaya halaman kotor tiap frame, sehingga handler gulir ScrollTrigger memaksa layout ulang. `Cerita` menjeda animasi itu (kelas `cerita-jeda-hero`) setelah hero pudar, hero keluar tanpa `scale` (glow blur 620 px tidak lagi digambar ulang tiap frame), dan lapis hero, peta, serta biaya diberi `will-change`. Hasil ukur (build produksi, CPU 4×, gulir hero → peta): *forced layout* di handler gulir 4.331 → 1.465 ms, jumlah kejadian 92 → 30. Sisa 1,5 s berasal dari ScrollTrigger yang diperbarui dua kali per frame (lewat Lenis dan lewat event `scroll` bawaan); belum diubah.
- **Jangan menjalankan `npm run test:e2e` saat ada `next start -p 3100` buatan sendiri.** Playwright memakai ulang server di port itu (`reuseExistingServer`). Bila build-nya dibuat dengan `.env.local`, uji memanggil API staging sungguhan: skenario C gagal dan mengirim laporan uji ke staging. Matikan server itu dulu; Playwright akan membangun ulang dengan `NEXT_PUBLIC_API_BASE_URL` kosong (mock).
- **Nama view-transition membuat elemen "terbang".** Elemen dengan `viewTransitionName` yang sama di dua halaman bermorf dari posisi lama ke posisi baru. Tombol "Periksa nama" di hero dulu bernama `cta-lanjut` dan meluncur ke tombol bawah `/cek`; namanya sudah dicabut. Beri nama hanya pada elemen yang memang sama di kedua halaman (logo, komparator, kolom Akta).
- **Mask SVG tidak bisa dipakai elemen HTML di Chrome.** Lensa KartuIntip karena itu menaruh kedua kartu HTML di dalam `<foreignObject>` 600×400 dan memasang `<mask>` pada `<g>` SVG. Ukuran isi kartu memakai `cqw` dari `@container` di dalam foreignObject.
- **Teks hiasan tetap diperiksa axe.** Teks di kartu KK/KTP-el (`aria-hidden`) tetap kena aturan kontras; `opacity-60/75` pada teks gagal. Pakai warna penuh.
- **`<dialog>.showModal()` menimpa `autoFocus` React.** React memfokuskan elemen saat dipasang, lalu `showModal()` memindahkan fokus ke elemen pertama yang bisa difokus di dialog (tombol Tutup). Akibatnya di lembar Tandai selesai, mengetik spasi menekan Tutup dan lembar hilang. `Lembar` kini memfokuskan elemen ber-`data-autofocus` setelah `showModal()`; pakai atribut itu, bukan `autoFocus`, untuk isi `Lembar`.
- **Diff per huruf hanya untuk selisih per huruf.** Untuk disingkat, beda kata, dan beda jauh, `align()` menghasilkan sel campur aduk. Cek `pakaiBandingKata(kind)` lalu pakai `NamaKata` dan `labelBanding`, bukan `BarisHuruf`/`NamaSorot` dan `labelSelisih`.
- **`next start` tidak cocok dengan `output: standalone`** (keluar kode 4 setelah sebentar). Untuk mengukur build produksi di luar Playwright: salin `.next/static` ke `.next/standalone/.next/static` dan `public` ke `.next/standalone/public`, lalu `node .next/standalone/server.js`. Setiap `npm run build` (termasuk yang dijalankan Playwright) menghapus salinan itu lagi.
- **Elemen menempel di bawah layar menutup kolom yang difokus.** Bilah aksi /cek memakai `scroll-padding-bottom` lewat `html:has([data-bilah-aksi])`; elemen lain yang menempel di bawah butuh atribut serupa.
- **Repo tidak memakai Prettier.** Menjalankan `prettier --write` mengubah format seluruh berkas dan membuat diff ratusan baris. Ikuti gaya yang ada (lebar baris ±140).
- **Nama warga tidak boleh ke mana pun.** Bukan ke URL, bukan ke server Next.js sendiri, bukan ke log. Draf surat dirender di halaman saja.

## 7. Deploy

`web/Dockerfile` membangun image standalone (Node 24, port 3000). Di Coolify: Build Pack `Dockerfile`, Base Directory `/web`, Dockerfile Location `/Dockerfile`, port `3000`, Watch Paths `web/**`, dan `NEXT_PUBLIC_API_BASE_URL` sebagai **Build Variable**. Redeploy otomatis setiap push butuh GitHub App Coolify terpasang di repo `masean24/1nama`. Resource Coolify belum dibuat per tanggal dokumen ini. Backend perlu mengizinkan (CORS) domain frontend.

**Sebelum redeploy (T3, 15 Des 2026):**

- Frontend: Build Variable `NEXT_PUBLIC_TURNSTILE_SITE_KEY` = site key dari dashboard Cloudflare → Turnstile (widget untuk domain frontend). Tanpa itu dipakai site key uji yang tokennya ditolak backend ber-secret asli. Lihat `web/.env.example`.
- Backend: `TURNSTILE_SECRET_KEY` = secret key pasangannya. Bila `NODE_ENV=production` dan secret masih kunci uji Cloudflare (`1x…`, `2x…`, `3x…`), API **menolak start** dengan pesan galat yang jelas. Lihat `api/.env.example`.
- Cloudflare: matikan "Managed robots.txt" (AI Crawl Control / Bots → robots.txt) agar baris `Content-Signal` tidak lagi menurunkan skor SEO Lighthouse; `app/robots.ts` sudah memuat sitemap.
- Redeploy frontend (build ulang karena variabel `NEXT_PUBLIC_*` ditanam saat build) dan backend.

## 8. Kebiasaan kerja di repo ini

- Ikuti kontrak. Butuh data baru dari backend? Usulkan perubahan `openapi.yaml` dan catat di [04 §8](04-kontrak-api.md#8-riwayat-perubahan-kontrak). Kode backend bukan wilayah frontend.
- Stage file satu per satu dengan nama. Jangan `git add -A`; periksa daftar staged agar tidak ada file env.
- Tidak menambah trailer `Co-Authored-By` untuk asisten AI di commit.
- Perbarui dokumen ini di commit yang sama dengan perubahannya, lalu catat di §10.
- `prototype/` dibekukan sebagai rujukan perilaku. `Konsep MVP Web … 2027.md` tidak pernah diubah. File Figma teman (`5kuTiCuo1HG480PyeLBsvw`) hanya dibaca.
- Pita "bukan situs resmi" di atas sudah dihapus atas keputusan pemilik proyek; pernyataannya tetap di footer dan halaman Tentang.
- Subagen proyek ada di `.claude/agents/` (a11y-qa, privacy-guard, copy-id, api-contract, rules-engine, figma-to-component). Cara memakainya di [06-agen-dan-skill.md](06-agen-dan-skill.md).

## 9. Keputusan yang masih terbuka

K-10 (tenggat lomba dan pembagian jalur), K-12 (stack dan hosting backend), K-16 (domain). Lihat [08-keputusan.md](08-keputusan.md) §2.

## 10. Riwayat perubahan

Satu baris per perubahan, terbaru di atas.

| Tanggal | Commit | Perubahan |
| --- | --- | --- |
| 15 Des 2026 | commit "Handoff: hash sesudah rebase…" (sesudah `ffab05f`) | Commit T1–T17 di-rebase di atas `5a0322a` (Backend API v1.2.0 dari teman backend; frontend untuk fiturnya ada di [HANDOFF-fitur-v1.2-fe.md](HANDOFF-fitur-v1.2-fe.md)). Konflik hanya di commit T3: perubahan 403 diterapkan di atas openapi 1.2.0 teman sebagai kontrak 1.3.0. Hash di tabel ini diperbarui. Backend gabungan: 37 uji lulus |
| 15 Des 2026 | commit "Handoff: …" (sesudah `530fcbf`) | T17 tanpa perubahan kode: `app/robots.ts` sudah menulis `Sitemap: https://1nama.xevora.me/sitemap.xml` dan baris itu ada di robots.txt produksi. SEO 92 berasal dari blok "Cloudflare Managed Content" (`Content-Signal`), yang dimatikan dari dashboard Cloudflare (lihat §7). Hash commit T1–T16 diisi; jumlah uji diperbarui (Vitest 115, e2e 43, backend 23) |
| 15 Des 2026 | `530fcbf` | T14–T16 (satu commit karena ketiganya mengubah `validateFormat` yang sama): (T14) aturan baru `gelar` — gelar dilepas dulu lewat `lepasGelar`, jadi "Dr. Budi Santoso" kini gagal di "Gelar tidak dicantumkan di akta" (field `pesan`), bukan di singkatan/tanda baca; (T16) apostrof dan tanda hubung kini termasuk tanda baca (sebelumnya lolos karena pola warisan prototipe tanpa alasan tercatat), kata tetap dihitung per spasi; (T15) `karakterTakLazim` dan peringatan ramah di kartu /cek (tidak memblokir, `aria-describedby`). Kalimat aturan di /tentang diselaraskan. +3 uji |
| 15 Des 2026 | `8323c07` | T13: bilah aksi /cek (menempel mulai md) kini berlatar pekat dan bertanda `data-bilah-aksi`; `globals.css` memasang `scroll-padding-bottom: 96px` pada `html:has([data-bilah-aksi])` mulai md, sehingga kolom yang difokus atau digulir ke tampilan berhenti di atas bilah (di 1440×900 kolom Ijazah: bawah 804 px, bilah mulai 826 px). Sifat menempel tetap: saat menggulir, isi di bawah bilah memang lewat di belakangnya |
| 15 Des 2026 | `5701fdc` | T12: `lib/peta/pin.ts` `geserPinBerdekatan` (+2 uji): kantor berjarak < 60 m dikelompokkan dan pinnya digeser mendatar 34 px per pin lewat `iconAnchor` di `PetaLeaflet` (koordinat tidak berubah, jarak sama di setiap zoom). Saat ini hanya Sudin Dukcapil dan Sudin Pendidikan Jakarta Pusat (±17 px); keduanya kini bisa diklik (`elementFromPoint` di tengah tiap pin mengenai pin itu sendiri) |
| 15 Des 2026 | `1263af5` | T11: huruf tambahan kini ungu (`bg-court-soft text-court-text`, garis bawah `decoration-court`; kontras ±8:1 terang, ±9:1 gelap) dan tidak lagi kuning seperti huruf beda, di `NamaSorot`, `BarisHuruf`, dan `NamaKata`. Legenda diagnosis mendapat entri "kurang" (kotak bergaris putus). Garis putus "kurang" memakai `border-on-accent` agar terlihat di tema gelap. axe terang/gelap 0 pelanggaran untuk kasus yang memuat ketiga jenis |
| 15 Des 2026 | `ea25fb7` | T10: `app/not-found.tsx` berbahasa Indonesia (status 404, `noindex`) dengan TopBar, Tab Bar, footer, contoh satu huruf beda "HALAMAM" vs "HALAMAN", dan tombol Cek nama serta Ke Beranda; axe terang/gelap mencakup rute 404 |
| 15 Des 2026 | `e6d7f3f` | T9: blok "skala masalah" (`components/beranda/SkalaMasalah.tsx`) antara cerita pembuka dan Coba sendiri, data di `lib/data/skala-masalah.ts` (3 butir, semuanya masih `TODO`, tanpa angka karangan). Tiap butir tampil dengan `SourceNote` (sumber + tanggal cek). Selama ada butir belum lengkap: tidak dirender di produksi, tampil sebagai kotak TODO di `npm run dev`. Uji `lib/data/skala-masalah.test.ts` (+2) memastikan tidak ada angka tanpa sumber |
| 15 Des 2026 | `6a38dd8` | T8: Beranda. (1) `hero-rise` mulai dari `opacity: 0.01`: Chrome tidak menghitung elemen ber-opacity 0 sebagai LCP dan fade di compositor tidak memicu paint baru, sehingga paragraf hero baru dilaporkan setelah repaint akibat inisialisasi Cerita (LCP CPU 4×: 5.400 → 808 ms; tampilan sama). (2) `useAsetTunda` (`components/beranda/useAsetTunda.ts`): peta jalan SVG 309 KB di Cerita dan EmpatLangkah serta foto halte bab biaya baru dimuat pada niat menggulir pertama, bila halaman dibuka sudah tergulir, saat gerak dikurangi, atau setelah 8 detik; raster peta jalan memakan ±1 s main thread di CPU 4×. Lighthouse ponsel lokal: 58 → 71, TBT 710 → 460 ms, bobot 911 → 746 KiB. Belum mencapai 85: LCP simulasi masih ±4,8 s karena Lantern ikut menghitung hidrasi dan inisialisasi GSAP sebelum LCP. Foto raster sudah lewat `next/image`; AVIF dicoba tetapi foto halte malah 432 KiB, jadi tetap WebP. Tanpa JavaScript, peta jalan Beranda tidak tampil (pin dan label tetap) |
| 15 Des 2026 | `f6e713c` | T7: /peta. `preconnect` ke tile.openstreetmap.org dan `dynamic(..., { ssr: false })` untuk Leaflet sudah ada. Masalahnya HTML awal kosong (Suspense karena `useSearchParams`), jadi ubin OSM 256 px menjadi LCP (4,3 s di CPU 4×). Kini fallback Suspense, keadaan memuat indeks, dan placeholder Leaflet memakai `PetaPratinjau` (raster WebP 74 KB jalan utama Jakarta, `scripts/pratinjau-peta.mjs`), dilukis sejak HTML pertama. LCP terukur 4.316 → 428 ms (CPU 4×); Lighthouse ponsel lokal 70 → 85, LCP 6,7 → 2,9 s. Filter dan mode daftar tidak berubah |
| 15 Des 2026 | `14080f0` | T6: waktu tempuh antarkantor di panel rute memakai `formatDurasiMacet` (durasi OSRM ×2 sampai ×3, kelipatan 5 menit; "8,5 km ±10 menit" menjadi "±20–30 menit") dengan keterangan "Waktu tempuh perkiraan, tergantung lalu lintas." (+1 uji) |
| 15 Des 2026 | `f470cc2` | T5: klaim "Nama dan foto dokumen diproses di perangkatmu" di Footer dan Privasi /tentang diganti "Nama diproses di perangkatmu dan tidak dikirim ke server" (fitur foto tidak ada). "Tidak perlu NIK atau foto dokumen" di EmpatLangkah tetap |
| 15 Des 2026 | `5728519` | T4: /cek/rute menampilkan Chip "Data simulasi" di bawah angka "Versi warga" setiap kali `indeks.simulasi` benar, sama seperti Peta dan Berkas; e2e skenario A memeriksanya |
| 15 Des 2026 | `ef68d97` | T3: widget Cloudflare Turnstile asli di langkah Periksa Lapor (`features/lapor/Turnstile.tsx`, mode `interaction-only`, site key `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, token diminta ulang setelah gagal; mode mock tanpa widget). CSP mengizinkan `https://challenges.cloudflare.com` di script-src, frame-src, connect-src. `web/.env.example` baru (`.gitignore` web kini mengizinkan file contoh itu saja). Backend (izin pemilik proyek, khusus T3): `TURNSTILE_GAGAL` dibalas 403, produksi menolak secret uji Cloudflare saat start, uji `api/src/test/config.test.ts`, kontrak 1.3.0 (`plan/04` §8; 1.2.0 dipakai fitur backend teman di `5a0322a`). Rate limit backend yang sudah ada (1 laporan/kantor/hari/IP, 10/jam/jaringan) dipertahankan |
| 15 Des 2026 | `5383e82` | T2: `Kantor` punya field `kota` (MPP DKI = `jakarta-selatan`); `semuaKantor()` mengelompokkan menurut field itu, bukan urutan kota pertama yang memuat MPP. Beranda kini Jakarta Pusat · 4 dan Jakarta Selatan · 5, dropdown /lapor menaruh MPP di Jakarta Selatan, total 21. `plan/api/seed-kantor-dki.json` dibuat ulang (`npm run seed`): MPP sebelumnya tertulis `"kota": "jakarta-pusat"`. Uji baru `lib/data/kantor.test.ts` (+3) |
| 15 Des 2026 | `2d879d0` | T1: selisih jenis disingkat, beda kata, dan beda jauh dibanding per kata (`bandingKata`, `pakaiBandingKata` di `lib/rules`, +4 uji; komponen `components/nama/NamaKata.tsx`): "M." ditandai "= Muhammad", kata tambahan dan kata hilang ditandai per kata, beda jauh menyorot kata dan menulis acuannya. Kalimat pembaca layar jadi satu kalimat (`labelBanding`), misalnya "kata pertama disingkat, M. seharusnya Muhammad". Jenis spasi, salah huruf, ejaan, dan tanda baca tetap per huruf. Dipakai di diagnosis, kartu /cek, dan Coba sendiri |
| 15 Des 2026 | `791a824` | `/progres` visual-first: `PapanDokumen` (angka besar dan ubin dokumen Acuan/Cocok/Masih beda), kartu per kantor dengan ikon kantor dan kop "Sekarang", `JalurStatus` lima status berikon, tombol satu-ketuk ke status berikutnya (panel ubah status dan tanggal tetap ada), legenda "Arti tiap status". Model: `statusBerikut`, `petaDokumen` (+2 uji). Perbaikan: lembar Tandai selesai tertutup saat warga mengetik spasi karena `showModal()` memindahkan fokus ke tombol Tutup (`Lembar` + `data-autofocus`); animasi tinggi di lembar diganti opacity. e2e baru `progres.spec.ts` dan axe /progres siap + berjalan di dua tema |
| 15 Des 2026 | `a36a0ea` | `/cek` visual-first: wizard tiga bagian dicabut (store `cek` tidak lagi punya `bagian`), dokumen digambar sebagai kartu dengan baris nomor terkunci dan perbandingan huruf langsung, konteks dan aksi di bawah kartu. `LangkahAlur` dari strip di bawah header menjadi empat tombol kartu (panah, ✓ selesai, gembok bila terkunci) yang juga tampil di ponsel. e2e `privasi.spec.ts` dan `bantu.ts` disesuaikan |
| 15 Des 2026 | `744dbe1` | Uji coba [plan/10](10-penyampaian-dan-gulir.md) (menunggu K-17 sampai K-19), mengikuti tata gerak Lokavest yang diukur: `Cerita.tsx` menggabungkan hero Figma dan lima bab dalam satu panggung menempel (trek 650 svh ponsel, 900 svh desktop): peta jalan Jakarta penuh layar dengan 21 kantor muncul per kota, dokumen Nur Hidayah, huruf menyala, kamera ke rute Jakarta Timur, bab biaya Rp 0 dengan foto halte Walikota Jakarta Timur. Jalan utama Jakarta pra-gambar ke `public/img/peta/jalan-jakarta.svg` (`npm run jalan`, Overpass/OSM). `EmpatLangkah` dengan panel visual menempel dan crossfade Motion; `CobaSendiri` dua kartu sama tinggi dan contoh cepat; `PertanyaanWarga`, `IstilahTanya` (kartu bervisual, tanya jawab dengan kartu dasar hukum), `IndeksBagian` (titik, ≥ 1280 px); `/cek` jadi wizard tiga bagian; `PinKantorSvg` dan kelas `pin-sorot`; e2e baru `gerak-dikurangi.spec.ts`, `fokus-cerita.spec.ts`, dan uji privasi Coba sendiri. Transisi hero → peta dipercepat: animasi kerumunan dijeda setelah hero pudar, hero keluar tanpa `scale`, lapis cerita diberi `will-change` (*forced layout* gulir 4,3 → 1,5 s pada CPU 4×). Catatan: saat pengukuran, satu run e2e tak sengaja memakai build yang menunjuk API staging, dan indeks Sudin Dukcapil Jakarta Timur di staging kini `n: 25` (seed 24); kemungkinan satu laporan uji ikut tersimpan. `Selam.tsx` dihapus; Lima Dokumen, Biaya, Tiga Jalan, Marquee tidak dipasang tetapi filenya tetap |
| 5 Des 2026 | `dbdd5a4` | Beranda: logo dan menu header tidak bergeser antarhalaman; tombol "Periksa nama" hero tidak lagi terbang; hero memakai logo, cabang KTP-el bertemu benang Nur Hidayah; Lima Dokumen, Biaya, Tiga Jalan satu seksi satu layar; KartuIntip (KK → KTP-el, lensa cair); pita tarif hitung turun Rp 150.000 → Rp 0 dengan alur tiga langkah, kartu statistik dihapus; tulisan footer di tengah |
| 4 Des 2026 | `b1858e2` | Alamat, jam layanan, dan koordinat OSM 21 kantor DKI diverifikasi; seed backend diperbarui |
| 4 Des 2026 | `a0f1812` | Ubin OSM tidak lagi diblokir 403: `TileLayer` mengirim Referer origin saja (`UbinOsm.tsx`) |
| 4 Des 2026 | `a126054` | Audit frontend: a11y, mesin aturan, draf SPTJM, `/v1/meta` dan `/v1/berkas`, Playwright e2e |
