"use client";

import { useEffect, useRef } from "react";

/*
 * Widget Cloudflare Turnstile (anti-spam laporan, plan/08 K-05). Skrip dimuat sekali dari challenges.cloudflare.com
 * (diizinkan di CSP next.config.ts) dan widget dirender eksplisit. Mode "interaction-only": widget tidak tampil
 * kecuali Cloudflare perlu menantang pengguna, jadi tampilan Lapor tidak berubah untuk kebanyakan orang.
 * Token hanya bukti lolos tantangan; isinya tidak memuat data laporan. Server memverifikasi token ke siteverify.
 */

// TODO(pemilik proyek): isi NEXT_PUBLIC_TURNSTILE_SITE_KEY dengan site key asli dari dashboard Cloudflare.
// Tanpa itu dipakai site key uji resmi Cloudflare, yang tokennya ditolak server ber-secret asli.
const SITE_KEY_UJI = "1x00000000000000000000AA";
export const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || SITE_KEY_UJI;

const SKRIP = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

interface TurnstileApi {
  render: (el: HTMLElement, opsi: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
}
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let muat: Promise<TurnstileApi> | null = null;
function muatSkrip(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  muat ??= new Promise((ok, gagal) => {
    const s = document.createElement("script");
    s.src = SKRIP;
    s.async = true;
    s.onload = () => (window.turnstile ? ok(window.turnstile) : gagal(new Error("turnstile")));
    s.onerror = () => {
      muat = null;
      gagal(new Error("turnstile"));
    };
    document.head.appendChild(s);
  });
  return muat;
}

/**
 * `reset` berubah nilainya untuk meminta token baru (token Turnstile sekali pakai: setelah dikirim, gagal atau
 * berhasil, token lama tidak berlaku lagi).
 */
export function Turnstile({ onToken, reset }: { onToken: (token: string | null) => void; reset: number }) {
  const wadah = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const kabar = useRef(onToken);
  useEffect(() => {
    kabar.current = onToken;
  }, [onToken]);

  useEffect(() => {
    let batal = false;
    muatSkrip()
      .then((ts) => {
        if (batal || !wadah.current || widget.current) return;
        widget.current = ts.render(wadah.current, {
          sitekey: SITE_KEY,
          appearance: "interaction-only",
          language: "id",
          theme: document.documentElement.dataset.tema === "gelap" ? "dark" : "light",
          callback: (t: string) => kabar.current(t),
          "expired-callback": () => kabar.current(null),
          "error-callback": () => kabar.current(null),
        });
      })
      .catch(() => kabar.current(null));
    return () => {
      batal = true;
      if (widget.current) window.turnstile?.remove(widget.current);
      widget.current = null;
    };
  }, []);

  useEffect(() => {
    if (reset && widget.current) {
      kabar.current(null);
      window.turnstile?.reset(widget.current);
    }
  }, [reset]);

  return <div ref={wadah} className="empty:hidden" />;
}
