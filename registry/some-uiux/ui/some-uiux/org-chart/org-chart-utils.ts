/* The tree of people as plain data: counts, visible order and where each card goes. No React. */

export interface OrgPerson {
  id: string;
  name: string;
  /** What they do. */
  title: string;
  team?: string;
  /** Photo URL. Initials without it. */
  avatar?: string;
  email?: string;
  phone?: string;
  location?: string;
  /** IANA zone such as "Europe/Lisbon": the profile then says what time it is there. */
  timeZone?: string;
  /** Nobody is in this post yet. `name` is what to call it, such as "Open post". */
  vacant?: boolean;
  reports?: readonly OrgPerson[];
}

export interface OrgEntry {
  person: OrgPerson;
  parent: string | null;
  depth: number;
  /** Place among the reports of the same manager, from 1. */
  place: number;
  siblings: number;
  /** Everyone below, at any level. Vacant posts are not people and are not counted. */
  below: number;
}

/** Everyone by id, in reading order: a manager, then their reports. */
export function indexOrg(root: OrgPerson): Map<string, OrgEntry> {
  const out = new Map<string, OrgEntry>();
  const walk = (person: OrgPerson, parent: string | null, depth: number, place: number, siblings: number): number => {
    const entry: OrgEntry = { person, parent, depth, place, siblings, below: 0 };
    out.set(person.id, entry);
    const reports = person.reports ?? [];
    reports.forEach((c, i) => {
      entry.below += (c.vacant ? 0 : 1) + walk(c, person.id, depth + 1, i + 1, reports.length);
    });
    return entry.below;
  };
  walk(root, null, 0, 1, 1);
  return out;
}

export const headcount = (index: ReadonlyMap<string, OrgEntry>) => {
  let people = 0;
  let vacant = 0;
  for (const { person } of index.values()) {
    if (person.vacant) vacant++;
    else people++;
  }
  return { people, vacant };
};

/** The managers above someone, nearest first. */
export function managersOf(index: ReadonlyMap<string, OrgEntry>, id: string): string[] {
  const out: string[] = [];
  for (let p = index.get(id)?.parent ?? null; p; p = index.get(p)?.parent ?? null) out.push(p);
  return out;
}

/** Ids in reading order, leaving out everyone under a closed manager. */
export function visibleOrg(root: OrgPerson, open: ReadonlySet<string>): string[] {
  const out: string[] = [];
  const walk = (p: OrgPerson) => {
    out.push(p.id);
    if (open.has(p.id)) p.reports?.forEach(walk);
  };
  walk(root);
  return out;
}

export const NODE_W = 240;
export const NODE_H = 60;
const GAP_X = 20;
const GAP_Y = 56;
const STACK_GAP = 10;
/** Stacked reports sit this far to the right of their manager. */
const INDENT = 26;

export interface Spot {
  x: number;
  y: number;
}
export interface OrgEdge {
  from: string;
  to: string;
  stacked: boolean;
}

/**
 * A top-down tree. Three or more reports who have nobody open under them stand in a column instead of a row, so a big
 * team makes the chart taller, not wider.
 */
export function layoutOrg(root: OrgPerson, open: ReadonlySet<string>): { spots: Map<string, Spot>; edges: OrgEdge[] } {
  const spots = new Map<string, Spot>();
  const edges: OrgEdge[] = [];
  const kids = (p: OrgPerson) => (open.has(p.id) ? (p.reports ?? []) : []);
  const stacks = (p: OrgPerson) => kids(p).length >= 3 && kids(p).every((c) => !kids(c).length);
  const widths = new Map<string, number>();
  const measure = (p: OrgPerson): number => {
    const own = kids(p);
    const row = own.reduce((s, c) => s + measure(c), 0) + GAP_X * Math.max(0, own.length - 1);
    const w = stacks(p) ? NODE_W + INDENT : Math.max(NODE_W, row);
    widths.set(p.id, w);
    return w;
  };
  const place = (p: OrgPerson, left: number, y: number) => {
    const w = widths.get(p.id)!;
    const own = kids(p);
    if (stacks(p)) {
      spots.set(p.id, { x: left, y });
      own.forEach((c, i) => {
        spots.set(c.id, { x: left + INDENT, y: y + NODE_H + STACK_GAP * 2 + i * (NODE_H + STACK_GAP) });
        edges.push({ from: p.id, to: c.id, stacked: true });
      });
      return;
    }
    let x = left + (w - (own.reduce((s, c) => s + widths.get(c.id)!, 0) + GAP_X * Math.max(0, own.length - 1))) / 2;
    for (const c of own) {
      place(c, x, y + NODE_H + GAP_Y);
      edges.push({ from: p.id, to: c.id, stacked: false });
      x += widths.get(c.id)! + GAP_X;
    }
    // Over the middle of the cards below, which a column of reports pulls to one side.
    const first = own[0] && spots.get(own[0].id);
    const last = own.length ? spots.get(own[own.length - 1]!.id) : undefined;
    spots.set(p.id, { x: first && last ? (first.x + last.x) / 2 : left + (w - NODE_W) / 2, y });
  };
  measure(root);
  place(root, 0, 0);
  return { spots, edges };
}

/** The line from a manager to a report. Always the same four commands, so one line can turn into another. */
export function edgePath(a: Spot, b: Spot, stacked: boolean): string {
  if (stacked) return `M ${a.x + 13} ${a.y + NODE_H} V ${b.y + NODE_H / 2} H ${b.x} V ${b.y + NODE_H / 2}`;
  return `M ${a.x + NODE_W / 2} ${a.y + NODE_H} V ${a.y + NODE_H + GAP_Y / 2} H ${b.x + NODE_W / 2} V ${b.y}`;
}
