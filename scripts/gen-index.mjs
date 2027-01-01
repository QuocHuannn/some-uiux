#!/usr/bin/env node
/**
 * Scans content/ and writes content/index.generated.ts, loaders.generated.ts, examples.generated.tsx and examples.generated/ (never edit
 * them by hand; `pnpm gen` and `prebuild` run this).
 *
 *   content/items/<slug>/meta.ts                     page metadata (default export ItemMeta)
 *   content/items/<slug>/examples/<n>-<kebab>.tsx    n-th preview of the page (0-based, like ref/<slug>/<n>-*.png)
 *   content/pages/<slug>.mdx                         prose pages
 *   content/groups.ts, content/nav.ts                category pages and the sidebar structure
 *   CHANGELOG.md                                     releases for /docs/whats-new; the newest one's pages are New
 *
 * Needs Node >= 22.18 (it imports the .ts files directly).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT = path.join(ROOT, "content");
const load = async (rel) => import(pathToFileURL(path.join(CONTENT, rel)).href);

const { GROUPS } = await load("groups.ts");
const { NAV_STRUCTURE } = await load("nav.ts");

/* ── Pages ── */
const slugs = fs.existsSync(path.join(CONTENT, "items")) ? fs.readdirSync(path.join(CONTENT, "items")).filter((s) => fs.existsSync(path.join(CONTENT, "items", s, "meta.ts"))).sort() : [];
const metas = new Map();
for (const s of slugs) metas.set(s, (await load(`items/${s}/meta.ts`)).default);

/* ── Releases from CHANGELOG.md: "## <version> (<date>) - <title>", an intro paragraph and the pages under "### Added"
   (every backticked slug on a "- **Title**" line). A page counts as added only in the oldest release that names it,
   and only slugs that are pages count. A style kit is named by its registry item, `kit-<id>`.
   "### The site" says what changed on the site itself: "- **Title** `slug` `slug`", whose slugs are the things in its picture,
   and under it a sentence or two. The first link in them is where it leads. ── */
function readReleases() {
  const file = path.join(ROOT, "CHANGELOG.md");
  if (!fs.existsSync(file)) return [];
  const releases = [];
  let rel = null;
  let section = "";
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const h = line.match(/^## (\S+) \((\d{4}-\d{2}-\d{2})\) - (.+)$/);
    if (h) {
      rel = { version: h[1], date: h[2], title: h[3].trim(), intro: "", added: [], site: [] };
      releases.push(rel);
      section = "";
      continue;
    }
    if (!rel) continue;
    const s = line.match(/^### (.+)$/);
    if (s) {
      section = s[1].trim();
      continue;
    }
    if (!section && line.trim() && !rel.intro) rel.intro = line.trim();
    if (section === "Added" && /^- \*\*.+?\*\*/.test(line)) for (const m of line.matchAll(/`([a-z0-9-]+)`/g)) rel.added.push(m[1]);
    if (section === "The site") {
      const entry = line.match(/^- \*\*(.+?)\*\*(.*)$/);
      if (entry) rel.site.push({ title: entry[1], text: "", slugs: [...entry[2].matchAll(/`([a-z0-9-]+)`/g)].map((m) => m[1]) });
      else if (line.trim() && rel.site.length) {
        const last = rel.site.at(-1);
        last.text = `${last.text} ${line.trim()}`.trim();
      }
    }
  }
  // Oldest first: a slug belongs to the first release that names it; later mentions are changes.
  const named = new Set();
  for (const r of [...releases].reverse()) {
    const fresh = [...new Set(r.added)].filter((s) => !named.has(s));
    fresh.forEach((s) => named.add(s));
    r.kits = fresh.filter((s) => s.startsWith("kit-") && !metas.has(s)).map((s) => s.slice("kit-".length));
    r.added = fresh.filter((s) => metas.has(s));
    for (const e of r.site) for (const s of e.slugs) if (!metas.has(s)) throw new Error(`CHANGELOG.md ${r.version}, "${e.title}": no item \`${s}\` to show`);
  }
  return releases;
}
const releases = readReleases();
// "New" marks the pages added by the latest release that added any, so a release without new pages keeps the badges.
const latestAdded = releases.find((r) => r.added.length);
const newSlugs = new Set(latestAdded?.added ?? []);
const exampleFiles = (slug) => {
  const dir = path.join(CONTENT, "items", slug, "examples");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .map((f) => f.match(/^(\d+)-([a-z0-9-]+)\.tsx$/))
    .filter(Boolean)
    .map((m) => ({ n: Number(m[1]), file: m[0].replace(/\.tsx$/, "") }))
    .sort((a, b) => a.n - b.n)
    .map((e) => {
      const src = fs.readFileSync(path.join(dir, `${e.file}.tsx`), "utf8");
      const title = src.match(/export const title\s*=\s*"((?:[^"\\]|\\.)*)"/)?.[1];
      const flush = /export const flush\s*=\s*true\b/.test(src);
      return { ...e, title: title !== undefined ? JSON.parse(`"${title}"`) : (metas.get(slug)?.title ?? slug), ...(flush ? { flush } : {}) };
    });
};

