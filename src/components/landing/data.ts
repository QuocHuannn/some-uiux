/**
 * Everything the homepage shows that comes from the content index, computed at build time, so counts, links and
 * pictures never point at a page the site does not have. Server code only.
 */
import fs from "node:fs";
import path from "node:path";
import { PAGES } from "@/content/index.generated";
import { cardOf, signedKits, type KitCardData } from "@/lib/kits";
import { siteNav } from "@/components/site/site-nav";
import type { Ground, Thing } from "@/components/site/thing";
import { getGroup, visibleNav } from "@/lib/docs";
import { groundOf, stageBox, thing, things, type StageBox } from "@/lib/grounds";
import { templateGroups } from "@/lib/templates";
import { dependenciesOf, installedWith } from "./registry-files";

export interface Counts {
  components: number;
  blocks: number;
  templates: number;
  /** Blocks in the AI categories (chat, agents, runs, review, voice, evals, gateway, billing...), part of `blocks`. */
  ai: number;
  /** Every item once: an item listed in two categories or sections (billing-toggle, ai-mascot) counts once. */
  total: number;
}

/** A kind of site the first screen can show: the headline's phrase, the template that proves it, and how to get it. */
export interface HomeSite {
  slug: string;
  /** The example its picture shows. */
  n: number;
  title: string;
  ground: Ground;
  /** The phrase the headline ends with: "landing pages", "restaurants"… */
  phrase: string;
  /** What a person asks their agent for: "landing page", "restaurant site". */
  ask: string;
  /** The template's registry item. */
  name: string;
  /** What installing it brings in: kit items (itself included) and files. */
  items: number;
  files: number;
}

/** A category in the index: a name, how many things, and the one that stands for it under the pointer. */
export interface IndexEntry {
  label: string;
  href: string;
  count: number;
  face?: Pick<Thing, "slug" | "n" | "ground">;
}
export interface IndexPart {
  label: string;
  href: string;
  count: number;
  entries: IndexEntry[];
}

/** One thing taken apart: what it is, where its files land, and two of its lines. */
export interface Landed {
  thing: Thing;
  box: StageBox;
  /** The folder its own files land in. */
  folder: string;
  files: { name: string; lines: number }[];
  /** The items of the kit it is built with, which come along. */
  brings: string[];
  /** Lines of the source, with their numbers. */
  excerpt?: { file: string; lines: { n: number; text: string }[] };
}

export interface LandingData {
  counts: Counts;
  sites: HomeSite[];
  /** Agent skills the `some-uiux-skills` item installs. */
  skills: number;
  wall: Thing[];
  /** How many pages some categories have, for the wall's sentence. */
  sizes: { forms: number; overlays: number; data: number };
  index: IndexPart[];
  kits: (KitCardData & { ground: Ground })[];
  landed?: Landed;
  release?: { version: string; count: number };
}

/** Block categories built for AI products; the "for AI" count sums them. */
const AI_CATEGORIES = ["chat", "agents", "runs-traces", "review", "operations", "gateway-models", "evals-data", "trust-safety", "answer-cards", "coding-agents", "voice", "billing"];

/**
 * The kinds of site the first screen goes through, each proven by one template (the first of `slugs` the build has), in
 * an order that puts unlike colours side by side. The first is what people see first: strong in light, in dark and on a
 * phone. A kind whose template is not in the build drops out, so the headline only names what the library has.
 */
const SITE_TYPES: { phrase: string; ask: string; slugs: string[] }[] = [
  { phrase: "clinics", ask: "clinic site", slugs: ["template-clinic-booking"] },
  { phrase: "restaurants", ask: "restaurant site", slugs: ["template-restaurant"] },
  { phrase: "portfolios", ask: "portfolio", slugs: ["template-portfolio"] },
  { phrase: "landing pages", ask: "landing page", slugs: ["template-meeting-notes-landing"] },
  { phrase: "conferences", ask: "conference site", slugs: ["template-conference"] },
  { phrase: "online stores", ask: "online store", slugs: ["template-storefront"] },
  { phrase: "dashboards", ask: "dashboard", slugs: ["template-trading-desk", "template-finance-overview"] },
  { phrase: "AI apps", ask: "AI app", slugs: ["template-agent-ops", "template-agent-home"] },
  { phrase: "guest houses", ask: "guest house site", slugs: ["template-guesthouse"] },
  { phrase: "real estate", ask: "property site", slugs: ["template-property-listings"] },
  { phrase: "job boards", ask: "job board", slugs: ["template-job-board"] },
  { phrase: "magazines", ask: "magazine", slugs: ["template-magazine"] },
  { phrase: "courses", ask: "course site", slugs: ["template-learning-app", "template-course-detail"] },
  { phrase: "docs sites", ask: "docs site", slugs: ["template-docs-site"] },
];

/**
 * The wall: one thing from each of these parts of the library, loud and quiet in turn, so that it shows what the kit
 * covers and not only its effects. None of them shows the name of a real product. What the build does not have is left out and the next one moves up.
 */
const WALL_SIZE = 15;
const WALL = [
  "cross-stitch", // Media
  "water-search", // Forms
  "zipper-reveal", // Effects
  "sunburst", // Analytics & maps
  "pricing-plans", // Marketing
  "live-activity-pills", // Runs & traces
  "ai-mascot", // Agents
  "bookshelf", // Data display
  "agent-office", // Operations
  "seat-map", // Billing
  "branch-graph", // Review
  "marble-tabs", // Navigation
  "now-playing-mix", // Content
  "auth-split", // Account
  "prowling-letters", // Text animation
  "tap-coin", // Actions
  "light-dimmer",
  "leaderboard-podium", // Engagement
];

