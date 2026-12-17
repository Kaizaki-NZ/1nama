# Handoff Frontend · Fitur Baru & API Satu Nama v1.2.0

Dokumen ini merangkum seluruh peningkatan backend **Satu Nama API v1.2.0** (non-breaking di `/v1`) serta spesifikasi lengkap fitur sisi frontend yang dapat dibangun untuk melengkapi paket demo **Techcomfest 2027 (SDG 16)**.

- **Kontrak OpenAPI 3.1:** [plan/api/openapi.yaml](api/openapi.yaml) (`version: 1.2.0`, sinkron otomatis dengan `GET /openapi.yaml` & dokumentasi interaktif `GET /docs`).
- **Riwayat kontrak:** [plan/04-kontrak-api.md](04-kontrak-api.md) §8.
- **Aturan yang tetap mengikat:** `AGENTS.md` (dihapus dari repo di `f2d1ad4`; baca dengan `git show f2d1ad4^:AGENTS.md`) — **nama warga, foto dokumen, NIK, KK, alamat, lokasi GPS, dan tanggal tenggat pribadi tidak pernah meninggalkan browser**.

---

## 1. Ringkasan Perubahan Backend v1.2.0

Seluruh penambahan bersifat *additive* (non-breaking), sehingga kode frontend yang sudah ada tetap berjalan tanpa perubahan mendesak.

| Endpoint / Bidang | Status | Fungsi |
| --- | --- | --- |
| `GET /v1/kantor` & `GET /v1/kantor/{id}` | Diperluas (opsional) | Menambah `kodeAdm4` (kode kelurahan Kemendagri/BMKG) dan `statusBuka` real-time WIB (sudah menghitung hari libur nasional & cuti bersama) |
| `GET /v1/cuaca?kantorId=...` atau `?kota=...` | **Baru** | Proxy resmi **BMKG Open Data** (cache 30 menit + singleflight + fallback aman) beserta peringatan kontekstual map anti-air untuk dokumen asli |
| `GET /v1/libur?tahun=2026\|2027` | **Baru** | Kalender resmi hari libur nasional & cuti bersama Indonesia (SKB 3 Menteri) untuk kalkulator tenggat kerja |
| `GET /v1/statistik?kota=...&jenis=...` | **Baru** | Agregasi anonim transparansi se-DKI (ringkasan, per kota, per jenis kantor vs SLA resmi, sebaran pungli, tren bulanan) |
| `GET /v1/ekspor?format=json\|csv&kota=...&jenis=...` | **Baru** | Unduhan data terbuka (Open Data CC BY 4.0) indeks transparansi per kantor tanpa laporan satuan/identitas |
| `GET /v1/hak-warga?jenis=...` | **Baru** | Kartu Hak Warga ("Saku Anti-Pungli"), dasar hukum tarif resmi, panduan hadapi situasi loket/calo, dan kanal pengaduan resmi |
| `GET /v1/wilayah/kecamatan?q=...&kota=...` | **Baru** | Pencarian seluruh **42 kecamatan** DKI Jakarta yang langsung memetakan ke `kota` administrasi dan daftar `kantorIds` terkait |

---

## 2. Panduan Integrasi Fitur Berbasis Backend

### A. Paket "Siap Berangkat" (`/cek/rute`, `/peta`, dan `/peta/[id]`)

#### 1) Status Buka Real-Time WIB (`statusBuka` di `GET /v1/kantor` & `GET /v1/kantor/{id}`)
Setiap objek kantor kini menyertakan objek opsional `statusBuka` yang dihitung di server memakai zona waktu `Asia/Jakarta` dan kalender libur nasional:

```json
{
  "kodeAdm4": "31.75.07.1001",
  "statusBuka": {
    "buka": true,
    "label": "Buka sekarang · tutup pukul 16.00 WIB",
    "alasanLibur": null,
    "tutupPada": "16:00",
    "bukaBerikutnya": null
  }
}
```

Saat sedang libur nasional atau di luar jam layanan:

```json
{
  "statusBuka": {
    "buka": false,
    "label": "Tutup · Kelahiran Yesus Kristus (Natal)",
    "alasanLibur": "Kelahiran Yesus Kristus (Natal)",
    "tutupPada": null,
    "bukaBerikutnya": "2026-12-28 07:30 WIB"
  }
}
```

**Saran UI FE:**
- Pasang `<Chip tone={k.statusBuka.buka ? "ok" : "neutral"}>` pada kartu kantor di `/cek/rute` dan `/peta` (selalu disertai teks `statusBuka.label`, bukan warna saja).
- Jika `!buka` dan `bukaBerikutnya` tidak null, tampilkan baris kecil: `Buka kembali: {statusBuka.bukaBerikutnya}`.

