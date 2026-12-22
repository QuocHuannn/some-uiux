/** Server side of the template pages: the kinds of site with the templates this build has. It reads the content index. */
import { EXAMPLES, PAGES } from "@/content/index.generated";
import { visibleNav } from "@/lib/docs";
import { CATEGORY_KIND, FALLBACK_KIND, TEMPLATE_KINDS, type KindSide } from "@/lib/template-kinds";

/** A template as its card and the search need it. */
export interface TemplateItem {
  slug: string;
  title: string;
  /** One line on what it is for. */
  line: string;
  /** What else it is used for, for the search. */
  uses: string[];
  description: string;
  category: string;
  isNew: boolean;
  /** The example whose picture fronts the card and which "Live" opens; null when the page has none. */
  n: number | null;
}

/** A kind of site with its templates (at least one). */
export interface TemplateGroup {
  id: string;
  label: string;
  title: string;
  blurb: string;
  side: KindSide;
  words: string[];
  items: TemplateItem[];
}

export const TEMPLATES_HREF = "/templates";
export const kindHref = (id: string) => `${TEMPLATES_HREF}/${id}`;

/** The first sentence, cut at a word when it is long: for a template whose page lists no uses. */
function firstSentence(text: string): string {
  const s = text.split(/(?<=[.!?])\s|:\s/)[0].replace(/\.$/, "");
  return s.length <= 90 ? s : `${s.slice(0, s.lastIndexOf(" ", 88))}…`;
}

function toItem(slug: string): TemplateItem {
  const p = PAGES[slug];
  return {
    slug,
    title: p.title,
    line: p.usedFor[0] ?? firstSentence(p.description),
    uses: p.usedFor,
    description: p.description,
    category: p.category,
    isNew: Boolean(p.isNew),
    n: EXAMPLES[slug]?.[0]?.n ?? null,
  };
}

let cached: TemplateGroup[] | undefined;

/** Every template once, by kind of site, in the order /templates lists them. */
export function templateGroups(): TemplateGroup[] {
  if (cached && process.env.NODE_ENV === "production") return cached;
  const all = new Set((visibleNav().find((s) => s.id === "templates")?.categories ?? []).flatMap((c) => c.pages));
  const named = new Set(TEMPLATE_KINDS.flatMap((k) => k.slugs));
  const rest = [...all].filter((s) => !named.has(s));
  cached = TEMPLATE_KINDS.map(({ slugs, ...k }) => ({
    ...k,
    items: [...slugs.filter((s) => all.has(s)), ...rest.filter((s) => (CATEGORY_KIND[PAGES[s].category] ?? FALLBACK_KIND) === k.id)].map(toItem),
  })).filter((g) => g.items.length > 0);
  return cached;
}

/** The kind a template sits in; undefined for any other page. */
export const kindOf = (slug: string): TemplateGroup | undefined => templateGroups().find((g) => g.items.some((i) => i.slug === slug));
