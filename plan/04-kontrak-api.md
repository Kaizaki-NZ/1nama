# 04 · Kontrak API frontend–backend

Pemilik implementasi: teman backend. Pemilik kontrak: frontend dan backend bersama. Perubahan kontrak harus disetujui keduanya dan dicatat di §8.

Sumber kebenaran yang dapat dibaca mesin: [api/openapi.yaml](api/openapi.yaml). Bila dokumen ini dan `openapi.yaml` berbeda, **`openapi.yaml` yang berlaku**, lalu dokumen ini diperbaiki.

## 1. Prinsip yang mengikat backend

1. **Backend tidak pernah menerima nama warga.** Tidak ada endpoint yang menerima nama, NIK, nomor KK, alamat, foto dokumen, atau teks bebas. Bila suatu permintaan berisi kolom yang tidak dikenal, tolak dengan `400 VALIDASI` (jangan diabaikan diam-diam).
2. **Laporan anonim.** Backend tidak menyimpan IP, user agent, sidik jari perangkat, atau cookie bersama baris laporan. Pembatasan laju boleh memakai hash IP yang berumur ≤ 24 jam di penyimpanan terpisah dan tidak bisa dikaitkan ke baris laporan.
3. **Hanya agregat yang publik.** Baris laporan mentah tidak pernah dikembalikan oleh API publik. Yang publik hanya indeks per kantor.
4. **Data kurasi selalu bersumber.** Setiap kantor dan setiap daftar berkas membawa `sumber` dan `dicekPada`. Data yang belum diverifikasi membawa `terverifikasi: false` dan frontend menampilkannya sebagai perkiraan.
5. **Tidak ada autentikasi pengguna.** Semua endpoint publik. Endpoint admin/moderasi (bila ada) di luar kontrak ini dan tidak boleh dipanggil frontend publik.

## 2. Konvensi

| Hal | Ketentuan |
| --- | --- |
| Base URL | Dari env frontend `NEXT_PUBLIC_API_BASE_URL`; semua path diawali `/v1` |
| Format | JSON UTF-8, `Content-Type: application/json` |
| Nama kolom | `camelCase` bahasa Indonesia, misalnya `dicekPada`, `rataHari` |
| ID | String slug huruf kecil-angka-strip, stabil, misalnya `jakarta-timur-dukcapil` |
| Tanggal | `YYYY-MM-DD` (tanggal saja) atau ISO 8601 UTC untuk waktu (`2026-11-30T03:00:00Z`) |
| Bulan | `YYYY-MM` |
| Uang | Tidak ada angka rupiah dari warga; hanya kode kisaran |
| CORS | Izinkan origin situs produksi, preview Vercel (`https://*-<tim>.vercel.app`), dan `http://localhost:3000`. Metode `GET, POST, OPTIONS`. Tanpa `credentials` |
| Cache | GET publik mengirim `Cache-Control: public, max-age=300, stale-while-revalidate=600` |
| Versi | Perubahan yang merusak = `/v2`. Menambah kolom opsional boleh di `/v1` |

## 3. Enum bersama

| Enum | Nilai |
| --- | --- |
| `JenisKantor` | `dukcapil`, `sekolah`, `pn`, `bpjs`, `mpp` |
| `KategoriLaporan` | `pungli` (diminta bayar), `lambat` (lebih lama dari janji), `baik` (layanan baik) |
| `KisaranRp` | `lt50rb` (< Rp 50 rb), `50-150rb`, `150-500rb`, `gt500rb` (> Rp 500 rb) |
| `Layanan` | `ktp`, `kk`, `akta`, `ijazah`, `bpjs`, `penetapan-nama` |
| `Jalur` | `pembetulan`, `perubahan` |
| `StatusIndeks` | `sesuai` (hijau), `perhatian` (kuning), `kurang-data` (abu) |

Layanan yang sah per jenis kantor:

| Jenis kantor | Layanan sah |
| --- | --- |
| `dukcapil` | `ktp`, `kk`, `akta` |
| `sekolah` | `ijazah` |
| `bpjs` | `bpjs` |
| `pn` | `penetapan-nama` |
| `mpp` | `ktp`, `kk`, `akta`, `bpjs` |

## 4. Endpoint

### 4.1 `GET /v1/meta`

Informasi umum untuk footer dan halaman Tentang.

```json
{
  "dataDicekPada": "2026-11-30",
  "indeksMinLaporan": 5,
  "indeksAmbangBebasPungli": 90,
  "simulasi": true
}
```

