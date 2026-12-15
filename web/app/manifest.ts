import type { MetadataRoute } from "next";

/* Manifest PWA (HANDOFF-fitur-v1.2-fe §3.3): bisa dipasang di layar utama ponsel dan dibuka saat sinyal lemah. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Satu Nama",
    short_name: "Satu Nama",
    description: "Cek beda nama di dokumenmu, urutan kantor, checklist berkas, dan draf surat. Prototipe Techcomfest 2027, bukan situs resmi pemerintah.",
    lang: "id",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f7fbfd",
    theme_color: "#f7fbfd",
    categories: ["utilities", "government"],
    icons: [
      { src: "/pwa/ikon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa/ikon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa/ikon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/pwa/ikon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Berkas & surat", url: "/cek/berkas" },
      { name: "Rute kantor", url: "/cek/rute" },
      { name: "Progres saya", url: "/progres" },
    ],
  };
}
