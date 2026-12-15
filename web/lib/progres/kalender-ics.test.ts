import { describe, expect, it } from "vitest";
import { buatIcs, escapeIcs, lipat, wibKeUtc } from "./kalender-ics";

describe("kalender .ics", () => {
  it("jam WIB menjadi UTC tanpa bergantung zona perangkat", () => {
    expect(wibKeUtc("2026-12-16", "08:00")).toBe("20261216T010000Z");
    expect(wibKeUtc("2026-12-16", "05:30")).toBe("20261215T223000Z");
    expect(wibKeUtc("2026-12-16", "08:00", 90)).toBe("20261216T023000Z");
  });

  it("escape koma, titik koma, garis miring, dan baris baru", () => {
    expect(escapeIcs("Jl. A, No. 5; RT 1\\2\nlantai 2")).toBe("Jl. A\\, No. 5\\; RT 1\\\\2\\nlantai 2");
  });

  it("melipat baris lebih dari 75 oktet", () => {
    const panjang = `DESCRIPTION:${"a".repeat(200)}`;
    const hasil = lipat(panjang).split("\r\n");
    expect(hasil.length).toBeGreaterThan(1);
    for (const b of hasil) expect(new TextEncoder().encode(b).length).toBeLessThanOrEqual(75);
    expect(hasil.slice(1).every((b) => b.startsWith(" "))).toBe(true);
    expect(hasil.map((b, i) => (i ? b.slice(1) : b)).join("")).toBe(panjang);
  });

  it("acara sepanjang hari dan acara berjam, dengan CRLF", () => {
    const ics = buatIcs(
      [
        { uid: "a@satunama", judul: "Berangkat ke Sudin Dukcapil", tanggal: "2026-12-16", jamWib: "08:00", lokasi: "Jl. X, Duren Sawit" },
        { uid: "b@satunama", judul: "Cek hasil", tanggal: "2026-12-31" },
      ],
      new Date(Date.UTC(2026, 11, 15, 16, 0, 0)),
    );
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("DTSTART:20261216T010000Z\r\nDTEND:20261216T020000Z");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101");
    expect(ics).toContain("LOCATION:Jl. X\\, Duren Sawit");
    expect(ics).toContain("DTSTAMP:20261215T160000Z");
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
  });
});
