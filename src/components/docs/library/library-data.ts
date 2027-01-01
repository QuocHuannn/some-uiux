/** The library's data, from the content index. Server code only. */
import GROUNDS from "@/content/grounds.json";
import { GROUPS, LATEST_ADDED } from "@/content/index.generated";
import { MOTION } from "@/content/motion.generated";
import { visibleNav } from "@/lib/docs";
import { nameFit, things } from "@/lib/grounds";
import { TEMPLATES_HREF } from "@/lib/templates";
import { HUES, MOVES, sameHue, sectionsOf, type LibraryData, type LibraryNav, type LibraryThing, type Part, type Place, type Section } from "./library-types";

const TAG: Record<string, string> = { animated: "a", pointer: "p", scroll: "s", "3d": "3", canvas: "c", webgl: "c" };
const boxes = GROUNDS as unknown as Record<string, { b?: number[]; c?: number[] }>;

const libraryThings = (slugs: string[]): LibraryThing[] =>
  things(slugs).map((t) => {
    const moves = [...new Set((MOTION[t.slug] ?? []).map((m) => TAG[m]))].join("");
    const box = boxes[t.slug]?.b?.slice(0, 4) as LibraryThing["box"];
    const closed = boxes[t.slug]?.c as LibraryThing["closed"];
    return { ...t, ...(moves ? { moves } : {}), ...(box ? { box } : {}), ...(closed ? { closed } : {}) };
  });

const huesOf = (list: LibraryThing[], theme: "light" | "dark") => HUES.map((h) => list.filter((t) => sameHue(t, h.id, theme)).length);

interface Library {
  nav: LibraryNav;
  /** Every category's things. */
  of: Map<string, LibraryThing[]>;
  data: LibraryData;
}
let cached: Library | undefined;

function library(): Library {
  if (cached && process.env.NODE_ENV === "production") return cached;
  const sections = visibleNav().filter((s) => s.id !== "docs");
  const of = new Map(sections.flatMap((s) => s.categories.map((c) => [c.id, libraryThings(c.pages)] as const)));
  const lines = new Map(GROUPS.map((g) => [g.slug, g.description]));
  const place = (id: string, label: string, href: string, line: string, list: LibraryThing[]): Place => ({
    id,
    label,
    href,
    line,
    count: list.length,
    fit: nameFit(`${label} ${list.length.toLocaleString("en")}`),
    some: nameFit(`${label} ${list.length.toLocaleString("en")} of ${list.length.toLocaleString("en")}`),
    has: [list.filter((t) => t.isNew).length, ...MOVES.map((m) => list.filter((t) => t.moves?.includes(m.tag)).length)],
    hues: { light: huesOf(list, "light"), dark: huesOf(list, "dark") },
  });
  // A thing can be in two categories; a part and the whole library count it once.
  const once = (ids: string[]) => [...new Map(ids.flatMap((id) => of.get(id)!.map((t) => [t.slug, t] as const))).values()];
  const parts: Part[] = sections.map((s) => ({
    ...place(s.id, s.label, s.id === "templates" ? TEMPLATES_HREF : `/docs/group/${s.id}`, lines.get(s.id) ?? "Whole sites and apps to start from, each with a look of its own.", once(s.categories.map((c) => c.id))),
    categories: s.categories.map((c) => place(c.id, c.label, c.href, lines.get(c.id) ?? "", of.get(c.id)!)),
  }));
  const all = once([...of.keys()]);
  const at = new Map(all.map((t, i) => [t.slug, i]));
  cached = {
    nav: {
      all: place("", "Everything", "/docs/gallery", "Components, blocks, whole sites and flows. Open one to try it, then take its code.", all),
      parts,
      found: nameFit(`Found ${all.length.toLocaleString("en")}`),
      ...(LATEST_ADDED ? { month: new Date(`${LATEST_ADDED.date}T00:00:00Z`).toLocaleString("en", { month: "long", timeZone: "UTC" }) } : {}),
    },
    of,
    data: { things: all, items: Object.fromEntries([...of].map(([id, list]) => [id, list.map((t) => at.get(t.slug)!)])) },
  };
  return cached;
}

export const libraryNav = (): LibraryNav => library().nav;
export const libraryData = (): LibraryData => library().data;

/** A category's page: all its things. A part's page: every category with its first things. Undefined for a docs group. */
export function groupSections(name: string): Section[] | undefined {
  const { nav, of } = library();
  const part = nav.parts.find((p) => p.id === name);
  if (part) return sectionsOf(part, (id) => of.get(id)!);
  const things = of.get(name);
  return things && [{ id: name, label: "", count: things.length, things }];
}

/** `n` things of a part: the first of every category in turn. */
export function someOf(p: Part, n: number): LibraryThing[] {
  const { of } = library();
  const some = new Map<string, LibraryThing>();
  for (let r = 0; some.size < Math.min(n, p.count); r++)
    for (const c of p.categories) {
      const t = of.get(c.id)![r];
      if (t && some.size < n) some.set(t.slug, t);
    }
  return [...some.values()];
}
/**
 * The page of everything: what is new, then the components a category at a time, and of each bigger part the first thing of
 * every category in turn. What stands beside each other belongs together.
 */
export function everySection(): Section[] {
  const { nav, of, data } = library();
  const fresh = data.things.filter((t) => t.isNew);
  return [
    ...(fresh.length ? [{ id: "new", label: `New in ${nav.month}`, href: "/docs/whats-new", count: fresh.length, things: fresh, rows: 1 }] : []),
    ...nav.parts.flatMap((p): Section[] => {
      if (p.id === "components") return sectionsOf(p, (id) => of.get(id)!);
      return [{ id: p.id, label: p.label, href: p.href, line: p.line, count: p.count, things: someOf(p, 10), rows: 2 }];
    }),
  ];
}
