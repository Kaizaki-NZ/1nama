import { bandingKata, tidy, type Kind } from "@/lib/rules";
import { hurufJudul } from "./BarisHuruf";

/*
 * Nama dibanding per kata (untuk disingkat, beda kata, beda jauh). Kata yang sama tampil biasa; kata yang beda
 * memakai sorot yang sama dengan legenda huruf (kuning = beda, garis bawah = tambahan, garis putus = hilang),
 * dan di bawahnya tertulis kata acuannya. Hiasan saja: kalimat untuk pembaca layar dibuat labelBanding().
 */
export function NamaKata({ nama, acuan, kind, size = "lg" }: { nama: string; acuan: string; kind: Kind | null | undefined; size?: "lg" | "md" }) {
  const kata = bandingKata(nama, acuan);
  const teks = size === "lg" ? "text-[clamp(18px,2.2vw,26px)]" : "text-[15px]";
  const ket = size === "lg" ? "text-[12px]" : "text-[11px]";
  const jauh = kind === "beda-jauh";
  return (
    <span className="inline-flex max-w-full flex-col items-start gap-1.5" aria-hidden="true" data-banding-kata>
      <span className={`inline-flex flex-wrap items-start gap-x-[0.5em] font-mono tracking-[0.02em] ${teks} ${jauh ? "gap-y-1.5" : "gap-y-6 pb-5"}`}>
        {kata.map((k, i) => {
          if (k.jenis === "sama") return <span key={i}>{hurufJudul(k.kata)}</span>;
          const gaya =
            k.jenis === "hilang"
              ? "border-[1.5px] border-dashed border-on-accent bg-accent/70 text-on-accent line-through decoration-bad"
              : k.jenis === "tambah"
                ? "bg-court-soft text-court-text underline decoration-court decoration-2 underline-offset-4"
                : "bg-accent text-on-accent shadow-[inset_0_-3px_0_var(--c-bad)]";
          const bawah =
            jauh ? null : k.jenis === "singkatan" ? `= ${hurufJudul(k.acuan)}` : k.jenis === "beda" ? `acuan ${hurufJudul(k.acuan)}` : k.jenis === "tambah" ? "tambahan" : "tidak ada";
          return (
            // Keterangan di bawah kata dipasang absolut supaya tidak melebarkan kata dan merenggangkan nama.
            <span key={i} className="relative inline-block" data-kata={k.jenis}>
              <span className={`rounded-[5px] px-1 ${gaya}`}>{hurufJudul(k.jenis === "hilang" ? k.acuan : k.kata)}</span>
              {bawah && (
                <span className={`absolute top-full left-0 mt-1 font-sans font-medium whitespace-nowrap tracking-normal text-text ${ket}`}>{bawah}</span>
              )}
            </span>
          );
        })}
      </span>
      {jauh && (
        <span className={`font-sans font-medium text-text ${ket}`}>
          Acuan: {tidy(acuan).split(" ").map(hurufJudul).join(" ")}
        </span>
      )}
    </span>
  );
}
