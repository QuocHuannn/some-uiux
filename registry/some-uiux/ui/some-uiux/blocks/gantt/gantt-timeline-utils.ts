/** @registry part-of="gantt-timeline" */
import type { ReactNode } from "react";
import { dateText } from "@/lib/some-uiux/utils";

/** Who owns an item: a person (photo or initials) or an agent (its model icon). */
export interface GanttOwner {
  name: string;
  kind?: "person" | "agent";
  /** Agent model, for the icon ("Nova 5", "Atlas 5"). */
  model?: string;
  /** Person photo. */
  src?: string;
  /** Overrides the model icon or initials. */
  icon?: ReactNode;
  /** Tint for initials. */
  hue?: string;
}

export type GanttStatus = "planned" | "in_progress" | "running" | "waiting" | "done";

export interface GanttItem {
  id: string;
  title: string;
  /** ISO day "2027-01-12". */
  start: string;
  /** ISO day, included. Ignored for a milestone. */
  end: string;
  /** Group id. */
  group?: string;
  status?: GanttStatus;
  owner?: GanttOwner;
  /** 0..1, drawn as a fill on in-progress and running bars. */
  progress?: number;
  /** Ids of the items this one waits on (finish to start). */
  deps?: string[];
  milestone?: boolean;
  /** A short note shown beside the bar and read with it. */
  note?: string;
  /** A glyph or an emoji string, drawn in a neutral 24px tile. */
  icon?: ReactNode;
}

export interface GanttGroup {
  id: string;
  title: string;
  icon?: ReactNode;
}

export interface GanttRange {
  start: string;
  end: string;
}

/** A proposed new span for an item, optionally with a new status or progress. */
export interface GanttChange {
  id: string;
  start: string;
  end: string;
  status?: GanttStatus;
  progress?: number;
}

export interface GanttEdit {
  kind: "move" | "resize";
  /** The edge a resize moved. */
  edge?: "start" | "end";
  /** Days moved (signed). */
  days: number;
  via: "pointer" | "keyboard";
}

export interface Span {
  start: string;
  end: string;
}

const DAY = 86_400_000;

/** ISO day → whole days since 1970-01-01 (UTC, so no DST drift). */
export function toDay(iso: string): number {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return Math.round(Date.UTC(y, (m ?? 1) - 1, d ?? 1) / DAY);
}

/** Day number → ISO day. */
export function fromDay(day: number): string {
  return new Date(day * DAY).toISOString().slice(0, 10);
}

/** Days from start to end, both included. */
export function spanDays(span: Span): number {
  return toDay(span.end) - toDay(span.start) + 1;
}

/** Left and width in px of a bar on a grid starting at `rangeStart`, with a 2px gap on each side. */
export function barBox(span: Span, rangeStart: string, dayWidth: number): { left: number; width: number } {
  const s = toDay(span.start) - toDay(rangeStart);
  const e = toDay(span.end) - toDay(rangeStart) + 1;
  return { left: s * dayWidth + 2, width: Math.max(e - s, 1) * dayWidth - 4 };
}

/** A pointer offset in px → whole days. */
export function snapDays(px: number, dayWidth: number): number {
  const d = Math.round(px / dayWidth);
  return d === 0 ? 0 : d; // no -0
}

export function moveSpan<T extends Span>(span: T, days: number): T {
  return { ...span, start: fromDay(toDay(span.start) + days), end: fromDay(toDay(span.end) + days) };
}

/** Moves one edge; the span never gets shorter than a day. */
export function resizeSpan<T extends Span>(span: T, edge: "start" | "end", days: number): T {
  const s = toDay(span.start);
  const e = toDay(span.end);
  if (edge === "start") return { ...span, start: fromDay(Math.min(s + days, e)) };
  return { ...span, end: fromDay(Math.max(e + days, s)) };
}

/** Finish-to-start links: `from` must end before `to` starts. */
export function depEdges(items: GanttItem[]): { from: string; to: string }[] {
  const ids = new Set(items.map((i) => i.id));
  return items.flatMap((i) => (i.deps ?? []).filter((d) => ids.has(d)).map((d) => ({ from: d, to: i.id })));
}

const endDay = (i: GanttItem) => toDay(i.milestone ? i.start : i.end);

