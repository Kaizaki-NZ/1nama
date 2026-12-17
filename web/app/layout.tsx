import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Onest } from "next/font/google";
import { Providers } from "@/components/motion/Providers";
import { StatusLuring } from "@/components/ui/StatusLuring";
import { SITE_NAME, SITE_URL } from "@/lib/situs";
import { THEME_SCRIPT } from "@/lib/tema";
import "./globals.css";

const onest = Onest({ variable: "--font-onest", subsets: ["latin"], display: "swap" });
const mono = JetBrains_Mono({ variable: "--font-jb", subsets: ["latin"], weight: ["400", "500"], display: "swap" });

const DESKRIPSI =
  "Bandingkan nama di KTP-el, ijazah, dan BPJS dengan Akta dan KK. Lihat huruf yang beda, kantor yang dituju, dan biayanya. Diproses di perangkatmu.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: { default: "Satu Nama · cek beda nama di dokumenmu", template: "%s · Satu Nama" },
  description: DESKRIPSI,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: SITE_NAME,
    url: "/",
    title: "Satu Nama · cek beda nama di dokumenmu",
    description: DESKRIPSI,
  },
  twitter: { card: "summary", title: "Satu Nama · cek beda nama di dokumenmu", description: DESKRIPSI },
  formatDetection: { telephone: false, address: false, email: false },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7fbfd" },
    { media: "(prefers-color-scheme: dark)", color: "#121d24" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" data-tema="terang" className={`${onest.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        {/* Teks skrip statis milik kita sendiri, bukan masukan pengguna. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="bg-bg text-text">
        <a
          href="#isi"
          className="sr-only-focusable fixed left-4 top-2 z-[200] rounded-full bg-accent px-4 py-2 font-medium text-on-accent"
        >
          Lewati ke konten
        </a>
        <Providers>{children}</Providers>
        <StatusLuring />
      </body>
    </html>
  );
}
