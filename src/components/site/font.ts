import localFont from "next/font/local";

/*
 * The site frame's own font, two subsets made by scripts/brand/gen-site-font.py. Only the frame uses it: demos, kits and
 * /preview keep the system font (`.site-demo` resets to it). The second file is fetched only by a page with accents.
 */
const latin = localFont({
  src: "../../fonts/stage-sans-latin.woff2",
  weight: "400 700",
  display: "swap",
  variable: "--site-font-latin",
  declarations: [
    { prop: "font-stretch", value: "75% 100%" },
    { prop: "unicode-range", value: "U+20-7E, U+A0, U+A9, U+B7, U+D7, U+2013-2014, U+2018-2019, U+201C-201D, U+2022, U+2026, U+2190-2193, U+2197" },
  ],
});
const vietnamese = localFont({
  src: "../../fonts/stage-sans-vietnamese.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  variable: "--site-font-vietnamese",
  declarations: [
    { prop: "font-stretch", value: "75% 100%" },
    { prop: "unicode-range", value: "U+C0-D6, U+D8-F6, U+F8-FF, U+102-103, U+110-111, U+128-129, U+168-169, U+1A0-1A1, U+1AF-1B0, U+300-323, U+20AB, U+1EA0-1EF9" },
  ],
});

/** The classes that make the two fonts available; `.site` in site.css uses them. */
export const SITE_FONT = `${latin.variable} ${vietnamese.variable}`;
