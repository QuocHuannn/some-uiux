#!/usr/bin/env node
/**
 * Motion tags per item page, for the gallery's motion facets and the clips scripts/gen-thumbs.mjs records. Writes
 * content/motion.generated.ts (never edit it; `pnpm gen` runs this):
 *
 *   animated  moves on its own, with nobody touching it (a loop, a canvas or a CSS animation that repeats)
 *   scroll    driven by scrolling (scroll position, scroll timelines, reveal as it enters the screen)
 *   pointer   follows the pointer (spotlights, tilts, magnets, trails), not plain clicks or drags
 *   canvas    draws on a <canvas> (2D)
 *   webgl     draws with WebGL
 *   3d        lays out in 3D (perspective, preserve-3d, rotations about X or Y)
 *
 * The tags are read from each item's own sources: its registry item's files (registry.json; the item named like the
 * page, else the page's first registry item) and its examples, with the corrections in FIX read by hand.
 *
 * `animated` cannot be read from source text: a requestAnimationFrame, a timer or an `infinite` animation is as often
 * a one-off measurement, a clock or a spinner in some state as a demo that moves (checked against recordings, each of
 * those signals is right for under half its items). So it is measured: `node scripts/gen-thumbs.mjs --clips-only
 * --detect --only <slugs>` records each item's first example for 3 seconds and writes the share of its picture that
 * changed to scripts/motion-recorded.json; an item at or above the threshold there is animated. An item not recorded
 * yet (new since the last run) falls back to the scan: in a motion category, or drawing on a canvas. Run
 * `node scripts/gen-motion-tags.mjs --list` to print every tag's items.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ITEMS = path.join(ROOT, "content/items");
const registry = new Map(JSON.parse(fs.readFileSync(path.join(ROOT, "registry.json"), "utf8")).items.map((i) => [i.name, i]));

/** Categories whose items are motion by nature: their first example is checked by the recording like any other. */
const MOTION_CATEGORIES = new Set(["Backgrounds", "Effects", "Text Animation", "Illustrations"]);
/**
 * Where a pointer or scroll handler is an effect rather than plumbing: elsewhere a pointermove is a menu's hover, a
 * chart's tooltip or a drag, and a scroll listener a list's edge shadow.
 */
const VISUAL = new Set([...MOTION_CATEGORIES, "Marketing", "Landing pages", "Layout", "Navigation"]);

const recordedFile = path.join(ROOT, "scripts/motion-recorded.json");
const recorded = fs.existsSync(recordedFile) ? JSON.parse(fs.readFileSync(recordedFile, "utf8")) : { threshold: 1, share: {} };
/** Corrections to the tags, read by hand: [tag, slug, true | false]. */
const FIX = [
  // Revealed as they scroll into view (an IntersectionObserver starts them), which the scan cannot tell from pausing.
  ...["ascii-image", "bento-section", "feature-trio", "highlighter", "number-ticker", "text-animate", "inspect", "template-analytics-landing", "template-desktop-app-landing", "template-meeting-notes-landing", "template-studio-landing", "template-notch-app-landing"].map((s) => ["scroll", s, true]),
  // Scroll reveal through a prop ("scroll" mode) the scan does not see.
  ["scroll", "device-frame", true],
  // A scroll listener that only keeps something in place (a light under the pointer, a tab strip's overflow arrows).
  ["scroll", "spotlight", false],
  ["scroll", "tabs", false],
  // Drags, not pointer-following: an editor's handles and a price slider.
  ["pointer", "easing-curves", false],
  ["pointer", "pricing-calculator", false],
  // Chips that lean toward the pointer, outside the effect categories.
  ["pointer", "magnet-chips", true],
  // 3D drawn in WebGL or projected by hand on a canvas or in SVG (the scan only sees CSS 3D).
  ...["hero-globe", "agent-globe", "activity-terrain", "icon-cloud", "extruded-text", "cube-field", "isometric-grid", "particle-hero", "model-orbit"].map((s) => ["3d", s, true]),
];

