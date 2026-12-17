export type Tema = "terang" | "gelap";

export const TEMA_KEY = "satunama:v1:tema";

const WARNA_STATUS_BAR: Record<Tema, string> = {
  terang: "#f7fbfd",
  gelap: "#121d24",
};

function sinkronThemeColor(t: Tema) {
  if (typeof document === "undefined") return;
  const warna = WARNA_STATUS_BAR[t];
  let tag = document.querySelector<HTMLMetaElement>('meta[name="theme-color"][data-tema-aktif]');
  if (!tag) {
    tag = document.createElement("meta");
    tag.name = "theme-color";
    tag.setAttribute("data-tema-aktif", "1");
    document.head.appendChild(tag);
  }
  tag.content = warna;
}

/*
 * Dipasang di <head> sebelum halaman dilukis agar tema tidak berkedip dan warna status bar ponsel
 * langsung cocok dengan tema aktif (termasuk saat warga memilih tema berbeda dari setelan OS).
 * Urutan: ?tema= di URL, pilihan tersimpan, lalu preferensi sistem.
 */
export const THEME_SCRIPT = `(function(){try{var d=document.documentElement,t=null;var m=location.search.match(/[?&]tema=(terang|gelap)/);if(m)t=m[1];if(!t)t=localStorage.getItem("${TEMA_KEY}");if(t!=="terang"&&t!=="gelap")t=matchMedia("(prefers-color-scheme: dark)").matches?"gelap":"terang";d.setAttribute("data-tema",t);var mt=document.createElement("meta");mt.name="theme-color";mt.setAttribute("data-tema-aktif","1");mt.content=t==="gelap"?"#121d24":"#f7fbfd";document.head.appendChild(mt);}catch(e){}})();`;

export function readTema(): Tema {
  if (typeof document === "undefined") return "terang";
  return document.documentElement.getAttribute("data-tema") === "gelap" ? "gelap" : "terang";
}

export function writeTema(t: Tema) {
  document.documentElement.setAttribute("data-tema", t);
  sinkronThemeColor(t);
  try {
    localStorage.setItem(TEMA_KEY, t);
  } catch {
    /* penyimpanan diblokir: tema tetap berlaku untuk sesi ini */
  }
}