/** Links a schedule breaks: the waiting item starts on or before the day its dependency ends. Keys "from>to". */
export function brokenDeps(items: GanttItem[]): Set<string> {
  const byId = new Map(items.map((i) => [i.id, i]));
  const out = new Set<string>();
  for (const { from, to } of depEdges(items)) {
    const a = byId.get(from)!;
    const b = byId.get(to)!;
    if (toDay(b.start) <= endDay(a)) out.add(`${from}>${to}`);
  }
  return out;
}

/**
 * What changing one item does downstream. Every item that waits on a changed item and now starts too early moves:
 * `shift` (default) by the same number of days its dependency's end moved, `tight` just enough to start the day after.
 * Returns the item's own change first, then the knock-on ones; items that still fit are left alone.
 */
export function knockOn(items: GanttItem[], id: string, next: Span & Partial<GanttChange>, { mode = "shift" }: { mode?: "shift" | "tight" } = {}): GanttChange[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  const self = byId.get(id);
  if (!self) return [];
  const changes = new Map<string, GanttChange>([[id, { ...next, id }]]);
  const queue = [id];
  while (queue.length) {
    const cur = queue.shift()!;
    const c = changes.get(cur)!;
    const orig = byId.get(cur)!;
    const delta = toDay(c.end) - toDay(orig.end);
    const curEnd = toDay(orig.milestone ? c.start : c.end);
    for (const it of items) {
      if (!it.deps?.includes(cur)) continue;
      const span = changes.get(it.id) ?? it;
      if (toDay(span.start) > curEnd) continue;
      const by = mode === "tight" || delta <= 0 ? curEnd + 1 - toDay(span.start) : Math.max(delta, curEnd + 1 - toDay(span.start));
      changes.set(it.id, { id: it.id, ...moveSpan({ start: span.start, end: span.end }, by) });
      queue.push(it.id);
    }
  }
  return [...changes.values()];
}

export function applyChanges(items: GanttItem[], changes: GanttChange[] | undefined): GanttItem[] {
  if (!changes?.length) return items;
  const byId = new Map(changes.map((c) => [c.id, c]));
  return items.map((i) => {
    const c = byId.get(i.id);
    if (!c) return i;
    return { ...i, ...Object.fromEntries(Object.entries(c).filter(([, v]) => v !== undefined)) };
  });
}

export type GanttKeyAction =
  | { type: "move"; days: number }
  | { type: "resize"; edge: "end"; days: number }
  | { type: "focus"; to: "prev" | "next" | "first" | "last" }
  | { type: "open" }
  | { type: "link" }
  | { type: "escape" };

/** A key on a bar → what it does. Left/Right move a day, Shift with them changes the length. */
export function keyAction(e: { key: string; shiftKey?: boolean; altKey?: boolean; ctrlKey?: boolean; metaKey?: boolean }): GanttKeyAction | null {
  if (e.altKey || e.ctrlKey || e.metaKey) return null;
  switch (e.key) {
    case "ArrowLeft":
      return e.shiftKey ? { type: "resize", edge: "end", days: -1 } : { type: "move", days: -1 };
    case "ArrowRight":
      return e.shiftKey ? { type: "resize", edge: "end", days: 1 } : { type: "move", days: 1 };
    case "ArrowUp":
      return { type: "focus", to: "prev" };
    case "ArrowDown":
      return { type: "focus", to: "next" };
    case "Home":
      return { type: "focus", to: "first" };
    case "End":
      return { type: "focus", to: "last" };
    case "Enter":
      return { type: "open" };
    case "d":
    case "D":
      return { type: "link" };
    case "Escape":
      return { type: "escape" };
    default:
      return null;
  }
}

/** Days an unfinished item runs past its end, counted up to today (0 when on time or done). */
export function lateDays(item: GanttItem, today: string): number {
  if (item.status === "done" || item.milestone) return 0;
  return Math.max(0, toDay(today) - toDay(item.end));
}

/** "Jan 4" */
export function formatDay(iso: string, locale = "en-US"): string {
  return dateText(new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" }), new Date(toDay(iso) * DAY));
}

/** "Jan 12 to Jan 19" (one day: "Jan 12"). */
export function formatRange(start: string, end: string, locale = "en-US"): string {
  return start === end ? formatDay(start, locale) : `${formatDay(start, locale)} to ${formatDay(end, locale)}`;
}
