import { BerandaScroll } from "@/components/beranda/BerandaScroll";
import { CobaSendiri } from "@/components/beranda/CobaSendiri";
import { CtaPeriksa } from "@/components/beranda/CtaPeriksa";
import { EmpatLangkah } from "@/components/beranda/EmpatLangkah";
import { Cerita } from "@/components/beranda/Cerita";
import { IndeksBagian } from "@/components/beranda/IndeksBagian";
import { IstilahTanya } from "@/components/beranda/IstilahTanya";
import { PertanyaanWarga } from "@/components/beranda/PertanyaanWarga";
import { SiteHeader } from "@/components/beranda/SiteHeader";
import { SkalaMasalah } from "@/components/beranda/SkalaMasalah";
import { PageTransition } from "@/components/motion/PageTransition";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { Footer } from "@/components/ui/Footer";
import { TabBar } from "@/components/ui/TabBar";

/*
 * Susunan Beranda mengikuti plan/10-penyampaian-dan-gulir.md (uji coba lokal, menunggu K-17 sampai K-19):
 * cerita menempel (hero → peta → dokumen → rute → biaya) → coba sendiri → empat langkah → pertanyaan warga → istilah dan tanya jawab → ajakan.
 * Seksi lama LimaDokumen, FeeBand, TigaJalan, dan Marquee tidak dipakai di susunan ini tetapi filenya dipertahankan.
 */
export default function Beranda() {
  return (
    <>
      <SmoothScroll />
      <SiteHeader />
      <PageTransition>
        <BerandaScroll>
          <main id="isi" tabIndex={-1} className="outline-none">
            <Cerita />
            <SkalaMasalah />
            <CobaSendiri />
            <EmpatLangkah />
            <PertanyaanWarga />
            <IstilahTanya />
            <CtaPeriksa />
          </main>
          <Footer />
        </BerandaScroll>
      </PageTransition>
      <IndeksBagian />
      <TabBar />
    </>
  );
}
