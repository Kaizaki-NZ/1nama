import type { Metadata } from "next";
import { Suspense } from "react";
import { PageTransition } from "@/components/motion/PageTransition";
import { PetaPratinjau } from "@/features/peta/PetaPratinjau";
import { PetaTransparansi } from "@/features/peta/PetaTransparansi";

export const metadata: Metadata = { title: "Peta Transparansi", alternates: { canonical: "/peta" } };

export default function PetaPage() {
  return (
    <PageTransition>
      {/* Sambungan ke server ubin dibuka lebih awal; React 19 memindahkan <link> ini ke <head>. */}
      <link rel="preconnect" href="https://tile.openstreetmap.org" />
      <main id="isi" tabIndex={-1} className="outline-none">
        {/* Fallback memuat pratinjau peta: HTML pertama sudah berisi elemen besar, jadi LCP bukan ubin OSM. */}
        <Suspense
          fallback={
            <div className="h-[calc(100dvh-65px-64px-env(safe-area-inset-bottom))] md:h-[calc(100dvh-73px)]" aria-busy="true">
              <PetaPratinjau />
            </div>
          }
        >
          <PetaTransparansi />
        </Suspense>
      </main>
    </PageTransition>
  );
}
