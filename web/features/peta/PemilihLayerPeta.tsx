"use client";

import { useState } from "react";

export type GayaPeta = "osm" | "bersih" | "gelap" | "satelit";

export interface DefinisiGayaPeta {
  id: GayaPeta;
  label: string;
  url: string;
  /** Lapisan overlay transparan (mis. label jalan & wilayah di atas citra satelit atau kanvas gelap). */
  overlayUrls?: readonly string[];
  attribution: string;
  maxZoom: number;
}

/**
 * Seluruh sumber ubin gratis tanpa API key dan tanpa watermark Referer:
 * - Standar: OpenStreetMap
 * - Bersih: Esri World Street Map
 * - Gelap: Esri Dark Gray Canvas + Reference Labels
 * - Satelit: Esri World Imagery + Transportation & Places Labels (Hybrid)
 */
export const DAFTAR_GAYA_PETA: readonly DefinisiGayaPeta[] = [
  {
    id: "osm",
    label: "Standar",
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  },
  {
    id: "bersih",
    label: "Bersih",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    attribution: "Peta &copy; Esri, HERE, Garmin, OpenStreetMap",
    maxZoom: 18,
  },
  {
    id: "gelap",
    label: "Gelap",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    overlayUrls: [
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
    ],
    attribution: "Peta &copy; Esri, HERE, Garmin, OpenStreetMap",
    maxZoom: 16,
  },
  {
    id: "satelit",
    label: "Satelit",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    overlayUrls: [
      "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
      "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
    ],
    attribution: "Citra &copy; Esri, Maxar, Earthstar Geographics",
    maxZoom: 18,
  },
];

/**
 * Kontrol mengambang untuk mengganti layer peta (Standar, Bersih, Gelap, Satelit Hybrid).
 * Tidak memakai kelas `relative` yang menimpa `absolute` dari pemanggil; menu popup muncul mengambang
 * ke atas atau ke bawah tanpa menggeser tombol atau terpotong header.
 */
export function PemilihLayerPeta({
  gaya,
  onUbah,
  arahMenu = "atas",
  rataMenu = "kiri",
  className = "",
}: {
  gaya: GayaPeta;
  onUbah: (g: GayaPeta) => void;
  arahMenu?: "atas" | "bawah";
  rataMenu?: "kiri" | "kanan";
  className?: string;
}) {
  const [buka, setBuka] = useState(false);
  const labelAktif = DAFTAR_GAYA_PETA.find((g) => g.id === gaya)?.label ?? "Standar";

  return (
    <div className={`z-[550] ${className}`}>
      <div className="relative inline-block">
        {buka && (
          <div
            role="radiogroup"
            aria-label="Pilih layer tampilan peta"
            className={`absolute flex w-max gap-1 rounded-[14px] border border-line bg-panel/95 p-1.5 shadow-card backdrop-blur ${
              arahMenu === "atas" ? "bottom-full mb-2" : "top-full mt-2"
            } ${rataMenu === "kanan" ? "right-0" : "left-0"}`}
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
          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-panel/95 px-3.5 text-[12.5px] font-medium text-text shadow-card backdrop-blur transition-colors hover:border-steel"
        >
          <svg viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
            <path d="M10 3 2.5 7 10 11 17.5 7 10 3z" />
            <path d="M2.5 10.5 10 14.5 17.5 10.5" strokeLinecap="round" />
            <path d="M2.5 14 10 18 17.5 14" strokeLinecap="round" />
          </svg>
          <span>{labelAktif}</span>
        </button>
      </div>
    </div>
  );
}
