import type { Metadata } from "next";
import { Suspense } from "react";
import { PageTransition } from "@/components/motion/PageTransition";
import { ContohLoader } from "@/features/cek/ContohLoader";
import { Rute } from "@/features/cek/Rute";

export const metadata: Metadata = { title: "Rute & Peta", alternates: { canonical: "/cek/rute" } };

export default function RutePage() {
  return (
    <PageTransition>
      {/* Ubin peta adalah elemen LCP; React 19 memindahkan <link> ini ke <head>. */}
      <link rel="preconnect" href="https://tile.openstreetmap.org" />
      <main id="isi" tabIndex={-1} className="outline-none">
        <Suspense>
          <ContohLoader />
        </Suspense>
        <Rute />
      </main>
    </PageTransition>
  );
}
