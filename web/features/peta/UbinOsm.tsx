"use client";

import { useRef, useState } from "react";
import { TileLayer } from "react-leaflet";
import { DAFTAR_GAYA_PETA, type GayaPeta } from "./PemilihLayerPeta";

const BATAS_GAGAL = 4;

/**
 * Ubin peta untuk /cek/rute dan /peta dengan dukungan 4 gaya layer (Standar OSM, Bersih CARTO, Gelap CARTO, Satelit Esri).
 * Bila ubin gagal dimuat (luring / diblokir) tampilkan pesan pengganti yang ramah.
 */
export function UbinOsm({ pesan, gaya = "osm" }: { pesan: string; gaya?: GayaPeta }) {
  const aktif = DAFTAR_GAYA_PETA.find((g) => g.id === gaya) ?? DAFTAR_GAYA_PETA[0]!;
  return <LapisanUbin key={aktif.id} aktif={aktif} pesan={pesan} />;
}

function LapisanUbin({
  aktif,
  pesan,
}: {
  aktif: (typeof DAFTAR_GAYA_PETA)[number];
  pesan: string;
}) {
  const hitung = useRef({ gagal: 0, muat: 0 });
  const [gagal, setGagal] = useState(false);

  return (
    <>
      <TileLayer
        url={aktif.url}
        attribution={aktif.attribution}
        maxZoom={aktif.maxZoom}
        referrerPolicy="strict-origin-when-cross-origin"
        eventHandlers={{
          tileload: () => {
            hitung.current.muat += 1;
            if (gagal) setGagal(false);
          },
          tileerror: () => {
            hitung.current.gagal += 1;
            if (!gagal && hitung.current.muat === 0 && hitung.current.gagal >= BATAS_GAGAL) setGagal(true);
          },
        }}
      />
      {gagal && (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-[1000] flex justify-center">
          <p role="status" className="max-w-[420px] rounded-[12px] border border-line bg-panel px-4 py-3 text-[14px] leading-[1.5] text-text shadow-card">
            <span className="font-medium">Peta tidak bisa dimuat.</span> {pesan}
          </p>
        </div>
      )}
    </>
  );
}
