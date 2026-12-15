/*
 * Acara pengingat untuk rute warga (HANDOFF-fitur-v1.2-fe §3.2): berangkat ke langkah 1, cek hasil setelah batas
 * atas waktu proses tiap langkah (melompati libur), dan H-3 tenggat. Murni: tanpa React atau API browser.
 * Tidak ada nama warga atau NIK; yang tertulis hanya kantor, alamat kantor, dan daftar berkas.
 */
import { berkasLokal } from "../api/berkas";
import { JENIS_LABEL, kantorJenis, type KotaId } from "../data/kantor";
import { isoTanggal, tambahHariKerja, type Step } from "../rules";
import type { AcaraIcs } from "./kalender-ics";

const JAM_BERANGKAT = "08:00";

/** Susun acara: berangkat ke langkah 1, cek hasil setelah batas waktu proses tiap langkah, dan H-3 tenggat. */
export function acaraRute(steps: Step[], kota: KotaId, libur: ReadonlySet<string>, tenggat: string | null, hariIni: Date): AcaraIcs[] {
  const acara: AcaraIcs[] = [];
  const berangkat = tambahHariKerja(hariIni, 1, libur);
  const pertama = steps[0] ? kantorJenis(kota, steps[0].office) : undefined;
  if (steps[0] && pertama) {
    const bawa = berkasLokal(steps[0].office, null).butir.map((b) => `- ${b.label}`);
    acara.push({
      uid: `berangkat-${pertama.id}-${isoTanggal(berangkat)}@satunama`,
      judul: `Satu Nama · Langkah 1: ${pertama.nama}`,
      tanggal: isoTanggal(berangkat),
      jamWib: JAM_BERANGKAT,
      durasiMenit: 120,
      lokasi: `${pertama.nama}, ${pertama.alamat}`,
      catatan: [`${steps[0].task}.`, `Jam layanan: ${pertama.jam}.`, "Bawa:", ...bawa, "", "Pengingat dari Satu Nama (satu file di perangkatmu)."].join("\n"),
    });
  }

  let hari = 0;
  steps.forEach((s, i) => {
    const k = kantorJenis(kota, s.office);
    // Pengadilan Negeri tidak punya batas waktu yang bisa diperkirakan; pengingat berhenti di sana.
    if (!k || s.office === "pn" || hari < 0) {
      hari = -1;
      return;
    }
    hari += k.slaHari[1];
    const tgl = isoTanggal(tambahHariKerja(berangkat, hari, libur));
    acara.push({
      uid: `cek-hasil-${k.id}-${tgl}@satunama`,
      judul: `Satu Nama · Cek hasil langkah ${i + 1} (${JENIS_LABEL[s.office]})`,
      tanggal: tgl,
      lokasi: `${k.nama}, ${k.alamat}`,
      catatan: `Batas atas waktu proses resmi ${k.nama} sudah lewat. Bila dokumen belum jadi, tanyakan ke loket dan catat di Pantau Progres.`,
    });
  });

  if (tenggat) {
    const [th, bl, tg] = tenggat.split("-").map(Number) as [number, number, number];
    const h3 = new Date(th, bl - 1, tg - 3);
    if (h3 > hariIni) {
      acara.push({
        uid: `tenggat-${tenggat}@satunama`,
        judul: "Satu Nama · Tenggat keperluanmu 3 hari lagi",
        tanggal: isoTanggal(h3),
        catatan: "Pastikan semua dokumen dengan nama yang sudah selaras siap dibawa.",
      });
    }
  }
  return acara;
}
