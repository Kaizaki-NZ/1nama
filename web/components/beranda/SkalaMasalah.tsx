import { SourceNote } from "@/components/ui/SourceNote";
import { FAKTA_SKALA, JUDUL_SKALA, faktaLengkap } from "@/lib/data/skala-masalah";

/*
 * Skala masalah (T9), antara cerita pembuka dan "Coba sendiri": 2–3 angka bersumber agar juri melihat seberapa luas
 * masalahnya. Angka diisi pemilik proyek di lib/data/skala-masalah.ts; tidak ada angka karangan.
 * Bila belum lengkap: tidak tampil di produksi, tampil sebagai placeholder di pengembangan.
 */
export function SkalaMasalah() {
  const siap = FAKTA_SKALA.filter(faktaLengkap);
  const lengkap = siap.length >= 2 && siap.length === FAKTA_SKALA.length;

  if (!lengkap) {
    if (process.env.NODE_ENV === "production") return null;
    return (
      <section aria-label="Placeholder skala masalah" className="page-gutter page-max py-10">
        <p className="rounded-card border-2 border-dashed border-steel p-6 text-[15px] text-muted">
          TODO: isi angka + sumber di <code>lib/data/skala-masalah.ts</code> ({siap.length} dari {FAKTA_SKALA.length} butir lengkap). Blok ini
          tidak tampil di build produksi sampai semua butir punya angka, sumber, dan tanggal cek.
        </p>
      </section>
    );
  }

  return (
    <section id="skala" aria-labelledby="h-skala" className="relative scroll-mt-16 py-16 md:scroll-mt-[72px] md:py-24">
      <div className="page-gutter page-max">
        <h2 id="h-skala" className="text-section max-w-[720px]">
          {JUDUL_SKALA}
        </h2>
        <ul className={`mt-10 grid gap-4 md:gap-6 ${siap.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          {siap.map((f) => (
            <li key={f.keterangan} className="flex flex-col rounded-card border border-line bg-panel p-6">
              <p className="text-[clamp(36px,5vw,56px)] leading-none font-semibold tracking-[-0.02em]">{f.angka}</p>
              <p className="mt-3 flex-1 text-[16px] leading-[1.55]">{f.keterangan}</p>
              <SourceNote sumber={f.sumber} dicekPada={f.dicekPada} className="mt-4" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
