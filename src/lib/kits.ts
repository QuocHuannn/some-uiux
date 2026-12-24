/** Server side of the style kits' pages: what content/kits.ts, the lock and registry.json say about each kit. */
import { KIT_FONTS, KITS, type Kit, type KitScreen, type SiteType } from "@/content/kits";
import { KIT_STATES, KITS_LIVE, type KitLabel } from "@/content/kits.generated";
import kitLock from "@/content/kits.lock.json";
import type { StyleFamily, StyleSlot } from "@/content/types";
import { THEME_PRESETS, themeCss } from "@/components/ui/some-uiux/theme-customizer/theme-presets";
import registry from "../../registry.json";
import { releaseDate } from "./docs";
import type { KitShot } from "./kit-paths";

export { KITS_LIVE };

/** The part of a signature (scripts/kits-sign.mjs) the site shows. */
interface Signature {
  rubric: string;
  signedBy: string;
  signedAt: string;
  fontBytes: number;
}
const LOCK: Record<string, Signature | undefined> = kitLock;

/** A kind of site: its chip, its own page's title, how a prompt says it, and the templates for it. */
export const SITE_TYPES: Record<SiteType, { label: string; title: string; ask: string; templates: string }> = {
  "saas-landing": { label: "Landing page", title: "Landing page kits", ask: "landing page", templates: "product-sites" },
  "ai-app": { label: "AI product", title: "AI product kits", ask: "AI product site", templates: "ai-products" },
  dashboard: { label: "Dashboard", title: "Dashboard kits", ask: "dashboard", templates: "dashboards" },
  "dev-tool": { label: "Developer tool", title: "Developer tool kits", ask: "developer tool site", templates: "product-sites" },
  docs: { label: "Docs site", title: "Docs site kits", ask: "docs site", templates: "docs-and-help" },
  shop: { label: "Online shop", title: "Online shop kits", ask: "online shop", templates: "online-stores" },
  portfolio: { label: "Portfolio", title: "Portfolio kits", ask: "portfolio", templates: "portfolios" },
  learning: { label: "Courses", title: "Course and learning kits", ask: "course site", templates: "courses" },
};
/** "a dashboard", "an AI product site". */
export const oneOf = (type: SiteType) => `${/^[aeio]/i.test(SITE_TYPES[type].ask) ? "an" : "a"} ${SITE_TYPES[type].ask}`;
export const SITE_TYPE_IDS = Object.keys(SITE_TYPES) as SiteType[];

/** A style family as a sentence names it. */
export const FAMILY_NAMES: Record<StyleFamily, string> = {
  clean: "plain and quiet pieces",
  glow: "glowing light and gradients",
  instrument: "hardware and dials",
  "retro-tech": "terminals and dithered dots",
  editorial: "magazine and serif pages",
  game: "game pieces",
  ink: "ink and paper",
};

const SLOT_NAMES: Partial<Record<StyleSlot, string>> = {
  page: "Whole page",
  nav: "Navigation",
  "text-accent": "Headline",
  "social-proof": "Quotes",
  faq: "Questions",
  cta: "Last call",
  docs: "Docs and code",
};
/** A place on the page as people call it. */
export const slotName = (slot: StyleSlot) => SLOT_NAMES[slot] ?? `${slot[0].toUpperCase()}${slot.slice(1).replaceAll("-", " ")}`;

export const getKit = (id: string): Kit | undefined => KITS.find((k) => k.id === id);
export const labelOf = (kit: Kit): KitLabel => KIT_STATES[kit.id].label;
export const isSigned = (kit: Kit) => labelOf(kit) !== "draft";
export const signedKits = (): Kit[] => KITS.filter(isSigned);
/** Whether search engines may list a kit's page. */
export const isListed = (kit: Kit) => KITS_LIVE && isSigned(kit);
/** The signature, for a kit that shows. */
export const signatureOf = (kit: Kit) => (isSigned(kit) ? LOCK[kit.id] : undefined);
/** Whether its pages show photos of this site, which an install does not bring. */
export const hasDemoPictures = (kit: Kit) => Boolean(KIT_STATES[kit.id].demoPictures);
export const signedOn = (kit: Kit) => releaseDate(signatureOf(kit)?.signedAt ?? "1970-01-01");

interface RegistryItem {
  name: string;
  files?: { path: string; target?: string }[];
}
const kitItem = (kit: Kit) => (registry.items as RegistryItem[]).find((i) => i.name === `kit-${kit.id}`);
/** Kits whose pages are written, and so are in registry.json: the ones that have a page here. */
export const builtKits = (): Kit[] => KITS.filter(kitItem);
/** The kit's own files where the CLI puts them, from the project's root (or src/). */
export const kitTargets = (kit: Kit): string[] => (kitItem(kit)?.files ?? []).map((f) => f.target ?? f.path);

/** The file a screen is installed as, and the component it exports: the naming content/kits.ts describes. */
export function screenImport(kit: Kit, screen: KitScreen): { file: string; component: string } {
  const name = screen === kit.screens[0] ? `${kit.id}-page` : `${kit.id}-${screen.id}`;
  return { file: `components/ui/some-uiux/kits/${kit.id}/${name}`, component: name.replace(/(?:^|-)([a-z0-9])/g, (_, c: string) => c.toUpperCase()) };
}

export const picksOf = (kit: Kit): string[] => [...new Set(kit.screens.flatMap((s) => s.sections.map((x) => x.pick)))];

/** The kit's fonts, each once. */
export const fontsOf = (kit: Kit) =>
  [...new Set(Object.values(kit.fonts))].map((id) => ({ name: KIT_FONTS[id].import.replaceAll("_", " "), license: KIT_FONTS[id].license }));

/** Every checked picture of the kit's screens. */
export const shotsOf = (kit: Kit): KitShot[] =>
  kit.screens.flatMap((s) => [undefined, ...(kit.altPresets ?? [])].flatMap((preset) => ([1280, 390] as const).flatMap((width) => kit.modes.map((mode) => ({ screen: s.id, width, mode, preset })))));

/** One of the kit's themes: its name, and the CSS that replaces the installed one. */
export function themeOf(kit: Kit, id: string): { id: string; name: string; css: string } {
  const preset = THEME_PRESETS.find((p) => p.id === id)!;
  const css = themeCss({ ...preset, light: { ...preset.light, ...kit.tokens?.light }, dark: { ...preset.dark, ...kit.tokens?.dark } }, { radius: preset.radius, scale: 1 });
  return { id, name: preset.name, css };
}

/** The kits an item is in, for its page. */
export const kitsWith = (slug: string): Kit[] => (KITS_LIVE ? signedKits().filter((k) => picksOf(k).includes(slug)) : []);

/** What a kit's card shows. */
export interface KitCardData {
  id: string;
  name: string;
  tagline: string;
  type: SiteType;
  typeLabel: string;
  label: KitLabel;
  items: number;
  fonts: string;
  screen: string;
}
export const cardOf = (kit: Kit): KitCardData => ({
  id: kit.id,
  name: kit.name,
  tagline: kit.tagline,
  type: kit.siteType,
  typeLabel: SITE_TYPES[kit.siteType].label,
  label: labelOf(kit),
  items: picksOf(kit).length,
  fonts: fontsOf(kit).map((f) => f.name).join(", "),
  screen: kit.screens[0].id,
});
