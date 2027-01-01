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
import { groundOf, things } from "@/lib/grounds";
import { templateGroups } from "@/lib/templates";
import { installedWith } from "./registry-files";

export interface Counts {
  components: number;
  blocks: number;
  templates: number;
  /** Blocks in the AI categories (chat, agents, runs, review, voice, evals, gateway, billing...), part of `blocks`. */
  ai: number;
  /** Every item once: an item listed in two categories or sections (billing-toggle, ai-mascot) counts once. */
  total: number;
}

/** A kind of site the first screen can show, and the template that is one. */
export interface HomeSite {
  slug: string;
  /** The example its picture shows. */
  n: number;
  title: string;
  ground: Ground;
  /** The tab's word: "Restaurant", "Online store". */
  kind: string;
  /** Several of them, in a sentence: "restaurants". */
  many: string;
}

/** A part of the library by what somebody needs: its category, one thing that stands for it, and the parts most people want. */
export interface Need {
  label: string;
  href: string;
  count: number;
  face: Pick<Thing, "slug" | "n" | "ground">;
  links: { title: string; slug: string }[];
}
/** The rest of the library as names: more parts, whole sites by kind, flows. */
export interface MoreRow {
  id: string;
  label: string;
  /** What they are, where the word alone does not say it. */
  note?: string;
  entries: { label: string; href: string; count: number }[];
}

export interface LandingData {
  counts: Counts;
  sites: HomeSite[];
  /** Agent skills the `some-uiux-skills` item installs. */
  skills: number;
  needs: Need[];
  more: MoreRow[];
  kits: (KitCardData & { ground: Ground })[];
  /** What one command brings: the item, its registry name, and where its own files land. */
  example?: { title: string; name: string; folder: string; files: string[]; others: number };
}

/** Block categories built for AI products; the "for AI" count sums them. */
const AI_CATEGORIES = ["chat", "agents", "runs-traces", "review", "operations", "gateway-models", "evals-data", "trust-safety", "answer-cards", "coding-agents", "voice", "billing"];

/**
 * The kinds of site over the demo, each one a template (the first of `slugs` the build has). The first is what people see
 * first: strong in light, in dark and on a phone. A kind whose template is not in the build drops out.
 */
const SITE_TYPES: { kind: string; many: string; slugs: string[] }[] = [
  { kind: "Restaurant", many: "restaurants", slugs: ["template-restaurant"] },
  { kind: "Online store", many: "online stores", slugs: ["template-storefront"] },
  { kind: "Portfolio", many: "portfolios", slugs: ["template-portfolio"] },
  { kind: "Dashboard", many: "dashboards", slugs: ["template-trading-desk", "template-finance-overview"] },
  { kind: "Clinic", many: "clinics", slugs: ["template-clinic-booking"] },
  { kind: "Landing page", many: "landing pages", slugs: ["template-meeting-notes-landing"] },
  { kind: "AI app", many: "AI apps", slugs: ["template-agent-ops", "template-agent-home"] },
  { kind: "Conference", many: "conferences", slugs: ["template-conference"] },
  { kind: "Magazine", many: "magazines", slugs: ["template-magazine"] },
  { kind: "Docs site", many: "docs sites", slugs: ["template-docs-site"] },
];

/**
 * What people come for, most wanted first: a category, the thing whose picture stands for it (one that reads at the width
 * of a card, without the name of a real product in it), and the parts that are asked for by name.
 */
const NEEDS: { id: string; face: string; links: string[] }[] = [
  { id: "forms", face: "color-picker", links: ["input", "select", "date-picker", "file-drop", "otp-input"] },
  { id: "actions", face: "button", links: ["button", "copy-button", "segmented-control", "context-menu"] },
  { id: "overlays", face: "dropdown", links: ["dialog", "sheet", "dropdown", "tooltip", "toast"] },
  { id: "navigation", face: "marble-tabs", links: ["tabs", "stepper", "breadcrumb", "pagination"] },
  { id: "data-display", face: "data-table", links: ["data-table", "chart", "carousel", "avatar"] },
  { id: "analytics-maps", face: "goal-rings", links: ["area-trend-card", "kpi-drilldown", "map-view"] },
  { id: "marketing", face: "pricing-plans", links: ["hero", "pricing-plans", "testimonials", "faq-section"] },
  { id: "account-settings", face: "auth-split", links: ["auth-card", "settings-layout", "invite-members"] },
  { id: "billing", face: "product-configurator", links: ["checkout", "payment-form", "order-summary"] },
  { id: "chat", face: "ai-answer", links: ["chat-composer", "ai-answer", "conversation-list"] },
  { id: "agents", face: "ai-mascot", links: ["event-calendar", "agent-memory", "context-window"] },
  { id: "effects", face: "gift-unwrap", links: ["confetti", "marquee", "gift-unwrap", "zipper-reveal"] },
];

/** The item the three steps install. */
const EXAMPLE = "date-picker";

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

function library(items: Set<string>): { needs: Need[]; more: MoreRow[] } {
  const { parts } = siteNav();
  const all = parts.flatMap((p) => p.categories);
  const hrefOf = (id: string) => `/docs/group/${id}`;
  const needs = NEEDS.flatMap((n): Need[] => {
    const category = all.find((c) => c.href === hrefOf(n.id));
    const [face] = things([n.face]);
    if (!category || !face) return [];
    return [{ label: category.label, href: category.href, count: category.count, face: { slug: face.slug, n: face.n, ground: face.ground }, links: n.links.filter((s) => items.has(s)).map((slug) => ({ slug, title: PAGES[slug].title })) }];
  });
  const shown = new Set(needs.map((n) => n.href));
  const of = (label: string) => parts.find((p) => p.label === label)?.categories ?? [];
  const more: MoreRow[] = [
    { id: "parts", label: "More parts", entries: [...of("Components"), ...of("Blocks")].filter((c) => !shown.has(c.href)) },
    { id: "templates", label: "Templates", note: "A whole site for one trade or job.", entries: of("Templates") },
    { id: "flows", label: "Flows", note: "One task from start to end.", entries: of("Flows") },
  ];
  return { needs, more: more.filter((m) => m.entries.length > 0) };
}

function example(): LandingData["example"] {
  if (!PAGES[EXAMPLE]) return undefined;
  const name = registryName(EXAMPLE);
  const { files } = installedWith(name);
  const own = files.filter((f) => f.includes(`/${EXAMPLE}`));
  if (!own.length) return undefined;
  return { title: PAGES[EXAMPLE].title, name, folder: path.dirname(own[0]), files: own.map((f) => path.basename(f)), others: files.length - own.length };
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

  const sites = SITE_TYPES.flatMap(({ kind, many, slugs }): HomeSite[] => {
    const [x] = things(slugs.filter((s) => items.has(s)));
    // "Agent Ops", not "Agent Ops Template": the page says "template" itself.
    return x ? [{ slug: x.slug, n: x.n, title: x.title.replace(/ template$/i, ""), ground: x.ground, kind, many }] : [];
  });

  return {
    counts: { components: components.length, blocks: blocks.length, templates: templates.length, ai: pagesOf("blocks", (c) => AI_CATEGORIES.includes(c.id)).length, total: items.size },
    sites,
    skills: skillCount(),
    ...library(items),
    kits: signedKits().map((k) => ({ ...cardOf(k), ground: groundOf(`kit-${k.id}`) })),
    example: example(),
  };
}
