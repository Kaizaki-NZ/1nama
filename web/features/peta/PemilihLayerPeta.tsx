"use client";

import { useState } from "react";

export type GayaPeta = "osm" | "voyager" | "gelap" | "satelit";

export const DAFTAR_GAYA_PETA: readonly {
  id: GayaPeta;
  label: string;
  url: string;
  attribution: string;
  maxZoom: number;
}[] = [
  {
    id: "osm",
    label: "Standar",
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  },
  {
    id: "voyager",
    label: "Bersih",
    url: "https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 19,
  },
  {
    id: "gelap",
    label: "Gelap",
    url: "https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 19,
  },
  {
    id: "satelit",
    label: "Satelit",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Citra &copy; Esri, Maxar, Earthstar Geographics",
    maxZoom: 18,
  },
];

/**
 * Kontrol mengambang ringkas untuk mengganti layer tampilan peta (Standar, Bersih, Gelap, Satelit).
 * Bebas dari impor Leaflet sehingga aman dipakai di komponen non-dynamic (PanelRute & PetaTransparansi).
 */
export function PemilihLayerPeta({
  gaya,
  onUbah,
  className = "",
}: {
  gaya: GayaPeta;
  onUbah: (g: GayaPeta) => void;
  className?: string;
}) {
  const [buka, setBuka] = useState(false);
  const labelAktif = DAFTAR_GAYA_PETA.find((g) => g.id === gaya)?.label ?? "Standar";

  return (
    <div className={`relative z-[450] ${className}`}>
      {buka && (
        <div
          role="radiogroup"
          aria-label="Pilih layer tampilan peta"
          className="mb-1.5 flex flex-wrap gap-1 rounded-[14px] border border-line bg-panel/95 p-1.5 shadow-card backdrop-blur"
        >
          {DAFTAR_GAYA_PETA.map((item) => {
            const on = item.id === gaya;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  onUbah(item.id);
                  setBuka(false);
                }}
                className={`h-9 rounded-full px-3 text-[12px] font-medium transition-colors ${
                  on ? "bg-brand-strong text-bg" : "bg-panel-2 text-text hover:bg-brand-soft"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}
      <button
        type="button"
        onClick={() => setBuka((v) => !v)}
        aria-expanded={buka}
        aria-label={`Layer peta: ${labelAktif}`}
        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-panel/95 px-3 text-[12.5px] font-medium text-text shadow-card backdrop-blur transition-colors hover:border-steel"
      >
        <svg viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 3 2.5 7 10 11 17.5 7 10 3z" />
          <path d="M2.5 10.5 10 14.5 17.5 10.5" strokeLinecap="round" />
          <path d="M2.5 14 10 18 17.5 14" strokeLinecap="round" />
        </svg>
        <span>{labelAktif}</span>
      </button>
    </div>
  );
}
