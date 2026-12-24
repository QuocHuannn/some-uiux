#!/usr/bin/env node
/**
 * The style kits (content/kits.ts): checks them, says which signatures still hold, and packs them for the registry.
 *
 *   node scripts/gen-kits.mjs                       check, and write content/kits.generated.ts and kit-screens.generated.tsx
 *   node scripts/gen-kits.mjs --write-registry      also write the kit-* and font-* entries of registry.json
 *   node scripts/gen-kits.mjs --write-registry --remove-all   take them out again
 *   node scripts/gen-kits.mjs --published           print registry.json without the kits that show nowhere (for the deploy)
 *   node scripts/gen-kits.mjs --lock <file>         read the signatures from another file than content/kits.lock.json
 *
 * A kit that breaks a rule stops the build, with a message naming the kit and the rule. An item that changed since the
 * kit was signed does not: the kit's label becomes `recheck` until its pictures are taken again (pnpm kits:shoot). A kit
 * that got a screen, a mode or a preset nobody has signed a picture of goes back to `draft` until it is signed again.
 *
 * Labels: `verified` (release, signature holds), `beta`, `recheck`, `draft` (shows nowhere).
 *
 * Per kit whose pages are written, two entries. `kit-<id>` is a `registry:theme`, the only type the CLI writes light and
 * dark variables for: pages, picks, preset and fonts in one command, for a new project. `kit-<id>-items` is the pages and
 * picks alone, for a project with a theme of its own. Never edit these entries by hand.
 */
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { changedSince, DRY_LOCK_FILE, fontRoles, hashesOf, ITEM_URL, kitFiles, KIT_FONTS, KITS, LOCK_FILE, picksOf, publicName, readJson, readRegistry, REGISTRY_FILE, remText, ROOT, screenFile, shotsOf, SPECIMEN, STYLE_TAGS, THEME_PRESETS, writeJson } from "./kits-lib.mjs";

const { values: opt } = parseArgs({
  options: { "write-registry": { type: "boolean" }, "remove-all": { type: "boolean" }, published: { type: "boolean" }, lock: { type: "string", default: LOCK_FILE } },
});
const registry = readRegistry();
const registryNames = new Set(registry.items.map((i) => i.name));
const { STYLE_MEASURES } = await import(path.join(ROOT, "content/style.generated.ts"));
const lock = readJson(path.resolve(opt.lock), {});
const isRealLock = path.resolve(opt.lock) === LOCK_FILE;