- `indeksMinLaporan`: jumlah laporan minimal agar indeks tampil. Frontend menampilkan angka ini di Tentang dan legenda Peta. Nilai produksi **5** ([08](08-keputusan.md) K-01); backend menyimpannya sebagai konfigurasi, bukan konstanta di kode.
- `indeksAmbangBebasPungli`: persen minimal untuk status `sesuai`.
- `simulasi`: `true` selama data kantor atau laporan masih berisi data contoh.

### 4.2 `GET /v1/wilayah`

Daftar kota yang punya data kantor.

```json
{
  "data": [
    { "id": "jakarta-timur", "nama": "Jakarta Timur", "provinsi": "DKI Jakarta", "pusat": { "lat": -6.2215, "lng": 106.9105 } },
    { "id": "jakarta-selatan", "nama": "Jakarta Selatan", "provinsi": "DKI Jakarta", "pusat": { "lat": -6.261, "lng": 106.815 } }
  ]
}
```

Frontend memilih kota terdekat dari lokasi pengguna dengan menghitung jarak ke `pusat` di browser.

### 4.3 `GET /v1/kantor`

Daftar kantor beserta indeksnya.

Query opsional: `kota` (ID wilayah), `jenis` (JenisKantor, boleh diulang: `?jenis=dukcapil&jenis=mpp`).

```json
{
  "data": [
    {
      "id": "jakarta-timur-dukcapil",
      "kota": "jakarta-timur",
      "jenis": "dukcapil",
      "nama": "Sudin Dukcapil Jakarta Timur",
      "alamat": "Kantor Walikota Jakarta Timur, Jl. Dr. Sumarno No. 1, Penggilingan, Cakung",
      "lokasi": { "lat": -6.2129, "lng": 106.944 },
      "jamLayanan": [ { "hari": [1, 2, 3, 4, 5], "buka": "08:00", "tutup": "15:00" } ],
      "zonaWaktu": "Asia/Jakarta",
      "layananDaring": "Sebagian layanan daring",
      "tarif": { "gratis": true, "label": "Rp 0", "catatan": "Layanan dokumen kependudukan tidak dipungut biaya (UU 24/2013 Pasal 79A)." },
      "sla": { "min": 1, "max": 3, "satuan": "hari-kerja" },
      "loket": [],
      "sumber": "https://dukcapil.jakarta.go.id",
      "dicekPada": "2026-11-30",
      "terverifikasi": false,
      "indeks": {
        "n": 24,
        "rataHari": 4.0,
        "persenTidakDiminta": 92,
        "status": "perhatian",
        "simulasi": true
      }
    }
  ]
}
```

Aturan kolom:

- `jamLayanan.hari`: 1 = Senin … 7 = Minggu (ISO). Frontend menghitung "Buka sekarang" sendiri dengan `zonaWaktu`.
- `sla`: `null` bila waktu proses tidak bisa diperkirakan (Pengadilan Negeri). Frontend menampilkan "Bervariasi".
- `tarif.gratis: false` untuk PN, dengan `label: "Biaya panjar perkara"`.
- `loket`: hanya untuk `mpp`, berisi jenis kantor yang punya loket di sana, misalnya `["dukcapil", "bpjs"]`. Dipakai Rute Hemat.
- `indeks`: selalu ada. Bila `n < indeksMinLaporan`, `rataHari` dan `persenTidakDiminta` bernilai `null` dan `status` = `kurang-data`.

Rumus indeks (dihitung backend dari laporan berstatus `tayang`):

| Kolom | Rumus |
| --- | --- |
| `n` | jumlah laporan |
| `rataHari` | rata-rata `lamaHari` dari laporan yang mengisinya, dibulatkan 1 desimal; `null` bila tidak ada |
| `persenTidakDiminta` | `100 × jumlah(kategori ≠ pungli) / n`, dibulatkan ke bilangan bulat terdekat |
| `status` | `kurang-data` bila `n < indeksMinLaporan`; `sesuai` bila `persenTidakDiminta ≥ indeksAmbangBebasPungli` **dan** (`sla` null **atau** `rataHari` null **atau** `rataHari ≤ sla.max`); selain itu `perhatian` |
| `simulasi` | `true` bila ada laporan data contoh di agregat ini |

Contoh pemeriksaan: 24 laporan, total 96 hari, 2 pungli → `rataHari` 4.0, `persenTidakDiminta` 92, `sla.max` 3 → `perhatian` (lebih lama dari janji). Angka ini sama dengan prototipe dan Figma.

### 4.4 `GET /v1/kantor/{id}`

Satu kantor dengan bentuk yang sama seperti item di §4.3. `404 TIDAK_DITEMUKAN` bila ID tidak ada.

