"use client";

import { useEffect, useId, useState } from "react";
import { ambilKecamatan } from "@/lib/api/data-publik";
import { memakaiMock } from "@/lib/api/laporan";
import { useDataPublik } from "@/lib/api/use-data-publik";
import { KOTA, type KotaId } from "@/lib/data/kantor";

const normal = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/**
 * "Tahu kecamatannya saja?": pilih dari 42 kecamatan DKI (GET /v1/wilayah/kecamatan), lalu kota domisili ikut terisi.
 * Daftar dimuat sekali saat kolom difokuskan dan disaring di browser; ketikan warga tidak dikirim ke server.
 * Hanya nama kecamatan publik, bukan alamat rumah atau RT/RW. Tanpa server, kolom ini tidak tampil.
 */
export function CariKecamatan({ onPilih }: { onPilih: (kota: KotaId) => void }) {
  const [aktif, setAktif] = useState(false);
  const [teks, setTeks] = useState("");
  const id = useId();
  const muat = useDataPublik(aktif ? "kecamatan" : null, () => ambilKecamatan());
  const daftar = muat.status === "siap" ? muat.data : null;

  // Dihitung dari teks dan daftar, jadi tetap cocok walau warga selesai mengetik sebelum daftar tiba.
  const cocok = daftar?.find((k) => normal(k.nama) === normal(teks)) ?? null;
  const kota = cocok ? (KOTA.find((k) => k.id === cocok.kota) ?? null) : null;
  const kotaCocok = kota?.id ?? null;
  useEffect(() => {
    if (kotaCocok) onPilih(kotaCocok);
    // onPilih dari induk berubah tiap render; yang menentukan hanya kota yang cocok.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kotaCocok, cocok?.id]);

  if (memakaiMock) return null;
  const ubah = setTeks;
  const masuk = kota?.label ?? null;

  return (
    <div className="mt-2">
      <label htmlFor={id} className="text-[13px] text-muted">
        Tahu kecamatannya saja?
      </label>
      <input
        id={id}
        list={`${id}-daftar`}
        value={teks}
        onFocus={() => setAktif(true)}
        onChange={(e) => ubah(e.target.value)}
        placeholder="Ketik kecamatan, mis. Duren Sawit"
        autoComplete="off"
        maxLength={60}
        aria-describedby={`${id}-hasil`}
        className="mt-1 h-11 w-full rounded-[10px] border border-field bg-bg px-3.5 text-[16px]"
      />
      <datalist id={`${id}-daftar`}>
        {(daftar ?? []).map((k) => (
          <option key={k.id} value={k.nama}>
            {k.namaKota}
          </option>
        ))}
      </datalist>
      <p id={`${id}-hasil`} className="mt-1 min-h-5 text-[13px] text-ok" aria-live="polite">
        {masuk ? `Masuk wilayah ${masuk}` : ""}
      </p>
    </div>
  );
}
