#!/usr/bin/env node
/**
 * Style tags per item page. The ones only an eye can give (role, family, energy, hue, slot…) are written by hand in
 * content/style-tags.ts, one line per page; this script checks them and measures the rest from the item's sources into
 * content/style.generated.ts (never edit it; `pnpm gen` runs this):
 *
 *   themable  full    (almost) every colour comes from the theme
 *             accent  theme colours plus some of its own
 *             fixed   its own colours: a preset does not change it
 *   shape     token   borders and shadows read --su-border-w and --su-shadow-*, so a preset can set them
 *             fixed   borders and shadows are the item's own
 *
 *   node scripts/gen-style-tags.mjs                    check, and write the measured fields
 *   node scripts/gen-style-tags.mjs --strict           also stop when a page has no line in style-tags.ts
 *   node scripts/gen-style-tags.mjs --suggest <slug>   print a line to start from: look at the item, correct it, paste it
 *
 * Stops when a line names no page, holds a value outside the lists below, is a signature without family or energy,
 * lacks `hue` where the item is `fixed`, or lacks `slot` where the item belongs on a page (SLOTTED).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ITEMS = path.join(ROOT, "content/items");
const load = async (file) => import(pathToFileURL(path.join(ROOT, file)).href);
const { values: opt } = parseArgs({ options: { strict: { type: "boolean", default: false }, suggest: { type: "string" } } });

/** The values of the types in content/types.ts. */
const ENUM = {
  role: ["neutral", "signature"],
  family: ["clean", "glow", "instrument", "retro-tech", "editorial", "game", "ink"],
  energy: ["quiet", "lively", "showpiece"],
  hue: ["violet-blue", "green", "warm", "mono", "multi"],
  modeLock: ["light", "dark"],
  needsPhoto: [true],
  slot: ["page", "shell", "nav", "hero", "background", "text-accent", "logos", "features", "showcase", "stats", "social-proof", "pricing", "compare", "faq", "cta", "newsletter", "footer", "auth", "blog", "docs", "changelog", "contact", "team", "legal", "error", "commerce", "learning", "community"],
};
/** Categories whose items are parts of a page, so a kit has to know where they go. Templates too, whatever their category. */
const SLOTTED = new Set(["Marketing", "Landing pages", "Layout", "Backgrounds", "Text Animation"]);

/** Corrections to `themable`, read by hand where counting colours gets it wrong. */
const FIX = {
  // The literals are masks, or the grey a token is resolved from: what shows is a theme colour.
  ...Object.fromEntries(["contours", "flickering-grid", "in-view-title", "light-rays", "lenticular-print", "perspective-grid", "progressive-blur", "rain-field", "topo-background", "video-ambient", "voice-visualizer"].map((s) => [s, "full"])),
  // The literals are the presets, or the papers, it offers, not its look.
  "theme-customizer": "full",
  "reading-comfort": "full",
  // Theme surfaces and text; the literals are data colours (categories, priorities, syntax, a picker's scale) or variants to ask for.
  ...Object.fromEntries(["agent-cli", "color-picker", "content-table", "cube-field", "pixel-wave", "priority-bars", "shine-border", "template-invoices", "template-revenue-dashboard", "word-rotate"].map((s) => [s, "accent"])),
};

