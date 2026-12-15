/*
 * Pengingat kalender .ics (RFC 5545) yang dibuat sepenuhnya di browser dan diunduh sebagai Blob.
 * Tidak ada yang dikirim ke server. Judul dan catatan acara tidak memuat nama warga atau NIK;
 * yang tertulis hanya nama kantor, alamat kantor, dan daftar berkas.
 * Murni: tanpa React atau API browser, supaya bisa diuji.
 */

export interface AcaraIcs {
  uid: string;
  judul: string;
  /** Acara bertanggal saja (sepanjang hari): "yyyy-mm-dd". */
  tanggal: string;
  /** Jam mulai WIB "HH:MM"; tanpa jam berarti acara sepanjang hari. */
  jamWib?: string;
  durasiMenit?: number;
  lokasi?: string;
  catatan?: string;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Jam dinding WIB (UTC+7, tanpa musim panas) ke stempel UTC "yyyymmddThhmmssZ", tidak bergantung zona waktu perangkat. */
export function wibKeUtc(tanggal: string, jam: string, tambahMenit = 0): string {
  const [th, bl, tg] = tanggal.split("-").map(Number) as [number, number, number];
  const [j, m] = jam.split(":").map(Number) as [number, number];
  const d = new Date(Date.UTC(th, bl - 1, tg, j - 7, m + tambahMenit));
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
}

const tanggalIcs = (iso: string) => iso.replaceAll("-", "");

function besok(iso: string): string {
  const [th, bl, tg] = iso.split("-").map(Number) as [number, number, number];
  const d = new Date(Date.UTC(th, bl - 1, tg + 1));
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;
}

/** Escape teks RFC 5545 §3.3.11. */
export function escapeIcs(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Lipat baris lebih dari 75 oktet (RFC 5545 §3.1); baris lanjutan diawali satu spasi. */
export function lipat(baris: string): string {
  const enc = new TextEncoder();
  if (enc.encode(baris).length <= 75) return baris;
  const hasil: string[] = [];
  let kini = "";
  let panjang = 0;
  for (const ch of baris) {
    const n = enc.encode(ch).length;
    const batas = hasil.length === 0 ? 75 : 74;
    if (panjang + n > batas) {
      hasil.push(kini);
      kini = "";
      panjang = 0;
    }
    kini += ch;
    panjang += n;
  }
  hasil.push(kini);
  return hasil.join("\r\n ");
}

const stempel = (d: Date) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

export function buatIcs(acara: AcaraIcs[], dibuatPada: Date): string {
  const baris = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Satu Nama//Pengingat//ID", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const a of acara) {
    baris.push("BEGIN:VEVENT", `UID:${a.uid}`, `DTSTAMP:${stempel(dibuatPada)}`);
    if (a.jamWib) {
      baris.push(`DTSTART:${wibKeUtc(a.tanggal, a.jamWib)}`, `DTEND:${wibKeUtc(a.tanggal, a.jamWib, a.durasiMenit ?? 60)}`);
    } else {
      baris.push(`DTSTART;VALUE=DATE:${tanggalIcs(a.tanggal)}`, `DTEND;VALUE=DATE:${besok(a.tanggal)}`);
    }
    baris.push(`SUMMARY:${escapeIcs(a.judul)}`);
    if (a.lokasi) baris.push(`LOCATION:${escapeIcs(a.lokasi)}`);
    if (a.catatan) baris.push(`DESCRIPTION:${escapeIcs(a.catatan)}`);
    baris.push("END:VEVENT");
  }
  baris.push("END:VCALENDAR");
  return baris.map(lipat).join("\r\n") + "\r\n";
}