const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "");
const out = {};
for (const slug of fs.readdirSync(ITEMS).sort()) {
  const metaFile = path.join(ITEMS, slug, "meta.ts");
  if (!fs.existsSync(metaFile)) continue;
  const meta = read(metaFile);
  const category = meta.match(/^\s*category: "([^"]*)"/m)?.[1] ?? "";
  const firstRegistry = meta.match(/^ {2}registry: \[\s*"([^"]+)"/m)?.[1];
  const item = registry.get(slug) ?? registry.get(firstRegistry);
  const own = (item?.files ?? []).map((f) => read(path.join(ROOT, f.path))).join("\n");
  const exDir = path.join(ITEMS, slug, "examples");
  const examples = fs.existsSync(exDir) ? fs.readdirSync(exDir).filter((f) => f.endsWith(".tsx")).map((f) => read(path.join(exDir, f))).join("\n") : "";
  const src = `${own}\n${examples}`;

  const tags = new Set();
  const webgl = /getContext\(\s*["'`](?:webgl2?|experimental-webgl)/.test(src);
  if (webgl) tags.add("webgl");
  if (/getContext\(\s*["'`]2d/.test(src)) tags.add("canvas");
  if (/preserve-3d|transform-3d|transform-style|perspective\(|perspective:|\bperspective-|rotateX|rotateY|rotate-x-|rotate-y-|translateZ|translate-z-/.test(src)) tags.add("3d");
  // Following the pointer: a move handler (or the kit's pointer light) in an effect.
  if (VISUAL.has(category) && /pointermove|onPointerMove|mousemove|onMouseMove|usePointerLight/.test(own)) tags.add("pointer");
  // Driven by the page's scroll: its position or a scroll timeline, in an effect or a page part.
  if (VISUAL.has(category) && /animation-timeline|view-timeline|scroll-timeline|scrollYProgress|addEventListener\(\s*["']scroll["']|\bonScroll=/.test(own)) tags.add("scroll");
  // Moving on its own, as recorded; an item not recorded yet: a motion category or a canvas.
  const share = recorded.share[slug];
  if (share === undefined ? MOTION_CATEGORIES.has(category) || tags.has("canvas") || webgl : share >= recorded.threshold) tags.add("animated");
  for (const [tag, s, on] of FIX) {
    if (s !== slug) continue;
    if (on) tags.add(tag);
    else tags.delete(tag);
  }
  if (tags.size) out[slug] = [...tags].sort();
}

if (process.argv.includes("--list")) {
  const by = {};
  for (const [slug, tags] of Object.entries(out)) for (const t of tags) (by[t] ??= []).push(slug);
  for (const [t, slugs] of Object.entries(by)) console.log(`${t} (${slugs.length}): ${slugs.join(" ")}`);
}

const body = Object.entries(out)
  .map(([slug, tags]) => `  ${JSON.stringify(slug)}: [${tags.map((t) => JSON.stringify(t)).join(", ")}],`)
  .join("\n");
fs.writeFileSync(
  path.join(ROOT, "content/motion.generated.ts"),
  `// GENERATED by scripts/gen-motion-tags.mjs - do not edit. Run \`pnpm gen\`.
export type MotionTag = "animated" | "scroll" | "pointer" | "canvas" | "webgl" | "3d";

/** Motion tags per item page (pages without any are left out). */
export const MOTION: Record<string, MotionTag[]> = {
${body}
};
`,
);
const count = (t) => Object.values(out).filter((tags) => tags.includes(t)).length;
console.log(`motion: ${Object.keys(out).length} items tagged (animated ${count("animated")}, scroll ${count("scroll")}, pointer ${count("pointer")}, canvas ${count("canvas")}, webgl ${count("webgl")}, 3d ${count("3d")})`);
