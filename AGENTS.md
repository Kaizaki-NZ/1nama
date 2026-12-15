# AGENTS.md · Satu Nama

Aturan untuk setiap agen AI (Claude Code, Codex, Cursor, dan lainnya) yang bekerja di repositori ini. Manusia juga diharapkan mengikutinya.

## Proyek

Satu Nama adalah web app untuk Techcomfest 2027 (SDG 16). Warga mengetik nama dari Akta, KK, KTP-el, Ijazah, dan BPJS. Aplikasi menunjukkan huruf yang berbeda, menentukan jalur (pembetulan tanpa sidang atau perubahan nama lewat Pengadilan Negeri), menyusun urutan kantor di peta, menyiapkan checklist dan draf surat, dan menyediakan laporan pungli anonim.

## Status saat ini

**Tahap pembangunan.** `web/` sudah berjalan; keadaan terakhir, sisa pekerjaan, dan jebakan yang sudah ditemukan ada di [plan/HANDOFF-frontend.md](plan/HANDOFF-frontend.md). Bila diminta "pelajari", "rencanakan", atau "review", hasilnya dokumen atau jawaban, bukan kode.

## Baca dulu

| Untuk | Baca |
| --- | --- |
| Melanjutkan frontend | [plan/HANDOFF-frontend.md](plan/HANDOFF-frontend.md) |
| Gambaran semua rencana | [plan/README.md](plan/README.md) |
| Apa yang dibangun | [plan/01-prd.md](plan/01-prd.md) |
| Rute dan layar | [plan/02-arsitektur-informasi.md](plan/02-arsitektur-informasi.md) |
| Struktur kode frontend | [plan/03-arsitektur-frontend.md](plan/03-arsitektur-frontend.md) |
| Kontrak dengan backend | [plan/04-kontrak-api.md](plan/04-kontrak-api.md), [plan/api/openapi.yaml](plan/api/openapi.yaml) |
| Token, komponen, gerak, aset | [plan/05-implementasi-desain.md](plan/05-implementasi-desain.md) |
| Mesin aturan nama | [docs/03-rule-engine.md](docs/03-rule-engine.md), [prototype/js/rules.js](prototype/js/rules.js) |
| Keputusan yang masih terbuka | [plan/08-keputusan.md](plan/08-keputusan.md) |

## Pembagian kepemilikan

| Bagian | Pemilik | Agen boleh |
| --- | --- | --- |
| `web/` (Next.js + Tailwind) | Tim frontend | Menulis, setelah tahap pembangunan dimulai |
| Backend dan `api/` (bila ada) | Teman backend | **Tidak menulis.** Hanya membaca dan memberi saran lewat dokumen |
| `plan/api/openapi.yaml` | Frontend + backend bersama | Mengusulkan perubahan; perubahan dicatat di riwayat kontrak `plan/04-kontrak-api.md` §8 |
| `plan/`, `docs/`, `design/` | Pemilik proyek | Menulis bila diminta |
| `prototype/` | Dibekukan sebagai rujukan perilaku | Tidak diubah, kecuali diminta |
| `Konsep MVP Web … 2027.md` | Tim | **Tidak pernah diubah** |
| File Figma teman (`5kuTiCuo1HG480PyeLBsvw`) | Teman desainer | **Baca saja.** Jangan memanggil alat Figma yang menulis |

## Aturan yang tidak boleh dilanggar

1. **Nama warga tidak pernah meninggalkan browser.** Jangan menulis kode yang mengirim nama, NIK, nomor KK, alamat, atau foto dokumen ke server mana pun, termasuk server Next.js sendiri, analitik, atau pelaporan galat. Jangan menaruh nama di URL.
2. **Mesin aturan murni dan teruji.** `web/lib/rules/` tanpa React, Next.js, atau API browser. Setiap perubahan perilaku membawa kasus uji dan rujukan pasal.
3. **Laporan tanpa teks bebas.** Form Lapor hanya berisi pilihan. Jangan menambah kolom nama petugas atau cerita.
4. **Data kurasi bersumber.** Setiap tampilan data kantor atau berkas menampilkan sumber dan tanggal cek. Data contoh berlabel "Data simulasi".
5. **Bukan situs resmi.** Jangan memakai logo instansi. Pernyataan "Prototipe Techcomfest 2027. Bukan situs resmi pemerintah" ada di footer dan halaman Tentang. Pita atas sudah dihapus atas keputusan pemilik proyek (2 Desember 2026); jangan dipasang lagi.
6. **Aksesibilitas WCAG 2.2 AA dan `prefers-reduced-motion`** bukan tambahan; keduanya bagian dari selesai.
7. **Kontrak dulu.** Frontend hanya memanggil endpoint yang ada di `openapi.yaml`. Butuh data baru? Usulkan perubahan kontrak, jangan menebak bentuk respons.

## Konvensi

- Bahasa UI: Indonesia sederhana. Istilah mengikuti glosarium [plan/03 §10](plan/03-arsitektur-frontend.md#10-glosarium).
- Dokumen di `plan/` dan `docs/` ditulis dalam prosa Indonesia yang wajar.
- Nama file komponen `PascalCase.tsx`; util `kebab-case.ts`; satu komponen utama per file.
- Warna dan ukuran hanya lewat token (`bg-panel`, `text-muted`), tidak ada nilai hex di komponen.
- Tidak ada `dangerouslySetInnerHTML` untuk teks yang berasal dari pengguna.

## Perintah

```powershell
cd web; npm run dev          # server pengembangan di http://localhost:3000
cd web; npm run test         # Vitest (mesin aturan, util)
cd web; npm run lint
cd web; npm run typecheck
cd web; npm run rute         # hitung ulang garis jalan antarkantor setelah koordinat berubah
cd web; npm run seed         # tulis plan/api/seed-kantor-dki.json untuk backend
```

`cd web; npm run test:e2e` menjalankan Playwright (skenario A/B/C, privasi, tema, offline, CSP, axe terang dan gelap) terhadap build produksi di port 3100. Bawaannya memakai Microsoft Edge (`channel: msedge`); di mesin tanpa Edge set `PW_CHANNEL=chromium` lalu `npx playwright install chromium`.

Prototipe lama tetap bisa dijalankan dengan `python -m http.server 5180 --directory prototype` dan diuji dengan `node prototype/js/rules.test.mjs`.

## Definisi selesai

Pekerjaan dianggap selesai hanya bila memenuhi [plan/07-roadmap-dan-dod.md](plan/07-roadmap-dan-dod.md) §3. Klaim "selesai" harus disertai bukti: keluaran uji, tangkapan layar, atau hasil axe.

Setiap pembaruan `web/` atau data yang dipakainya juga memperbarui [plan/HANDOFF-frontend.md](plan/HANDOFF-frontend.md) pada akhir pekerjaan itu: kepala dokumen (tanggal, commit, cabang), jumlah uji, bagian yang terdampak (§3 peta kode, §4 yang sudah jalan, §5 sisa pekerjaan, §6 jebakan), dan satu baris di §10. Ini berlaku juga untuk pekerjaan yang belum di-commit; tulis cabangnya di baris §10.

## Subagen

Subagen proyek ada di [.claude/agents/](.claude/agents/). Cara memakainya di [plan/06-agen-dan-skill.md](plan/06-agen-dan-skill.md).
