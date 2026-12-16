import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PageTransition } from "@/components/motion/PageTransition";
import { PageHeading } from "@/components/ui/PageHeading";

export const metadata: Metadata = { title: "Tentang & Sumber", alternates: { canonical: "/tentang" } };

/** Ambang indeks; sama dengan bawaan hitungIndeks() dan INDEKS_MIN_LAPORAN / INDEKS_AMBANG_BEBAS_PUNGLI di backend (plan/09). */
const MIN_LAPORAN = 5;
const AMBANG = 90;

const BAGIAN: { id: string; judul: string; isi: ReactNode }[] = [
  {
    id: "skor",
    judul: "Cara skor keselarasan dihitung",
    isi: "Jumlah dokumen yang namanya sama persis dengan acuan (Akta dan KK), dibagi jumlah dokumen yang diisi. Perbedaan spasi, huruf, singkatan, dan gelar dihitung sebagai beda karena sistem pendaftaran mencocokkan teks persis.",
  },
  {
    id: "metodologi",
    judul: "Cara indeks warga dihitung",
    isi: `Rata-rata lama proses versi warga dibandingkan waktu proses resmi, dan persentase laporan yang tidak diminta bayar di luar tarif. Indeks baru tampil setelah minimal ${MIN_LAPORAN} laporan. Hijau berarti sesuai janji: rata-rata lama proses tidak melebihi waktu resmi dan ${AMBANG}% atau lebih laporan bebas pungli. Pengadilan Negeri hanya dinilai dari pungli karena lama prosesnya bergantung jadwal sidang.`,
  },
  {
    id: "simulasi",
    judul: "Data simulasi",
    isi: "Untuk demo, indeks diisi data contoh berlabel “Data simulasi”. Laporan yang dikirim langsung mengubah indeks secara nyata. Data contoh tidak menuduh kantor mana pun.",
  },
  {
    id: "dukcapil",
    judul: "Jalur Dukcapil",
    isi: "Kesalahan tulis seperti beda spasi, ejaan lama, singkatan, atau salah huruf cukup dibetulkan di Sudin Dukcapil tanpa sidang. Urutannya Akta, lalu KK, lalu KTP-el, karena KTP-el dicetak dari data KK. Layanan dokumen kependudukan tidak dipungut biaya (UU 24/2013 Pasal 79A).",
  },
  {
    id: "sekolah",
    judul: "Jalur sekolah",
    isi: "Ijazah yang sudah terbit tidak dicoret atau diganti. Sekolah asal atau Sudin Pendidikan menerbitkan surat keterangan kesalahan penulisan.",
  },
  {
    id: "pengadilan",
    judul: "Jalur Pengadilan Negeri",
    isi: "Menambah atau mengganti kata pada nama adalah perubahan nama dan perlu penetapan Pengadilan Negeri. Setelah penetapan, perubahan dilaporkan ke Dukcapil paling lambat 30 hari (UU 23/2006 Pasal 52).",
  },
  {
    id: "aturan",
    judul: "Aturan penulisan nama",
    isi: "Permendagri 73/2022: paling sedikit dua kata, paling banyak 60 huruf termasuk spasi, tidak disingkat, tanpa angka dan tanda baca (apostrof dan tanda hubung termasuk tanda baca), dan gelar pendidikan atau keagamaan tidak dicantumkan di akta. Berlaku untuk pencatatan baru; dokumen lama tetap sah.",
  },
  {
    id: "privasi",
    judul: "Privasi",
    isi: "Nama dan foto dokumen (fitur pindai OCR) diproses di perangkatmu dan tidak dikirim ke server. Yang tersimpan di server hanya laporan anonim berupa pilihan (kantor, kategori, angka, bulan). NIK, nomor KK, dan alamat tidak pernah diminta.",
  },
  {
    id: "hukum",
    judul: "Bukan nasihat hukum",
    isi: "Satu Nama memberi panduan informasi publik. Untuk jalur pengadilan, konsultasikan ke Posbakum PN atau LBH. Persyaratan bisa berbeda per kantor; selalu konfirmasi.",
  },
];

