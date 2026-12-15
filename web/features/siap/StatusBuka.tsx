import { Chip } from "@/components/ui/Chip";
import type { StatusBuka as StatusBukaData } from "@/lib/api/skema";

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "2026-12-28 07:30 WIB" → "Senin, 28 Des, 07.30 WIB". Bentuk lain ditampilkan apa adanya. */
export function fmtBukaBerikutnya(s: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})(?: (\w+))?$/.exec(s);
  if (!m) return s;
  const [, th, bl, tg, jam, menit, zona] = m;
  const hari = new Date(Number(th), Number(bl) - 1, Number(tg)).getDay();
  return `${HARI[hari]}, ${Number(tg)} ${BULAN[Number(bl) - 1]}, ${jam}.${menit}${zona ? ` ${zona}` : ""}`;
}

/**
 * Status buka saat ini dari server (WIB, sudah memperhitungkan libur nasional). Tanpa data server tidak tampil.
 * Warna selalu disertai label. Baris "Buka kembali" hanya saat tutup karena libur; label biasa sudah menyebut jam buka.
 */
export function StatusBuka({ status, className = "" }: { status?: StatusBukaData | null; className?: string }) {
  if (!status) return null;
  return (
    <span className={`inline-flex flex-wrap items-center gap-x-2 gap-y-1 ${className}`}>
      <Chip tone={status.buka ? "ok" : "neutral"}>
        <span aria-hidden="true" className={`mr-1.5 size-1.5 rounded-full ${status.buka ? "bg-ok" : "bg-steel"}`} />
        {status.label}
      </Chip>
      {!status.buka && status.alasanLibur && status.bukaBerikutnya && (
        <span className="text-[13px] text-muted">Buka kembali {fmtBukaBerikutnya(status.bukaBerikutnya)}</span>
      )}
    </span>
  );
}
