import type { Metadata } from "next";
import { PageTransition } from "@/components/motion/PageTransition";
import { LaporHalaman } from "@/features/lapor/LaporHalaman";

export const metadata: Metadata = { title: "Lapor pengalaman", alternates: { canonical: "/lapor" } };

export default function LaporPage() {
  return (
    <PageTransition>
      <main id="isi" tabIndex={-1} className="outline-none">
        <h1 className="sr-only">Lapor pengalaman di kantor layanan, tanpa nama</h1>
        <LaporHalaman />
      </main>
    </PageTransition>
  );
}
