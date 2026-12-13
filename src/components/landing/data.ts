/**
 * Everything the homepage shows that comes from the content index, computed at build time, so counts, links and
 * pictures never point at a page the site does not have.
 */
import fs from "node:fs";
import path from "node:path";
import { EXAMPLES, PAGES, RELEASES, type PageEntry } from "@/content/index.generated";
import { getGroup, isDoc, releaseDate, visibleNav } from "@/lib/docs";
import { SITE_URL } from "@/lib/site";

/** An item page with a gallery picture: `/thumbs/<slug>/<n>-<light|dark>.jpg` in deployed builds. */
export interface PicItem {
  slug: string;
  /** Example number the picture shows (the page's first preview). */
  n: number;
  title: string;
  category: string;
}

export interface Counts {
  components: number;
  blocks: number;
  templates: number;
  /** Blocks in the AI categories (chat, agents, runs, review, voice, evals, gateway, billing...), part of `blocks`. */
  ai: number;
  /** components + blocks + templates. */
  total: number;
  /** Item pages the gallery lists. */
  gallery: number;
}

export interface ReleaseTeaser {
  version: string;
  date: string;
  iso: string;
  title: string;
  /** How many items the release added. */
  count: number;
  /** The categories the release added to, AI ones first, with how many items each got. */
  areas: { id: string; label: string; href: string; count: number }[];
  /** The items it added that have a clean picture, AI ones first (up to 16), for the release's picture strip. */
  pics: PicItem[];
}

/** One item on the homepage's Motion band: its picture, its live demo (the page's first example) and its install line. */
export interface MotionItem {
  slug: string;
  title: string;
  description: string;
  category: string;
  /** The first example: its number (the picture's) and whether it brings its own padding. */
  n: number;
  flush: boolean;
  install: string;
}

export interface MotionSet {
  id: string;
  label: string;
  items: MotionItem[];
  /** Where the whole kind lives: its sidebar category, or the gallery. */
  more: { label: string; href: string };
}

export interface MotionData {
  sets: MotionSet[];
  /** Items in the motion categories (backgrounds, text animation, effects, illustrations). */
  total: number;
}

export interface LandingData {
  counts: Counts;
  motion: MotionData;
  /** Pictures for the UI wall, strongest first (up to 36), mixed categories. */
  wall: PicItem[];
  /** Every template page with a clean picture, in sidebar order. */
  templates: PicItem[];
  release?: ReleaseTeaser;
}

/** Block categories built for AI products; the "for AI" count sums them. */
const AI_CATEGORIES = ["chat", "agents", "runs-traces", "review", "operations", "gateway-models", "evals-data", "trust-safety", "answer-cards", "coding-agents", "voice", "billing"];

/** Items for the UI wall, in order: the colourful, dense pictures first; only the brand-free ones. */
const WALL = [
  "run-overview",
  "sankey-chart",
  "experiment-compare",
  "flame-graph",
  "agent-plan",
  "live-metrics",
  "credits-wallet",
  "reviewable-diff",
  "eval-score",
  "model-leaderboard",
  "kanban-board",
  "goal-rings",
  "agent-fleet",
  "voice-session",
  "heatmap-card",
  "deal-pipeline",
  "area-trend-card",
  "json-inspector",
  "radar-chart",
  "test-results",
  "uptime-bar",
  "dotted-map",
  "agent-lanes",
  "model-router",
  "code-runner",
  "color-picker",
  "gantt-timeline",
  "transcript-viewer",
  "calendar",
  "image-cropper",
  "tool-call-card",
  "chart",
  "research-report",
  "comparison-card",
  "live-activity",
  "flow-graph",
  "agent-tree",
  "data-grid",
  "file-tree",
  "code-block",
  "booking-card",
  "citation-fly",
  "activity-feed",
  "agent-graph",
  "record-timeline",
  "waveform",
  "heatmap",
];

/**
 * Third-party product and model names. The homepage only shows invented names, so an item whose first example (the
 * one its gallery picture shows) mentions one of these, or uses a brand logo, gets no picture here. Names are matched
 * in any case, except those that are also everyday words or code terms ("linear", "notion", "slack"…), which only
 * count capitalised. Any of them as the start of an id ("claude-haiku-5-5", "slack.post", "gpt-5") counts too.
 */