/* ── Rules ── */
/** Taken by addresses under /kits. */
const RESERVED = ["md", "for", "frame", "kits"];
const LICENSES = ["OFL-1.1", "Apache-2.0"];
const errors = [];
for (const kit of KITS) {
  const fail = (rule, msg) => errors.push(`kit ${kit.id}: ${rule}: ${msg}`);
  const picks = picksOf(kit);
  const files = kitFiles(kit);

  if (RESERVED.includes(kit.id) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(kit.id)) fail("id", `"${kit.id}" is reserved (${RESERVED.join(", ")}) or not lowercase words with hyphens`);
  if (KITS.filter((k) => k.id === kit.id).length > 1) fail("id", "used by two kits");
  const screens = kit.screens.map((s) => s.id);
  if (screens.includes(SPECIMEN) || new Set(screens).size < screens.length) fail("screens", `ids have to differ, and "${SPECIMEN}" is taken by the font sheet`);
  if (!kit.modes.includes(kit.bestMode)) fail("modes", `bestMode "${kit.bestMode}" is not one of its modes`);

  for (const p of picks) {
    if (!registryNames.has(p)) fail("picks", `"${p}" is not in registry.json`);
    if (!Object.hasOwn(STYLE_TAGS, p)) fail("picks", `"${p}" has no line in content/style-tags.ts`);
  }
  for (const id of [kit.preset, ...(kit.altPresets ?? [])]) if (!THEME_PRESETS.some((p) => p.id === id)) fail("preset", `no preset "${id}" (${THEME_PRESETS.map((p) => p.id).join(", ")})`);

  if (kit.accents.length > 2) fail("accents", `${kit.accents.length} of them (${kit.accents.join(", ")}), at most 2`);
  for (const [field, slugs] of [["accents", kit.accents], ["noisy", kit.noisy ?? []]]) for (const s of slugs) if (!picks.includes(s)) fail(field, `"${s}" is not one of the kit's picks`);
  const showpieces = picks.filter((p) => STYLE_TAGS[p]?.energy === "showpiece");
  if (showpieces.length > 1) fail("showpieces", `${showpieces.join(", ")}: at most 1 in a kit`);

  for (const p of picks) {
    const tag = STYLE_TAGS[p];
    if (!tag) continue;
    if (STYLE_MEASURES[p]?.themable === "fixed" && !kit.hues.includes(tag.hue)) fail("hues", `"${p}" keeps its own ${tag.hue} colours, and the kit allows ${kit.hues.join(", ") || "none"}`);
    const other = kit.modes.find((m) => tag.modeLock && m !== tag.modeLock);
    if (other) fail("modes", `"${p}" only works in ${tag.modeLock} mode, and the kit has a ${other} one`);
    if (kit.doNotMix.slugs.includes(p)) fail("doNotMix", `"${p}" is picked and on the kit's own list`);
    const family = tag.family?.find((f) => kit.doNotMix.families.includes(f));
    if (family) fail("doNotMix", `"${p}" is picked and belongs to "${family}", a style on the kit's own list`);
  }

  const fonts = [...new Set(Object.values(kit.fonts))];
  if (fonts.length > 2) fail("fonts", `${fonts.join(", ")}: at most 2 families`);
  for (const id of fonts) {
    const font = KIT_FONTS[id];
    if (!font) fail("fonts", `"${id}" is not in KIT_FONTS`);
    else if (!LICENSES.includes(font.license)) fail("fonts", `"${id}" is under ${font.license}, not ${LICENSES.join(" or ")}`);
    else if (!font.subsets.includes("vietnamese")) fail("fonts", `"${id}" has no vietnamese subset`);
  }

  if (files.length)
    for (const s of kit.screens) {
      const { file, component } = screenFile(kit, s);
      if (!files.includes(file)) fail("screens", `"${s.id}" has no ${file}`);
      else if (!new RegExp(`export (?:function|const) ${component}\\b`).test(fs.readFileSync(path.join(ROOT, file), "utf8"))) fail("screens", `${file} does not export ${component}`);
    }
  if (kit.status !== "draft") {
    if (!files.length) fail("status", `"${kit.status}" needs pages`);
    if (!lock[kit.id]) fail("status", `"${kit.status}" needs a signature in content/kits.lock.json (pnpm kits:sign ${kit.id})`);
  }
}
for (const [id, signed] of Object.entries(isRealLock ? lock : {})) {
  const fail = (msg) => errors.push(`kit ${id}: signature: ${msg}`);
  if (!KITS.some((k) => k.id === id)) fail("content/kits.ts has no such kit. A renamed kit is signed anew: take the old id out of content/kits.lock.json, and public/kits/<id> away");
  if (signed.signedBy === "rehearsal") fail(`content/kits.lock.json holds a rehearsal, not a signature (pnpm kits:sign ${id})`);
  const missing = ["og.png", ...Object.keys(signed.shots).filter((key) => !key.startsWith(`${SPECIMEN}/`)).map(publicName)].filter((f) => !fs.existsSync(path.join(ROOT, "public/kits", id, f)));
  if (missing.length) fail(`its signed pictures are missing from public/kits/${id}: ${missing.join(", ")}`);
}
if (errors.length) {
  console.error(`gen-kits:\n${errors.map((e) => `  ${e}`).join("\n")}`);
  process.exit(1);
}

