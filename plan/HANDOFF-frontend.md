# Serah terima frontend · 15 Desember 2026

Dokumen ini untuk teman yang melanjutkan `web/` sementara. Isinya: keadaan kode di `main` per 15 Des 2026 ditambah fitur API v1.2.0 di cabang `frontend/fitur-v1.2` (commit sesudah `5a0322a`; lihat §10), termasuk Beranda baru dari [plan/10](10-penyampaian-dan-gulir.md) (lihat §10; keputusan K-17 sampai K-19 masih terbuka), cara menjalankan, apa yang sudah jalan, apa yang belum, dan jebakan yang sudah ditemukan. Aturan proyek tetap di [AGENTS.md](../AGENTS.md); dokumen ini tidak menggantikannya.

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
cd web; npm run test         # Vitest, saat ini 126 uji lulus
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
| `web/app/(alat)/` | Semua halaman alat dengan header `TopBar`: `cek`, `cek/diagnosis`, `cek/rute`, `cek/berkas`, `peta`, `peta/[id]` (detail kantor, 21 halaman statis), `transparansi` (statistik DKI), `lapor`, `progres`, `tentang`. Menu Peta aktif di `/peta/*` dan `/transparansi` |
| `web/features/siap/` | Bagian "siap berangkat" bersama (v1.2.0): `StatusBuka` (chip buka/tutup WIB dari server), `Cuaca` (BMKG via `/v1/cuaca`, ikon lokal dari `kodeCuaca`), `KartuHakWarga` (tombol + lembar + panel, `/v1/hak-warga`), `useLibur` (`/v1/libur` 2026–2027). Semuanya tidak tampil tanpa server |
| `web/features/<fitur>/` | Komponen per fitur: `cek`, `peta`, `lapor`, `progres`. Di `progres`: `ProgresView` (tiga keadaan: kosong, siap mulai, berjalan), `PapanDokumen` (papan keselarasan berupa ubin dokumen), `JalurStatus` (lima status berikon, ikon status, legenda "Arti tiap status"), `TandaiSelesai`. Gambar dokumen bersama di `components/nama/ikon-dok.ts` |
| `web/components/ui/` | Komponen bersama. Navigasi: `nav.tsx` (satu-satunya daftar menu, dipakai desktop dan Tab Bar), `NavUtama`, `TabBar`, `TombolKembali`, `LangkahAlur` (empat tombol langkah Cek Nama di awal isi halaman alur; langkah 2–4 terkunci sampai ada nama di dua dokumen dan persetujuan dicentang) |
| `web/components/beranda/` | Bagian-bagian Beranda. Gerak gulir semuanya di `BerandaScroll.tsx` (GSAP, dibaca dari atribut `data-*`). `KartuIntip.tsx`: kartu KK yang bisa diintip menjadi KTP-el |
| `web/lib/rules/` | Mesin aturan nama. Murni, tanpa React atau API browser. Setiap perubahan perilaku membawa uji di `rules.test.ts` |
| `web/lib/data/kantor.ts` | Data 21 kantor lima kota, koordinat (`LOKASI`), checklist, indeks simulasi |
| `web/lib/data/rute-kantor.json` | Garis jalan antarkantor, hasil `npm run rute` (OSRM). Jangan diedit tangan |
| `web/lib/api/` | Klien `GET /v1/kantor` (indeks + `statusBuka`) dan `POST /v1/laporan`, beserta mock saat env kosong. `data-publik.ts`: klien baca-saja v1.2.0 (cuaca, libur, statistik, ekspor, hak warga, kecamatan, kantor/{id}) yang mengembalikan `null` tanpa server atau saat respons di luar kontrak; `use-data-publik.ts`: hook dengan satu permintaan per kunci per kunjungan. Skema Zod di `skema.ts` |
| `web/lib/ocr/` | Pindai (F11): `nama.ts` murni (kandidat nama dari teks OCR per jenis dokumen: label "Nama", "Nama Kepala Keluarga", Akta "telah lahir …", cadangan baris kapital), `pindai.ts` membungkus tesseract.js (diimpor dinamis, aset dari `/ocr/`). UI di `features/cek/Pindai.tsx`, satu tombol per kartu dokumen di `/cek` |
| `web/scripts/salin-ocr.mjs` | Menyalin worker tesseract.js, inti WASM LSTM (3 varian SIMD), dan `ind.traineddata.gz` dari node_modules ke `public/ocr/` (±13 MB, di-gitignore). Jalan otomatis lewat `predev` dan `prebuild` |
| `web/lib/surat/paket.ts`, `pdf.ts` | Paket berkas PDF: `paket.ts` murni (susunan halaman, `amanWinAnsi` untuk font standar PDF), `pdf.ts` menggambar A4 dengan pdf-lib dan diimpor dinamis saat tombol ditekan. Dipakai `features/cek/UnduhPaket.tsx` di `/cek/berkas` |
| `web/app/manifest.ts`, `web/public/sw.js`, `web/public/pwa/` | PWA: manifest + ikon 192/512 (biasa dan maskable, dibuat dari `app/icon.svg` dengan sharp). Service worker tulisan tangan, didaftarkan `components/ui/StatusLuring.tsx` hanya di build produksi; komponen yang sama menampilkan pemberitahuan "Kamu sedang luring" |
| `web/lib/progres/kalender-ics.ts`, `acara-rute.ts` | Pembuat file `.ics` (RFC 5545) murni: jam WIB → UTC, escape, lipat baris 75 oktet; `acara-rute.ts` menyusun acaranya (berangkat, cek hasil per langkah sampai PN, H-3 tenggat). Dipakai `features/cek/UnduhKalender.tsx` di `/cek/rute` |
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
| Rute & peta | `/cek/rute` | Urutan kantor bernomor, garis jalan OSRM, jarak dan waktu per ruas, Rute Hemat lewat MPP (R4), cek tenggat (R5) yang melompati libur nasional & cuti bersama dari `/v1/libur` ("melewati n hari libur"), tombol Google Maps. Per langkah: status buka WIB, cuaca BMKG + saran map kedap air, Kartu Hak Warga. Tombol "Tambah pengingat ke kalender" (.ics di browser: berangkat ke langkah 1, cek hasil setelah batas waktu proses tiap langkah, H-3 tenggat; tanpa nama/NIK) |
| Berkas & surat | `/cek/berkas` | Checklist per kantor, draf surat permohonan, cetak, Kartu Hak Warga per langkah, tombol "Unduh paket PDF" (semua langkah: urutan kunjungan, alamat, jam, tarif, halte terdekat, checklist, surat, SPTJM bila perlu; dibuat di browser, nama tidak masuk nama file atau metadata) |
| PWA & luring | semua | Bisa dipasang ke layar utama. Service worker menyimpan halaman utama (jaringan dulu, salinan saat sinyal hilang), aset `/_next/static`, gambar, dan font; tidak menyentuh API, petak peta, atau POST. Isian warga tetap di localStorage/sessionStorage |
| Peta Transparansi | `/peta` | 21 kantor, pin berikon per jenis dan berwarna per status indeks, legenda, filter, tampilan daftar. Kartu kantor: status buka, Kartu Hak Warga, tautan "Halaman kantor". `?kantor=<id>` memilih kantor. Tautan ke Statistik DKI |
| Detail kantor | `/peta/[id]` | Data kurasi + `GET /v1/kantor/{id}` (indeks, status buka; mock bila tanpa server), cuaca BMKG, panel hak warga, Lapor, Lihat di peta, Bagikan (Web Share / salin tautan) |
| Statistik DKI | `/transparansi` | `GET /v1/statistik` dengan saringan kota & jenis: angka ringkas, bebas pungli per kota, lama proses warga vs janji resmi per jenis, sebaran nominal pungli, tren bulanan (SVG + tooltip), tiap grafik dengan tabel padanan. Unduh CSV / buka JSON dari `/v1/ekspor`. Tanpa server: pesan dan tautan ke peta |
| Pindai dokumen | `/cek` | Tombol "Pindai dokumen" di tiap kartu: kamera (ponsel) atau berkas gambar, OCR bahasa Indonesia di Web Worker, nama paling mungkin langsung masuk ke kolom dengan peringatan "Hasil pindai bisa keliru. Cocokkan huruf per huruf." dan pilihan kandidat lain. Gagal: "Foto kurang jelas…". Foto tidak diunggah atau disimpan; semua aset dari situs sendiri |
| Cari kecamatan | `/cek` | Di kotak Domisili (hanya bila ada server): 42 kecamatan dari `/v1/wilayah/kecamatan` dimuat sekali saat fokus, disaring di browser lewat `<datalist>`; kecamatan yang cocok mengisi kota dan menampilkan "Masuk wilayah …" |
| Lapor | `/lapor` dan dialog dari kartu kantor | Wizard pilihan saja, batas harian, draf SP4N-LAPOR! |
| Pantau progres | `/progres` | Visual-first sejak 15 Des 2026: papan dokumen gelap di atas (angka besar "x dari y dokumen cocok", ubin Akta/KK/KTP/Ijazah bertanda Acuan, ✓ Cocok, atau ≠ Masih beda, yang berganti saat nama baru disimpan), lalu satu kartu per kantor (ikon kantor, nama kantor kota domisili; kartu yang sedang dikerjakan berkop gelap "Sekarang", yang selesai hijau) dengan jalur lima status berikon dan satu tombol status berikutnya ("Berkas sudah siap", "Sudah diserahkan", "Sedang diproses", "Sudah selesai"); "Ubah status atau tanggal" untuk koreksi atau tanggal mundur. Riwayat bertanggal per kartu, lembar Tandai selesai, ajakan lapor, legenda status (desktop), hapus data. Keadaan siap mulai menampilkan papan dan kartu kantor yang akan dipantau |
| Tentang & sumber | `/tentang` | Daftar rujukan resmi |
| Tema | semua | Terang/gelap, tanpa kedip |
| Deploy | `web/Dockerfile` | Image standalone untuk Coolify; lihat §7 |

