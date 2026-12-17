# Perencanaan & Arsitektur Satu Nama

Folder ini berisi dokumen perencanaan produk, arsitektur informasi, arsitektur frontend, kontrak API, dan keputusan desain yang digunakan selama pembangunan **Satu Nama** (Techcomfest 2027 · SDG 16).

> **Status:** Aplikasi frontend (`web/`) dan backend (`api/`) sudah dibangun dan berjalan. Panduan menjalankan aplikasi ada di [../README.md](../README.md), [../web/README.md](../web/README.md), dan [../api/README.md](../api/README.md).

## Isi folder

| No | Dokumen | Isi |
| --- | --- | --- |
| 01 | [PRD](01-prd.md) | Masalah, pengguna, lingkup, kebutuhan fungsional dan nonfungsional, kriteria terima |
| 02 | [Arsitektur informasi](02-arsitektur-informasi.md) | Peta situs, rute URL, navigasi, dan state per layar |
| 03 | [Arsitektur frontend](03-arsitektur-frontend.md) | Struktur folder Next.js, pembagian server/klien, state, penyimpanan lokal, pengujian |
| 04 | [Kontrak API](04-kontrak-api.md) + [api/openapi.yaml](api/openapi.yaml) | Spesifikasi OpenAPI 3.1 (v1.3.0), skema, galat, batas laju, dan riwayat perubahan kontrak |
| 05 | [Implementasi desain](05-implementasi-desain.md) | Token warna/tipografi Tailwind, komponen, gerak, dan lisensi aset |
| 07 | [Roadmap dan DoD](07-roadmap-dan-dod.md) | Tahapan pengembangan, definisi selesai, dan rencana pengujian |
| 08 | [Keputusan](08-keputusan.md) | Catatan keputusan produk dan arsitektur |
| 09 | [Tugas backend](09-tugas-backend.md) | Spesifikasi implementasi backend, privasi, dan verifikasi |
| 10 | [Penyampaian dan gulir](10-penyampaian-dan-gulir.md) | Perancangan alur narasi Beranda dan koreografi gulir |
| — | [HANDOFF-frontend.md](HANDOFF-frontend.md) | Serah terima `web/`: keadaan kode, sisa pekerjaan, jebakan, dan riwayat perubahan (diperbarui di setiap perubahan `web/`) |
| — | [HANDOFF-fitur-v1.2-fe.md](HANDOFF-fitur-v1.2-fe.md) | Spesifikasi frontend untuk API v1.2.0 (semua sudah dibangun) |
| — | [api/seed-kantor-dki.json](api/seed-kantor-dki.json) | Data seed 21 kantor layanan DKI Jakarta (sinkron dengan `web/scripts/seed-kantor.mts`) |

Dokumen produk awal dan rujukan skenario demo juri berada di [`../docs/`](../docs/README.md), sedangkan rujukan desain berada di [`../design/`](../design/README.md).