const pages = {};
const examples = {};
for (const [slug, m] of metas) {
  const ex = exampleFiles(slug);
  if (ex.length) examples[slug] = ex;
  pages[slug] = {
    slug,
    title: m.title,
    description: m.description,
    section: m.section,
    category: m.category,
    isNew: newSlugs.has(slug) || undefined,
    usedFor: m.usedFor,
    examples: m.examples.length,
    ready: ex.length,
  };
}

const prose = fs.existsSync(path.join(CONTENT, "pages")) ? fs.readdirSync(path.join(CONTENT, "pages")).filter((f) => f.endsWith(".mdx")).map((f) => f.replace(/\.mdx$/, "")).sort() : [];
// A prose page's title and description come from content/items/<slug>/meta.ts. The MDX setup has no frontmatter
// support, so a `---` block would render as a rule and a heading: refuse it, and refuse a page with no meta.
for (const s of prose) {
  if (/^---\r?\n/.test(fs.readFileSync(path.join(CONTENT, "pages", `${s}.mdx`), "utf8"))) throw new Error(`content/pages/${s}.mdx: remove the frontmatter; set title and description in content/items/${s}/meta.ts`);
  if (!pages[s]) throw new Error(`content/pages/${s}.mdx: no content/items/${s}/meta.ts (title, description, section "Docs")`);
}