### 4.5 `GET /v1/berkas`

Checklist berkas.

Query wajib: `jenis` (JenisKantor). Query opsional: `jalur` (Jalur), `kota`.

```json
{
  "data": {
    "jenis": "dukcapil",
    "jalur": "pembetulan",
    "butir": [
      { "id": "dukcapil-ktp-asli", "label": "KTP-el asli", "keterangan": null, "wajib": true },
      { "id": "dukcapil-akta", "label": "Akta Kelahiran asli + fotokopi", "keterangan": "Sebagai bukti nama yang benar. Bawa aslinya untuk dicocokkan.", "wajib": true },
      { "id": "dukcapil-sptjm", "label": "SPTJM kebenaran data", "keterangan": "Surat pernyataan tanggung jawab mutlak, draf tersedia.", "wajib": false }
    ],
    "sumber": "https://dukcapil.jakarta.go.id",
    "dicekPada": "2026-11-30",
    "terverifikasi": false
  }
}
```

`butir[].id` harus stabil karena frontend menyimpan centangan berdasarkan ID ini.

### 4.6 `POST /v1/laporan`

Mengirim laporan anonim. Satu-satunya endpoint tulis.

Permintaan:

```json
{
  "kantorId": "jakarta-timur-dukcapil",
  "kategori": "pungli",
  "layanan": "ktp",
  "bulan": "2026-11",
  "lamaHari": null,
  "kisaranRp": "50-150rb",
  "turnstileToken": "<token dari widget>"
}
```

Validasi (semua wajib ditolak dengan `400 VALIDASI` bila gagal):

| Kolom | Aturan |
| --- | --- |
| `kantorId` | Ada di tabel kantor |
| `kategori` | `KategoriLaporan` |
| `layanan` | `Layanan` dan sah untuk jenis kantor itu (§3) |
| `bulan` | `YYYY-MM`, tidak di masa depan (zona Asia/Jakarta), tidak lebih tua dari 12 bulan |
| `lamaHari` | Bilangan bulat 0–365. **Wajib** untuk `lambat` dan `baik`; boleh `null` untuk `pungli` |
| `kisaranRp` | **Wajib** untuk `pungli`; **harus `null`** untuk `lambat` dan `baik` |
| `turnstileToken` | Lolos verifikasi Turnstile di server (kecuali mode pengembangan dengan kunci uji) |
| Kolom lain | Ditolak |

Respons `201`:

```json
{
  "data": {
    "diterima": true,
    "kantorId": "jakarta-timur-dukcapil",
    "indeksSebelum": { "n": 24, "rataHari": 4.0, "persenTidakDiminta": 92, "status": "perhatian", "simulasi": true },
    "indeks": { "n": 25, "rataHari": 4.0, "persenTidakDiminta": 88, "status": "perhatian", "simulasi": true }
  }
}
```

Respons tidak memuat ID laporan agar laporan tidak bisa dilacak balik oleh siapa pun yang memegang tangkapan layar.

Pembatasan:

- Satu laporan per kantor per hari (zona Asia/Jakarta) per hash IP → `429 BATAS_HARIAN`.
- Maksimal 10 laporan per jam per hash IP untuk semua kantor → `429 TERLALU_SERING`.
- Header `Retry-After` (detik) pada kedua 429.

## 5. Format galat

Semua galat memakai bentuk yang sama:

```json
{ "galat": { "kode": "VALIDASI", "pesan": "Kolom kisaranRp wajib untuk kategori pungli.", "kolom": "kisaranRp" } }
```

| HTTP | `kode` | Kapan | Teks yang ditampilkan frontend |
| --- | --- | --- | --- |
| 400 | `VALIDASI` | Kolom salah atau tidak dikenal | "Ada isian yang belum sesuai." + sorot kolom bila `kolom` ada |
| 400 | `TURNSTILE_GAGAL` | Token Turnstile tidak valid | "Verifikasi gagal. Muat ulang dan coba lagi." |
| 404 | `TIDAK_DITEMUKAN` | ID tidak ada | "Kantor tidak ditemukan." |
| 429 | `BATAS_HARIAN` | Sudah melapor kantor ini hari ini | Pesan batas harian (F6.5) |
| 429 | `TERLALU_SERING` | Terlalu banyak laporan | "Terlalu banyak laporan dari jaringan ini. Coba lagi nanti." |
| 500 | `GALAT_SERVER` | Lainnya | "Server sedang bermasalah. Draf SP4N-LAPOR! tetap bisa kamu salin." |

`pesan` untuk log dan pengembang; frontend memakai `kode` untuk memilih teks UI.

