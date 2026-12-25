/**
 * What the site chrome needs from the content index, built on the server: the search index (served
 * as /search-index.json, see src/app/search-index.json/route.ts), the Templates menu and the footer's counts. Client code
 * imports only types from here: this module pulls in the whole content index.
 */
import { EXAMPLES, LATEST_ADDED, PAGES } from "@/content/index.generated";
import { loadMeta } from "@/content/loaders.generated";
import { isDoc, visibleNav, visiblePages } from "@/lib/docs";
import { kindHref, templateGroups } from "@/lib/templates";
import type { SearchEntry, SearchIndex } from "./search-index";

export type { SearchEntry, SearchIndex } from "./search-index";

/** A link with how many pages it leads to (the Templates menu). */
export interface NavCount {
  label: string;
  href: string;
  count: number;
  /** A kind of template: a website or an app (the Templates menu's two columns). */
  side?: "site" | "app";
  /** The first few pages (slug, title, whether it has a gallery picture), for the menu's preview pane. */
  pages?: { slug: string; title: string; picture: boolean }[];
}

/** How many pages each top-level group lists and how many the newest release added (the header's mobile menu). */
export interface SiteCounts {
  components: number;
  blocks: number;
  templates: number;
  new: number;
}

const hasPicture = (slug: string) => PAGES[slug] !== undefined && !isDoc(PAGES[slug]) && (EXAMPLES[slug]?.length ?? 0) > 0;

/**
 * Every page the sidebar lists, and every category page, with what each is used for, its variants' and examples'
 * titles and its whole description. Variants come from the items' meta files (the content index does not carry them).
 */
export async function buildSearchIndex(): Promise<SearchIndex> {
  const nav = visibleNav();
  // In sidebar order (Introduction first), each under the section and category the sidebar lists it in (its first), so
  // the search's list before you type reads like the sidebar.
  const where = new Map<string, { section: string; category: string }>();
  for (const s of nav) for (const c of s.categories) for (const slug of c.pages) if (!where.has(slug)) where.set(slug, { section: s.label, category: c.label });
  const pages = [...where.keys()].map((slug) => PAGES[slug]);
  const metas = await Promise.all(pages.map((p) => loadMeta[p.slug]?.().then((m) => m.default)));
  const entries: SearchEntry[] = pages.map((p, i) => {
    const meta = metas[i];
    const variants = (meta?.variants ?? []).map((v) => v.title);
    const examples = (EXAMPLES[p.slug] ?? []).map((e) => e.title);
    const uses = [...new Set(meta?.usedFor ?? p.usedFor)].filter((k) => k !== p.title);
    // The same pages that get an agent prompt file (src/lib/page-markdown.ts): items that install something.
    const install = !isDoc(p) ? meta?.registry[0] : undefined;
    return {
      slug: p.slug,
      title: p.title,
      ...where.get(p.slug)!,
      description: p.description,
      keywords: [...new Set([...uses, ...variants, ...examples].filter((k) => k !== p.title))],
      uses: uses.length,
      ...(p.isNew ? { isNew: true } : {}),
      ...(hasPicture(p.slug) ? { picture: p.slug } : {}),
      ...(install ? { install } : {}),
    };
  });
  // The kinds of template, so "restaurant", "shop" or "crm" lead to the templates for that kind of site.
  for (const g of templateGroups()) {
    const pictures = g.items.map((i) => i.slug).filter(hasPicture).slice(0, 4);
    entries.push({
      slug: `templates/${g.id}`,
      href: kindHref(g.id),
      title: g.label,
      section: "Templates",
      category: "",
      description: `${g.items.length} ${g.items.length === 1 ? "template" : "templates"}: ${g.blurb}`,
      keywords: g.words,
      uses: g.words.length,
      group: true,
      side: g.side,
      count: g.items.length,
      titles: g.items.slice(0, 3).map((i) => i.title),
      ...(pictures[0] ? { picture: pictures[0] } : {}),
      ...(pictures.length > 1 ? { pictures } : {}),
    });
  }
  // Category pages, so "forms" or "charts" also lead to the whole category. Templates are listed by kind above.
  for (const s of nav)
    for (const c of s.categories) {
      if (s.id === "templates") continue;
      if (!c.href.startsWith("/docs/group/")) continue;
      const titles = c.pages.slice(0, 3).map((slug) => PAGES[slug].title);
      const pictures = c.pages.filter(hasPicture).slice(0, 4);
      entries.push({
        slug: c.href.slice("/docs/".length),
        title: c.label,
        section: s.label,
        category: "",
        description: `${c.pages.length} ${c.pages.length === 1 ? "page" : "pages"}: ${titles.join(", ")}${c.pages.length > titles.length ? "…" : ""}`,
        keywords: [],
        group: true,
        count: c.pages.length,
        titles,
        ...(hasPicture(c.pages[0]) ? { picture: c.pages[0] } : {}),
        ...(pictures.length > 1 ? { pictures } : {}),
      });
    }
  return { entries, groups: nav.map((s) => s.label), ...(LATEST_ADDED ? { release: LATEST_ADDED.version } : {}) };
}

/** The kinds of template (/templates/<kind>), with their counts and first four templates for the menu's preview. */
export function templateNav(): NavCount[] {
  return templateGroups().map((g) => ({
    label: g.label,
    href: kindHref(g.id),
    count: g.items.length,
    side: g.side,
    pages: g.items.slice(0, 4).map((i) => ({ slug: i.slug, title: i.title, picture: hasPicture(i.slug) })),
  }));
}

/** How many pages each top-level group lists, and how many the newest release added. */
export function groupCounts(): SiteCounts {
  const nav = visibleNav();
  // Each page once: a few sit in two categories of a section (saved-views, bookshelf, ai-mascot…).
  const count = (id: string) => new Set(nav.find((s) => s.id === id)?.categories.flatMap((c) => c.pages)).size;
  return { components: count("components"), blocks: count("blocks"), templates: count("templates"), new: visiblePages().filter((p) => p.isNew).length };
}