/* ── Measuring ── */
const HUES = "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const UTILITY = "bg|text|border|from|via|to|ring|fill|stroke|shadow|outline|decoration|accent|caret|divide|placeholder|border-[trblxy]";
const TOKEN = "background|foreground|primary|primary-foreground|secondary|muted|muted-foreground|accent|card|popover|border|input|ring|destructive|chart-\\d|su-brand|sidebar[\\w-]*|card-foreground|popover-foreground|accent-foreground|secondary-foreground";
const PALETTE_CLASS = new RegExp(`\\b(?:${UTILITY})-(?:${HUES})-\\d{2,3}\\b`, "g");
const TOKEN_READ = new RegExp(`var\\(--(?:${TOKEN})\\b|\\b(?:${UTILITY})-(?:${TOKEN})\\b`, "g");
const LITERAL = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\b(?:rgba?|hsla?|oklch|oklab|lch|lab|hwb)\(\s*(?!var\()/g;

/** Colours written out in the source; a var() fallback and a "#" inside a word or URL are not. */
function literalColours(src) {
  let n = 0;
  for (const m of src.matchAll(LITERAL)) {
    const before = src.slice(Math.max(0, m.index - 40), m.index);
    if (!/var\(--[\w-]+,\s*$/.test(before) && !(m[0][0] === "#" && /[\w&]$/.test(before))) n++;
  }
  return n;
}

function measure(slug, src) {
  const literals = literalColours(src);
  const tokens = src.match(TOKEN_READ)?.length ?? 0;
  // Palette classes are mostly status colours (green for fine, red for an error), so they only take an item off `full`.
  const palette = src.match(PALETTE_CLASS)?.length ?? 0;
  const counted = literals <= 2 && palette <= 5 ? "full" : (literals >= 8 && literals > tokens) || (literals >= 3 && tokens <= 2) ? "fixed" : "accent";
  return { themable: FIX[slug] ?? counted, shape: /var\(--su-(?:border-w|shadow-)/.test(src) ? "token" : "fixed" };
}

/* ── Pages ── */
const registry = new Map(JSON.parse(fs.readFileSync(path.join(ROOT, "registry.json"), "utf8")).items.map((i) => [i.name, i]));
const pages = new Map();
for (const slug of fs.readdirSync(ITEMS).sort()) {
  if (!fs.existsSync(path.join(ITEMS, slug, "meta.ts"))) continue;
  const meta = (await load(`content/items/${slug}/meta.ts`)).default;
  if (meta.section === "Docs" || meta.section === "Unlisted") continue;
  const files = new Set(meta.registry.flatMap((name) => registry.get(name)?.files ?? []).map((f) => f.path));
  const src = [...files].filter((f) => /\.(tsx?|css)$/.test(f)).map((f) => fs.readFileSync(path.join(ROOT, f), "utf8")).join("\n");
  pages.set(slug, { slotted: SLOTTED.has(meta.category) || meta.section === "Templates", template: meta.section === "Templates", category: meta.category, ...measure(slug, src) });
}

if (opt.suggest) {
  const page = pages.get(opt.suggest);
  if (!page) throw new Error(`gen-style-tags: no listed page "${opt.suggest}" in content/items`);
  const slot = page.template ? "page" : { Backgrounds: "background", "Text Animation": "text-accent" }[page.category] ?? (page.slotted ? "…" : undefined);
  // An item with colours of its own, or made to be looked at, is worth a second look before it is called neutral.
  const signature = page.themable === "fixed" || ["Backgrounds", "Effects", "Illustrations"].includes(page.category);
  const fields = [`role: "${signature ? "signature" : "neutral"}"`, ...(signature ? ['family: ["…"]', 'energy: "…"'] : []), ...(page.themable === "fixed" ? ['hue: "…"'] : []), ...(slot ? [`slot: ["${slot}"]`] : [])];
  console.log(`  "${opt.suggest}": { ${fields.join(", ")} },`);
  console.log(`\n${page.category || "no category"}; measured themable: ${page.themable}. The fields and their values: StyleTag in content/types.ts.`);
  process.exit(0);
}

/* ── Checks ── */
const { STYLE_TAGS } = await load("content/style-tags.ts");
const errors = [];
for (const [slug, tag] of Object.entries(STYLE_TAGS)) {
  const page = pages.get(slug);
  const fail = (msg) => errors.push(`${slug}: ${msg}`);
  if (!page) {
    fail("has a tag but no listed page in content/items");
    continue;
  }
  for (const [key, value] of Object.entries(tag)) {
    if (key === "note") continue;
    if (!ENUM[key]) fail(`unknown field "${key}"`);
    else for (const v of [value].flat()) if (!ENUM[key].includes(v)) fail(`${key} "${v}" is not one of ${ENUM[key].join(", ")}`);
  }
  if (!tag.role) fail("needs role");
  if (tag.family && (tag.family.length < 1 || tag.family.length > 2)) fail("family takes one or two");
  if (tag.role === "signature" && !(tag.family && tag.energy)) fail("a signature item needs family and energy");
  if (page.themable === "fixed" && !tag.hue) fail("keeps its own colours (themable: fixed), so it needs hue");
  if (page.slotted && !tag.slot?.length) fail(`needs slot (${page.template ? "a template" : page.category})`);
}
const missing = [...pages.keys()].filter((slug) => !Object.hasOwn(STYLE_TAGS, slug));
if (missing.length) {
  const msg = `no line in content/style-tags.ts for ${missing.join(", ")}. Start from: node scripts/gen-style-tags.mjs --suggest ${missing[0]}`;
  if (opt.strict) errors.push(msg);
  else console.warn(`gen-style-tags: ${msg}`);
}
if (errors.length) {
  console.error(`gen-style-tags:\n${errors.map((e) => `  ${e}`).join("\n")}`);
  process.exit(1);
}

const body = [...pages].map(([slug, p]) => `  ${JSON.stringify(slug)}: { themable: "${p.themable}", shape: "${p.shape}" },`).join("\n");
fs.writeFileSync(
  path.join(ROOT, "content/style.generated.ts"),
  `// GENERATED by scripts/gen-style-tags.mjs - do not edit. Run \`pnpm gen\`.
import type { StyleMeasure } from "./types";

/** What the item's sources say about its colours and shapes, per listed page. */
export const STYLE_MEASURES: Record<string, StyleMeasure> = {
${body}
};
`,
);
const signatures = Object.values(STYLE_TAGS).filter((t) => t.role === "signature").length;
console.log(`style: ${pages.size} pages, ${signatures} signature, ${[...pages.values()].filter((p) => p.themable === "fixed").length} with fixed colours, ${missing.length} untagged`);
