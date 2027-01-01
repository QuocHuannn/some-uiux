/** The header's data, from the content index. Server code only; the client gets it as a prop (types are free to import). */
import { LATEST_ADDED, PAGES } from "@/content/index.generated";
import { visibleNav } from "@/lib/docs";
import { things } from "@/lib/grounds";
import { kindHref, templateGroups, TEMPLATES_HREF } from "@/lib/templates";
import { groupCounts } from "./site-data";
import type { Thing } from "./thing";

/** One part of the library (Components, Blocks, Templates, Flows) and its categories. */
export interface NavPart {
  label: string;
  href: string;
  count: number;
  categories: { label: string; href: string; count: number }[];
}
export interface SiteNav {
  parts: NavPart[];
  /** The prose pages. */
  docs: { label: string; href: string }[];
  /** Every item once. */
  total: number;
  /** The newest release that added things: its version, its month in words, how many they are, and four of them. */
  release?: { version: string; month: string; count: number; things: Thing[] };
  /** Pages under Templates whose address does not say so. */
  templates: string[];
}

let cached: SiteNav | undefined;
export function siteNav(): SiteNav {
  if (cached && process.env.NODE_ENV === "production") return cached;
  const nav = visibleNav();
  const pagesOf = (id: string) => new Set(nav.find((s) => s.id === id)?.categories.flatMap((c) => c.pages));
  const counts = groupCounts();
  const href: Record<string, string> = { components: "/docs/group/components", blocks: "/docs/group/blocks", flows: "/flows" };
  const part = (id: string): NavPart[] => {
    const s = nav.find((x) => x.id === id);
    return s ? [{ label: s.label, href: href[id], count: pagesOf(id).size, categories: s.categories.map((c) => ({ label: c.label, href: c.href, count: c.pages.length })) }] : [];
  };
  const kinds = templateGroups().map((g) => ({ label: g.label, href: kindHref(g.id), count: g.items.length }));
  const items = new Set(nav.filter((s) => s.id !== "docs").flatMap((s) => s.categories.flatMap((c) => c.pages)));
  const fresh = things(LATEST_ADDED?.added ?? []).sort((a, b) => b.merit - a.merit);
  cached = {
    parts: [...part("components"), ...part("blocks"), ...(kinds.length ? [{ label: "Templates", href: TEMPLATES_HREF, count: counts.templates, categories: kinds }] : []), ...part("flows")],
    docs: (nav.find((s) => s.id === "docs")?.categories ?? []).flatMap((c) => c.pages.map((slug) => ({ label: PAGES[slug].title, href: `/docs/${slug}` }))),
    total: items.size,
    ...(LATEST_ADDED ? { release: { version: LATEST_ADDED.version, month: new Date(`${LATEST_ADDED.date}T00:00:00Z`).toLocaleString("en", { month: "long", timeZone: "UTC" }), count: counts.new, things: fresh.slice(0, 4) } } : {}),
    templates: [...pagesOf("templates")].filter((slug) => !slug.startsWith("template-")),
  };
  return cached;
}
