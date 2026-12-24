import { Archivo, Fraunces, Inter, JetBrains_Mono, Nunito, Space_Grotesk } from "next/font/google";
import type { FontId } from "@/content/kits";

/*
 * The kits' fonts for the site, hosted with it; the same families and subsets as KIT_FONTS. Nothing is preloaded: a
 * preload belongs to the route, so every kit's page would fetch the fonts of all the others.
 */
const inter = Inter({ subsets: ["latin", "latin-ext", "vietnamese"], display: "swap", preload: false });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin", "latin-ext", "vietnamese"], display: "swap", preload: false });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin", "latin-ext", "vietnamese"], display: "swap", preload: false });
const fraunces = Fraunces({ subsets: ["latin", "latin-ext", "vietnamese"], display: "swap", preload: false });
const archivo = Archivo({ subsets: ["latin", "latin-ext", "vietnamese"], display: "swap", preload: false });
const nunito = Nunito({ subsets: ["latin", "latin-ext", "vietnamese"], display: "swap", preload: false });

/** The font-family of each kit font on this site. */
export const KIT_FONT_FAMILIES: Record<FontId, string> = {
  inter: inter.style.fontFamily,
  "jetbrains-mono": jetbrainsMono.style.fontFamily,
  "space-grotesk": spaceGrotesk.style.fontFamily,
  fraunces: fraunces.style.fontFamily,
  archivo: archivo.style.fontFamily,
  nunito: nunito.style.fontFamily,
};
