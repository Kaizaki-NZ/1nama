import type { ModaTransit, TitikTransit } from "@/lib/data/kantor";
import type { OfficeKind } from "@/lib/rules";

/*
 * Ikon jenis kantor untuk pin peta dan legenda. Bukan logo instansi (AGENTS.md aturan 5), melainkan
 * gambar garis sederhana: kartu identitas (Dukcapil), gedung berloket (MPP), toga (Pendidikan),
 * timbangan (Pengadilan Negeri), dan tanda tambah kesehatan (BPJS Kesehatan).
 * Semua digambar di kotak 24 × 24 dengan garis 2 px; warnanya diatur CSS (.pin-kantor di globals.css).
 */
export const GARIS_IKON: Record<OfficeKind, string[]> = {
  dukcapil: ["M3.5 6.5h17v11h-17z", "M7.2 11a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0", "M6 15.5c.6-1.6 1.7-2.4 3-2.4s2.4.8 3 2.4", "M14.5 10h3.5M14.5 13h3.5"],
  mpp: ["M4 20V9.5L12 5l8 4.5V20", "M3 20h18", "M8 20v-6h3v6M13 14h3v3h-3z", "M10 9.5h4"],
  sekolah: ["M2.5 9.5 12 5l9.5 4.5L12 14z", "M6.5 11.5V16c1.6 1.4 3.4 2 5.5 2s3.9-.6 5.5-2v-4.5", "M21.5 9.5v5"],
  pn: ["M12 4v16M7.5 20h9", "M5 7.5h14", "M5 7.5 2.5 13.5h5zM19 7.5l-2.5 6h5z", "M12 4.5v.01"],
  bpjs: ["M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z", "M12 10.5v5M9.5 13h5"],
};

export const NAMA_IKON: Record<OfficeKind, string> = {
  dukcapil: "Dukcapil",
  mpp: "Mal Pelayanan Publik",
  sekolah: "Sekolah / Sudin Pendidikan",
  pn: "Pengadilan Negeri",
  bpjs: "BPJS Kesehatan",
};

/** Bentuk penanda peta (tetesan), 36 × 46; ujung bawah tepat di koordinat kantor. */
const BENTUK = "M18 2C9.2 2 2 9 2 17.6 2 29 18 44 18 44s16-15 16-26.4C34 9 26.8 2 18 2z";

/** HTML pin untuk L.divIcon. Isinya hanya konstanta di berkas ini, tidak ada teks dari warga. */
export function htmlPinKantor(jenis: OfficeKind, kelas: string, nomor?: number): string {
  const garis = GARIS_IKON[jenis].map((d) => `<path d="${d}"/>`).join("");
  const lencana =
    nomor === undefined
      ? ""
      : `<g class="pin-lencana"><circle cx="31" cy="8" r="7.5"/><text x="31" y="8" text-anchor="middle" dominant-baseline="central">${nomor}</text></g>`;
  return `<svg class="pin-kantor ${kelas}" viewBox="0 0 40 46" width="40" height="46" aria-hidden="true"><path class="pin-bentuk" d="${BENTUK}"/><g class="pin-ikon" transform="translate(8 6.5) scale(0.833)">${garis}</g>${lencana}</svg>`;
}

/**
 * Pin yang sama dengan htmlPinKantor, sebagai elemen SVG bersarang untuk digambar di dalam SVG lain
 * (peta ilustrasi Beranda). Ujung bawah pin tepat di (x, y); lebar pin = lebar dalam satuan SVG induk.
 */
export function PinKantorSvg({ jenis, kelas, nomor, x, y, lebar }: { jenis: OfficeKind; kelas: string; nomor?: number; x: number; y: number; lebar: number }) {
  const tinggi = (lebar * 46) / 40;
  return (
    <svg x={x - (lebar * 18) / 40} y={y - (tinggi * 44) / 46} width={lebar} height={tinggi} viewBox="0 0 40 46" className={`pin-kantor pin-diam ${kelas}`} overflow="visible" aria-hidden="true" focusable="false">
      <path className="pin-bentuk" d={BENTUK} />
      <g className="pin-ikon" transform="translate(8 6.5) scale(0.833)">
        {GARIS_IKON[jenis].map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      {nomor !== undefined && (
        <g className="pin-lencana">
          <circle cx="31" cy="8" r="7.5" />
          <text x="31" y="8" textAnchor="middle" dominantBaseline="central">
            {nomor}
          </text>
        </g>
      )}
    </svg>
  );
}

/** Tetesan contoh untuk legenda warna status: bentuk sama dengan pin di peta, tanpa ikon. */
export function TetesanContoh({ kelas, className = "" }: { kelas: string; className?: string }) {
  return (
    <svg viewBox="0 0 40 46" className={`pin-kantor pin-diam ${kelas} ${className}`} aria-hidden="true" focusable="false">
      <path className="pin-bentuk" d={BENTUK} />
    </svg>
  );
}

export const MODA_SINGKAT: Record<ModaTransit, string> = {
  transjakarta: "TJ",
  krl: "KRL",
  mrt: "MRT",
  lrt: "LRT",
};

export const MODA_LABEL: Record<ModaTransit, string> = {
  transjakarta: "TransJakarta",
  krl: "KRL",
  mrt: "MRT",
  lrt: "LRT",
};

export function htmlPinTransit(t: TitikTransit): string {
  const rel = t.moda !== "transjakarta";
  const label = MODA_SINGKAT[t.moda];
  return `<span class="pin-transit${rel ? " pin-transit-rel" : ""}" aria-hidden="true">${label}</span>`;
}

export function htmlPinWarga(): string {
  return `<span class="pin-warga" aria-hidden="true"></span>`;
}

/** Ikon jenis kantor untuk legenda dan teks (React). */
export function IkonKantor({ jenis, className = "" }: { jenis: OfficeKind; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {GARIS_IKON[jenis].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