const RUJUKAN = [
  {
    penerbit: "Dukcapil Kemendagri",
    judul: "Pembetulan Nama Karena Kesalahan Redaksional Tak Perlu Sidang Pengadilan",
    url: "https://dukcapil.kemendagri.go.id/blog/read/pembetulan-nama-karena-kesalahan-redaksional-tak-perlu-sidang-pengadilan-begini-cara-mudah-mengurusnya",
  },
  {
    penerbit: "Dukcapil Kemendagri",
    judul: "Ubah Nama di Dokumen Kependudukan: Proses Hukum & Syarat",
    url: "https://dukcapil.kemendagri.go.id/blog/read/ubah-nama-di-dokumen-kependudukan-proses-hukum-syarat-lengkap-dan-peran-dukcapil",
  },
  {
    penerbit: "Database Peraturan BPK",
    judul: "Permendagri Nomor 73 Tahun 2022 tentang Pencatatan Nama pada Dokumen Kependudukan",
    url: "https://peraturan.bpk.go.id/Details/210274/permendagri-no-73-tahun-2022",
  },
  {
    penerbit: "Dit. SD Kemendikdasmen",
    judul: "Pedoman Pengelolaan Ijazah Jenjang Pendidikan Dasar dan Menengah",
    url: "https://ditsd.kemendikdasmen.go.id/upload/pages/pedoman-pengelolaan-ijazah_1765874243.pdf",
  },
  {
    penerbit: "Klinik Hukumonline",
    judul: "Cara Memperbaiki Penulisan Ijazah yang Salah",
    url: "https://www.hukumonline.com/klinik/a/cara-memperbaiki-penulisan-ijazah-lt5e2fbfb8f101c/",
  },
  {
    penerbit: "KPK",
    judul: "Informasi SP4N-LAPOR! Pengaduan Layanan Publik Nasional",
    url: "https://www.kpk.go.id/id/layanan/pengaduan-layanan-publik-nasional",
  },
];

const domain = (url: string) => new URL(url).hostname.replace(/^www\./, "");

export default function TentangPage() {
  return (
    <PageTransition>
      <main id="isi" tabIndex={-1} className="page-gutter page-max py-10 outline-none md:py-14">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-8 xl:gap-16">
          <div className="min-w-0">
            <PageHeading sub="Bagaimana Satu Nama bekerja, dari mana datanya, dan batasannya.">Tentang &amp; Sumber</PageHeading>

            <div className="mt-6">
              {BAGIAN.map((b) => (
                <section key={b.id} id={b.id} aria-labelledby={`h-${b.id}`} className="scroll-mt-28 border-b border-line py-5">
                  <h2 id={`h-${b.id}`} className="text-[18px] font-semibold">
                    {b.judul}
                  </h2>
                  <p className="mt-2 max-w-[68ch] text-[15px] leading-[1.6] text-muted">{b.isi}</p>
                </section>
              ))}

              <section id="kredit" aria-labelledby="h-kredit" className="scroll-mt-28 py-5">
                <h2 id="h-kredit" className="text-[18px] font-semibold">
                  Kredit
                </h2>
                <ul className="mt-2 max-w-[68ch] space-y-1.5 text-[15px] leading-[1.6] text-muted">
                  <li>Foto: Wikimedia Commons oleh Qibbor, Irvan Cahyo N, dan Om khonjin (CC BY-SA 4.0).</li>
                  <li>Figur warga: Open Peeps oleh Pablo Stanley (CC0).</li>
                  <li>Peta: © kontributor OpenStreetMap (ODbL), ditampilkan dengan Leaflet.</li>
                  <li>Huruf: Onest dan JetBrains Mono (SIL Open Font License).</li>
                </ul>
                <p className="mt-4 text-[14px] text-muted">Prototipe Techcomfest 2027 untuk SDG 16. Bukan situs resmi pemerintah.</p>
              </section>
            </div>
          </div>

          <aside aria-labelledby="h-rujukan" className="lg:pt-2">
            <h2 id="h-rujukan" className="text-[14px] text-muted">
              Regulasi &amp; sumber resmi
            </h2>
            <ol className="mt-3">
              {RUJUKAN.map((r, i) => (
                <li key={r.url} className="border-b border-line">
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex gap-3 rounded-[8px] py-4 transition-colors hover:bg-panel-2/60 focus-visible:bg-panel-2/60"
                  >
                    <span
                      aria-hidden="true"
                      className="grid size-6 shrink-0 place-items-center rounded-[6px] bg-brand-soft text-[13px] font-medium"
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] text-muted">{r.penerbit}</span>
                      <span className="mt-1 block text-[15px] leading-[1.45] font-medium group-hover:underline group-hover:underline-offset-4">
                        {r.judul}
                      </span>
                      <span className="mt-1 block text-[13px] text-muted">
                        {domain(r.url)}
                        <span className="sr-only"> (membuka tab baru)</span>
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ol>
            <p className="mt-6 flex gap-3 rounded-[12px] bg-brand-soft p-4 text-[14px] leading-[1.55]">
              <svg viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0" aria-hidden="true">
                <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" />
                <path d="M10 9v5M10 6.2v.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              Semua data kurasi menampilkan sumber dan tanggal cek. Jika menemukan info yang berubah, beri tahu tim.
            </p>
          </aside>
        </div>
      </main>
    </PageTransition>
  );
}