#### 2) Prakiraan Cuaca BMKG & Peringatan Berkas (`GET /v1/cuaca`)
- **Parameter query:** wajib isi **salah satu** (`kantorId=<slug>` **atau** `kota=<slug>`). Jika keduanya kosong atau keduanya diisi → `400 VALIDASI`.
- **Contoh panggil:** `GET ${API_BASE}/v1/cuaca?kantorId=jakarta-timur-dukcapil`

```json
{
  "data": {
    "tersedia": true,
    "kantorId": "jakarta-timur-dukcapil",
    "kota": "jakarta-timur",
    "kodeAdm4": "31.75.07.1001",
    "lokasi": {
      "kelurahan": "Duren Sawit",
      "kecamatan": "Duren Sawit",
      "kota": "Kota Adm. Jakarta Timur"
    },
    "saatIni": {
      "waktuLokal": "2026-12-15 12:00:00",
      "suhuC": 30,
      "kelembapanPersen": 75,
      "kodeCuaca": 61,
      "kondisi": "Hujan Ringan",
      "curahHujanMm": 2.1,
      "kecepatanAnginKmh": 11.4,
      "ikonUrl": "https://api-apps.bmkg.go.id/storage/icon/cuaca/hujan%20ringan-am.svg"
    },
    "prakiraanHariIni": [ ... ],
    "peringatanBerkas": {
      "bawaMapAntiAir": true,
      "tingkat": "waspada",
      "pesan": "Diperkirakan hujan ringan hari ini di Duren Sawit. Lindungi Akta, KK, dan Ijazah asli dengan map plastik kedap air."
    },
    "sumber": "BMKG (Badan Meteorologi, Klimatologi, dan Geofisika)",
    "sumberUrl": "https://data.bmkg.go.id/",
    "diperbaruiPada": "2026-12-15T05:00:00.000Z"
  }
}
```

**Catatan penting untuk FE (CSP & Ketahanan):**
- **Jangan memanggil `api.bmkg.go.id` langsung dari browser.** Selalu lewat `${API_BASE}/v1/cuaca` agar `connect-src` CSP tetap ketat (`'self' ${apiOrigin}`) dan rate-limit BMKG tertangani cache backend (30 menit).
- Jika BMKG sedang gangguan, backend tetap mengembalikan `HTTP 200` dengan `tersedia: false`, `saatIni: null`, `peringatanBerkas: null`. Cukup sembunyikan kotak cuaca secara halus tanpa menampilkan pesan galat.
- Untuk ikon cuaca, **disarankan memetakan `saatIni.kodeCuaca` ke ikon SVG lokal** (cerah `< 3`, berawan `3–45`, hujan `60–89`, petir `>= 95`) agar `img-src` CSP tidak perlu dibuka ke `api-apps.bmkg.go.id`.
- Wajib tampilkan atribusi sumber (`data.sumber` + tautan `data.sumberUrl`) di bawah kotak cuaca.

#### 3) Kalender Hari Libur Nasional untuk Kalkulator Tenggat (`GET /v1/libur`)
- **Parameter query:** opsional `tahun` (`2026` atau `2027`; bawaan mengikuti tahun WIB saat ini).
- **Integrasi FE:**
  - Ambil daftar `hari.map((h) => h.tanggal)` (mis. `Set<string>`).
  - Perluas fungsi murni `perkiraanSelesai(mulai, steps, slaMax, libur?: ReadonlySet<string>)` di `web/lib/rules/` agar melompati Sabtu, Minggu, **dan** tanggal yang ada di `libur`.
  - Tampilkan keterangan baru di banner tenggat `/cek/rute`: *"Sudah memperhitungkan libur nasional & cuti bersama (SKB 3 Menteri)."* (serta tampilkan bila melewati libur, mis. *"Melewati 1 hari libur nasional"*).
  - Jika API offline, fungsi tetap berjalan dengan `libur` kosong seperti sebelumnya.

---

### B. Dashboard Transparansi & Data Terbuka DKI (`/transparansi` atau tab di `/peta`)

#### 1) Agregasi Statistik (`GET /v1/statistik`)
- **Parameter query (opsional):** `kota=<slug>`, `jenis=<JenisKantor>` (bisa berulang, sama seperti `/v1/kantor`).
- **Struktur `data`:**
  - `ringkasan`: `totalKantor`, `totalLaporan`, `kantorCukupData`, `kantorSesuai`, `kantorPerhatian`, `kantorKurangData`, `rataPersenBebasPungli`, `rataLamaHari`, `simulasi`.
  - `perKota`: daftar 5 kota administrasi (`kota`, `nama`, `totalKantor`, `totalLaporan`, `kantorSesuai`, `kantorPerhatian`, `rataPersenBebasPungli`, `rataLamaHari`).
  - `perJenis`: perbandingan tiap instansi (`dukcapil`, `sekolah`, `pn`, `bpjs`, `mpp`) antara `rataHariWarga` vs `rataSlaResmiMax` + `persenBebasPungli`.
  - `sebaranPungli`: `{ lt50rb, "50-150rb", "150-500rb", gt500rb }`.
  - `trenBulanan`: array urut kronologis `{ bulan, totalLaporan, laporanPungli, persenBebasPungli, rataLamaHari }`.

