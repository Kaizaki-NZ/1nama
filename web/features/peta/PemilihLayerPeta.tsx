"use client";

import { useState } from "react";

export type GayaPeta = "osm" | "bersih" | "gelap" | "satelit";

export interface OpsiSatelit {
  /** Tampilkan nama wilayah & tempat (tanpa garis jalan tebal) di atas citra satelit. */
  labelWilayah: boolean;
  /** Tampilkan garis jalan secara pudar (transparan) di atas citra satelit. */
  garisJalan: boolean;
}

export const OPSI_SATELIT_DEFAULT: OpsiSatelit = {
  labelWilayah: true,
  garisJalan: false,
};

export const URL_SATELIT_WILAYAH =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}";
export const URL_SATELIT_JALAN =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}";

export interface DefinisiGayaPeta {
  id: GayaPeta;
  label: string;
  url: string;
  /** Lapisan overlay transparan (mis. label di atas kanvas gelap). */
  overlayUrls?: readonly string[];
  attribution: string;
  maxZoom: number;
}

/**
 * Seluruh sumber ubin gratis tanpa API key dan tanpa watermark Referer:
 * - Standar: OpenStreetMap
 * - Bersih: Esri World Street Map
 * - Gelap: Esri Dark Gray Canvas + Reference Labels
 * - Satelit: Esri World Imagery (+ label wilayah opsional & garis jalan pudar opsional agar rute tetap kontras)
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
    attribution: "Citra &copy; Esri, Maxar, Earthstar Geographics",
    maxZoom: 18,
  },
];

/**
 * Kontrol mengambang untuk mengganti layer peta (Standar, Bersih, Gelap, Satelit).
 * Pada mode Satelit, menyediakan sakelar opsional Label wilayah & Garis jalan pudar agar garis rute tidak terganggu.
 */
export function PemilihLayerPeta({
  gaya,
  onUbah,
  opsiSatelit = OPSI_SATELIT_DEFAULT,
  onUbahSatelit,
  arahMenu = "atas",
  rataMenu = "kiri",
  className = "",
}: {
  gaya: GayaPeta;
  onUbah: (g: GayaPeta) => void;
  opsiSatelit?: OpsiSatelit;
  onUbahSatelit?: (o: OpsiSatelit) => void;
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
            className={`absolute w-max rounded-[14px] border border-line bg-panel/95 p-1.5 shadow-card backdrop-blur ${
              arahMenu === "atas" ? "bottom-full mb-2" : "top-full mt-2"
            } ${rataMenu === "kanan" ? "right-0" : "left-0"}`}
          >
            <div role="radiogroup" aria-label="Pilih layer tampilan peta" className="flex gap-1">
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
                      if (item.id !== "satelit") setBuka(false);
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
            {gaya === "satelit" && onUbahSatelit && (
              <div className="mt-1.5 flex items-center gap-1.5 border-t border-line pt-1.5">
                <button
                  type="button"
                  aria-pressed={opsiSatelit.labelWilayah}
                  onClick={() => onUbahSatelit({ ...opsiSatelit, labelWilayah: !opsiSatelit.labelWilayah })}
                  className={`h-8 rounded-full border px-2.5 text-[11.5px] font-medium transition-colors ${
                    opsiSatelit.labelWilayah
                      ? "border-brand-strong bg-brand-soft text-text"
                      : "border-line bg-panel-2 text-muted hover:border-steel hover:text-text"
                  }`}
                >
                  {opsiSatelit.labelWilayah ? "✓ Label wilayah" : "Label wilayah"}
                </button>
                <button
                  type="button"
                  aria-pressed={opsiSatelit.garisJalan}
                  onClick={() => onUbahSatelit({ ...opsiSatelit, garisJalan: !opsiSatelit.garisJalan })}
                  className={`h-8 rounded-full border px-2.5 text-[11.5px] font-medium transition-colors ${
                    opsiSatelit.garisJalan
                      ? "border-brand-strong bg-brand-soft text-text"
                      : "border-line bg-panel-2 text-muted hover:border-steel hover:text-text"
                  }`}
                >
                  {opsiSatelit.garisJalan ? "✓ Jalan pudar" : "Jalan pudar"}
                </button>
              </div>
            )}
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
