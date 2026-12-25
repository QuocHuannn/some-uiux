/**
 * Everything the homepage shows that comes from the content index, computed at build time, so counts, links and
 * pictures never point at a page the site does not have.
 */
import fs from "node:fs";
import path from "node:path";
import { EXAMPLES, LATEST_ADDED, PAGES, type PageEntry } from "@/content/index.generated";
import { getGroup, isDoc, visibleNav } from "@/lib/docs";
import { SITE_URL } from "@/lib/site";
import { kindHref, templateGroups, TEMPLATES_HREF, type TemplateItem } from "@/lib/templates";
import { installedWith } from "./registry-files";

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
  /** Every item once: an item listed in two categories or sections (billing-toggle, ai-mascot) counts once. */
  total: number;
}

export interface ReleaseTeaser {
  version: string;
  /** How many items the release added. */
  count: number;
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

/** A kind of site the hero can show: the headline's phrase, the template that proves it, and how to get that template. */
export interface SiteType extends PicItem {
  /** The phrase the headline ends with: "landing pages", "restaurants"… */
  phrase: string;
  /** The chip's label: "Landing pages". */
  label: string;
  /** What a person asks their agent for: "landing page", "restaurant site". */
  ask: string;
  /** The template's install address. */
  url: string;
  /** Its page as Markdown, for an agent: what it needs and how it is used. */
  guide: string;
  /** What installing it brings in: kit items (itself included) and files. */
  items: number;
  files: number;
}

/** The templates section: a mixed first view, then every kind of site with its own templates. */
export interface TemplateBoardData {
  featured: TemplateItem[];
  kinds: { id: string; label: string; href: string; items: TemplateItem[] }[];
  href: string;
}

export interface LandingData {
  counts: Counts;
  /** The kinds of site the templates cover, in headline order; only kinds with at least one template. */
  sites: SiteType[];
  /** Agent skills the `some-uiux-skills` item installs. */
  skills: number;
  motion: MotionData;
  /** Pictures for the UI wall, strongest first (up to WALL_PICS), mixed categories. */
  wall: PicItem[];
  board: TemplateBoardData;
  release?: ReleaseTeaser;
}

/** Block categories built for AI products; the "for AI" count sums them. */
const AI_CATEGORIES = ["chat", "agents", "runs-traces", "review", "operations", "gateway-models", "evals-data", "trust-safety", "answer-cards", "coding-agents", "voice", "billing"];

/**
 * The kinds of site the hero goes through, best first, each proven by one template (the first of `slugs` the build
 * has). A kind whose template is not in the build drops out and the next one takes its place, so the headline only
 * names what the library has, and a template on this list joins the hero the day its page is listed.
 */
const SITE_TYPES: { phrase: string; ask: string; slugs: string[] }[] = [
  { phrase: "landing pages", ask: "landing page", slugs: ["template-meeting-notes-landing"] },
  { phrase: "restaurants", ask: "restaurant site", slugs: ["template-restaurant"] },
  { phrase: "online stores", ask: "online store", slugs: ["template-storefront"] },
  { phrase: "dashboards", ask: "dashboard", slugs: ["template-trading-desk", "template-finance-overview"] },
  { phrase: "portfolios", ask: "portfolio", slugs: ["template-portfolio"] },
  { phrase: "clinics", ask: "clinic site", slugs: ["template-clinic-booking"] },
  { phrase: "conferences", ask: "conference site", slugs: ["template-conference"] },
  { phrase: "AI apps", ask: "AI app", slugs: ["template-agent-ops", "template-agent-home"] },
  { phrase: "courses", ask: "course site", slugs: ["template-learning-app", "template-course-detail"] },
  { phrase: "guest houses", ask: "guest house site", slugs: ["template-guesthouse", "template-floorplan-landing"] },
  { phrase: "real estate", ask: "property site", slugs: ["template-property-listings"] },
  { phrase: "job boards", ask: "job board", slugs: ["template-job-board"] },
  { phrase: "magazines", ask: "magazine", slugs: ["template-magazine"] },
  { phrase: "docs sites", ask: "docs site", slugs: ["template-docs-site"] },
];
const HERO_SITES = 8;
/** Templates the first view of the templates section shows. */
const BOARD = 9;

/**
 * Items for the UI wall, in order (two rows of twelve): the colourful, dense pictures first, with the sections a
 * product's site is made of (pricing, bento, stats, help, testimonials) mixed into every row. Only the brand-free ones
 * the build has are shown, so the list is longer than the wall.
 */
const WALL_PICS = 24;
const WALL = [
  "run-overview",
  "pricing-plans",
  "sankey-chart",
  "experiment-compare",
  "bento-section",
  "flame-graph",
  "agent-plan",
  "live-metrics",
  "stats-band",
  "credits-wallet",
  "reviewable-diff",
  "help-center",
  "eval-score",
  "plan-comparison",
  "model-leaderboard",
  "kanban-board",
  "testimonials",
  "goal-rings",
  "agent-fleet",
  "voice-session",
  "changelog-timeline",
  "heatmap-card",
  "deal-pipeline",
  "feature-grid",
  "area-trend-card",
  "team-grid",
  "json-inspector",
  "radar-chart",
  "blog-grid",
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
const MOTION_RING = 5;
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

/** The skills the `some-uiux-skills` item brings in (its registry dependencies). */
function skillCount(): number {
  try {
    const reg = JSON.parse(fs.readFileSync(path.join(process.cwd(), "registry.json"), "utf8")) as { items: { name: string; registryDependencies?: string[] }[] };
    return reg.items.find((i) => i.name === "some-uiux-skills")?.registryDependencies?.length ?? 0;
  } catch {
    return 0;
  }
}

const pic = (p: PageEntry): PicItem | undefined => {
  const ex = EXAMPLES[p.slug];
  if (!ex?.length || isDoc(p) || !brandFree(p.slug)) return undefined;
  return { slug: p.slug, n: ex[0].n, title: p.title, category: p.category };
};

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
  const all = [...components, ...blocks, ...templates];
  const items = new Set(all.map((p) => p.slug));
  const ai = pagesOf("blocks", (c) => AI_CATEGORIES.includes(c.id)).length;

  const counts: Counts = {
    components: components.length,
    blocks: blocks.length,
    templates: templates.length,
    ai,
    total: items.size,
  };

  /** The clean pictures of these items that the build lists, in order. */
  const pics = (slugs: string[]) =>
    slugs
      .map((s) => PAGES[s])
      .filter((p): p is PageEntry => Boolean(p) && items.has(p.slug))
      .map(pic)
      .filter((p): p is PicItem => Boolean(p));
  const wall = pics(WALL).slice(0, WALL_PICS);

  const r = LATEST_ADDED;
  const release: ReleaseTeaser | undefined = r && { version: r.version, count: new Set(r.added.filter((s) => items.has(s))).size };

  const sites = SITE_TYPES.flatMap((t): SiteType[] => {
    const [shot] = pics(t.slugs);
    if (!shot) return [];
    const name = registryName(shot.slug);
    const { items: brings, files } = installedWith(name);
    return [
      {
        ...shot,
        // "the Agent Ops template", not "the Agent Ops Template template".
        title: shot.title.replace(/ template$/i, ""),
        phrase: t.phrase,
        ask: t.ask,
        label: t.phrase[0].toUpperCase() + t.phrase.slice(1),
        url: `${SITE_URL}/r/${name}.json`,
        guide: `${SITE_URL}/docs/md/${shot.slug}.md`,
        items: brings,
        files: files.length,
      },
    ];
  }).slice(0, HERO_SITES);

  return { counts, sites, skills: skillCount(), motion: motionData(items), wall, board: boardData(sites), release };
}

/**
 * The templates section's data. The first view takes one template from each kind in turn, new ones first and never one
 * the hero already shows; the filters hold every template with a clean picture.
 */
function boardData(shown: SiteType[]): TemplateBoardData {
  const kinds = templateGroups()
    .map((g) => ({ id: g.id, label: g.label, href: kindHref(g.id), items: g.items.filter((i) => i.n !== null && brandFree(i.slug)) }))
    .filter((k) => k.items.length > 0);
  const inHero = new Set(shown.map((s) => s.slug));
  const queues = kinds.map((k) => k.items.filter((i) => !inHero.has(i.slug)).sort((a, b) => Number(b.isNew) - Number(a.isNew)));
  const featured: TemplateItem[] = [];
  for (let round = 0; featured.length < BOARD && queues.some((q) => q.length > round); round++) {
    for (const q of queues) if (q[round] && featured.length < BOARD) featured.push(q[round]);
  }
  return { featured, kinds, href: TEMPLATES_HREF };
}
