import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageTransition } from "@/components/motion/PageTransition";
import { DetailKantor } from "@/features/peta/DetailKantor";
import { kantorById, semuaKantor } from "@/lib/data/kantor";

// Semua 21 halaman kantor di-prerender (generateStaticParams), jadi navigasi tetap cepat. Rute ini sengaja
// menunggu params di luar Suspense supaya ID yang tidak dikenal mendapat status 404, bukan halaman 200
// yang berisi "tidak ditemukan" (dynamicParams tidak tersedia dengan Cache Components).
export const instant = false;

export function generateStaticParams() {
  return semuaKantor().flatMap(({ kantor }) => kantor.map((k) => ({ id: k.id })));
}

export async function generateMetadata({ params }: PageProps<"/peta/[id]">): Promise<Metadata> {
  const { id } = await params;
  const k = kantorById(id);
  return k ? { title: k.nama, alternates: { canonical: `/peta/${k.id}` } } : {};
}

export default async function KantorPage({ params }: PageProps<"/peta/[id]">) {
  const { id } = await params;
  const k = kantorById(id);
  if (!k) notFound();
  return (
    <PageTransition>
      <main id="isi" tabIndex={-1} className="page-gutter page-max py-10 outline-none md:py-14">
        <DetailKantor id={k.id} />
      </main>
    </PageTransition>
  );
}