**Saran UI FE:**
- Buat rute baru `/transparansi` (atau tab *"Statistik DKI"* di `/peta`) memakai grafik batang/garis ringan dengan CSS/SVG murni (hindari library chart besar agar skor Lighthouse tetap tinggi).
- Selalu tampilkan `<Chip tone="simulasi">Data simulasi</Chip>` saat `ringkasan.simulasi === true`.
- Pastikan grafik punya tabel/teks alternatif untuk pembaca layar (WCAG 2.2 AA).

#### 2) Tombol Unduh Open Data (`GET /v1/ekspor`)
- **CSV siap unduh:** `<a href={`${API_BASE}/v1/ekspor?format=csv`} download>` (backend mengirim `Content-Type: text/csv; charset=utf-8` dan `Content-Disposition: attachment; filename="satunama-transparansi-dki.csv"`, sudah aman dari formula injection).
- **JSON Open Data:** `${API_BASE}/v1/ekspor?format=json` (`lisensi: "CC BY 4.0"`, hanya berisi baris agregasi per kantor — tanpa identitas pelapor).
- Mendukung filter `kota` dan `jenis` yang sama dengan `/v1/statistik`.

---

### C. Kartu Hak Warga ("Saku Anti-Pungli") (`GET /v1/hak-warga`)
- **Parameter query (opsional):** `jenis=dukcapil|sekolah|bpjs|pn|mpp`. Tanpa parameter mengembalikan seluruh 5 jenis instansi.
- **Struktur tiap item:** `jenis`, `judul`, `tarifResmi`, `dasarHukum`, `ringkasanHak`, `panduanLoket` (`[{ situasi, langkah }]`), `kanalPengaduan` (`[{ nama, url, keterangan }]`), `sumber`, `dicekPada`, `terverifikasi`.

**Saran UI FE:**
- Tambahkan tombol **"Kartu Hak Warga"** (`h-11`) pada tiap kartu langkah di `/cek/rute`, `/cek/berkas`, dan kartu kantor `/peta`.
- Saat ditekan, buka lembar/dialog layar penuh ber kontras tinggi (siap ditunjukkan saat berdiri di depan loket) berisi:
  1. Tarif resmi besar (mis. **`Rp 0 (Gratis)`**) + kutipan **`dasarHukum`**.
  2. Akordeon/daftar **"Kalau mengalami situasi ini di loket"** (`panduanLoket`).
  3. Tombol cepat **"Diminta bayar? Lapor sekarang"** → langsung ke `/lapor?kantor={id}` + tautan `kanalPengaduan` (`SP4N-LAPOR!`, `Ombudsman RI`, dll.) dan `<SourceNote>`.

---

### D. Halaman Detail Kantor (`/peta/[id]`) & Pencarian Kecamatan (`/cek`)

1. **Halaman Detail Kantor (`/peta/[id]`):**
   - Menutup item sisa pekerjaan (`GET /v1/kantor/{id}` belum terpakai).
   - Gabungkan 3 panggilan paralel (tetap fallback aman ke data lokal jika API mati):
     - `GET /v1/kantor/{id}` (detail, `indeks`, `transit`, `statusBuka`)
     - `GET /v1/cuaca?kantorId={id}` (cuaca BMKG + peringatan map anti-air)
     - `GET /v1/hak-warga?jenis={k.jenis}` (Kartu Hak Warga sesuai jenis instansi)
   - Tambahkan tombol **"Bagikan info kantor"** (Web Share API + fallback salin URL `/peta/{id}`).

2. **Pencarian 42 Kecamatan DKI di `/cek` (`GET /v1/wilayah/kecamatan`):**
   - Panggil `GET /v1/wilayah/kecamatan?q=<teks>` (atau ambil seluruh 42 item sekali saat fokus input lalu filter di klien agar instan & hemat jaringan).
   - Ketika warga memilih kecamatannya (mis. *"Duren Sawit"*), otomatis atur `kota` di store `/cek` ke `item.kota` (`"jakarta-timur"`) dan tampilkan teks kecil *"Masuk wilayah Jakarta Timur"*.
   - **Privasi:** hanya nama kecamatan publik yang dikirim/dicari — **jangan** kirim alamat rumah, RT/RW, atau nama warga.

---

## 3. Fitur Murni Frontend (100% di Browser — Jangan Kirim ke Backend!)

