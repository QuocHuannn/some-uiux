/**
 * What gen-kits, kits-shoot and kits-sign share: where a kit's files are, what it is made of (as hashes) and its lock.
 *
 * A signature stands for a set of pictures. The hashes of the items, the theme and the page only tell when those
 * pictures have to be taken again: if they come out the same, the signature holds.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const load = (file) => import(pathToFileURL(path.join(ROOT, file)).href);

export const { KITS, KIT_FONTS } = await load("content/kits.ts");
export const { STYLE_TAGS } = await load("content/style-tags.ts");
export const { THEME_PRESETS, remText } = await load("registry/some-uiux/ui/some-uiux/theme-customizer/theme-presets.ts");
export const ITEM_URL = (name) => `https://someuiux.ventrarocket.vn/r/${name}.json`;
export const REGISTRY_FILE = path.join(ROOT, "registry.json");

/** Pictures and rehearsal signatures; gitignored. */
export const SHOTS = path.join(ROOT, ".kits-shots");
export const LOCK_FILE = path.join(ROOT, "content/kits.lock.json");
/** Where `kits-sign --dry` signs, so a rehearsal never touches the real lock. */
export const DRY_LOCK_FILE = path.join(SHOTS, "kits.lock.dry.json");
export const readJson = (file, fallback) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : fallback);
export const writeJson = (file, value) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
};

export const readRegistry = () => readJson(REGISTRY_FILE);
const depName = (url) => url.replace(/^.*\/r\//, "").replace(/\.json$/, "");
const sha = (parts) => {
  const h = crypto.createHash("sha256");
  for (const p of parts) h.update(p).update("\0");
  return h.digest("hex");
};

/* ── A kit's parts ── */
const KITS_DIR = "registry/some-uiux/ui/some-uiux/kits";
/** The kit's own files, repo-relative and sorted; empty until its pages are written. */
export function kitFiles(kit) {
  const dir = path.join(ROOT, KITS_DIR, kit.id);
  return fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }).filter((f) => /\.tsx?$/.test(f)).sort().map((f) => `${KITS_DIR}/${kit.id}/${f}`) : [];
}
/** The file that draws a screen, and the component it exports. */
export function screenFile(kit, screen) {
  const name = screen === kit.screens[0] ? `${kit.id}-page` : `${kit.id}-${screen.id}`;
  return { file: `${KITS_DIR}/${kit.id}/${name}.tsx`, component: name.replace(/(?:^|-)([a-z0-9])/g, (_, c) => c.toUpperCase()) };
}
export const picksOf = (kit) => [...new Set(kit.screens.flatMap((s) => s.sections.map((x) => x.pick)))];
/**
 * Which font goes on which variable. A heading font is only set when it is not the body's. The body's comes last: the
 * CLI sets the whole page in the last text or mono font it installs.
 */
export function fontRoles(kit) {
  const { heading, body = heading, mono } = kit.fonts;
  return [...(mono ? [["--font-mono", mono]] : []), ...(heading !== body ? [["--font-heading", heading]] : []), ["--font-sans", body]];
}

/** An item and everything it brings in, sorted by name. */
function installedWith(name, byName) {
  const seen = new Set();
  const walk = (n) => {
    if (seen.has(n) || !byName.has(n)) return;
    seen.add(n);
    for (const d of byName.get(n).registryDependencies ?? []) walk(depName(d));
  };
  walk(name);
  return [...seen].sort().map((n) => byName.get(n));
}
/** Every source file the kits install, repo-relative: eslint.config.mjs lints them as a new Next.js app would. */
export function installedFiles() {
  const byName = new Map(readRegistry().items.map((i) => [i.name, i]));
  const files = KITS.flatMap((k) => installedWith(`kit-${k.id}`, byName)).flatMap((i) => (i.files ?? []).map((f) => f.path));
  return [...new Set(files)].filter((f) => /\.tsx?$/.test(f)).sort();
}

/* ── Hashes ── */
/** Hash of an item as installed: its files and theme CSS, and those of everything it brings in. */
const itemHash = (name, byName) =>
  sha(installedWith(name, byName).flatMap((item) => [item.name, JSON.stringify([item.css, item.cssVars]), ...(item.files ?? []).flatMap((f) => [f.path, fs.readFileSync(path.join(ROOT, f.path))])]));
