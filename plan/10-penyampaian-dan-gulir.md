# 10 · Rencana penyampaian dan sistem gulir

Status: **Usulan, diterapkan di `main` sebagai uji coba** (15 Desember 2026), atas permintaan pemilik proyek. Ditulis 15 Desember 2026 atas permintaan pemilik proyek, dengan rujukan situs Lokavest (`lokavest-810c5.web.app`). Keputusan K-17 sampai K-19 di §9 tetap terbuka; teman yang memegang `web/` perlu tahu bahwa Beranda dan `/cek` sudah berubah. Yang benar-benar dibangun, termasuk yang berbeda dari rencana di bawah, dicatat di §10.

Rencana ini mengambil **cara menyampaikan** dari Lokavest, bukan tampilannya. Warna, tipografi, ilustrasi, dan logo tetap milik Satu Nama ([05](05-implementasi-desain.md)). Tidak ada aset, teks, atau kode Lokavest yang disalin.

## 1. Yang membuat Lokavest mudah dipahami

Dicoba langsung pada 15 Desember 2026: beranda lengkap, lalu wizard "Rencana usaha baru" sampai langkah 2.

| Pola | Yang terlihat di Lokavest |
| --- | --- |
| Satu janji, satu tombol | Judul "Hitung dulu, buka usaha kemudian" dengan satu tombol "Coba contoh", yang langsung berjalan tanpa akun |
| Hero yang menyelam | Hero setinggi sekitar 15.500 px (±20 layar) dengan panggung `position: sticky`. Saat digulir, kamera bergerak dari peta isometrik ke Simpang Lima, lalu ke peta jalan yang menyala dengan pin toko, dan judulnya ikut berganti |
| Hasil sebelum isian | Bagian "Enam langkah sampai hasilnya" memberi tiap langkah gambar kecil dari hasil langkah itu (nota biaya, "12–28 pembeli/hari", grafik balik modal). Langkah-langkahnya zig-zag di sepanjang garis jalan |
| Demo hidup | Slider pelanggan, belanja, dan modal langsung mengubah angka balik modal dan peluang kas habis |
| Fitur sebagai pertanyaan | "Lokasinya bagus nggak?", "Biayanya berapa? Aku belum tahu.", "Bagaimana kalau tokonya sepi?", masing-masing dijawab dengan visual kecil |
| Istilah dan tanya jawab | "Empat hal penting" menjelaskan istilah hasil; FAQ menjawab soal akun, data, akurasi, dan wilayah |
| Navigasi gulir | Menu atas berisi jangkar ke bagian halaman dan menandai bagian yang sedang dibaca. Setiap bagian memakai `scroll-snap-align: start` dengan `scroll-snap-type: y` di `html` |
| Wizard satu pertanyaan per layar | Enam langkah. Langkah yang belum bisa dibuka terkunci, peta menjadi latar, ilustrasi toko ikut berubah sesuai nama usaha, dan rencana tersimpan sebagai draf |

### Yang tidak diambil

