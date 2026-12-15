import type { Metadata } from "next";
import { PageTransition } from "@/components/motion/PageTransition";
import { DashboardTransparansi } from "@/features/peta/DashboardTransparansi";

export const metadata: Metadata = { title: "Statistik Transparansi DKI", alternates: { canonical: "/transparansi" } };

export default function TransparansiPage() {
  return (
    <PageTransition>
      <main id="isi" tabIndex={-1} className="page-gutter page-max py-10 outline-none md:py-14">
        <DashboardTransparansi />
      </main>
    </PageTransition>
  );
}
