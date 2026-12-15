import type { Cell } from "@/lib/rules";

/**
 * Nama sebaris dengan huruf yang beda disorot (dipakai di komparator diagnosis).
 * Bagian visual disembunyikan dari pembaca layar; baris induknya memberi label lengkap.
 * Sel dikelompokkan per kata, jadi di layar sempit baris hanya patah di antara kata.
 */
export function NamaSorot({ cells, nama }: { cells: Cell[]; nama: string }) {
  if (!cells.length) return <span className="font-mono">{nama}</span>;
  const kata: number[][] = [[]];
  cells.forEach((c, i) => {
    if (c.st === "same" && c.ch === " ") kata.push([]);
    else kata[kata.length - 1]!.push(i);
  });
  return (
    <span className="inline-flex flex-wrap items-center gap-x-[0.6em] font-mono text-[clamp(18px,2.2vw,26px)] tracking-[0.04em]" aria-hidden="true">
      {kata
        .filter((k) => k.length)
        .map((k) => (
          <span key={k[0]} className="inline-flex items-center whitespace-nowrap">
            {k.map((i) => (
              <Sel key={i} cells={cells} i={i} />
            ))}
          </span>
        ))}
    </span>
  );
}

function Sel({ cells, i }: { cells: Cell[]; i: number }) {
  const c = cells[i]!;
  if (c.st === "same") return <span>{titleCase(cells, i)}</span>;
  const isi = c.st === "gap" ? (c.ref === " " ? "␣" : c.ref.toLowerCase()) : c.ch === " " ? "␣" : c.ch.toLowerCase();
  const gaya =
    c.st === "gap"
      ? "border-[1.5px] border-dashed border-on-accent bg-accent/70 text-on-accent"
      : c.st === "ins"
        ? "bg-court-soft text-court-text underline decoration-court decoration-2 underline-offset-4"
        : "bg-accent text-on-accent shadow-[inset_0_-3px_0_var(--c-bad)]";
  return (
    <span className={`mx-px inline-grid min-w-[0.9em] place-items-center rounded-[5px] px-0.5 ${gaya}`} data-sorot>
      {isi}
    </span>
  );
}

// Huruf pertama tiap kata kapital, sisanya kecil, seperti di frame Figma ("Nur Hidayah").
function titleCase(cells: Cell[], i: number) {
  const ch = cells[i]!.ch;
  const prev = i === 0 ? " " : cells[i - 1]!.st === "gap" ? cells[i - 1]!.ref : cells[i - 1]!.ch;
  return prev === " " ? ch.toUpperCase() : ch.toLowerCase();
}
