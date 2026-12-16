"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { eksporBuktiBersih, namaBerkasBukti, normalisasiKotak, type KotakSensor } from "@/lib/lapor/bukti-lokal";

interface FotoDimuat {
  img: HTMLImageElement;
  lebar: number;
  tinggi: number;
  url: string;
}

/**
 * Alat lokal di browser untuk menyiapkan foto bukti sebelum warga melampirkannya ke SP4N-LAPOR! (lapor.go.id).
 * Foto digambar ulang ke kanvas agar metadata EXIF (GPS, tipe HP, waktu) terhapus otomatis,
 * dan warga dapat menyeret kotak sensor untuk menutupi NIK, nama, atau wajah. Tidak ada unggahan ke server.
 */
export function SiapkanBukti() {
  const inputId = useId();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const seretAwal = useRef<{ x: number; y: number } | null>(null);

  const [foto, setFoto] = useState<FotoDimuat | null>(null);
  const [kotak, setKotak] = useState<KotakSensor[]>([]);
  const [pratinjau, setPratinjau] = useState<KotakSensor | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [sedangUnduh, setSedangUnduh] = useState(false);
  const [statusUnduh, setStatusUnduh] = useState(false);

  // Lepaskan URL objek memori saat foto diganti atau komponen ditutup.
  useEffect(() => {
    return () => {
      if (foto) URL.revokeObjectURL(foto.url);
    };
  }, [foto]);

  // Gambar ulang kanvas pratinjau setiap foto atau daftar sensor berubah.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !foto) return;
    const maksPratinjau = 960;
    const skala = Math.min(1, maksPratinjau / Math.max(foto.lebar, foto.tinggi));
    const w = Math.max(1, Math.round(foto.lebar * skala));
    const h = Math.max(1, Math.round(foto.tinggi * skala));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(foto.img, 0, 0, w, h);
    ctx.fillStyle = "rgb(15, 23, 42)";
    for (const k of kotak) {
      ctx.fillRect(k.x * w, k.y * h, k.w * w, k.h * h);
    }
    if (pratinjau) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
      ctx.fillRect(pratinjau.x * w, pratinjau.y * h, pratinjau.w * w, pratinjau.h * h);
      ctx.strokeStyle = "rgb(246, 212, 107)";
      ctx.lineWidth = Math.max(2, w / 300);
      ctx.strokeRect(pratinjau.x * w, pratinjau.y * h, pratinjau.w * w, pratinjau.h * h);
    }
  }, [foto, kotak, pratinjau]);

  function koordinatRelatif(e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
  }

  function pilihBerkas(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setGalat("Pilih berkas gambar (JPG, PNG, atau WebP).");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setGalat("Ukuran foto maksimal 15 MB.");
      return;
    }

    setGalat(null);
    setStatusUnduh(false);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setKotak([]);
      setPratinjau(null);
      setFoto({ img, lebar: img.naturalWidth, tinggi: img.naturalHeight, url });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setGalat("Foto tidak bisa dibaca. Coba pilih foto lain.");
    };
    img.src = url;
  }

  async function unduhBersih() {
    if (!foto) return;
    setSedangUnduh(true);
    setGalat(null);
    try {
      const blob = await eksporBuktiBersih(foto.img, foto.lebar, foto.tinggi, kotak);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = namaBerkasBukti();
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatusUnduh(true);
    } catch {
      setGalat("Gagal menyiapkan berkas gambar. Coba lagi.");
    } finally {
      setSedangUnduh(false);
    }
  }

  return (
    <div className="mt-5 border-t border-line pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[16px] font-medium">Siapkan foto bukti (opsional)</h3>
        <Chip tone="ok">Lokal di perangkat</Chip>
      </div>
      <p className="mt-2 text-[13.5px] leading-[1.55] text-muted">
        Foto bukti <strong className="font-medium text-text">tidak dikirim ke server Satu Nama</strong> demi keamanan pelapor dan
        kepatuhan UU PDP. Gunakan alat ini untuk menghapus metadata EXIF (GPS, tipe HP, waktu) dan menyensor NIK/nama sebelum
        mengunggahnya langsung ke SP4N-LAPOR!.
      </p>

      <input id={inputId} type="file" accept="image/*" onChange={pilihBerkas} className="sr-only" />

      {!foto ? (
        <div className="mt-3">
          <label
            htmlFor={inputId}
            className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-line bg-panel px-4 text-[14px] font-medium transition-colors hover:border-steel"
          >
            <svg viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <rect x="3" y="4.5" width="14" height="11" rx="2" />
              <circle cx="8" cy="9" r="1.4" />
              <path d="M3.5 14l4-3.5 3 2.5 2.2-2 3.8 3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Pilih foto bukti (kuitansi / antrean)
          </label>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <p className="rounded-[10px] bg-ok-soft px-3 py-2 text-[13px] text-ok">
            Metadata EXIF (GPS, merek HP, waktu) otomatis dihapus saat diunduh. Seret pada gambar untuk menutup NIK, nama, atau wajah.
          </p>

          <div className="flex justify-center overflow-hidden rounded-[12px] border border-line bg-panel-2 p-2">
            <canvas
              ref={canvasRef}
              aria-label="Pratinjau foto bukti. Seret untuk menambahkan kotak sensor."
              className="block h-auto max-h-[320px] w-auto max-w-full cursor-crosshair touch-none rounded-[6px]"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                seretAwal.current = koordinatRelatif(e);
              }}
              onPointerMove={(e) => {
                if (!seretAwal.current) return;
                const pos = koordinatRelatif(e);
                setPratinjau(normalisasiKotak(seretAwal.current.x, seretAwal.current.y, pos.x, pos.y, 0.005));
              }}
              onPointerUp={(e) => {
                if (!seretAwal.current) return;
                const pos = koordinatRelatif(e);
                const baru = normalisasiKotak(seretAwal.current.x, seretAwal.current.y, pos.x, pos.y);
                seretAwal.current = null;
                setPratinjau(null);
                if (baru) {
                  setKotak((prev) => [...prev, baru]);
                  setStatusUnduh(false);
                }
              }}
              onPointerCancel={() => {
                seretAwal.current = null;
                setPratinjau(null);
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted">
            <span>{kotak.length > 0 ? `${kotak.length} area disensor` : "Belum ada area disensor (opsional)"}</span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={kotak.length === 0}
                onClick={() => setKotak((prev) => prev.slice(0, -1))}
                className="h-9 rounded-full border border-line px-3 text-[13px] font-medium text-text hover:border-steel disabled:opacity-40"
              >
                Urungkan
              </button>
              <button
                type="button"
                disabled={kotak.length === 0}
                onClick={() => setKotak([])}
                className="h-9 rounded-full border border-line px-3 text-[13px] font-medium text-text hover:border-steel disabled:opacity-40"
              >
                Reset sensor
              </button>
              <button
                type="button"
                onClick={() => {
                  setFoto(null);
                  setKotak([]);
                  setPratinjau(null);
                  setStatusUnduh(false);
                }}
                className="h-9 rounded-full border border-line px-3 text-[13px] font-medium text-muted hover:border-steel hover:text-text"
              >
                Hapus foto
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={unduhBersih} disabled={sedangUnduh}>
              {sedangUnduh ? "Menyiapkan…" : "Unduh foto bersih (.jpg)"}
            </Button>
            {statusUnduh && (
              <span role="status" className="text-[13px] text-ok">
                Siap dilampirkan di lapor.go.id
              </span>
            )}
          </div>
        </div>
      )}

      {galat && (
        <p role="alert" className="mt-2 text-[13px] text-bad">
          {galat}
        </p>
      )}
    </div>
  );
}
