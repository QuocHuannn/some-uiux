import { GROUPS, NAV, PAGES, type NavSection, type PageEntry, type Release } from "@/content/index.generated";
import type { GroupMeta } from "@/content/groups";
export const visiblePages = (): PageEntry[] => Object.values(PAGES);
export const getPage = (slug: string): PageEntry | undefined => PAGES[slug];
/** A Docs page (prose or guide): it installs nothing. */
export const isDoc = (p: PageEntry) => p.section === "Docs";

/** The sidebar: pages that exist, no empty category or section. */
export function visibleNav(): NavSection[] {
  return NAV.map((s) => ({
    ...s,
    categories: s.categories.map((c) => ({ ...c, pages: c.pages.filter((slug) => PAGES[slug]) })).filter((c) => c.pages.length > 0),
  })).filter((s) => s.categories.length > 0);
}

/** Page slugs in sidebar order (the order previous / next follow). */
export const pageOrder = (): string[] => [...new Set(visibleNav().flatMap((s) => s.categories.flatMap((c) => c.pages)))];

/** A previous / next page; `crossing` names its sidebar section when it is not the current page's (Docs → Components). */
export type Neighbour = PageEntry & { crossing?: string };

export function neighbours(slug: string): { prev: Neighbour | null; next: Neighbour | null } {
  const nav = visibleNav();
  const sectionOf = (s: string) => nav.find((x) => x.categories.some((c) => c.pages.includes(s)))?.label;
  const order = pageOrder();
  const i = order.indexOf(slug);
  const here = sectionOf(slug);
  const at = (j: number): Neighbour | null => {
    if (j < 0 || j >= order.length || i < 0) return null;
    const section = sectionOf(order[j]);
    return section && section !== here ? { ...PAGES[order[j]], crossing: section } : PAGES[order[j]];
  };
  return { prev: at(i - 1), next: at(i + 1) };
}

export interface VisibleGroup extends GroupMeta {
  /** Visible pages of the group, in order. */
  pages: PageEntry[];
  /** Visible child groups (section pages). */
  childGroups: VisibleGroup[];
  parent?: { slug: string; title: string };
}

export function getGroup(slug: string): VisibleGroup | undefined {
  const g = GROUPS.find((x) => x.slug === slug);
  if (!g) return undefined;
  const nav = visibleNav();
  const parentSection = nav.find((s) => s.categories.some((c) => c.id === slug) || s.href === `/docs/group/${slug}`);
  // A section page (Components, Blocks, …) lists the categories its sidebar section shows, in sidebar order.
  const section = nav.find((s) => s.href === `/docs/group/${slug}`);
  const childGroups = (section?.categories ?? []).map((c) => getGroup(c.id)).filter((c): c is VisibleGroup => Boolean(c));
  const pages = g.items.map((s) => PAGES[s]).filter((p): p is PageEntry => Boolean(p));
  const parentGroup = parentSection?.href && parentSection.href !== `/docs/group/${slug}` ? GROUPS.find((x) => `/docs/group/${x.slug}` === parentSection.href) : undefined;
  if (!childGroups.length && !pages.length) return undefined;
  return { ...g, pages, childGroups, parent: parentGroup ? { slug: parentGroup.slug, title: parentGroup.title } : undefined };
}

export const visibleGroupSlugs = (): string[] => GROUPS.map((g) => g.slug).filter((s) => getGroup(s));

export interface ReleaseView extends Release {
  /** Visible added pages, grouped by sidebar category in sidebar order. */
  groups: { id: string; label: string; section: string; pages: PageEntry[] }[];
  /** How many pages the release added. */
  count: number;
}

/** A release with its added pages, grouped as the sidebar groups them. */
export function releaseView(r: Release): ReleaseView {
  // A page listed in two categories shows under its first one only, so the counts add up to what the release added.
  const added = new Set(r.added);
  const once = (slug: string) => added.delete(slug);
  const groups = visibleNav().flatMap((s) =>
    s.categories
      .map((c) => ({ id: `${s.id}-${c.id}`, label: c.label, section: s.label, pages: c.pages.filter(once).map((slug) => PAGES[slug]) }))
      .filter((g) => g.pages.length > 0),
  );
  return { ...r, groups, count: groups.reduce((n, g) => n + g.pages.length, 0) };
}

/** "12 Dec 2026" for a changelog date, the same on every machine. */
export const releaseDate = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

/** The category a page sits in, with its pages in order. */
export function categoryOf(slug: string): { id: string; label: string; href: string; pages: string[] } | undefined {
  for (const s of visibleNav()) for (const c of s.categories) if (c.pages.includes(slug)) return { id: c.id, label: c.label, href: c.href, pages: c.pages };
  return undefined;
}