/** What the kit is made of now: `items`, `theme`, `page`, and `build`, one hash of the three that its pages carry. */
export function hashesOf(kit, registry) {
  const byName = new Map(registry.items.map((i) => [i.name, i]));
  const items = Object.fromEntries(picksOf(kit).sort().map((p) => [p, itemHash(p, byName)]));
  const presets = [kit.preset, ...(kit.altPresets ?? [])].map((id) => THEME_PRESETS.find((p) => p.id === id));
  const theme = sha([JSON.stringify([presets, kit.tokens, fontRoles(kit).map(([variable, id]) => [variable, KIT_FONTS[id]])])]);
  // With what is pictured of it: another mode, or a whole page instead of one window, needs pictures too.
  const page = sha([JSON.stringify([kit.modes, kit.screens.map((s) => [s.id, s.capture])]), ...kitFiles(kit).flatMap((f) => [f, fs.readFileSync(path.join(ROOT, f))])]);
  return { items, theme, page, build: sha([JSON.stringify([items, theme, page])]).slice(0, 16) };
}
/** What changed since a lock entry was written: item names, "theme", "page". Empty when nothing did. */
export function changedSince(entry, now) {
  const names = new Set([...Object.keys(entry.items), ...Object.keys(now.items)]);
  return [...[...names].filter((n) => entry.items[n] !== now.items[n]).sort(), ...["theme", "page"].filter((k) => entry[k] !== now[k])];
}

/* ── Pictures ── */
export const WIDTHS = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
];
/** The screen that shows the kit's fonts, for judging only: it is not installed. */
export const SPECIMEN = "specimen";
/** Every picture a kit is judged by: `{ key, screen, width, height, theme, preset, fullPage }`. */
export function shotsOf(kit) {
  const shot = (screen, size, theme, preset, fullPage) => ({ key: `${screen}/${size.width}-${theme}${preset === kit.preset ? "" : `-${preset}`}`, screen, ...size, theme, preset, fullPage });
  return [
    ...kit.screens.flatMap((s) => [kit.preset, ...(kit.altPresets ?? [])].flatMap((p) => WIDTHS.flatMap((w) => kit.modes.map((m) => shot(s.id, w, m, p, s.capture === "full"))))),
    ...kit.modes.map((m) => shot(SPECIMEN, WIDTHS[0], m, kit.preset, true)),
  ];
}
/** The file kits-sign publishes a picture as, in public/kits/<id>/; src/lib/kit-paths.ts builds the same names. */
export const publicName = (key) => `${key.replace("/", "-")}.webp`;
/** One hash for a set of pictures: ties a review to exactly the pictures it was written about. */
export const digestOf = (shots) => sha(Object.entries(shots).sort().flat()).slice(0, 16);

/** The rubric, version 1: every criterion passes on every picture, for `release` and `beta` alike. */
export const RUBRIC = {
  version: "v1",
  /** The one criterion the specimen is judged by. */
  specimen: 2,
  criteria: [
    ["One palette", "no hue besides the preset's and the kit's declared hues"],
    ["One voice", "headings share a font and a weight; on the specimen, Vietnamese accents at 60px neither collide, get cut nor fall back to another font"],
    ["One main button", "same colour, corners and size in every section"],
    ["One set of shapes", "corners, border width and shadow agree between cards, buttons and fields"],
    ["Dark mode is an equal", "no light card on a dark page, no sunken text"],
    ["Clean at 390px", "nothing scrolls sideways, is cut or overlaps"],
    ["Accents in check", "at most one showpiece and two accents, never next to each other"],
    ["Even rhythm", "the space between sections is even"],
    ["The content fits the site", "no words, numbers or pictures from another kind of site"],
    ["Five-second test", "with the item names covered, it reads as one site"],
  ],
};
export const FONT_BUDGET = 200 * 1024;

/** The kits a command names, or an error that lists them. */
export function kitsNamed(ids) {
  return ids.map((id) => {
    const kit = KITS.find((k) => k.id === id);
    if (!kit) throw new Error(`no kit "${id}" (${KITS.map((k) => k.id).join(", ")})`);
    return kit;
  });
}