## 5. Yang belum, urut prioritas

1. ~~Draf SPTJM~~ Selesai 4 Des 2026: `lib/surat/model.ts` + `features/cek/DrafBerkas.tsx` (surat permohonan, SPTJM, salin, cetak).
2. ~~Playwright~~ Terpasang 4 Des 2026: `web/e2e/` (50 uji per 15 Des 2026, termasuk privasi Pindai OCR, termasuk axe dan CSP untuk `/peta/[id]` dan `/transparansi` dalam mode mock, PWA/luring di `pwa.spec.ts`, dan unduh PDF di `paket-pdf.spec.ts`: skenario A/B/C, Pantau Progres (mulai, maju per status, tandai selesai, muat ulang, hapus), privasi termasuk "Coba sendiri", tema, offline ubin peta, CSP, axe terang dan gelap, gerak dikurangi, fokus Tab ke bab cerita). Belum tercakup: uji offline "API mati → data cadangan" (butuh build dengan `NEXT_PUBLIC_API_BASE_URL`) dan uji kontrak terhadap staging.
3. ~~Audit axe dan Lighthouse~~ Dijalankan 4 Des 2026. axe: 0 pelanggaran di 10 rute × 2 tema (pin peta bertumpuk memakai pengecualian WCAG 2.5.8 "Equivalent", padanannya tampilan Daftar). Lighthouse ponsel: aksesibilitas/praktik/SEO 96–100, CLS 0. Sisa: performa Beranda 63–73 (bundel gsap + lenis + ilustrasi ±150 KB, TBT 0,4–0,8 s) dan peta 69–87 (LCP adalah ubin OSM).
4. **Endpoint kontrak yang belum dipakai**: `GET /v1/wilayah` (`GET /v1/kantor/{id}` dipakai `/peta/[id]` sejak fitur v1.2). Semua fitur [HANDOFF-fitur-v1.2-fe.md](HANDOFF-fitur-v1.2-fe.md) sudah dibangun. Pindai baru diuji dengan gambar sintetis yang bersih (`e2e/fixtures/ktp-sintetis.png`); akurasi pada foto dokumen asli (miring, buram, latar bermotif) belum diukur. Petak peta OSM tidak disimpan service worker, jadi peta kosong saat luring (daftar langkah dan halte tetap tampil). Fitur v1.2 belum punya uji e2e dengan server (semua e2e berjalan dalam mode mock, tempat fitur itu disembunyikan). Grafik tren `/transparansi` belum terlihat dengan data asli karena seed backend baru berisi satu bulan. (`/v1/meta` dan `/v1/berkas` sudah dipakai sejak 4 Des 2026 lewat `lib/api/meta.ts`, `lib/api/berkas.ts`, skema Zod di `lib/api/skema.ts`; cadangan lokal bila server gagal.) Detail kantor juga masih dari file lokal; dari API baru indeksnya.
5. ~~"Letak nama di dokumen"~~ Selesai 4 Des 2026: `components/nama/LetakNama.tsx`, data di `lib/data/letak-nama.ts`. Bagan perlu dicocokkan dengan blanko asli.
6. **Turnstile asli**. `LaporWizard.tsx` masih memakai token uji Cloudflare; menunggu akun Cloudflare tim (K-05).
7. **Data kantor**. Sejak 4 Des 2026 (`b1858e2`) alamat, jam layanan, dan koordinat OpenStreetMap 21 kantor di lima kota sudah dicek dan `simulasi: false`. Semua masih `terverifikasi: false` karena SLA dan tarif belum dicocokkan ke maklumat standar pelayanan tiap kantor; UI memberi label "Perkiraan". Setelah mengubah koordinat, jalankan `npm run rute`, lalu `npm run seed`.
8. ~~Pindai OCR (F11, P2, opsional)~~ Dibangun 15 Des 2026 (lihat §4).
9. Uji di ponsel asli (satu Android, satu iPhone), termasuk tekan-dan-tahan KartuIntip di Beranda.
10. **Seksi Beranda di ponsel**: Lima Dokumen setinggi ±1.010 px di layar 812 px, jadi di ponsel satu seksi masih lebih dari satu layar. Di laptop dan desktop (1280×720 ke atas) sudah pas.
11. **Performa KartuIntip** belum diukur di Lighthouse; lensa memakai filter SVG per bingkai saat kursor bergerak (loop berhenti sendiri saat diam).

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
- **Repo tidak memakai Prettier.** Menjalankan `prettier --write` mengubah format seluruh berkas dan membuat diff ratusan baris. Ikuti gaya yang ada (lebar baris ±140).
- **Pindai butuh `public/ocr/`**, yang tidak di-commit. Folder itu dibuat ulang otomatis oleh `npm run dev` dan `npm run build` (skrip `predev`/`prebuild`); bila menjalankan `next` langsung, jalankan dulu `node scripts/salin-ocr.mjs`. CSP `script-src` memuat `'wasm-unsafe-eval'` untuk inti WASM; ini bukan izin `eval` JavaScript. Worker dibuat dari URL `/ocr/worker.min.js` (`workerBlobURL: false`) supaya CSP tidak perlu `blob:`.
- **Service worker hanya aktif di build produksi** (`npm run build` lalu jalankan, atau e2e). Di `npm run dev` tidak didaftarkan supaya HMR tidak tertahan cache. Bila mengubah `public/sw.js`, naikkan `VERSI` di dalamnya supaya cache lama dibuang. Untuk membersihkan di browser: DevTools → Application → Service workers → Unregister.
- **Fitur v1.2 hilang dalam mode mock.** Status buka, cuaca, Kartu Hak Warga, libur nasional, statistik, dan cari kecamatan disembunyikan bila `NEXT_PUBLIC_API_BASE_URL` kosong atau server gagal (PRD N8). Untuk melihatnya, jalankan `api/` lokal (README di sana) dan isi `.env.local` dengan `http://localhost:8080`, lalu jalankan ulang `npm run dev`.
- **`/peta/[id]` memakai `export const instant = false`.** `params` sengaja ditunggu di luar `<Suspense>`: bila dibungkus Suspense, ID yang tidak dikenal mendapat status 200 (soft 404) karena `dynamicParams` tidak tersedia dengan Cache Components. Ke-21 halaman tetap di-prerender.
- **Service worker `VERSI` sekarang `satunama-v2`.** Halaman yang belum pernah dibuka saat luring mendapat halaman pemberitahuan kecil (status 503), bukan HTML Beranda. Bila jaringan lambat (>4 detik) dan halaman belum tersimpan, service worker tetap menunggu jaringan. Aset `/ocr/` disimpan setelah Pindai pertama kali dipakai, jadi Pindai bisa jalan luring setelahnya.
- **Halaman `/peta/[id]` sempat 500 di dev** ("Element type is invalid … got: undefined") setelah komponen baru ditambahkan ke file yang sudah diimpor. Itu cache Turbopack yang basi; matikan dan jalankan ulang `npm run dev`. Dengan Cache Components, `generateStaticParams` wajib mengembalikan minimal satu ID; ID tak dikenal memakai `notFound()`.
- **Nama warga tidak boleh ke mana pun.** Bukan ke URL, bukan ke server Next.js sendiri, bukan ke log. Draf surat dirender di halaman saja.

