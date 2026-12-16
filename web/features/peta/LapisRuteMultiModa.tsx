"use client";

import L from "leaflet";
import { Fragment, useMemo } from "react";
import { Marker, Polyline, Tooltip } from "react-leaflet";
import { formatJarak } from "@/lib/peta/rute";
import type { JenisModaSegmen, OpsiPerjalanan, TitikHubRute } from "@/lib/peta/rute-transit";

const KELAS_GARIS: Record<JenisModaSegmen, string> = {
  jalan: "garis-segmen-jalan",
  tj: "garis-segmen-tj",
  jak: "garis-segmen-jak",
  krl: "garis-segmen-krl",
  mrt: "garis-segmen-mrt",
  lrt: "garis-segmen-lrt",
};

const LABEL_PERAN: Record<TitikHubRute["peran"], string> = {
  naik: "Naik di",
  transit: "Transit di",
  turun: "Turun di",
};

/**
 * Lapisan Leaflet untuk menggambar rute multi-segmen (jalan kaki, TransJakarta, JakLingko, KRL, MRT, LRT,
 * atau jalur jalan raya OSRM) beserta titik naik, transit, dan turun. Dipakai bersama oleh /cek/rute dan /peta.
 */
export function LapisRuteMultiModa({ opsi }: { opsi: OpsiPerjalanan | null }) {
  if (!opsi || !opsi.segmen.length) return null;

  return (
    <>
      {opsi.segmen.map((s, idx) => (
        <Fragment key={`seg-${opsi.id}-${idx}-${s.jenis}`}>
          <Polyline
            positions={s.titik}
            className="garis-alas"
            interactive={false}
            pathOptions={{
              weight: s.jenis === "jalan" ? 6.5 : 9,
              dashArray: s.jenis === "jalan" ? "5 7" : undefined,
              opacity: s.jenis === "jalan" ? 0.85 : 1,
              lineCap: "round",
              lineJoin: "round",
            }}
          />
          <Polyline
            positions={s.titik}
            className={KELAS_GARIS[s.jenis]}
            pathOptions={{
              weight: s.jenis === "jalan" ? 3.5 : 5,
              dashArray: s.jenis === "jalan" ? "5 7" : undefined,
              lineCap: "round",
              lineJoin: "round",
            }}
          >
            <Tooltip sticky>
              <span className="text-[12px] font-semibold">{s.kode}</span>
              <span className="block text-[11px]">
                {s.dariNama} → {s.keNama} (±{formatJarak(s.jarakM)})
              </span>
            </Tooltip>
          </Polyline>
        </Fragment>
      ))}
      {opsi.hubs.map((hub, idx) => (
        <PinHub key={`hub-${opsi.id}-${idx}-${hub.nama}`} hub={hub} />
      ))}
    </>
  );
}

function PinHub({ hub }: { hub: TitikHubRute }) {
  const icon = useMemo(
    () =>
      L.divIcon({
        className: "",
        html: `<span class="pin-hub-rute${hub.peran === "transit" ? " pin-hub-transit" : ""}"></span>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      }),
    [hub.peran],
  );

  return (
    <Marker position={hub.lokasi} icon={icon} zIndexOffset={650} title={`${LABEL_PERAN[hub.peran]} ${hub.nama}`}>
      <Tooltip direction="top" offset={[0, -8]}>
        <span className="text-[11px] font-medium">{LABEL_PERAN[hub.peran]}</span>
        <span className="block text-[12px] font-semibold">{hub.nama}</span>
      </Tooltip>
    </Marker>
  );
}