- **Isian pengguna di judul tab dan URL.** Lokavest memasang nama usaha di judul tab dan membuat ID rencana di URL. Di Satu Nama, nama warga tidak boleh muncul di judul, URL, maupun request ([AGENTS.md](../AGENTS.md) aturan #1).
- **Akun dan penyimpanan di server.** Satu Nama tetap hanya memakai `localStorage` di perangkat warga.
- **Isi yang tersembunyi sampai animasi berjalan.** Saat halaman Lokavest dilompati langsung ke bagian "Fitur", layarnya kosong. Di Satu Nama, isi harus lengkap tanpa JavaScript dan dengan `prefers-reduced-motion`.
- **Hero 20 layar.** Terlalu panjang untuk juri yang membaca cepat (lihat §4.1).
- **Menu utama yang berubah menjadi jangkar bagian.** Menu kita sengaja sama di semua halaman ([HANDOFF §6](HANDOFF-frontend.md)). Penanda bagian dibuat terpisah (lihat §4.4).

## 2. Keadaan sekarang

- Beranda (`web/app/page.tsx`) berisi `Hero` (termasuk `Crowd` dan `KartuIntip`), `Marquee`, `LimaDokumen`, `FeeBand`, `TigaJalan`, `CtaPeriksa`, lalu `Footer`. Setiap seksi setinggi satu layar.
- Gerak gulir dikumpulkan di `components/beranda/BerandaScroll.tsx` (GSAP ScrollTrigger, dikendalikan atribut `data-*`), dengan benang penghubung antarseksi lewat `SegLine`.
- Gulir halus memakai Lenis (`components/motion/SmoothScroll.tsx`), hanya di Beranda, dan tidak dipasang bila pengguna meminta gerak dikurangi.
- `/cek` adalah satu formulir panjang: domisili, keperluan, tenggat, lima dokumen, dan persetujuan sekaligus. Stepper `LangkahAlur` menampilkan empat langkah alur (Dokumen → Diagnosis → Rute & Peta → Berkas & Surat).
- Skenario demo bisa dimuat lewat `/cek?contoh=a|b|c`. Uji e2e ada di `web/e2e/` (skenario, privasi, tema, offline, CSP, a11y).

## 3. Susunan Beranda yang diusulkan

Setiap seksi ditulis sebagai klaim beserta buktinya. Seksi yang tidak punya klaim dihapus.

| No | Seksi | Klaim | Bukti di layar | Asal |
| --- | --- | --- | --- | --- |
| 1 | Hero menyelam | "Satu huruf beda bisa menahan CPNS-mu. Kami tunjukkan huruf mana, dan ke kantor mana." | Dokumen → huruf menyala → peta rute (§4.1). Tombol utama "Coba contoh" ke `/cek?contoh=a`, tombol kedua "Periksa namaku" | Baru, menggantikan `Hero`; `Crowd` dan `KartuIntip` bisa dipakai sebagai tahap awal |
| 2 | Coba sendiri | Mesin aturan bekerja langsung di browser | Dua kolom nama (Akta dan KTP-el), terisi contoh "Nur Hidayah" dan "Nurhidayah". Huruf beda dan jalurnya (pembetulan atau PN) langsung tampil. Satu baris: "Nama ini tidak dikirim ke mana pun." | Baru; memakai `align`, `classify`, `diagnose` dari `lib/rules` |
| 3 | Empat langkah | Dari nama sampai berkas siap | Empat langkah di sepanjang garis rute (§4.3), masing-masing dengan potongan UI asli: sel huruf, kartu jalur, pin bernomor, checklist dan draf surat | Menggantikan `LimaDokumen`; `SegLine` dipakai ulang sebagai garis rute |
| 4 | Pertanyaan warga | Pertanyaan yang biasa muncul sebelum ke kantor | Enam kartu: "Beda satu huruf, harus sidang?", "Ke kantor mana dulu?", "Bayar berapa?" (Rp 0, animasi pita tarif dari `FeeBand`), "Berkas apa saja?", "Keburu sebelum tenggat?", "Kalau dimintai uang?" (Lapor) | Menyerap `FeeBand` dan `TigaJalan` |
| 5 | Istilah penting | Empat istilah yang menentukan jalan | Pembetulan, perubahan nama (penetapan PN), dokumen acuan, SPTJM. Masing-masing satu kalimat dan rujukan pasal | Baru; istilah mengikuti glosarium [03 §10](03-arsitektur-frontend.md#10-glosarium) |
| 6 | Tanya jawab | Menjawab keraguan soal privasi dan status | "Nama saya dikirim ke mana?", "Ini situs resmi?", "Wilayahnya mana saja?" (lima kota DKI), "Seberapa akurat?", "Datanya dari mana?" | Baru; isinya selaras dengan `/tentang` |
| 7 | Ajakan akhir | — | Tombol "Periksa namaku" | `CtaPeriksa` |

`Marquee` boleh tetap ada sebagai jeda antara seksi 1 dan 2. Semua teks baru diperiksa subagen `copy-id` sebelum dibangun, dan setiap angka harus bisa ditelusuri ke data ([07 §3](07-roadmap-dan-dod.md#3-definisi-selesai-dod) butir 6).

## 4. Sistem gulir

### 4.1 Hero menyelam

Kontainer setinggi **500 svh di desktop** dan **300 svh di ponsel**, dengan panggung `position: sticky; top: <tinggi header>`. Kemajuan gulir 0–1 dibaca lewat ScrollTrigger (`scrub`) dan menggerakkan satu timeline GSAP:

| Kemajuan | Yang terjadi | Judul |
| --- | --- | --- |
| 0–0,15 | Tumpukan Akta, KK, KTP-el, dan Ijazah dengan kerumunan (`Crowd`) | Janji utama dan tombol "Coba contoh" |
| 0,15–0,40 | Kamera mendekat ke baris nama. Baris Akta dan Ijazah sejajar seperti Meja Huruf | "Nur Hidayah atau Nur Hidayat?" |
| 0,40–0,60 | Huruf yang beda menyala satu per satu, lalu label jalur muncul ("pembetulan, tanpa sidang") | "Satu huruf. Satu jalan." |
| 0,60–0,85 | Kamera mundur ke peta Jakarta Timur (SVG statis dari OpenStreetMap). Pin Dukcapil dan Sekolah muncul bernomor, dan garis rutenya tergambar | "Dua kantor, urut." |
| 0,85–1 | Panggung dilepas; seksi "Coba sendiri" naik | — |

Aturannya:

- Peta di hero memakai **SVG statis**, bukan Leaflet, agar ringan saat halaman menempel. Garis rutenya diambil dari `lib/data/rute-kantor.json`. Sumber peta ("© kontributor OpenStreetMap") dan label "Ilustrasi" tetap tampil.
- Hanya `transform` dan `opacity` yang dianimasikan. Tidak ada `filter: blur` yang bergerak.
- Ada tautan **"Lewati ke isi"** di pojok panggung, yang menggulir ke seksi 2.
- Judul yang berganti diumumkan sekali lewat `aria-live="polite"` pada kontainer judul. Isi lima tahap juga tersedia sebagai teks biasa untuk pembaca layar, tanpa harus menggulir.

### 4.2 Henti per seksi (pengganti scroll-snap)

CSS `scroll-snap` bentrok dengan Lenis dan dengan pin ScrollTrigger, jadi tidak dipakai. Sebagai gantinya, ScrollTrigger `snap` hanya diberikan pada lima tahap hero (titik 0; 0,15; 0,40; 0,60; 0,85), dengan `duration` pendek dan `delay` 0,1 detik, agar kamera berhenti di gambar yang utuh. Seksi 2–7 digulir bebas.

### 4.3 Langkah di sepanjang jalan

`SegLine` diubah dari benang menjadi garis jalan yang berkelok di antara empat langkah. Panjang garis tergambar mengikuti gulir (`stroke-dashoffset`, scrub), dan setiap langkah naik saat garis mencapai simpulnya. Di ponsel, garisnya lurus di sisi kiri dan langkah tersusun satu kolom.

### 4.4 Penanda bagian

Indeks kecil di sisi kanan **hanya di Beranda dan hanya di desktop (≥ 1024 px)**: Coba · Langkah · Pertanyaan · Istilah · Tanya jawab. Bagian yang sedang dibaca ditandai `aria-current="true"`. Menu utama di header tidak berubah.

### 4.5 Gerak dikurangi, tanpa JavaScript, dan kinerja

- `prefers-reduced-motion: reduce`: kontainer hero tidak menempel. Lima tahap tampil sebagai satu gambar akhir (dokumen dengan huruf menyala di samping peta rute), semua seksi langsung tampak, dan Lenis tidak dipasang (sudah begitu sekarang).
- Tanpa JavaScript: keadaan sama dengan gerak dikurangi. Keadaan awal tersembunyi hanya dipasang oleh JavaScript (sudah menjadi pola `BerandaScroll`).
- Anggaran: LCP ≤ 2,5 s dan CLS ≤ 0,1 untuk `/` di Lighthouse mobile ([07 §3](07-roadmap-dan-dod.md#3-definisi-selesai-dod)). Gambar hero tidak boleh menunda LCP; teks judul adalah elemen LCP.

## 5. `/cek` sebagai wizard

`/cek` dipecah menjadi beberapa bagian, satu topik per layar, tetap di URL yang sama.

| Bagian | Isi | Tombol |
| --- | --- | --- |
| 1 dari 3 · Keperluan | Domisili, keperluan, tenggat | "Lanjut ke dokumen acuan" |
| 2 dari 3 · Dokumen acuan | Nama di Akta Kelahiran dan KK, dengan petunjuk "Letak nama" | "Lanjut ke dokumen lain" |
| 3 dari 3 · Dokumen lain | KTP-el, Ijazah, BPJS (opsional), persetujuan | "Periksa nama" ke `/cek/diagnosis` |

Aturannya:

- Bagian yang aktif disimpan di store `cek` (`localStorage`), **bukan di URL**. Judul tab tetap "Nama di dokumenmu · Satu Nama", apa pun nama yang diketik.
- Bagian yang belum terisi syaratnya terkunci, dengan alasan tertulis ("isi domisili dulu"). Tombol Kembali kembali ke bagian sebelumnya, lalu ke halaman sebelumnya.
- Stepper alur `LangkahAlur` tetap empat langkah. Bagian di dalam `/cek` cukup ditulis "Bagian 2 dari 3" di atas formulir, agar tidak ada dua stepper yang bersaing.
- Ilustrasi yang ikut berubah (seperti etalase toko di Lokavest) di sini berupa pratinjau kartu dokumen dengan baris nama. Baris itu menampilkan huruf yang diketik, hanya di DOM halaman ini, tidak pernah ke judul, URL, atau analitik.
- `/cek?contoh=a|b|c` tetap mengisi semua bagian lalu membuka bagian 3, agar demo juri tetap satu klik.
- Uji yang harus diperbarui: `e2e/skenario.spec.ts` (A, B, C melewati bagian), `e2e/privasi.spec.ts` (nama tidak muncul di judul atau URL), dan `e2e/a11y.spec.ts` untuk setiap bagian.

## 6. Privasi dan aksesibilitas

- Demo "Coba sendiri" dan wizard memanggil `lib/rules` di browser saja. Tidak ada fetch, tidak ada penyimpanan untuk demo beranda, dan nama contoh berasal dari `lib/data/skenario.ts`.
- Uji privasi diperluas: ketik nama di demo beranda lalu pastikan nama itu tidak ada di request, `document.title`, dan `location.href`.
- Setiap tahap hero dan setiap seksi lulus axe tanpa pelanggaran serius atau kritis, terang dan gelap. Fokus keyboard tidak boleh terjebak di panggung sticky, dan "Lewati ke isi" adalah elemen fokus pertama di hero.
- Kontras label di atas peta gelap mengikuti token, tanpa hex di komponen.

## 7. Tahap kerja

| Tahap | Isi | File utama | Selesai bila |
| --- | --- | --- | --- |
| T1 | Naskah semua seksi baru dan wizard | Dokumen naskah di `plan/` | Disetujui pemilik proyek, diperiksa `copy-id` |
| T2 | Rancangan seksi baru | Figma (oleh teman desainer, bukan agen) | Frame Light/Dark 1280 dan 390 tersedia, atau pemilik proyek memutuskan dibangun tanpa frame (K-17) |
| T3 | Hero menyelam | `components/beranda/Hero.tsx`, `BerandaScroll.tsx`, SVG peta hero | §4.1 dan §4.5 terpenuhi; LCP dan CLS sesuai anggaran |
| T4 | Coba sendiri | Komponen baru di `components/beranda/` | Demo benar untuk skenario A, B, C; uji privasi diperluas lulus |
| T5 | Empat langkah, pertanyaan, istilah, tanya jawab, penanda bagian | `components/beranda/`, `SegLine.tsx` | Semua state ada; axe lulus; teks diperiksa `copy-id` |
| T6 | Wizard `/cek` | `features/cek/CekForm.tsx`, `stores/cek.ts` | §5 terpenuhi; e2e A, B, C lulus |
| T7 | QA | `e2e/`, Lighthouse | Definisi selesai [07 §3](07-roadmap-dan-dod.md#3-definisi-selesai-dod) per layar dan per rilis |

T3–T5 bisa dikerjakan setelah T1, terlepas dari T6. Setiap tahap yang mengubah `web/` juga memperbarui [HANDOFF-frontend.md](HANDOFF-frontend.md), termasuk satu baris di §10, dalam commit yang sama.

## 8. Risiko

- **Menyimpang dari desain acuan.** Beranda versi A dari Figma teman adalah acuan (D-01). Tanpa frame baru, tampilan seksi baru bergantung pada penilaian pembangun.
- **Hero panjang membuat juri berhenti sebelum isi.** Diredam dengan panjang 3–5 layar, tombol "Coba contoh" di tahap pertama, dan "Lewati ke isi".
- **Bentrok gulir di ponsel.** Pin GSAP dengan Lenis di iOS Safari bisa tersendat. Hero ponsel dibuat lebih pendek dan diuji di iPhone asli sebelum rilis.
- **Wizard menambah klik.** Pengguna yang sudah paham harus mengisi tiga layar. Diredam dengan "Coba contoh" yang langsung ke bagian 3, dan tombol Lanjut yang bisa dipakai lewat Enter.
- **Beban kerja frontend.** `web/` sedang dipegang teman. Rencana ini sebaiknya dijadwalkan bersamanya, bukan dikerjakan paralel di file yang sama.

## 9. Keputusan yang dibutuhkan

Dicatat juga di [08-keputusan.md](08-keputusan.md) §2.

| ID | Pertanyaan | Siapa menjawab |
| --- | --- | --- |
| K-17 | Apakah susunan Beranda boleh menyimpang dari Figma Beranda versi A (D-01)? Bila ya, apakah teman desainer membuat frame baru dulu, atau dibangun langsung dari rencana ini? | Pemilik proyek, dengan teman desainer |
| K-18 | Panjang hero menyelam: 500 svh desktop dan 300 svh ponsel seperti usulan, atau lebih pendek? | Pemilik proyek |
| K-19 | Apakah `/cek` dipecah menjadi wizard tiga bagian (§5), atau tetap satu formulir dengan hanya penyampaian Beranda yang diubah? | Pemilik proyek, dengan teman frontend |

## 10. Hasil uji coba (15 Desember 2026)

Dibangun di cabang `coba/penyampaian-gulir`, lalu digabung ke `main`. Sebelum revisi kedua, gerak Lokavest diukur ulang per seksi (posisi elemen terhadap dokumen di setiap 200 px gulir, lalu cuplikan rapat di sepanjang hero). Hasilnya: **hanya hero Lokavest yang menempel, tetapi hero itu setinggi ±16.200 px dan berisi enam adegan**: judul dengan peta isometrik, kamera menyelam ke jalan, Simpang Lima, jalan menyala ke luar, zona usaha berwarna berlabel, dan bab "masalah" dengan foto penuh layar, kalimat besar, angka bersumber, serta kartu dana yang terkuras mengikuti gulir. Seksi lain tidak menempel; isinya muncul saat masuk layar, dan grafik di bagian istilah tumbuh. Rasa "banyak pinned" datang dari satu cerita panjang yang menempel.

### Yang dibangun

| Bagian | Isi | Berbeda dari rencana §3–§4 |
| --- | --- | --- |
| `Cerita.tsx` | Satu panggung menempel, trek 650 svh (ponsel) dan 900 svh (desktop). Bab: hero Figma → peta jalan Jakarta penuh layar, 21 kantor muncul per kota dengan label → dokumen Nur Hidayah → huruf beda menyala dan jalur "Pembetulan" → kamera mendekat ke rute Sudin Dukcapil → Sudin Pendidikan Jakarta Timur → bab biaya: foto halte Walikota Jakarta Timur, "Rp 0" yang dihitung turun, rincian biaya resmi Dukcapil | Hero dan panggung menyelam digabung, sesuai temuan di atas. Bab peta seluruh Jakarta dan bab biaya ditambahkan. Trek lebih panjang dari usulan K-18 (500/300 svh) |
| Peta | Jalan utama DKI Jakarta (motorway sampai secondary) dari OpenStreetMap lewat Overpass, dipra-gambar oleh `npm run jalan` ke `public/img/peta/jalan-jakarta.svg` (±117 KB gzip, dimuat sebagai gambar). Tepinya dipudarkan dengan mask. Kamera dihitung dari kotak pembatas kantor dan rute untuk rasio layar apa pun | Rencana awal hanya memakai garis rute antarkantor, yang terlalu jarang untuk peta penuh layar |
| Bab biaya | Statistik bersumber tidak tersedia di repositori, jadi angka besarnya adalah fakta hukum: Rp 0 (UU 24/2013 Pasal 79A). Hitung turun dari Rp 150.000 diberi keterangan "contoh permintaan di loket", mengikuti pita tarif di desain teman | Bab baru |
| `EmpatLangkah.tsx` | Desktop: panel visual menempel di kiri, langkah bergulir di kanan, visual berganti dengan crossfade Motion (`AnimatePresence`). Langkah aktif ditandai bilah aksen, bukan teks yang diredupkan (kontras tetap penuh) | Garis jalan berkelok diganti panel menempel |
| `CobaSendiri.tsx` | Dua kartu sama tinggi (Ketik, Hasil), contoh cepat untuk spasi, satu huruf, dan beda kata; hasil berganti dengan Motion | Tata letak baru supaya tidak berat sebelah |
| `PertanyaanWarga.tsx`, `IstilahTanya.tsx` | Kartu dengan panel visual seragam; istilah sebagai kartu bervisual; tanya jawab dengan kartu dasar hukum di kiri dan jawaban yang membuka dengan transisi CSS | Mengisi ruang kosong yang terlihat pada versi pertama |
| Snap | Tidak dipakai | ScrollTrigger `snap` bentrok dengan Lenis (§4.2 tidak dijalankan) |

### Bukti

- Vitest 98/98 lulus; Playwright 37 uji lulus: axe WCAG 2.2 AA di semua rute terang dan gelap, privasi (termasuk "Coba sendiri"), CSP, skenario A/B/C, gerak dikurangi (`gerak-dikurangi.spec.ts`), dan Tab ke tautan bab biaya yang membuat babnya terlihat (`fokus-cerita.spec.ts`).
- Belum diukur: Lighthouse (LCP dan CLS) untuk Beranda baru, dan rasa gulir di iPhone asli.
- Kinerja transisi hero → peta (build produksi, CPU 4×, gulir roda): animasi CSS kerumunan yang tetap berjalan setelah hero pudar membuat handler gulir ScrollTrigger memaksa layout ulang. Setelah animasi itu dijeda, `scale` hero dicabut, dan lapis cerita diberi `will-change`, *forced layout* turun dari 4.331 ms ke 1.465 ms per sapuan. Sisanya berasal dari ScrollTrigger yang diperbarui dua kali per frame bersama Lenis.

### Revisi `/cek` (15 Desember 2026)

Wizard tiga bagian (§5) dicabut atas penilaian pemilik proyek: terlalu banyak teks. `/cek` kini satu layar visual-first: tiap dokumen digambar sebagai kartu (kop dokumen; baris NIK atau No. KK terkunci dengan label "tidak diminta" sebagai pesan privasi; baris Nama tempat mengetik), huruf yang beda menyala langsung di kartu dibanding dokumen acuan, lalu domisili, keperluan, dan tenggat dalam satu baris berikon, dan satu bilah aksi. Penunjuk langkah alur 1–4 dipindah dari strip di bawah header ke awal isi halaman sebagai empat tombol kartu. K-19 dicatat diputuskan.