Ketiga fitur berikut sengaja **tidak** dibuatkan endpoint backend karena menyentuh foto dokumen, nama warga, atau jadwal pribadi (melanggar Aturan Privasi #1 di `AGENTS.md` jika melewati server):

### 1) OCR Pindai Dokumen On-Device (PRD F11)
- **Lokasi:** `/cek` (tombol *"Pindai dokumen"* pada tiap kartu dokumen: Akta, KK, KTP-el, Ijazah, BPJS).
- **Teknis:**
  - Gunakan `tesseract.js` yang di-lazy-load di **Web Worker** (hanya diunduh saat tombol Pindai diklik agar JS awal `/cek` tetap ringan ≤ 200 KB gzip).
  - Ubah `Permissions-Policy` di `web/next.config.ts`: `camera=()` → `camera=(self)` (tetap tanpa mengubah `connect-src`, pastikan berkas `traineddata` bahasa Indonesia + worker di-host lokal di `web/public/ocr/` agar 0 permintaan ke CDN luar!).
  - Ekstrak kandidat baris `"Nama"` secara heuristik dari hasil OCR, masukkan ke input dokumen, lalu tampilkan banner peringatan: *"Hasil pindai bisa keliru. Cocokkan huruf per huruf."*
  - Segera buang `Blob`/`ObjectURL` gambar dari memori (`URL.revokeObjectURL`) setelah teks diekstrak; gambar tidak pernah disimpan ke `localStorage` atau dikirim ke server.
  - Wajib tambahkan uji di `web/e2e/privasi.spec.ts` yang memastikan 0 permintaan eksternal saat pindai dipakai.

### 2) Ekspor Paket Berkas PDF & Pengingat Kalender `.ics` Pribadi
- **Lokasi:** `/cek/berkas` dan `/cek/rute` & `/progres`.
- **Unduh PDF Paket Berkas (100% di browser):**
  - Gunakan `pdf-lib` (atau lazy-loaded client generator) untuk menghasilkan 1 berkas PDF A4 berisi: Checklist berkas per kantor, Draf Surat Permohonan, Draf SPTJM, serta ringkasan alamat & halte terdekat — tanpa mengirim nama warga ke server.
- **Tambah ke Kalender (`.ics`, 100% di browser):**
  - Buat util murni `web/lib/progres/kalender-ics.ts` yang membentuk teks standar RFC 5545 (`BEGIN:VCALENDAR ... END:VCALENDAR`) dan mengunduhnya sebagai `Blob` (`text/calendar;charset=utf-8`):
    - Event 1: Jadwal berangkat ke Langkah 1 (alamat kantor + catatan checklist).
    - Event 2: Pengingat *follow-up* setelah batas SLA resmi tiap kantor (memperhitungkan hari libur dari `/v1/libur`).
    - Event 3 (jika diisi): Pengingat H-3 sebelum tenggat CPNS/kuliah/kerja.
  - **Privasi:** hindari menulis nama lengkap warga atau NIK di judul event `.ics` bila tidak perlu, atau beri tahu warga bahwa file `.ics` hanya tersimpan di perangkatnya.

### 3) Mode PWA & Offline-First
- **Lokasi:** `web/app/manifest.ts` + Service Worker ringan (mis. cache aset statis, `/`, `/cek`, `/peta`, `/progres`, data kantor, dan daftar halte/stasiun).
- **Tujuan:** warga bisa *Add to Home Screen* di HP sehingga checklist berkas, draf surat, Kartu Hak Warga, dan panduan halte tetap bisa dibuka saat mengantre di ruang tunggu dengan sinyal lemah.
- Pastikan Service Worker tidak meng-cache respons `POST /v1/laporan` dan selalu menghormati header `Cache-Control`.

---

## 4. Checklist Teknis Sebelum Merge FE

1. **Skema Zod (`web/lib/api/skema.ts`):** tambahkan skema Zod (`z.config({ jitless: true })` tetap aktif!) untuk `StatusBukaSkema`, `CuacaKantorSkema`, `KalenderLiburSkema`, `StatistikSkema`, `HakWargaSkema`, dan `KecamatanSkema` sesuai [plan/api/openapi.yaml](api/openapi.yaml) `1.2.0`.
2. **Mode Mock & Offline (`NEXT_PUBLIC_API_BASE_URL=""`):** semua fitur baru harus punya cadangan lokal atau *graceful hide* saat API mati (syarat `N8` di PRD).
3. **Verifikasi wajib di `web/`:**
   - `npm run typecheck`
   - `npm run lint` (0 error & 0 warning)
   - `npm run test` (Vitest)
   - `npm run test:e2e` (Playwright: `csp.spec.ts`, `privasi.spec.ts`, `a11y.spec.ts` terang & gelap, `offline.spec.ts`, `skenario.spec.ts`, mobile zero horizontal overflow).
4. **Handoff:** catat perubahan baru di `plan/HANDOFF-frontend.md` §10 sesuai aturan repositori.
