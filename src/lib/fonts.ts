import localFont from "next/font/local";

// The supplied latin subsets cover Dutch, English and German, including Å.
export const fontKop = localFont({
  src: "../fonts/young-serif-400-latin.woff2",
  weight: "400",
  variable: "--font-kop",
  display: "swap",
});

export const fontTekst = localFont({
  src: "../fonts/figtree-latin.woff2",
  weight: "300 900",
  variable: "--font-source",
  display: "swap",
});

export const FONT_KLASSEN = `${fontKop.variable} ${fontTekst.variable}`;