/** The thing the page takes apart, and the lines of it that are shown: where its colours come from. */
const LANDED = { slug: "gift-unwrap", file: "gift-unwrap.tsx", lines: /^const (PAPER|RIBBON) = / };

/** The registry name an item installs as (its meta's top-level `registry`), or its slug. */
function registryName(slug: string): string {
  try {
    const src = fs.readFileSync(path.join(process.cwd(), "content/items", slug, "meta.ts"), "utf8");
    return src.match(/\n {2}registry:\s*\[\s*"([^"]+)"/)?.[1] ?? slug;
  } catch {
    return slug;
  }
}

/** The skills the `some-uiux-skills` item brings in (its registry dependencies). */
function skillCount(): number {
  try {
    const reg = JSON.parse(fs.readFileSync(path.join(process.cwd(), "registry.json"), "utf8")) as { items: { name: string; registryDependencies?: string[] }[] };
    return reg.items.find((i) => i.name === "some-uiux-skills")?.registryDependencies?.length ?? 0;
  } catch {
    return 0;
  }
}

/** The thing that stands for a list: the strongest of its first few. */
function face(slugs: string[]): IndexEntry["face"] {
  const best = things(slugs.slice(0, 8)).sort((a, b) => b.merit - a.merit)[0];
  return best && { slug: best.slug, n: best.n, ground: best.ground };
}

function indexParts(): IndexPart[] {
  const categories = new Map(visibleNav().flatMap((s) => s.categories.map((c) => [c.href, c.pages] as const)));
  for (const g of templateGroups()) categories.set(`/templates/${g.id}`, g.items.map((i) => i.slug));
  return siteNav().parts.map((p) => ({ label: p.label, href: p.href, count: p.count, entries: p.categories.map((c) => ({ ...c, face: face(categories.get(c.href) ?? []) })) }));
}

function landed(): Landed | undefined {
  if (!PAGES[LANDED.slug]) return undefined;
  const all = installedWith(registryName(LANDED.slug)).files;
  const own = all.filter((f) => f.includes(`/${LANDED.slug}/`));
  if (!own.length) return undefined;
  const folder = path.dirname(own[0]);
  const source = (name: string) => fs.readFileSync(path.join(process.cwd(), "registry/some-uiux/ui/some-uiux", LANDED.slug, name), "utf8").split("\n");
  const text = source(LANDED.file);
  const lines = text.flatMap((t, i) => (LANDED.lines.test(t) ? [{ n: i + 1, text: t }] : []));
  return {
    thing: thing(LANDED.slug),
    box: stageBox(LANDED.slug),
    folder,
    files: own.map((f) => ({ name: path.basename(f), lines: source(path.basename(f)).length - 1 })).sort((a, b) => Number(b.name === LANDED.file) - Number(a.name === LANDED.file)),
    brings: dependenciesOf(registryName(LANDED.slug)).filter((n) => PAGES[n]),
    ...(lines.length ? { excerpt: { file: LANDED.file, lines } } : {}),
  };
}

export function landingData(): LandingData {
  const nav = visibleNav();
  const section = (id: string) => nav.find((s) => s.id === id);
  // The visible pages of each sidebar category in the section, each page once (a few sit in two categories), as the
  // category pages list them. Templates are counted as /templates lists them, so every page gives the same number.
  const pagesOf = (id: string, which: (c: { id: string }) => boolean = () => true) => [
    ...new Map((section(id)?.categories ?? []).filter(which).flatMap((c) => getGroup(c.id)?.pages ?? []).map((p) => [p.slug, p])).values(),
  ];
  const components = pagesOf("components");
  const blocks = pagesOf("blocks");
  const templates = templateGroups().flatMap((g) => g.items);
  const items = new Set([...components, ...blocks, ...templates].map((p) => p.slug));
  const { release } = siteNav();
  const index = indexParts();
  // The number the index gives the same category, further down the page.
  const size = (id: string) => index.flatMap((p) => p.entries).find((c) => c.href === `/docs/group/${id}`)?.count ?? 0;

  const sites = SITE_TYPES.flatMap((t): HomeSite[] => {
    const [x] = things(t.slugs.filter((s) => items.has(s)));
    if (!x) return [];
    const name = registryName(x.slug);
    const { items: brings, files } = installedWith(name);
    // "the Agent Ops template", not "the Agent Ops Template template".
    return [{ slug: x.slug, n: x.n, title: x.title.replace(/ template$/i, ""), ground: x.ground, phrase: t.phrase, ask: t.ask, name, items: brings, files: files.length }];
  });

  return {
    counts: { components: components.length, blocks: blocks.length, templates: templates.length, ai: pagesOf("blocks", (c) => AI_CATEGORIES.includes(c.id)).length, total: items.size },
    sites,
    skills: skillCount(),
    wall: things(WALL.filter((s) => items.has(s))).slice(0, WALL_SIZE),
    sizes: { forms: size("forms"), overlays: size("overlays"), data: size("data-display") },
    index,
    kits: signedKits().map((k) => ({ ...cardOf(k), ground: groundOf(`kit-${k.id}`) })),
    landed: landed(),
    release: release && { version: release.version, count: release.count },
  };
}
