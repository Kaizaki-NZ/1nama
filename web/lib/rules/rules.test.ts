import { describe, expect, it } from "vitest";
import {
  align,
  bandingKata,
  classify,
  daftarSelisih,
  diagnose,
  gabungMpp,
  isoTanggal,
  karakterTakLazim,
  lepasGelar,
  liburTerlewati,
  pakaiBandingKata,
  perkiraanSelesai,
  skor,
  tambahHariKerja,
  validateFormat,
} from "./index";

// Semua kasus dari prototype/js/rules.test.mjs, tanpa mengubah harapan.
describe("classify", () => {
  const cases: [string, string, string][] = [
    ["Nur Hidayah", "Nur Hidayah", "cocok"],
    ["nur  hidayah", "Nur Hidayah", "cocok"],
    ["Nurhidayah", "Nur Hidayah", "spasi"],
    ["Soemantri", "Sumantri", "ejaan"],
    ["Hidajat", "Hidayat", "ejaan"],
    ["Djoko Susilo", "Joko Susilo", "ejaan"],
    ["M. Rizki", "Muhammad Rizki", "singkatan"],
    ["Nur Hidayat", "Nur Hidayah", "huruf"],
    ["Muhamad Rizki", "Muhammad Rizki", "huruf"],
    ["Dewi Ayu Lestari", "Dewi Lestari", "kata"],
    ["Dewi Lestari", "Dewi Ayu Lestari", "kata"],
    ["Siti Rahmawati", "Nur Hidayah", "beda-jauh"],
  ];
  it.each(cases)("%s vs %s -> %s", (t, r, want) => {
    expect(classify(t, r)).toBe(want);
  });
});

const B = { akta: "Dewi Lestari", kk: "Dewi Lestari", ktp: "Dewi Lestari", ijazah: "Dewi Ayu Lestari", bpjs: "Dewi Ayu Lestari" };

describe("diagnose (prototipe)", () => {
  it("skenario A: pembetulan, Dukcapil lalu Sekolah", () => {
    const d = diagnose({ akta: "Nur Hidayah", kk: "Nur Hidayah", ktp: "Nurhidayah", ijazah: "Nur Hidayat", bpjs: "" });
    expect(d.reference).toBe("akta");
    expect(d.path).toBe("pembetulan");
    expect(d.steps.map((s) => s.office)).toEqual(["dukcapil", "sekolah"]);
    expect(d.summary).toEqual({ present: 4, matching: 2, off: 2 });
  });

  it("skenario B: pilih nama dulu, lalu dua jalur", () => {
    expect(diagnose(B).needs).toBe("pilih-nama");
    expect(diagnose(B).path).toBeNull();
    const ubah = diagnose(B, { choice: "ubah-acuan" });
    expect(ubah.path).toBe("perubahan");
    expect(ubah.steps.map((s) => s.office)).toEqual(["pn", "dukcapil", "sekolah", "bpjs"]);
    const ikuti = diagnose(B, { choice: "ikuti-acuan" });
    expect(ikuti.path).toBe("pembetulan");
    expect(ikuti.steps.map((s) => s.office)).toEqual(["sekolah", "bpjs"]);
  });

  it("dokumen orang lain: konfirmasi pemilik", () => {
    const n = { akta: "Nur Hidayah", kk: "Nur Hidayah", ktp: "Nur Hidayah", ijazah: "", bpjs: "Siti Rahmawati" };
    expect(diagnose(n).needs).toBe("konfirmasi-pemilik");
    expect(diagnose(n).steps).toHaveLength(0);
    const ya = diagnose(n, { owner: "ya" });
    expect(ya.needs).toBeNull();
    expect(ya.steps.map((s) => s.office)).toEqual(["bpjs"]);
  });

  it("semua selaras", () => {
    const n = "Nur Hidayah";
    expect(diagnose({ akta: n, kk: n, ktp: n, ijazah: n, bpjs: n }).path).toBe("selaras");
  });

  it("KK dan KTP salah: satu langkah Dukcapil, KK sebelum KTP", () => {
    const d = diagnose({ akta: "Muhammad Rizki", kk: "Muhamad Rizki", ktp: "Muhamad Rizki", ijazah: "", bpjs: "" });
    expect(d.steps[0]!.docs).toEqual(["kk", "ktp"]);
  });

  it("penjajaran: spasi hilang menjadi satu sel gap", () => {
    const cells = align("NURHIDAYAH", "NUR HIDAYAH");
    expect(cells.filter((c) => c.st === "gap")).toHaveLength(1);
    expect(cells.find((c) => c.st === "gap")!.ref).toBe(" ");
  });

  it("ejaan lama di ijazah: hanya sekolah", () => {
    const d = diagnose({ akta: "Muhammad Hidayat", kk: "Muhammad Hidayat", ktp: "Muhammad Hidayat", ijazah: "Moehammad Hidajat", bpjs: "Muhammad Hidayat" });
    expect(d.rows.find((x) => x.doc.id === "ijazah")!.kind).toBe("ejaan");
    expect(d.steps.map((s) => s.office)).toEqual(["sekolah"]);
  });

  it("format Permendagri 73/2022", () => {
    expect(validateFormat("Hidayah").find((x) => x.id === "kata")!.ok).toBe(false);
    expect(validateFormat("M. Rizki").find((x) => x.id === "singkatan")!.ok).toBe(false);
    expect(validateFormat("A".repeat(61) + " B").find((x) => x.id === "panjang")!.ok).toBe(false);
  });
});

