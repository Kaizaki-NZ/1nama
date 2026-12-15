import Image from "next/image";

/*
 * Placeholder peta sebelum Leaflet dan ubin OSM siap: raster ringan jalan utama Jakarta (scripts/pratinjau-peta.mjs).
 * Dilukis sejak HTML pertama dan lebih besar dari satu ubin 256 px, jadi elemen LCP halaman ini tidak lagi ubin OSM
 * yang baru dimuat setelah skrip peta (terukur 4,3 s di CPU 4×). Hiasan saja; datanya © kontributor OpenStreetMap.
 */
export function PetaPratinjau() {
  return (
    <div className="relative size-full overflow-hidden bg-panel-2" aria-hidden="true">
      <Image src="/img/peta/pratinjau-peta.webp" alt="" fill priority unoptimized sizes="100vw" className="object-cover" />
    </div>
  );
}
