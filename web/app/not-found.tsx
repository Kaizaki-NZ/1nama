import type { Metadata } from "next";
import { BarisHuruf } from "@/components/nama/BarisHuruf";
import { ButtonLink } from "@/components/ui/Button";
import { Footer } from "@/components/ui/Footer";
import { TabBar } from "@/components/ui/TabBar";
import { TopBar } from "@/components/ui/TopBar";
import { align } from "@/lib/rules";

export const metadata: Metadata = { title: "Halaman tidak ditemukan", robots: { index: false } };

// "HALAMAM" dibanding "HALAMAN": satu huruf beda, cara Satu Nama menunjukkan salah ketik.
const SEL = align("HALAMAM", "HALAMAN");

/** 404 berbahasa Indonesia dengan header, Tab Bar, dan footer situs (T10). */
export default function TidakDitemukan() {
  return (
    <>
      <TopBar />
      <main id="isi" tabIndex={-1} className="page-gutter page-max py-16 outline-none md:py-24">
        <div className="max-w-[640px]">
          <p className="font-mono text-[14px] text-muted">404</p>
          <h1 className="mt-3 text-[clamp(30px,4.5vw,44px)] leading-[1.15] font-semibold tracking-[-0.02em]">Halaman tidak ditemukan</h1>
          <p className="mt-4 text-[17px] leading-[1.6] text-muted">
            Alamat ini tidak ada di Satu Nama. Mungkin tautannya salah ketik, seperti satu huruf yang beda di nama dokumen.
          </p>
          <div className="mt-8 inline-block rounded-[12px] bg-panel-2 p-4">
            <BarisHuruf cells={SEL} size="md" />
            <p className="mt-2 text-[13px] text-muted">Huruf terakhir seharusnya N</p>
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/cek">Cek nama</ButtonLink>
            <ButtonLink href="/" variant="secondary">
              Ke Beranda
            </ButtonLink>
          </div>
        </div>
      </main>
      <Footer />
      <TabBar />
    </>
  );
}
