"use client";

import { useEffect, useRef, useState } from "react";
import { TileLayer, useMap } from "react-leaflet";
import {
  DAFTAR_GAYA_PETA,
  OPSI_SATELIT_DEFAULT,
  URL_SATELIT_JALAN,
  URL_SATELIT_WILAYAH,
  type DefinisiGayaPeta,
  type GayaPeta,
  type OpsiSatelit,
} from "./PemilihLayerPeta";

const BATAS_GAGAL = 4;

/**
 * Ubin peta untuk /cek/rute dan /peta dengan dukungan 4 layer (Standar OSM, Bersih Esri Street,
 * Gelap Esri Dark Gray + label, dan Satelit Esri dengan overlay label wilayah / jalan pudar opsional).
 */
export function UbinOsm({
  pesan,
  gaya = "osm",
  opsiSatelit = OPSI_SATELIT_DEFAULT,
}: {
  pesan: string;
  gaya?: GayaPeta;
  opsiSatelit?: OpsiSatelit;
}) {
  const map = useMap();
  const aktif = DAFTAR_GAYA_PETA.find((g) => g.id === gaya) ?? DAFTAR_GAYA_PETA[0]!;

  // MapContainer mengabaikan perubahan className setelah mount; sinkronkan kelas filter ubin langsung di kontainer Leaflet.
  useEffect(() => {
    const el = map.getContainer();
    el.classList.toggle("peta-ubin-asli", gaya !== "osm");
    return () => {
      el.classList.remove("peta-ubin-asli");
    };
  }, [map, gaya]);

  return <LapisanUbin key={aktif.id} aktif={aktif} pesan={pesan} opsiSatelit={opsiSatelit} />;
}

function LapisanUbin({
  aktif,
  pesan,
  opsiSatelit,
}: {
  aktif: DefinisiGayaPeta;
  pesan: string;
  opsiSatelit: OpsiSatelit;
}) {
  const hitung = useRef({ gagal: 0, muat: 0 });
  const [gagal, setGagal] = useState(false);

  return (
    <>
      <TileLayer
        url={aktif.url}
        attribution={aktif.attribution}
        maxNativeZoom={aktif.maxZoom}
        maxZoom={19}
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
      {aktif.overlayUrls?.map((overlayUrl) => (
        <TileLayer
          key={overlayUrl}
          url={overlayUrl}
          maxNativeZoom={aktif.maxZoom}
          maxZoom={19}
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ))}
      {aktif.id === "satelit" && opsiSatelit.garisJalan && (
        <TileLayer
          key="satelit-jalan-pudar"
          url={URL_SATELIT_JALAN}
          opacity={0.32}
          maxNativeZoom={aktif.maxZoom}
          maxZoom={19}
          referrerPolicy="strict-origin-when-cross-origin"
        />
      )}
      {aktif.id === "satelit" && opsiSatelit.labelWilayah && (
        <TileLayer
          key="satelit-label-wilayah"
          url={URL_SATELIT_WILAYAH}
          opacity={0.92}
          maxNativeZoom={aktif.maxZoom}
          maxZoom={19}
          referrerPolicy="strict-origin-when-cross-origin"
        />
      )}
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
