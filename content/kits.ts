import type { StyleFamily, StyleHue, StyleSlot } from "./types";

/**
 * The style kits: a kind of site × a style × a preset × fonts × one item per place on the page, put together as real
 * pages in registry/some-uiux/ui/some-uiux/kits/<id>/. Everything about a kit comes from here: scripts/gen-kits.mjs
 * checks it and writes the registry entries, scripts/kits-shoot.mjs takes the pictures it is judged by, and
 * scripts/kits-sign.mjs records the signature in content/kits.lock.json.
 *
 * Pages: a kit's first screen is `<id>-page.tsx`, every other one `<id>-<screen>.tsx`, each exporting a component named
 * like its file (`ClearLaunchPage`). Everything else in the folder is installed with them.
 */
export type SiteType = "saas-landing" | "ai-app" | "dashboard" | "docs" | "shop" | "portfolio" | "learning" | "dev-tool";
export type FontId = "inter" | "jetbrains-mono" | "space-grotesk";
export type KitMode = "light" | "dark";

export interface KitSection {
  slot: StyleSlot;
  /** The item's page slug, which is also its registry name. */
  pick: string;
  why: string;
  /** Fits here but is not on the page; it is installed all the same. */
  optional?: boolean;
}

export interface KitScreen {
  id: string;
  title: string;
  /** What is pictured: the whole page (landing pages), or one window of it (apps that fill the window). */
  capture: "full" | "viewport";
  sections: KitSection[];
}

export interface Kit {
  id: string;
  name: string;
  tagline: string;
  siteType: SiteType;
  family: StyleFamily;
  /** `draft` shows nowhere. `release` and `beta` need a signature. */
  status: "release" | "beta" | "draft";
  lot: "A" | "B";
  /** A theme customizer preset id. */
  preset: string;
  /** Another preset the kit is pictured and signed under. */
  altPresets?: [string];
  bestMode: KitMode;
  modes: KitMode[];
  /** Theme variables on top of the preset, without the leading "--". */
  tokens?: { theme?: Record<string, string>; light?: Record<string, string>; dark?: Record<string, string> };
  /** Two families at most. `body` is the heading's font when left out. */
  fonts: { heading: FontId; body?: FontId; mono?: FontId };
  /** Fixed colours an item may bring in besides the preset's. */
  hues: StyleHue[];
  screens: KitScreen[];
  /** The one or two picks with a look of their own. */
  accents: string[];
  /** Picks that differ from themselves between two runs: the kit then never keeps its signature by itself. None so far. */
  noisy?: string[];
  doNotMix: { slugs: string[]; families: StyleFamily[]; note: string };
  /** What the kit does not cover yet. */
  gaps?: string[];
}

export interface KitFont {
  /** The CSS font-family an install without next/font writes. */
  family: string;
  /** The font's name in next/font/google. */
  import: string;
  /** The variable its registry item sets by default; a kit that uses it in another role gets an item of its own for that. */
  variable: "--font-sans" | "--font-heading" | "--font-mono";
  /** With "vietnamese", which every kit font has to have. */
  subsets: string[];
  /** The npm package an install without next/font uses. */
  dependency: string;
  license: "OFL-1.1" | "Apache-2.0";
}

/** The site loads the same fonts in src/app/kits/fonts.ts. */
export const KIT_FONTS: Record<FontId, KitFont> = {
  inter: { family: "'Inter Variable', sans-serif", import: "Inter", variable: "--font-sans", subsets: ["latin", "latin-ext", "vietnamese"], dependency: "@fontsource-variable/inter", license: "OFL-1.1" },
  "jetbrains-mono": { family: "'JetBrains Mono Variable', monospace", import: "JetBrains_Mono", variable: "--font-mono", subsets: ["latin", "latin-ext", "vietnamese"], dependency: "@fontsource-variable/jetbrains-mono", license: "OFL-1.1" },
  "space-grotesk": { family: "'Space Grotesk Variable', sans-serif", import: "Space_Grotesk", variable: "--font-heading", subsets: ["latin", "latin-ext", "vietnamese"], dependency: "@fontsource-variable/space-grotesk", license: "OFL-1.1" },
};

