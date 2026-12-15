# 08 · Keputusan dan pertanyaan terbuka

Status: **Terbuka** (perlu jawaban tim), **Usulan** (ada rekomendasi, menunggu persetujuan), **Diputuskan**.

Putaran keputusan 2 Des 2026: K-01, K-03 sampai K-09, K-11, K-13, K-14 diputuskan pemilik proyek. K-15 gugur karena K-11.

## 1. Konflik antara desain teman dan dokumen lama

| ID | Topik | Desain teman (Figma) | Dokumen lama | Keputusan | Status |
| --- | --- | --- | --- | --- | --- |
| K-01 | Ambang tampil indeks | "Indeks baru tampil setelah minimal 3 laporan"; legenda "< 3 laporan" | [docs/04](../docs/04-arsitektur-teknis.md): `n ≥ 5` | **5 laporan.** Nilai ini konfigurasi backend (`indeksMinLaporan` di `/v1/meta`). Frontend menampilkan angka dari API, jadi teks Tentang dan legenda Peta Transparansi menjadi "minimal 5 laporan" dan "< 5 laporan", bukan teks tetap dari Figma | Diputuskan |
| K-02 | Lama proses di laporan pungli | Form pungli hanya menanyakan layanan, jumlah, bulan | docs/04: `lama_hari not null` | **Dikonfirmasi:** `lamaHari` opsional untuk `pungli`, wajib untuk `lambat` dan `baik` (sesuai kontrak `openapi.yaml` 1.0.0) | Diputuskan |
| K-03 | Font | Foundations menulis Inter, frame memakai Onest | Prototipe v2: Atkinson Hyperlegible | **Onest** + JetBrains Mono, mengikuti frame | Diputuskan |
| K-04 | Warna tombol primary | Deskripsi komponen: "Primary (oranye)"; frame: kuning `#f6d46b` | — | **Ikuti frame: kuning aksen.** Pemilik proyek mengabari teman desainer | Diputuskan |
| K-05 | Anti-spam laporan | Tidak digambar | docs/04: Cloudflare Turnstile | **Pakai Turnstile**, ditambah batas harian dan batas per jam di server sesuai kontrak. Akun Cloudflare dibuat tim, bukan agen. Kunci rahasia hanya di backend; site key publik di env frontend | Diputuskan |
| K-06 | Guardrail Akta ≠ KK | Layar khusus "Bereskan acuan dulu, baru dokumen lain." | `rules.js` tidak punya aturan ini | **Tambahkan aturan R1** ([03 §7](03-arsitektur-frontend.md#7-mesin-aturan)) beserta kasus ujinya | Diputuskan |
| K-07 | "Diterbitkan di luar Jakarta" | Boolean di kartu Akta dan Ijazah | Tidak ada | **Catatan saja.** Diagnosis dan rute menambah catatan bahwa dokumen itu dibetulkan di Dukcapil atau sekolah di kota penerbit; kantor itu tidak dipetakan; jalur tidak berubah | Diputuskan |
| K-08 | Foto "Tiga jalan" | Tiga foto (Dukcapil, Sekolah, Lapor) tanpa catatan sumber | Prototipe v2 memakai foto Wikimedia berlisensi CC | **Dipakai dengan label "Ilustrasi"** di keterangan foto dan kredit footer. Sebelum rilis, tim tetap memastikan asal foto ke teman desainer dan, bila hasil generator gambar, mencatat generator serta syarat pemakaiannya di daftar kredit | Diputuskan |
| K-09 | Label navigasi | Header beranda: "Peta kantor", "Lapor", "Cara kerja"; TopBar: "Peta Transparansi", "Progres Saya", "Cek Nama" | — | **Satukan jadi "Peta Transparansi"** di kedua header; "Progres Saya" hanya di TopBar. Pemilik proyek mengabari teman desainer | Diputuskan |
| K-11 | Cakupan wilayah | Peta Transparansi: "±25 kantor layanan DKI Jakarta", lima kota | Data: Jakarta Timur + Jakarta Selatan (9 kantor) | **Lima kota administrasi DKI Jakarta** (Pusat, Utara, Barat, Selatan, Timur), mengikuti Figma. Kabupaten Kepulauan Seribu di luar lingkup. Jumlah kantor di teks diambil dari API, bukan angka tetap. Beban verifikasi data naik: lihat [07](07-roadmap-dan-dod.md) jalur DATA | Diputuskan |
| K-13 | Data skenario B | PN Jakarta Selatan | docs/06: PN Jakarta Timur | **Jakarta Timur**, sama seperti docs/06 dan skenario A | Diputuskan |
| K-14 | Tab "Peta" di Tab Bar mobile | Tab Cek Nama · Peta · Progres muncul di layar Rute | — | **Tab "Peta" membuka `/peta`** (Peta Transparansi). Rute pribadi tetap di `/cek/rute` lewat tab "Cek Nama" | Diputuskan |

## 2. Keputusan tim yang belum diambil

| ID | Pertanyaan | Siapa menjawab | Status |
| --- | --- | --- | --- |
| K-10 | Tanggal tenggat pengumpulan Techcomfest 2027, siapa saja anggota tim, dan siapa memegang jalur FE, DATA, DEMO | Pemilik proyek | Terbuka |
| K-12 | Stack backend, lokasi kodenya (repositori terpisah atau folder `api/`), dan tempat hosting | Teman backend | **Diputuskan:** TypeScript + Hono + Zod + Drizzle ORM + Postgres (Neon/Supabase, dengan PGlite in-process untuk dev/test lokal); kode di folder `api/` repositori ini; hosting di Vercel atau VPS Coolify |
| K-15 | Kota ketiga untuk data demo | — | Gugur: K-11 mencakup lima kota DKI |
| K-16 | Nama domain dan apakah memakai subdomain Vercel saja | Pemilik proyek | Terbuka |
| K-17 | Apakah susunan Beranda boleh menyimpang dari Figma Beranda versi A (D-01) mengikuti [10-penyampaian-dan-gulir.md](10-penyampaian-dan-gulir.md)? Bila ya, frame baru dibuat teman desainer dulu atau dibangun langsung dari rencana | Pemilik proyek, dengan teman desainer | Terbuka |
| K-18 | Panjang hero menyelam: 500 svh desktop dan 300 svh ponsel, atau lebih pendek ([10 §4.1](10-penyampaian-dan-gulir.md#41-hero-menyelam)) | Pemilik proyek | Terbuka |
| K-19 | `/cek` dipecah menjadi wizard tiga bagian ([10 §5](10-penyampaian-dan-gulir.md#5-cek-sebagai-wizard)) atau tetap satu formulir | Pemilik proyek, dengan teman frontend | **Diputuskan 15 Des 2026:** satu layar visual-first, tanpa wizard. Pemilik proyek menilai wizard terlalu banyak teks; dokumen digambar sebagai kartu dan perbandingan huruf tampil langsung |

## 3. Keputusan yang sudah diambil

| ID | Keputusan | Tanggal |
| --- | --- | --- |
| D-01 | Desain teman, Beranda versi A (Light/Dark), menjadi acuan website | 2 Des 2026 |
| D-02 | Frontend Next.js (App Router) + Tailwind CSS + TypeScript | 2 Des 2026 |
| D-03 | Backend dikerjakan teman backend; frontend bergantung pada kontrak saja | 2 Des 2026 |
| D-04 | Perencanaan lengkap disetujui sebelum scaffold dan kode | 2 Des 2026 |
| D-05 | Mesin aturan tetap berjalan di browser; nama tidak dikirim ke server | Dari konsep awal |
| D-06 | Putaran keputusan K-xx di §1 | 2 Des 2026 |

## 4. Dokumen lama yang diganti

| Dokumen lama | Bagian | Diganti oleh |
| --- | --- | --- |
| [docs/04](../docs/04-arsitektur-teknis.md) | Rekomendasi stack, struktur kode, tabel `laporan`, ambang indeks | [03](03-arsitektur-frontend.md), [04](04-kontrak-api.md), K-01 |
| [docs/05](../docs/05-data-wilayah-demo.md) | Wilayah percontohan dua kota | K-11 (lima kota DKI); cara verifikasi per kantor tetap berlaku |
| [docs/07](../docs/07-pembagian-kerja.md) | Identitas produk (palet green-black, Atkinson), tech stack, urutan kerja | [05](05-implementasi-desain.md), D-02, [07](07-roadmap-dan-dod.md) |
| [design/DESIGN-SYSTEM.md](../design/DESIGN-SYSTEM.md) | Seluruhnya, untuk website | [05](05-implementasi-desain.md) |
| [docs/06](../docs/06-skenario-demo-juri.md) | Tautan `localhost:5180/app.html…` | Setara di `web/`: `/cek?contoh=a`, `/cek/diagnosis?contoh=b`, `/cek/rute?contoh=a` (diperbarui saat M4) |

Bagian lain dari dokumen lama tetap berlaku.

## 5. Aset yang sudah diunduh

73 aset Beranda versi A dari Figma teman ada di `prototype/assets/img/` (`hero/`, `meja/`, `fee/`, `jalan/`, `lima/`, `ikon/`), ±6 MB, belum dipakai kode mana pun. Aset ini dipertahankan sebagai bahan scaffold dan dipindah ke `web/public/img/` di M1 dengan perlakuan di [05 §6](05-implementasi-desain.md#6-aset-dan-lisensi).