describe("gelar, varian Muhammad, tanda baca (audit AUD-01, AUD-05)", () => {
  const cases: [string, string, string][] = [
    // Gelar dilepas; Permendagri 73/2022: gelar bukan bagian nama, boleh dicantumkan di KK dan KTP-el.
    ["Dr. Nur Hidayah, S.Kom.", "Nur Hidayah", "gelar"],
    ["H. Muhammad Rizki", "Muhammad Rizki", "gelar"],
    ["Hj. Nur Hidayah", "Nur Hidayah", "gelar"],
    ["Prof. Dr. Ir. Nur Hidayah, M.T.I.", "Nur Hidayah", "gelar"],
    ["Nur Hidayah S.Kom.", "Nur Hidayah", "gelar"],
    ["Dr. Nur Hidayat, S.Kom.", "Nur Hidayah", "huruf"], // gelar dilepas, sisa selisih tetap dinilai
    ["H Muhammad Rizki", "Muhammad Rizki", "huruf"], // "H" tanpa titik bisa inisial nama: tidak dilepas sebagai gelar
    // Varian Muhammad
    ["Moh. Rizki Pratama", "Muhammad Rizki Pratama", "singkatan"],
    ["Muh. Rizki Pratama", "Muhammad Rizki Pratama", "singkatan"],
    ["Mhd. Rizki Pratama", "Muhammad Rizki Pratama", "singkatan"],
    ["Moch. Rizki Pratama", "Mochammad Rizki Pratama", "singkatan"],
    ["M. Rizki Pratama", "Moh. Rizki Pratama", "singkatan"],
    ["Mohammad Rizki", "Muhammad Rizki", "huruf"],
    // Tanda baca dan apostrof
    ["Siti Ma'rifah", "Siti Marifah", "tanda"],
    ["Siti Ma’rifah", "Siti Ma'rifah", "cocok"],
    ["Ahmad Al-Farisi", "Ahmad Al Farisi", "tanda"],
    ["Ahmad Alfarisi", "Ahmad Al-Farisi", "tanda"],
    // Spasi kotor dan ejaan lama
    ["  NUR   HIDAYAH ", "Nur Hidayah", "cocok"],
    ["Rachmat Hidayat", "Rahmat Hidayat", "huruf"],
  ];
  it.each(cases)("%s vs %s -> %s", (t, r, want) => {
    expect(classify(t, r)).toBe(want);
  });

  it("lepasGelar tidak menghapus seluruh nama", () => {
    expect(lepasGelar("DR. H.")).toBe("DR. H.");
    expect(lepasGelar("PROF. DR. H. MUHAMMAD RIZKI AL-FARISI, S.KOM., M.T.I.")).toBe("MUHAMMAD RIZKI AL-FARISI");
  });

  it("beda gelar dihitung cocok: tidak ada langkah", () => {
    const d = diagnose({ akta: "Nur Hidayah", kk: "Nur Hidayah", ktp: "Nur Hidayah", ijazah: "Nur Hidayah, S.Kom." });
    expect(d.path).toBe("selaras");
    expect(d.summary).toEqual({ present: 4, matching: 4, off: 0 });
  });

  it("nama panjang bergelar di lima dokumen: pembetulan, bukan konfirmasi pemilik", () => {
    const d = diagnose({
      akta: "Muhammad Rizki Al-Farisi",
      kk: "Prof. Dr. H. Muhammad Rizki Al-Farisi, S.Kom., M.T.I.",
      ktp: "Muhammad Rizki Al Farisi",
      ijazah: "M. Rizki Al-Farisi, S.Kom.",
      bpjs: "Muhammad Rizki Alfarisi",
    });
    expect(d.needs).toBeNull();
    expect(d.guardrail).toBeNull();
    expect(d.path).toBe("pembetulan");
    expect(d.rows.map((r) => r.kind)).toEqual(["cocok", "gelar", "tanda", "singkatan", "tanda"]);
    expect(d.steps.map((s) => s.office)).toEqual(["dukcapil", "sekolah", "bpjs"]);
  });

  it("nomor huruf tidak menghitung spasi atau sel gap", () => {
    expect(daftarSelisih(align("NUR HIDAYAT", "NUR HIDAYAH"))).toEqual([{ st: "sub", ch: "T", ref: "H", ke: 10 }]);
    expect(daftarSelisih(align("NURHIDAYAH", "NUR HIDAYAH"))).toEqual([{ st: "gap", ch: " ", ref: " ", ke: 3 }]);
  });
});