const NAMES = ["Sonnet", "Claude", "Anthropic", "GPT", "OpenAI", "ChatGPT", "Gemini", "Google", "Postgres", "MySQL", "Figma", "Jira", "Vercel", "Llama", "Mistral", "DeepSeek", "Qwen", "Grok", "Discord", "Gmail", "Zendesk", "HubSpot", "Salesforce", "Shopify", "Intercom", "AWS", "Supabase", "Sentry", "Datadog", "Zapier", "Airtable", "Asana", "Dropbox", "Microsoft", "Perplexity", "Cohere", "ElevenLabs", "GitHub"];
const WORDS = ["Notion", "Slack", "Linear", "Opus", "Haiku", "Stripe", "Copilot", "Azure"];
const BRAND_TESTS = [
  new RegExp(`\\b(${NAMES.join("|")})\\b`, "i"),
  new RegExp(`\\b(${WORDS.join("|")})\\b`),
  // "linear-gradient" is CSS, not the product.
  new RegExp(`\\b(${[...NAMES, ...WORDS].map((n) => n.toLowerCase()).join("|")})(?!-gradient)[-._/]\\w`, "i"),
  /toolIcon\(|modelIcon\(/,
];

/** The first example's source and the item's own modules it imports from (its data file). */
function brandFree(slug: string): boolean {
  const file = EXAMPLES[slug]?.[0]?.file;
  if (!file) return false;
  const dir = path.join(process.cwd(), "content/items", slug, "examples");
  const read = (f: string) => {
    try {
      return fs.readFileSync(f, "utf8");
    } catch {
      return "";
    }
  };
  const src = read(path.join(dir, `${file}.tsx`));
  const local = [...src.matchAll(/from\s+"(\.\.?\/[^"]+)"/g)].map((m) => read(path.resolve(dir, `${m[1]}.ts`)) || read(path.resolve(dir, `${m[1]}.tsx`)));
  return ![src, ...local].some((t) => BRAND_TESTS.some((re) => re.test(t)));
}

/**
 * The Motion band's sets, strongest first; each shows the first MOTION_RING of them the build lists (items still being
 * added appear once the index lists them). Each has a live demo in motion/motion-live.tsx, so every tile that comes to
 * the front runs live.
 */
export const MOTION_RING = 8;
const MOTION_SETS: { id: string; label: string; category?: string; slugs: string[] }[] = [
  {
    id: "backgrounds",
    label: "Backgrounds",
    category: "backgrounds",
    slugs: ["mesh-gradient", "aurora", "caustics-background", "light-rays", "dither-field", "node-field", "signal-lines", "rain-field", "flickering-grid", "gradient-floor", "topo-background"],
  },
  {
    id: "text",
    label: "Text",
    category: "text-animation",
    slugs: ["morphing-text", "decode-text", "split-flap-text", "aurora-text", "text-morph", "shimmer-text", "word-rotate", "gradient-text", "typewriter", "number-ticker"],
  },
  {
    id: "effects",
    label: "Effects",
    category: "effects",
    slugs: ["glass-surface", "spring-playground", "glow-effect", "magic-card", "ascii-image", "border-trail", "led-matrix", "progressive-blur", "spotlight"],
  },
  {
    id: "3d",
    label: "3D",
    slugs: ["hero-globe", "extruded-text", "isometric-grid", "cube-field", "perspective-grid", "fan-stack", "parallax-card", "holographic-sheen", "model-orbit"],
  },
];
const MOTION_CATEGORIES = ["Backgrounds", "Text Animation", "Effects", "Illustrations"];

/** The registry name an item installs as (its meta's top-level `registry`), or its slug. */
function registryName(slug: string): string {
  try {
    const src = fs.readFileSync(path.join(process.cwd(), "content/items", slug, "meta.ts"), "utf8");
    return src.match(/\n {2}registry:\s*\[\s*"([^"]+)"/)?.[1] ?? slug;
  } catch {
    return slug;
  }
}

function motionData(items: Set<string>): MotionData {
  const categories = visibleNav().flatMap((s) => s.categories);
  const sets = MOTION_SETS.map((set) => {
    const list = set.slugs
      .map((s) => PAGES[s])
      .filter((p): p is PageEntry => Boolean(p) && items.has(p.slug) && Boolean(EXAMPLES[p.slug]?.length))
      .slice(0, MOTION_RING)
      .map((p): MotionItem => {
        const ex = EXAMPLES[p.slug][0];
        return {
          slug: p.slug,
          title: p.title,
          description: p.description,
          category: p.category,
          n: ex.n,
          flush: Boolean(ex.flush),
          install: `npx shadcn@latest add ${SITE_URL}/r/${registryName(p.slug)}.json`,
        };
      });
    const cat = categories.find((c) => c.id === set.category);
    const more = cat ? { label: `All ${cat.pages.length} ${cat.label.toLowerCase()}`, href: cat.href } : { label: "Open the gallery", href: "/docs/gallery" };
    return { id: set.id, label: set.label, items: list, more };
  }).filter((s) => s.items.length >= 3);
  const total = [...items].filter((s) => MOTION_CATEGORIES.includes(PAGES[s]?.category)).length;
  return { sets, total };
}

const pic = (p: PageEntry): PicItem | undefined => {
  const ex = EXAMPLES[p.slug];
  if (!ex?.length || isDoc(p) || !brandFree(p.slug)) return undefined;
  return { slug: p.slug, n: ex[0].n, title: p.title, category: p.category };
};

export function landingData(): LandingData {
  const nav = visibleNav();
  const section = (id: string) => nav.find((s) => s.id === id);
  // Counted as the section pages count (/docs/group/components, /docs/group/blocks): the visible pages of each
  // sidebar category in the section, summed. Templates has no section page; the same rule applies.
  const pagesOf = (id: string, which: (c: { id: string }) => boolean = () => true) =>
    (section(id)?.categories ?? []).filter(which).flatMap((c) => getGroup(c.id)?.pages ?? []);
  const components = pagesOf("components");
  const blocks = pagesOf("blocks");
  const templates = pagesOf("templates");
  const all = [...components, ...blocks, ...templates];
  const items = new Set(all.map((p) => p.slug));
  const ai = pagesOf("blocks", (c) => AI_CATEGORIES.includes(c.id)).length;

  const counts: Counts = {
    components: components.length,
    blocks: blocks.length,
    templates: templates.length,
    ai,
    total: all.length,
    gallery: [...items].filter((s) => EXAMPLES[s]?.length).length,
  };

  /** The clean pictures of these items that the build lists, in order. */
  const pics = (slugs: string[]) =>
    slugs
      .map((s) => PAGES[s])
      .filter((p): p is PageEntry => Boolean(p) && items.has(p.slug))
      .map(pic)
      .filter((p): p is PicItem => Boolean(p));
  const wall = pics(WALL).slice(0, 36);
  const templatePics = pics(templates.map((p) => p.slug));

  const r = RELEASES[0];
  let release: ReleaseTeaser | undefined;
  if (r) {
    const added = new Set(r.added.filter((s) => items.has(s)));
    const isAi = (cat: string) => AI_CATEGORIES.includes(cat);
    const cats = nav
      .filter((s) => s.id !== "docs")
      .flatMap((s) => s.categories.map((c) => ({ id: c.id, label: c.label, href: c.href, pages: c.pages.filter((p) => added.has(p)) })))
      .filter((c) => c.pages.length > 0);
    // AI categories first, the biggest additions first within each half.
    const byAi = <T extends { id: string; pages: string[] }>(list: T[]) => {
      const big = (a: T, b: T) => b.pages.length - a.pages.length;
      return [...list.filter((c) => isAi(c.id)).sort(big), ...list.filter((c) => !isAi(c.id)).sort(big)];
    };
    const addedInOrder = [...new Set(byAi(cats).flatMap((c) => c.pages))];
    release = {
      version: r.version,
      date: releaseDate(r.date),
      iso: r.date,
      title: r.title,
      count: added.size,
      areas: byAi(cats).slice(0, 8).map((c) => ({ id: c.id, label: c.label, href: c.href, count: c.pages.length })),
      pics: pics(addedInOrder).slice(0, 16),
    };
  }

  return { counts, motion: motionData(items), wall, templates: templatePics, release };
}
