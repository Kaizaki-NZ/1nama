# Perencanaan website Satu Nama

Folder ini berisi seluruh perencanaan untuk membangun website Satu Nama. Tujuannya satu: sebelum ada satu baris kode aplikasi, semua orang sudah tahu apa yang dibangun, di mana file diletakkan, siapa mengerjakan apa, bagaimana frontend dan backend saling bicara, dan kapan sebuah pekerjaan dianggap selesai.

> **Status:** pembangunan. `web/` sudah berjalan. Untuk melanjutkan frontend, mulai dari [HANDOFF-frontend.md](HANDOFF-frontend.md).

## Keputusan yang sudah diambil

| Topik | Keputusan | Sumber |
| --- | --- | --- |
| Desain | Desain teman di Figma `Satu Nama (Copy)`, key `5kuTiCuo1HG480PyeLBsvw`, **Beranda versi A** (Light/Dark, desktop 1280 dan mobile 390) beserta halaman 02–09 | Persetujuan pemilik proyek, 2 Des 2026 |
| Frontend | Next.js (App Router) + Tailwind CSS + TypeScript | Persetujuan pemilik proyek |
| Backend | Dikerjakan teman satu tim. Frontend hanya bergantung pada kontrak API di [04-kontrak-api.md](04-kontrak-api.md) dan [api/openapi.yaml](api/openapi.yaml) | Persetujuan pemilik proyek |
| Privasi | Nama warga diproses di browser dan tidak pernah dikirim ke server. Mesin aturan berjalan di frontend | [docs/04](../docs/04-arsitektur-teknis.md), dipertahankan |

## Isi folder

| No | Dokumen | Isi | Pembaca utama |
| --- | --- | --- | --- |
| 01 | [PRD](01-prd.md) | Masalah, pengguna, lingkup, kebutuhan fungsional dan nonfungsional, kriteria terima | Semua |
| 02 | [Arsitektur informasi](02-arsitektur-informasi.md) | Peta situs, rute URL, navigasi, layar per rute beserta node Figma, state per layar | Frontend, desain |
| 03 | [Arsitektur frontend](03-arsitektur-frontend.md) | Struktur folder Next.js, pembagian server/klien, state, penyimpanan lokal, pustaka, env, pengujian | Frontend |
| 04 | [Kontrak API](04-kontrak-api.md) + [api/openapi.yaml](api/openapi.yaml) | Endpoint, skema, galat, batas laju, aturan privasi untuk backend | Frontend, backend |
| 05 | [Implementasi desain](05-implementasi-desain.md) | Token Figma ke Tailwind, tipografi, komponen, gerak, aset dan lisensinya | Frontend, desain |
| 06 | [Agen dan skill](06-agen-dan-skill.md) | Cara kerja dengan agen AI: AGENTS.md, subagen, skill per fase, aturan | Semua yang memakai agen |
| 07 | [Roadmap dan DoD](07-roadmap-dan-dod.md) | Urutan kerja per minggu, pembagian frontend/backend, definisi selesai, rencana uji | Semua |
| 08 | [Keputusan dan pertanyaan terbuka](08-keputusan.md) | Log keputusan, konflik antara desain dan dokumen lama, pertanyaan yang harus dijawab tim | Semua |
| 09 | [Tugas backend](09-tugas-backend.md) | Daftar pekerjaan backend berurutan, aturan privasi, uji wajib, serah terima staging | Backend |
| 10 | [Penyampaian dan gulir](10-penyampaian-dan-gulir.md) | Usulan susunan Beranda, hero yang menyelam saat digulir, dan `/cek` sebagai wizard, berangkat dari cara penyampaian Lokavest. Menunggu K-17 sampai K-19 | Pemilik proyek, frontend, desain |

File pendukung di luar folder ini:

- [`../AGENTS.md`](../AGENTS.md): aturan proyek untuk agen AI (dibaca otomatis oleh Claude Code lewat [`../CLAUDE.md`](../CLAUDE.md), dan oleh alat lain yang membaca `AGENTS.md`).
- [`../.claude/agents/`](../.claude/agents/): definisi subagen proyek.
- [`../docs/`](../docs/README.md): dokumen produk lama (brief, alur, mesin aturan, data, skenario demo, referensi). Masih berlaku kecuali yang dinyatakan diganti di [08-keputusan.md](08-keputusan.md).

## Urutan membaca

1. Pemilik proyek dan seluruh tim: 01 → 08.
2. Pengembang frontend: 01 → 02 → 03 → 05 → 04 → 07.
3. Pengembang backend: [09](09-tugas-backend.md) dulu, lalu 01 (bagian Lapor dan Peta Transparansi) → 04 → `api/openapi.yaml` → 07.

## Rencana struktur repositori setelah scaffold

Tidak ada folder di bawah ini yang dibuat sekarang. Ini rencana yang akan diikuti saat tahap pembangunan dimulai.

```
Techcomfest_Lomba/
├── AGENTS.md                  aturan proyek untuk agen AI (sudah ada)
├── CLAUDE.md                  mengimpor AGENTS.md (sudah ada)
├── README.md
├── plan/                      perencanaan ini (sudah ada)
│   └── api/openapi.yaml       kontrak API, sumber kebenaran untuk frontend dan backend
├── docs/                      dokumen produk lama (sudah ada)
├── design/                    dokumen desain lama + rujukan v1 (sudah ada)
├── prototype/                 prototipe v2 statis, dibekukan sebagai rujukan perilaku (sudah ada)
├── web/                       aplikasi Next.js (frontend, milik tim frontend) ← dibuat saat scaffold
└── .claude/
    ├── agents/                subagen proyek (sudah ada)
    └── launch.json            server pratinjau (diperbarui saat scaffold)
```

Kode backend tidak diletakkan di repositori ini kecuali teman backend memilihnya. Bila ia memilih satu repositori, foldernya `api/` di tingkat yang sama dengan `web/`, dan ia yang menentukan isinya. Satu-satunya titik temu yang wajib adalah [`api/openapi.yaml`](api/openapi.yaml).
