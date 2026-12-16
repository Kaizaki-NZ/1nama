"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { jarakHaversineM, type Titik } from "./rute";

const AMBANG_GESER_GPS_M = 35;

export type StatusLokasiWarga = "mati" | "meminta" | "aktif" | "ditolak" | "tidak-tersedia";

export interface LokasiWargaState {
  status: StatusLokasiWarga;
  posisi: Titik | null;
  akurasiM: number | null;
  aktifkan: () => void;
  matikan: () => void;
}

/**
 * Pembaca lokasi perangkat (hanya di peramban warga).
 * Izin baru diminta saat warga menekan tombol secara sadar; koordinat hanya hidup
 * di memori komponen React dan tidak pernah disimpan atau dikirim ke server.
 */
export function useLokasiWarga(onLokasiPertama?: (pos: Titik) => void): LokasiWargaState {
  const [status, setStatus] = useState<StatusLokasiWarga>("mati");
  const [posisi, setPosisi] = useState<Titik | null>(null);
  const [akurasiM, setAkurasiM] = useState<number | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const sudahPertamaRef = useRef(false);
  const posisiTerakhirRef = useRef<Titik | null>(null);
  const callbackRef = useRef(onLokasiPertama);

  useEffect(() => {
    callbackRef.current = onLokasiPertama;
  }, [onLokasiPertama]);

  const bersihkan = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  const matikan = useCallback(() => {
    bersihkan();
    posisiTerakhirRef.current = null;
    setPosisi(null);
    setAkurasiM(null);
    setStatus("mati");
  }, [bersihkan]);

  const aktifkan = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("tidak-tersedia");
      return;
    }
    bersihkan();
    sudahPertamaRef.current = false;
    posisiTerakhirRef.current = null;
    setStatus("meminta");
    const mulaiPantau = (akurasiTinggi: boolean) => {
      bersihkan();
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const titik: Titik = [pos.coords.latitude, pos.coords.longitude];
          const sebelumnya = posisiTerakhirRef.current;
          // Abaikan goyangan GPS mikro (< 35 m) saat diam agar opsi rute dan kamera peta tidak berkedip.
          if (sebelumnya && jarakHaversineM(sebelumnya, titik) < AMBANG_GESER_GPS_M) {
            return;
          }
          posisiTerakhirRef.current = titik;
          setPosisi(titik);
          setAkurasiM(Math.round(pos.coords.accuracy));
          setStatus("aktif");
          if (!sudahPertamaRef.current) {
            sudahPertamaRef.current = true;
            callbackRef.current?.(titik);
          }
        },
        (err) => {
          // Jika izin dicabut, langsung hentikan.
          if (err.code === 1) {
            bersihkan();
            posisiTerakhirRef.current = null;
            setPosisi(null);
            setAkurasiM(null);
            setStatus("ditolak");
            return;
          }
          // Jika sudah punya posisi valid, abaikan galat transien (TIMEOUT / POSITION_UNAVAILABLE) agar peta & bar opsi tidak hilang.
          if (posisiTerakhirRef.current) {
            return;
          }
          // Jika percobaan akurasi tinggi gagal di awal, coba ulang sekali dengan mode standar (Wi-Fi/jaringan).
          if (akurasiTinggi) {
            mulaiPantau(false);
            return;
          }
          bersihkan();
          setPosisi(null);
          setAkurasiM(null);
          setStatus("tidak-tersedia");
        },
        {
          enableHighAccuracy: akurasiTinggi,
          maximumAge: 30_000,
          timeout: 15_000,
        },
      );
    };

    mulaiPantau(true);
  }, [bersihkan]);

  useEffect(() => bersihkan, [bersihkan]);

  return { status, posisi, akurasiM, aktifkan, matikan };
}