/* ── Labels ── */
const rehearsals = readJson(DRY_LOCK_FILE, {});
const states = {};
for (const kit of KITS) {
  const now = hashesOf(kit, registry);
  const signed = lock[kit.id];
  const changed = signed ? changedSince(signed, now) : [];
  const unsigned = signed ? shotsOf(kit).map((s) => s.key).filter((key) => !signed.shots[key]) : [];
  const label = kit.status === "draft" || unsigned.length ? "draft" : changed.length ? "recheck" : kit.status === "beta" ? "beta" : "verified";
  // Pictures under /demo are the site's own and do not come with an install.
  const demoPictures = kitFiles(kit).some((f) => /["'`]\/demo\//.test(fs.readFileSync(path.join(ROOT, f), "utf8")));
  states[kit.id] = { label, build: now.build, ...(label !== "draft" ? { signedAt: signed.signedAt } : {}), ...(demoPictures ? { demoPictures } : {}) };
  if (unsigned.length) console.warn(`gen-kits: ${kit.id}: hidden, as nobody signed ${unsigned.join(", ")}. Build the export, then pnpm kits:shoot ${kit.id}`);
  const say = (what, names) => console.warn(`gen-kits: ${kit.id}: recheck${what}, changed since it was signed: ${names.join(", ")}. Build the export, then pnpm kits:shoot ${kit.id}`);
  if (changed.length) say("", changed);
  else if (!signed && rehearsals[kit.id]) {
    const since = changedSince(rehearsals[kit.id], now);
    if (since.length) say(" (rehearsal)", since);
  }
}
const isShown = (kit) => states[kit.id].label !== "draft";

/* ── Registry entries ── */
const TITLES = { "--font-sans": "body text", "--font-heading": "headings", "--font-mono": "code" };
/** The entry that puts a font on a variable: `font-<id>` for the font's usual one, `font-<id>-<role>` for another. */
const fontName = (id, variable) => (KIT_FONTS[id].variable === variable ? `font-${id}` : `font-${id}-${variable.replace("--font-", "")}`);
function fontEntry(id, variable) {
  const { family, import: name, subsets, dependency } = KIT_FONTS[id];
  const title = name.replaceAll("_", " ");
  return { name: fontName(id, variable), type: "registry:font", title, description: `${title} for ${TITLES[variable]}, with Vietnamese.`, categories: ["font"], font: { family, provider: "google", import: name, variable, subsets, dependency } };
}
/** npm packages the kit's own files import, besides React and Next.js. */
function npmPackages(files) {
  const specs = files.flatMap((f) => [...fs.readFileSync(path.join(ROOT, f), "utf8").matchAll(/^\s*(?:import|export)\s[^;"']*?\bfrom\s*["']([^."'][^"']*)["']/gm)].map((m) => m[1]));
  const names = specs.filter((s) => !s.startsWith("@/")).map((s) => s.split("/").slice(0, s[0] === "@" ? 2 : 1).join("/"));
  return [...new Set(names)].filter((n) => !["react", "react-dom", "next"].includes(n)).sort();
}
function kitEntries(kit) {
  const files = kitFiles(kit);
  const preset = THEME_PRESETS.find((p) => p.id === kit.preset);
  const packages = npmPackages(files);
  const shared = {
    categories: ["kit"],
    ...(packages.length ? { dependencies: packages } : {}),
  };
  const pages = files.map((f) => ({ path: f, type: "registry:component", target: f.replace("registry/some-uiux/ui/", "components/ui/") }));
  const picks = picksOf(kit).map(ITEM_URL);
  return [
    {
      name: `kit-${kit.id}`,
      type: "registry:theme",
      title: kit.name,
      description: `${kit.tagline} The pages, their items, the theme and its fonts, for a new project.`,
      ...shared,
      registryDependencies: [...picks, ...fontRoles(kit).map(([variable, id]) => ITEM_URL(fontName(id, variable))), ...(registryNames.has("skill-style-kits") ? [ITEM_URL("skill-style-kits")] : [])],
      // --radius belongs to `light`: the CLI writes `theme` into @theme, where the project's own :root --radius wins.
      cssVars: { ...(kit.tokens?.theme ? { theme: kit.tokens.theme } : {}), light: { radius: remText(preset.radius), ...preset.light, ...kit.tokens?.light }, dark: { ...preset.dark, ...kit.tokens?.dark } },
      files: pages,
    },
    {
      name: `kit-${kit.id}-items`,
      type: "registry:block",
      title: `${kit.name}, without the theme`,
      description: `${kit.tagline} The pages and their items only, for a project that has a theme.`,
      ...shared,
      registryDependencies: picks,
      files: pages,
    },
  ];
}
const packed = KITS.filter((kit) => kitFiles(kit).length);
function entriesFor(kits) {
  const fonts = new Map(kits.flatMap((kit) => fontRoles(kit).map(([variable, id]) => [fontName(id, variable), fontEntry(id, variable)])));
  return [...[...fonts.values()].sort((a, b) => (a.name < b.name ? -1 : 1)), ...kits.flatMap(kitEntries)];
}
const isOurs = (item) => item.name.startsWith("kit-") || item.name.startsWith("font-");
/** registry.json with exactly these kit and font entries: known ones replaced in place, new ones after the last of them. */
function withEntries(entries) {
  const fresh = new Map(entries.map((e) => [e.name, e]));
  const items = registry.items.filter((i) => !isOurs(i) || fresh.has(i.name)).map((i) => fresh.get(i.name) ?? i);
  const after = items.findLastIndex(isOurs);
  items.splice(after < 0 ? items.length : after + 1, 0, ...entries.filter((e) => !registryNames.has(e.name)));
  return { ...registry, items };
}

if (opt.published) {
  fs.writeFileSync(1, `${JSON.stringify(withEntries(entriesFor(packed.filter(isShown))), null, 2)}\n`);
  process.exit(0);
}
const entries = opt["remove-all"] ? [] : entriesFor(packed);
if (opt["write-registry"]) {
  writeJson(REGISTRY_FILE, withEntries(entries));
  console.log(`gen-kits: ${entries.length} entries in registry.json (${entries.map((e) => e.name).join(", ") || "none"})`);
} else {
  const want = new Map(entries.map((e) => [e.name, JSON.stringify(e)]));
  const have = new Map(registry.items.filter(isOurs).map((i) => [i.name, JSON.stringify(i)]));
  const off = [...new Set([...want.keys(), ...have.keys()])].filter((n) => want.get(n) !== have.get(n));
  if (off.length) console.warn(`gen-kits: registry.json does not match content/kits.ts: ${off.join(", ")}. Run node scripts/gen-kits.mjs --write-registry`);
}

/* ── Generated files ── */
fs.writeFileSync(
  path.join(ROOT, "content/kits.generated.ts"),
  `// GENERATED by scripts/gen-kits.mjs - do not edit. Run \`pnpm gen\`.

/** \`verified\` and \`beta\` are signed; \`recheck\` was, and something in it changed since; \`draft\` shows nowhere. */
export type KitLabel = "verified" | "beta" | "recheck" | "draft";

/** Per kit: its label, a hash of what it is made of, the day it was signed, and whether it shows pictures from /demo, which an install does not bring. */
export const KIT_STATES: Record<string, { label: KitLabel; build: string; signedAt?: string; demoPictures?: true }> = ${JSON.stringify(states, null, 2)};

/** Four signed release kits, one being checked again included: from then on the site links to the kits. */
export const KITS_LIVE: boolean = ${KITS.filter((k) => k.status === "release" && isShown(k)).length >= 4};
`,
);
const screenLines = packed.flatMap((kit) =>
  kit.screens.map((s) => {
    const { file, component } = screenFile(kit, s);
    return `  "${kit.id}/${s.id}": dynamic(() => import("${file.replace("registry/some-uiux/ui/", "@/components/ui/").replace(/\.tsx$/, "")}").then((m) => m.${component})),`;
  }),
);
fs.writeFileSync(
  path.join(ROOT, "content/kit-screens.generated.tsx"),
  `// GENERATED by scripts/gen-kits.mjs - do not edit. Run \`pnpm gen\`.
import dynamic from "next/dynamic";
import type { ComponentType } from "react";

const SCREENS: Record<string, ComponentType> = {
${screenLines.join("\n")}
};

export const KIT_SCREEN_IDS = Object.keys(SCREENS);

/** A kit's page by "<kit>/<screen>". */
export function KitScreen({ id }: { id: string }) {
  const Screen = SCREENS[id];
  return <Screen />;
}
`,
);
console.log(`kits: ${KITS.map((k) => `${k.id} ${states[k.id].label}${kitFiles(k).length ? "" : " (no pages yet)"}`).join(", ")}`);