/** The main button in the page's ink, for a preset whose own colour is a middle grey. */
const ONE_INK_BUTTON = { primary: "var(--foreground)", "primary-foreground": "var(--background)" };
export const KITS: Kit[] = [
  {
    id: "clear-launch",
    name: "Clear Launch",
    tagline: "A calm blue and white landing page for a product you can explain in one line.",
    siteType: "saas-landing",
    family: "clean",
    status: "draft",
    lot: "A",
    preset: "blue-minimal",
    bestMode: "light",
    modes: ["light", "dark"],
    fonts: { heading: "inter" },
    hues: ["violet-blue"],
    screens: [
      {
        id: "home",
        title: "Home",
        capture: "full",
        sections: [
          { slot: "nav", pick: "site-header", why: "A quiet bar that keeps the one call to action in reach." },
          { slot: "hero", pick: "hero", why: "One claim, one button, and room for the globe under it." },
          { slot: "showcase", pick: "hero-globe", why: "The page's only show: it says worldwide without a paragraph about it." },
          { slot: "background", pick: "dot-spotlight", why: "A dot grid that wakes under the pointer, for a hero without the globe.", optional: true },
          { slot: "logos", pick: "logo-cloud", why: "Names in grey, so they back the claim up without competing with it." },
          { slot: "features", pick: "feature-grid", why: "What it does, in even columns on hairlines." },
          { slot: "features", pick: "bento-section", why: "Shows parts of the product instead of describing them." },
          { slot: "stats", pick: "stats-band", why: "A few real numbers, each with the line behind it." },
          { slot: "social-proof", pick: "testimonials", why: "Short quotes with a name and a role." },
          { slot: "pricing", pick: "pricing-plans", why: "Plans side by side with one of them marked." },
          { slot: "faq", pick: "faq-section", why: "The questions that stop a purchase, answered on the page." },
          { slot: "cta", pick: "cta-section", why: "The same button once more, for whoever read this far." },
          { slot: "footer", pick: "footer-columns", why: "Plain columns of links." },
        ],
      },
    ],
    accents: ["hero-globe"],
    doNotMix: { slugs: [], families: ["glow", "retro-tech", "editorial"], note: "No auroras, mesh gradients or orbs, no dither or terminals, no serif landing pages: the calm is the style." },
  },
  {
    id: "back-office",
    name: "Back Office",
    tagline: "A grey, dense admin that people can work in all day.",
    siteType: "dashboard",
    family: "clean",
    status: "draft",
    lot: "A",
    preset: "graphite",
    bestMode: "light",
    modes: ["light", "dark"],
    // The preset's mid-grey button reads as switched off beside the lamps.
    tokens: { light: ONE_INK_BUTTON, dark: ONE_INK_BUTTON },
    fonts: { heading: "inter", mono: "jetbrains-mono" },
    hues: ["mono", "warm"],
    screens: [
      {
        id: "overview",
        title: "Overview",
        capture: "viewport",
        sections: [
          { slot: "shell", pick: "app-shell", why: "The frame of every screen: pages on the left, search and account on top." },
          { slot: "nav", pick: "command-menu", why: "Every page and action one shortcut away." },
          { slot: "nav", pick: "user-menu", why: "Who is signed in, and the way out." },
          { slot: "stats", pick: "annunciator", why: "A lamp panel shows a fault from across the room." },
        ],
      },
      {
        id: "records",
        title: "Records",
        capture: "viewport",
        sections: [
          { slot: "showcase", pick: "data-table", why: "Sort, filter and act on rows without leaving the page." },
          { slot: "stats", pick: "chart", why: "The trend above the rows it is made of." },
          { slot: "text-accent", pick: "badge", why: "The state of a row in one word, coloured only when it needs someone." },
        ],
      },
      {
        id: "settings",
        title: "Settings",
        capture: "viewport",
        sections: [
          { slot: "shell", pick: "settings-layout", why: "Sections on the left, one form at a time." },
          { slot: "features", pick: "toggle-lever", why: "A heavy switch for the settings that stop something." },
        ],
      },
    ],
    accents: ["annunciator", "toggle-lever"],
    doNotMix: { slugs: ["text-animate", "word-rotate"], families: ["game", "glow", "ink"], note: "No moving backgrounds, no animated text, no game pieces: nothing moves unless the data did." },
    gaps: ["Sign-in (auth-card)", "Error pages (error-pages)", "A revenue screen (template-revenue-dashboard)"],
  },
  {
    id: "dot-matrix",
    name: "Dot Matrix",
    tagline: "Mono type and dithered greys for a developer tool or an API.",
    siteType: "dev-tool",
    family: "retro-tech",
    status: "draft",
    lot: "A",
    preset: "graphite",
    altPresets: ["terminal-green"],
    bestMode: "dark",
    modes: ["light", "dark"],
    tokens: { light: ONE_INK_BUTTON, dark: ONE_INK_BUTTON },
    fonts: { heading: "jetbrains-mono", body: "inter", mono: "jetbrains-mono" },
    hues: ["mono", "green"],
    screens: [
      {
        id: "home",
        title: "Home",
        capture: "full",
        sections: [
          { slot: "nav", pick: "site-header", why: "Its transparent bar sits over the wave." },
          { slot: "hero", pick: "hero", why: "Left-aligned, so the headline reads like a line of output." },
          { slot: "background", pick: "dither-wave", why: "A wave in one ink sets the whole tone." },
          { slot: "text-accent", pick: "split-flap-text", why: "The headline's changing word on a departure board." },
          { slot: "features", pick: "sdk-quickstart", why: "Install, call, response: the product in three steps." },
          { slot: "docs", pick: "code-block", why: "Real code where a landing page would put a picture." },
          { slot: "showcase", pick: "typewriter-terminal", why: "A session typing itself out shows what a run looks like." },
          { slot: "features", pick: "feature-grid", why: "Numbered columns on hairlines." },
          { slot: "stats", pick: "dither-heatmap", why: "Uptime or load, in the same dots as the wave." },
          { slot: "pricing", pick: "pricing-plans", why: "Plans side by side with one of them marked." },
          { slot: "faq", pick: "faq-section", why: "Limits, regions and data, answered on the page." },
          { slot: "cta", pick: "cta-section", why: "The same button once more, over the end of the wave." },
          { slot: "footer", pick: "footer-status", why: "Ends on the system's status." },
        ],
      },
    ],
    accents: ["split-flap-text", "typewriter-terminal"],
    doNotMix: { slugs: ["dither-pie-chart", "dither-bar-chart", "dither-line-chart", "terminal-disintegrate"], families: ["glow"], note: "No gradients, and none of the orange dither charts; the lime terminal only goes with the Terminal preset." },
  },
  {
    id: "night-glow",
    name: "Night Glow",
    tagline: "Violet light on a deep night sky, for an AI product.",
    siteType: "ai-app",
    family: "glow",
    status: "draft",
    lot: "A",
    preset: "cosmic-night",
    bestMode: "dark",
    modes: ["light", "dark"],
    // The preset's light muted is the page colour within a shade: chosen rows would not show.
    tokens: { light: { muted: "#e8e5fb", "muted-foreground": "#5f5f7d" } },
    fonts: { heading: "space-grotesk", body: "inter" },
    hues: ["violet-blue"],
    screens: [
      {
        id: "home",
        title: "Home",
        capture: "full",
        sections: [
          { slot: "nav", pick: "site-header", why: "A quiet bar over the light." },
          { slot: "hero", pick: "hero-aurora", why: "The aurora is the first thing seen, in the preset's own violet." },
          { slot: "text-accent", pick: "aurora-text", why: "One phrase of the headline carries the light into the type." },
          { slot: "features", pick: "feature-split", why: "Copy beside a picture of the product, at a calm pace." },
          { slot: "showcase", pick: "chat-composer", why: "The product itself, ready to be typed into." },
          { slot: "showcase", pick: "aura-orb", why: "A voice made visible, once, away from the hero." },
          { slot: "pricing", pick: "pricing-card", why: "One plan, one card." },
          { slot: "social-proof", pick: "testimonials", why: "Short quotes with a name and a role." },
          { slot: "cta", pick: "cta-section", why: "The last call, on the glowing floor." },
          { slot: "background", pick: "gradient-floor", why: "Brings the hero's light back at the end of the page." },
          { slot: "footer", pick: "footer-minimal", why: "One line, so the page ends dark." },
        ],
      },
    ],
    accents: ["aurora-text", "aura-orb"],
    doNotMix: { slugs: ["light-rays", "grain-gradient", "stream-funnel", "template-aurora-landing"], families: ["instrument"], note: "One light source a page; nothing green or orange beside the violet, and no hardware." },
  },
];