## 6. Model data yang disarankan untuk backend

Ini saran, bukan kewajiban. Backend bebas memilih teknologi selama kontrak dipenuhi. Saran ini menyesuaikan tabel di [docs/04](../docs/04-arsitektur-teknis.md) dengan kontrak di atas.

```sql
create table kantor (
  id              text primary key,
  kota            text not null,
  jenis           text not null check (jenis in ('dukcapil','sekolah','pn','bpjs','mpp')),
  nama            text not null,
  alamat          text not null,
  lat             double precision not null,
  lng             double precision not null,
  jam_layanan     jsonb not null,
  layanan_daring  text,
  tarif_gratis    boolean not null,
  tarif_label     text not null,
  tarif_catatan   text,
  sla_min         smallint,
  sla_max         smallint,
  loket           text[] not null default '{}',
  sumber          text not null,
  dicek_pada      date not null,
  terverifikasi   boolean not null default false
);

create table laporan (
  id           uuid primary key default gen_random_uuid(),
  kantor_id    text not null references kantor(id),
  kategori     text not null check (kategori in ('pungli','lambat','baik')),
  layanan      text not null,
  bulan        date not null,              -- tanggal 1 pada bulan kunjungan
  lama_hari    smallint check (lama_hari between 0 and 365),
  kisaran_rp   text check (kisaran_rp in ('lt50rb','50-150rb','150-500rb','gt500rb')),
  simulasi     boolean not null default false,
  status       text not null default 'tayang' check (status in ('tayang','ditandai')),
  dibuat_pada  timestamptz not null default now(),
  check (kategori = 'pungli' or (kisaran_rp is null and lama_hari is not null))
);
-- Kewajiban kisaran_rp untuk pungli ditegakkan di API (§4.6), bukan di tabel,
-- karena laporan simulasi lama di prototype/js/data.js punya baris pungli tanpa kisaran.
-- Tanpa kolom nama, email, IP, perangkat, atau teks bebas.
```

Perbedaan dari docs/04: `kantor` (teks bebas) menjadi `kantor_id` ber-FK; `kota` pindah ke tabel kantor; `lama_hari` boleh null untuk pungli karena form pungli di desain teman tidak menanyakan lama proses; kode kisaran tanpa simbol `<` `>`; tambah `simulasi`.

Data awal kantor, berkas, dan laporan simulasi diambil dari `prototype/js/data.js` (`CITIES`, `CHECKLIST`, `REPORTS`).

## 7. Mock dan uji kontrak

- Frontend membangun mock MSW dari `openapi.yaml` dengan data seed yang sama seperti saran §6. Selama backend belum siap, frontend berjalan dengan `NEXT_PUBLIC_API_MOCK=1`.
- Backend menyediakan URL staging paling lambat akhir minggu 3 ([07](07-roadmap-dan-dod.md)).
- Uji kontrak: skema Zod frontend memvalidasi respons staging di uji e2e malam. Kegagalan validasi dianggap bug kontrak dan dibahas berdua.

## 8. Riwayat perubahan kontrak

| Tanggal | Versi | Perubahan | Disetujui |
| --- | --- | --- | --- |
| 2026-12-02 | 1.0-draf | Versi pertama | Menunggu frontend + backend |
| 2026-12-02 | 1.0.0 | Kontrak dibekukan: konfirmasi K-02 (`lamaHari` opsional untuk `pungli`, wajib untuk `lambat` & `baik`) | Frontend + backend |
| 2026-12-07 | 1.1.0 | Tambah kolom opsional `transit` (`TitikTransit[]`, `ModaTransit`) pada `Kantor` (non-breaking di `/v1`) | Frontend + backend |
| 2026-12-15 | 1.2.0 | Tambah kolom opsional `kodeAdm4` & `statusBuka` pada `Kantor` serta endpoint baru `/v1/cuaca` (BMKG), `/v1/libur`, `/v1/statistik`, `/v1/ekspor` (JSON/CSV), `/v1/hak-warga`, dan `/v1/wilayah/kecamatan` (non-breaking di `/v1`) | Backend (handoff ke frontend) |
| 2026-12-15 | 1.3.0 | `POST /v1/laporan`: `TURNSTILE_GAGAL` dibalas `403` (sebelumnya `400`); `400` tinggal untuk `VALIDASI`. Frontend membaca `galat.kode`, jadi tidak terdampak. Widget Turnstile asli dipasang di frontend (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`); backend produksi menolak start bila secret masih kunci uji Cloudflare | Pemilik proyek (T3); teman backend perlu tahu |