/* ── Navigation: sections -> categories -> page slugs ── */
const groupBy = new Map(GROUPS.map((g) => [g.slug, g]));
const placed = new Set();
const nav = NAV_STRUCTURE.map((sec) => ({
  id: sec.id,
  label: sec.label,
  href: sec.group ? `/docs/group/${sec.group}` : undefined,
  categories: sec.categories.map((cs) => {
    const g = groupBy.get(cs);
    if (!g) throw new Error(`nav.ts: unknown group ${cs}`);
    const listed = g.items.filter((s) => pages[s]);
    // Pages whose meta says they belong here but the group does not list yet (new pages) go last.
    const extra = Object.values(pages)
      .filter((p) => !listed.includes(p.slug) && p.section === sec.label && p.category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") === cs)
      .map((p) => p.slug);
    const all = [...listed, ...extra];
    all.forEach((s) => placed.add(s));
    return { id: cs, label: g.title, href: `/docs/group/${cs}`, pages: all };
  }),
}));
const orphans = Object.keys(pages).filter((s) => !placed.has(s));
if (orphans.length) console.warn(`gen-index: not in any sidebar category: ${orphans.join(", ")}`);

/* ── Emit ── */
const lit = (v) => JSON.stringify(v, null, 2);
const out = `// GENERATED by scripts/gen-index.mjs - do not edit. Run \`pnpm gen\`.
export { GROUPS } from "./groups";

export interface PageEntry {
  slug: string;
  title: string;
  description: string;
  section: string;
  category: string;
  isNew?: boolean;
  usedFor: string[];
  /** Previews the original page has. */
  examples: number;
  /** Examples ported so far (files in examples/). */
  ready: number;
}

export interface NavCategory {
  id: string;
  label: string;
  href: string;
  pages: string[];
}
export interface NavSection {
  id: string;
  label: string;
  href?: string;
  categories: NavCategory[];
}

export interface ExampleEntry {
  n: number;
  file: string;
  title: string;
  /** The example exports \`flush = true\`: it brings its own padding, so the card does not pad it. */
  flush?: true;
}

/** A release from CHANGELOG.md, newest first. */
export interface Release {
  version: string;
  /** ISO date. */
  date: string;
  title: string;
  intro: string;
  /** Pages added in this release that exist in this build. */
  added: string[];
  /** Ids of the style kits added in this release. */
  kits: string[];
  /** What changed on the site itself: in a few words, with the items whose pictures show it. */
  site: { title: string; text: string; slugs: string[] }[];
}

export const PAGES: Record<string, PageEntry> = ${lit(pages)};

export const NAV: NavSection[] = ${lit(nav)};

export const EXAMPLES: Record<string, ExampleEntry[]> = ${lit(examples)};

export const RELEASES: Release[] = ${lit(releases)};

/** The newest release that added pages: the one whose pages are marked New. */
export const LATEST_ADDED: Release | undefined = RELEASES[${releases.indexOf(latestAdded)}];
`;
fs.writeFileSync(path.join(CONTENT, "index.generated.ts"), out);

// Server-side loaders for the docs item, prose and preview routes. Examples are not here: see examples.generated.tsx.
const loaders = `// GENERATED by scripts/gen-index.mjs - do not edit. Run \`pnpm gen\`.
import type { ComponentType } from "react";
import type { ItemMeta } from "./types";

export const loadMeta: Record<string, () => Promise<{ default: ItemMeta }>> = {
${slugs.map((s) => `  ${JSON.stringify(s)}: () => import("./items/${s}/meta"),`).join("\n")}
};

export const loadProse: Record<string, () => Promise<{ default: ComponentType }>> = {
${prose.map((s) => `  ${JSON.stringify(s)}: () => import("./pages/${s}.mdx"),`).join("\n")}
};
`;
fs.writeFileSync(path.join(CONTENT, "loaders.generated.ts"), loaders);

// Examples load in the browser, one chunk each. A route ships every client module its server modules can reach, even
// through import(), so a server-side map of the examples put all of them (about 3 MB gzipped) on every docs and
// preview page. Here the map is a client module: the server renders <Example id> and the page fetches only the
// examples it shows (next/dynamic renders them on the server too and preloads their chunks).
//
// The map itself grew with the kit (88 KB gzipped for 1,000 items, on every item page), so it is split by the first two
// characters of the slug: examples.generated.tsx loads one group (examples.generated/<group>.tsx), the group its example.
const groups = new Map();
for (const [slug, list] of Object.entries(examples)) for (const e of list) groups.set(slug.slice(0, 2), [...(groups.get(slug.slice(0, 2)) ?? []), `${slug}/${e.file}`]);
const GROUP_DIR = path.join(CONTENT, "examples.generated");
// Only what changed is written, so a run while the dev server is up rebuilds nothing it does not have to.
const writeChanged = (file, text) => {
  if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== text) fs.writeFileSync(file, text);
};
fs.mkdirSync(GROUP_DIR, { recursive: true });
// The groups first, then the map that imports them, then the groups nothing imports any more.
for (const [group, ids] of groups)
  writeChanged(
    path.join(GROUP_DIR, `${group}.tsx`),
    `// GENERATED by scripts/gen-index.mjs - do not edit. Run \`pnpm gen\`.
"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

const EXAMPLES: Record<string, ComponentType> = {
${ids.map((id) => `  ${JSON.stringify(id)}: dynamic(() => import("../items/${id.replace("/", "/examples/")}")),`).join("\n")}
};

export default function Group({ id }: { id: string }) {
  const Component = EXAMPLES[id];
  return <Component />;
}
`,
  );
writeChanged(
  path.join(CONTENT, "examples.generated.tsx"),
  `// GENERATED by scripts/gen-index.mjs - do not edit. Run \`pnpm gen\`.
"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

/** The examples in groups, by the first two characters of the slug: a page loads the group of the example it shows. */
const GROUPS: Record<string, ComponentType<{ id: string }>> = {
${[...groups.keys()].map((g) => `  ${JSON.stringify(g)}: dynamic(() => import("./examples.generated/${g}")),`).join("\n")}
};

/** Example \`id\` ("<slug>/<file>", as in EXAMPLES of index.generated.ts). */
export function Example({ id }: { id: string }) {
  const Group = GROUPS[id.slice(0, 2)];
  return <Group id={id} />;
}
`,
);
for (const f of fs.readdirSync(GROUP_DIR)) if (!groups.has(f.replace(/\.tsx$/, ""))) fs.rmSync(path.join(GROUP_DIR, f));
console.log(`index: ${slugs.length} pages, ${Object.values(examples).flat().length} examples, ${prose.length} prose pages`);