## 7. Deploy

`web/Dockerfile` membangun image standalone (Node 24, port 3000). Di Coolify: Build Pack `Dockerfile`, Base Directory `/web`, Dockerfile Location `/Dockerfile`, port `3000`, Watch Paths `web/**`, dan `NEXT_PUBLIC_API_BASE_URL` sebagai **Build Variable**. Redeploy otomatis setiap push butuh GitHub App Coolify terpasang di repo `masean24/1nama`. Resource Coolify belum dibuat per tanggal dokumen ini. Backend perlu mengizinkan (CORS) domain frontend.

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
| 15 Des 2026 | commit "Fitur v1.2…" (sesudah `5a0322a`), cabang `frontend/fitur-v1.2` | Audit mutu (ISO/IEC 25010, WCAG 2.1 AA, OWASP/ASVS): security review tanpa temuan; `npm audit` 0 kerentanan; axe WCAG 2.1 A/AA 0 pelanggaran di semua layar v1.2 (terang dan gelap, mode API); dialog Hak Warga lolos uji keyboard; reflow 320 px lolos. Pengerasan: tautan dari API (`sumber`, `sumberUrl`, `kanalPengaduan[].url`) hanya menerima http(s) lewat `UrlWeb` di `lib/api/skema.ts` (+4 uji). Saran untuk deploy: HSTS dipasang di proxy Coolify |
| 15 Des 2026 | commit "Fitur v1.2…" (sesudah `5a0322a`), cabang `frontend/fitur-v1.2` | Pemeriksaan ulang fitur v1.2: Pindai tanpa `capture` (ponsel menawarkan kamera atau galeri) dan pesan galat teknis terpisah dari "Foto kurang jelas"; service worker v2 (halaman luring untuk rute yang belum dibuka, tidak salah tampil saat jaringan lambat, cache `/ocr/`); Unduh paket PDF tidak menggantung bila API lambat (batas 6 detik); `/peta/[id]` `instant = false` (peringatan Next hilang, 404 tetap benar); `acaraRute` dipindah ke `lib/progres/acara-rute.ts` (+4 uji, termasuk jalur PN); `@tesseract.js-data/ind` dipindah ke dependencies supaya build Docker dengan `NODE_ENV=production` tetap jalan |
| 15 Des 2026 | commit "Fitur v1.2…" (sesudah `5a0322a`), cabang `frontend/fitur-v1.2` | HANDOFF-fitur-v1.2-fe §3.1 Pindai OCR (F11): `lib/ocr/nama.ts` (+8 uji), `lib/ocr/pindai.ts`, `features/cek/Pindai.tsx`, `scripts/salin-ocr.mjs` + `predev`/`prebuild`, `public/ocr/` di-gitignore dan diabaikan ESLint, CSP `'wasm-unsafe-eval'`, e2e privasi Pindai (0 permintaan ke luar situs). Dependensi baru: `tesseract.js`, `@tesseract.js-data/ind` |
| 15 Des 2026 | commit "Fitur v1.2…" (sesudah `5a0322a`), cabang `frontend/fitur-v1.2` | HANDOFF-fitur-v1.2-fe §3.2 dan §3.3: paket berkas PDF di `/cek/berkas` (pdf-lib dimuat dinamis, `lib/surat/paket.ts` + `pdf.ts`, +4 uji Vitest, e2e unduhan); PWA (`app/manifest.ts`, ikon `public/pwa/`, `public/sw.js`, `StatusLuring`, header `Cache-Control` untuk `/sw.js`, e2e `pwa.spec.ts` +3). Dependensi baru: `pdf-lib`. Belum: OCR |
| 15 Des 2026 | commit "Fitur v1.2…" (sesudah `5a0322a`), cabang `frontend/fitur-v1.2` | Fitur API v1.2.0 dari [HANDOFF-fitur-v1.2-fe.md](HANDOFF-fitur-v1.2-fe.md) §2: skema Zod v1.2 dan `lib/api/data-publik.ts`; status buka WIB di rute, peta, detail kantor; cuaca BMKG berikon lokal (tanpa membuka CSP); `tambahHariKerja`/`perkiraanSelesai` menerima tanggal libur + `liburTerlewati` + `isoTanggal` (+2 uji, SKB 3 Menteri); Kartu Hak Warga di rute, berkas, peta; `/peta/[id]` (kantor/{id}, cuaca, hak warga, bagikan); `/transparansi` (statistik + unduh CSV/JSON); cari 42 kecamatan di `/cek`; pengingat `.ics` di `/cek/rute` (`lib/progres/kalender-ics.ts`, +4 uji). Belum: OCR, PDF paket berkas, PWA |
| 15 Des 2026 | commit "/progres visual-first…" (sesudah `a36a0ea`) | `/progres` visual-first: `PapanDokumen` (angka besar dan ubin dokumen Acuan/Cocok/Masih beda), kartu per kantor dengan ikon kantor dan kop "Sekarang", `JalurStatus` lima status berikon, tombol satu-ketuk ke status berikutnya (panel ubah status dan tanggal tetap ada), legenda "Arti tiap status". Model: `statusBerikut`, `petaDokumen` (+2 uji). Perbaikan: lembar Tandai selesai tertutup saat warga mengetik spasi karena `showModal()` memindahkan fokus ke tombol Tutup (`Lembar` + `data-autofocus`); animasi tinggi di lembar diganti opacity. e2e baru `progres.spec.ts` dan axe /progres siap + berjalan di dua tema |
| 15 Des 2026 | `a36a0ea` | `/cek` visual-first: wizard tiga bagian dicabut (store `cek` tidak lagi punya `bagian`), dokumen digambar sebagai kartu dengan baris nomor terkunci dan perbandingan huruf langsung, konteks dan aksi di bawah kartu. `LangkahAlur` dari strip di bawah header menjadi empat tombol kartu (panah, ✓ selesai, gembok bila terkunci) yang juga tampil di ponsel. e2e `privasi.spec.ts` dan `bantu.ts` disesuaikan |
| 15 Des 2026 | `744dbe1` | Uji coba [plan/10](10-penyampaian-dan-gulir.md) (menunggu K-17 sampai K-19), mengikuti tata gerak Lokavest yang diukur: `Cerita.tsx` menggabungkan hero Figma dan lima bab dalam satu panggung menempel (trek 650 svh ponsel, 900 svh desktop): peta jalan Jakarta penuh layar dengan 21 kantor muncul per kota, dokumen Nur Hidayah, huruf menyala, kamera ke rute Jakarta Timur, bab biaya Rp 0 dengan foto halte Walikota Jakarta Timur. Jalan utama Jakarta pra-gambar ke `public/img/peta/jalan-jakarta.svg` (`npm run jalan`, Overpass/OSM). `EmpatLangkah` dengan panel visual menempel dan crossfade Motion; `CobaSendiri` dua kartu sama tinggi dan contoh cepat; `PertanyaanWarga`, `IstilahTanya` (kartu bervisual, tanya jawab dengan kartu dasar hukum), `IndeksBagian` (titik, ≥ 1280 px); `/cek` jadi wizard tiga bagian; `PinKantorSvg` dan kelas `pin-sorot`; e2e baru `gerak-dikurangi.spec.ts`, `fokus-cerita.spec.ts`, dan uji privasi Coba sendiri. Transisi hero → peta dipercepat: animasi kerumunan dijeda setelah hero pudar, hero keluar tanpa `scale`, lapis cerita diberi `will-change` (*forced layout* gulir 4,3 → 1,5 s pada CPU 4×). Catatan: saat pengukuran, satu run e2e tak sengaja memakai build yang menunjuk API staging, dan indeks Sudin Dukcapil Jakarta Timur di staging kini `n: 25` (seed 24); kemungkinan satu laporan uji ikut tersimpan. `Selam.tsx` dihapus; Lima Dokumen, Biaya, Tiga Jalan, Marquee tidak dipasang tetapi filenya tetap |
| 5 Des 2026 | `dbdd5a4` | Beranda: logo dan menu header tidak bergeser antarhalaman; tombol "Periksa nama" hero tidak lagi terbang; hero memakai logo, cabang KTP-el bertemu benang Nur Hidayah; Lima Dokumen, Biaya, Tiga Jalan satu seksi satu layar; KartuIntip (KK → KTP-el, lensa cair); pita tarif hitung turun Rp 150.000 → Rp 0 dengan alur tiga langkah, kartu statistik dihapus; tulisan footer di tengah |
| 4 Des 2026 | `b1858e2` | Alamat, jam layanan, dan koordinat OSM 21 kantor DKI diverifikasi; seed backend diperbarui |
| 4 Des 2026 | `a0f1812` | Ubin OSM tidak lagi diblokir 403: `TileLayer` mengirim Referer origin saja (`UbinOsm.tsx`) |
| 4 Des 2026 | `a126054` | Audit frontend: a11y, mesin aturan, draf SPTJM, `/v1/meta` dan `/v1/berkas`, Playwright e2e |