describe("aturan baru R1–R5", () => {
  it("R1 guardrail Akta ≠ KK", () => {
    const d = diagnose({ akta: "Muhammad Rizki", kk: "Muhamad Rizki", ktp: "Muhamad Rizki", ijazah: "Muhamad Rizki", bpjs: "" });
    expect(d.guardrail).toBe("acuan-tidak-selaras");
    expect(d.sarankanKonsultasi).toBe(false);
    expect(d.steps.map((s) => s.office)).toEqual(["dukcapil", "sekolah"]);
    expect(d.steps[0]!.docs).toEqual(["kk", "ktp"]);
    expect(diagnose({ akta: "Nur Hidayah", kk: "Nur Hidayah", ktp: "Nurhidayah" }).guardrail).toBeNull();
  });

  it("R1 sarankan konsultasi bila Akta–KK beda kata", () => {
    const d = diagnose({ akta: "Dewi Lestari", kk: "Dewi Ayu Lestari" });
    expect(d.guardrail).toBe("acuan-tidak-selaras");
    expect(d.sarankanKonsultasi).toBe(true);
  });

  it("R3 skor skenario A = 2 dari 4", () => {
    expect(skor(diagnose({ akta: "Nur Hidayah", kk: "Nur Hidayah", ktp: "Nurhidayah", ijazah: "Nur Hidayat" }))).toEqual({ cocok: 2, total: 4 });
  });

  it("R4 Rute Hemat: PN, MPP, Sekolah", () => {
    const steps = diagnose(B, { choice: "ubah-acuan" }).steps;
    expect(gabungMpp(steps, ["dukcapil", "bpjs"]).map((s) => s.office)).toEqual(["pn", "mpp", "sekolah"]);
    expect(gabungMpp(steps, null)).toBe(steps);
  });

  it("R5 perkiraan selesai dalam hari kerja", () => {
    const senin = new Date(2026, 11, 7);
    const steps = diagnose({ akta: "Nur Hidayah", kk: "Nur Hidayah", ktp: "Nurhidayah", ijazah: "Nur Hidayat" }).steps;
    const hasil = perkiraanSelesai(senin, steps, { dukcapil: 3, sekolah: 7 });
    expect(hasil?.toDateString()).toBe(new Date(2026, 11, 21).toDateString());
    expect(perkiraanSelesai(senin, diagnose(B, { choice: "ubah-acuan" }).steps, { dukcapil: 3 })).toBeNull();
  });

  // Libur nasional dan cuti bersama mengikuti SKB 3 Menteri (GET /v1/libur). Libur yang jatuh di akhir pekan tidak menggeser apa pun.
  it("R5 melompati libur nasional dan cuti bersama", () => {
    const senin = new Date(2026, 11, 21);
    const libur = new Set(["2026-12-24", "2026-12-25", "2026-12-26"]);
    expect(tambahHariKerja(senin, 5).toDateString()).toBe(new Date(2026, 11, 28).toDateString());
    expect(tambahHariKerja(senin, 5, libur).toDateString()).toBe(new Date(2026, 11, 30).toDateString());
    expect(liburTerlewati(senin, new Date(2026, 11, 30), libur)).toBe(2);
    expect(liburTerlewati(senin, new Date(2026, 11, 23), libur)).toBe(0);
    const steps = diagnose({ akta: "Nur Hidayah", kk: "Nur Hidayah", ktp: "Nurhidayah", ijazah: "Nur Hidayah" }).steps;
    expect(perkiraanSelesai(senin, steps, { dukcapil: 5 }, libur)?.toDateString()).toBe(new Date(2026, 11, 30).toDateString());
  });

  it("isoTanggal memakai tanggal setempat", () => {
    expect(isoTanggal(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });
});

describe("bandingKata (T1: perbandingan per kata)", () => {
  it("singkatan dipasangkan dengan kata panjangnya", () => {
    expect(classify("M. Rizky Pratama", "Muhammad Rizky Pratama")).toBe("singkatan");
    expect(bandingKata("M. Rizky Pratama", "Muhammad Rizky Pratama")).toEqual([
      { jenis: "singkatan", kata: "M.", acuan: "MUHAMMAD" },
      { jenis: "sama", kata: "RIZKY", acuan: "RIZKY" },
      { jenis: "sama", kata: "PRATAMA", acuan: "PRATAMA" },
    ]);
  });

  it("kata tambahan dan kata hilang ditandai per kata", () => {
    expect(bandingKata("Siti Nur Hidayah", "Nur Hidayah").map((k) => k.jenis)).toEqual(["tambah", "sama", "sama"]);
    expect(bandingKata("Dewi Lestari", "Dewi Ayu Lestari")).toEqual([
      { jenis: "sama", kata: "DEWI", acuan: "DEWI" },
      { jenis: "hilang", kata: "", acuan: "AYU" },
      { jenis: "sama", kata: "LESTARI", acuan: "LESTARI" },
    ]);
  });

  it("beda jauh menjadi kata yang beda, tanpa sel huruf", () => {
    expect(classify("Rudi Hartono", "Andi Wijaya")).toBe("beda-jauh");
    expect(bandingKata("Rudi Hartono", "Andi Wijaya").map((k) => k.jenis)).toEqual(["beda", "beda"]);
  });

  it("hanya singkatan, beda kata, dan beda jauh yang memakai perbandingan per kata", () => {
    expect(["singkatan", "kata", "beda-jauh"].every((k) => pakaiBandingKata(k as never))).toBe(true);
    expect(["spasi", "huruf", "ejaan", "tanda", "cocok", "gelar"].some((k) => pakaiBandingKata(k as never))).toBe(false);
    // Nurhidayah dan Nur Hidayat tetap per huruf.
    expect(pakaiBandingKata(classify("Nurhidayah", "Nur Hidayah"))).toBe(false);
    expect(pakaiBandingKata(classify("Nur Hidayat", "Nur Hidayah"))).toBe(false);
  });
});

describe("aturan nama Permendagri 73/2022: gelar, tanda baca, karakter tak lazim (T14–T16)", () => {
  const cek = (nama: string, id: string) => validateFormat(nama).find((x) => x.id === id)!;

  it("gelar dilaporkan sebagai gelar, bukan singkatan", () => {
    for (const nama of ["Dr. Budi Santoso", "Ir. Budi Santoso", "H. Budi Santoso", "Hj. Siti Aminah", "Budi Santoso, S.Kom", "Prof. Dr. Budi Santoso, M.T."]) {
      expect(cek(nama, "gelar").ok, nama).toBe(false);
      expect(cek(nama, "singkatan").ok, nama).toBe(true);
      expect(cek(nama, "tanda").ok, nama).toBe(true);
    }
    expect(cek("Dr. Budi Santoso", "gelar").pesan).toBe("Gelar tidak dicantumkan di akta");
    expect(cek("Budi Santoso", "gelar").ok).toBe(true);
    // Inisial biasa tetap singkatan, bukan gelar.
    expect(cek("M. Rizki", "gelar").ok).toBe(true);
    expect(cek("M. Rizki", "singkatan").ok).toBe(false);
  });

  it("apostrof dan tanda hubung termasuk tanda baca; kata dihitung per spasi", () => {
    expect(cek("Ma'ruf Amin", "tanda").ok).toBe(false);
    expect(cek("Ma’ruf Amin", "tanda").ok).toBe(false);
    expect(cek("Budi-Santoso", "tanda").ok).toBe(false);
    expect(cek("Budi-Santoso", "kata").ok).toBe(false);
    expect(cek("Nur Hidayah", "tanda").ok).toBe(true);
  });

  it("karakter tak lazim untuk peringatan ramah", () => {
    expect(karakterTakLazim("<Andi> = (W1jaya)")).toEqual(["<", ">", "=", "(", "1", ")"]);
    expect(karakterTakLazim("Ma'ruf Amin-Siregar, S.Kom")).toEqual([]);
    expect(karakterTakLazim("José Dürr")).toEqual([]);
    expect(karakterTakLazim("")).toEqual([]);
  });
});
