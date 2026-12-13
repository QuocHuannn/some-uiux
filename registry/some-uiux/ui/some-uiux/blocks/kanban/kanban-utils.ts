import type { KanbanCard, KanbanColumn, KanbanGroupBy, KanbanLabel, KanbanMove, KanbanPerson, KanbanTone } from "./kanban-types";

/** The one row of a status board. */
export const ALL_LANE = "__all";
/** The swimlane of cards with no (known) assignee. */
export const UNASSIGNED = "__unassigned";

export interface KanbanLane {
  id: string;
  title: string;
  person?: KanbanPerson;
}

/** Rows of the board: one for status grouping; one per person plus Unassigned for assignee grouping. */
export function boardLanes(groupBy: KanbanGroupBy, people: KanbanPerson[]): KanbanLane[] {
  if (groupBy === "status") return [{ id: ALL_LANE, title: "" }];
  return [...people.map((p) => ({ id: p.id, title: p.name, person: p })), { id: UNASSIGNED, title: "Unassigned" }];
}

/** The row a card sits in. An assignee missing from `people` counts as Unassigned. */
export function laneOf(card: KanbanCard, groupBy: KanbanGroupBy, people: KanbanPerson[]): string {
  if (groupBy === "status") return ALL_LANE;
  return card.assignee && people.some((p) => p.id === card.assignee) ? card.assignee : UNASSIGNED;
}

/** Cards of one cell, in array order. */
export function cellCards(cards: KanbanCard[], column: string, lane: string, groupBy: KanbanGroupBy, people: KanbanPerson[]): KanbanCard[] {
  return cards.filter((c) => c.column === column && laneOf(c, groupBy, people) === lane);
}

/** Where a card is: its column, row and place within that cell (0-based), and how many cards the cell holds. */
export function cardPlace(cards: KanbanCard[], id: string, groupBy: KanbanGroupBy, people: KanbanPerson[]) {
  const card = cards.find((c) => c.id === id);
  if (!card) return null;
  const lane = laneOf(card, groupBy, people);
  const cell = cellCards(cards, card.column, lane, groupBy, people);
  return { column: card.column, lane, index: cell.findIndex((c) => c.id === id), count: cell.length };
}

/** The card's place within its whole column (all rows), 0-based. */
export function columnIndex(cards: KanbanCard[], id: string): number {
  const card = cards.find((c) => c.id === id);
  if (!card) return -1;
  return cards.filter((c) => c.column === card.column).findIndex((c) => c.id === id);
}

/**
 * Moves a card into a cell at `index` (its place in that cell once moved). Array order is board order: the card lands
 * before the card now at `index`, after the cell's last card, or, in an empty cell, after the column's last card.
 * Moving to another row reassigns the card (Unassigned drops the assignee).
 */
export function placeCard(cards: KanbanCard[], id: string, column: string, lane: string, index: number, groupBy: KanbanGroupBy, people: KanbanPerson[]): KanbanCard[] {
  const card = cards.find((c) => c.id === id);
  if (!card) return cards;
  let moved: KanbanCard = { ...card, column };
  if (groupBy === "assignee" && laneOf(card, groupBy, people) !== lane) {
    const { assignee: _drop, ...rest } = moved;
    moved = lane === UNASSIGNED ? rest : { ...rest, assignee: lane };
  }
  const rest = cards.filter((c) => c.id !== id);
  const cell = cellCards(rest, column, lane, groupBy, people);
  const at = Math.max(0, Math.min(index, cell.length));
  let pos: number;
  if (at < cell.length) pos = rest.indexOf(cell[at]!);
  else if (cell.length) pos = rest.indexOf(cell[cell.length - 1]!) + 1;
  else {
    const col = rest.filter((c) => c.column === column);
    pos = col.length ? rest.indexOf(col[col.length - 1]!) + 1 : rest.length;
  }
  return [...rest.slice(0, pos), moved, ...rest.slice(pos)];
}

/** The move between two boards, or null when the card ended where it started. */
export function moveBetween(before: KanbanCard[], after: KanbanCard[], id: string, groupBy: KanbanGroupBy, people: KanbanPerson[]): KanbanMove | null {
  const card = before.find((c) => c.id === id);
  const a = cardPlace(before, id, groupBy, people);
  const b = cardPlace(after, id, groupBy, people);
  if (!card || !a || !b) return null;
  if (a.column === b.column && a.lane === b.lane && a.index === b.index) return null;
  const move: KanbanMove = { card, from: a.column, to: b.column, index: columnIndex(after, id) };
  if (a.lane !== b.lane) move.assignee = b.lane === UNASSIGNED ? null : b.lane;
  return move;
}

/** The next column to the left (-1) or right (1) that takes drops, or null at the edge. */
export function stepColumn(columns: KanbanColumn[], from: string, dir: -1 | 1): string | null {
  let i = columns.findIndex((c) => c.id === from);
  if (i < 0) return null;
  for (i += dir; i >= 0 && i < columns.length; i += dir) if (!columns[i]!.locked) return columns[i]!.id;
  return null;
}

/** The next row up (-1) or down (1), or null at the edge. */
export function stepLane(lanes: KanbanLane[], from: string, dir: -1 | 1): string | null {
  const i = lanes.findIndex((l) => l.id === from);
  return i < 0 ? null : (lanes[i + dir]?.id ?? null);
}

/** Column count: "3", or against a soft limit "4/3" (over when past it). */
export function columnCount(count: number, limit?: number): { text: string; label: string; over: boolean } {
  if (limit === undefined) return { text: String(count), label: plural(count, "card"), over: false };
  return { text: `${count}/${limit}`, label: `${count} of ${limit} allowed`, over: count > limit };
}

export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** "2026-06-14" → "Jun 14". Read as a calendar day, so no time zone shifts it. */
export function formatDue(iso: string): string {
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T00:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function labelOf(label: string | KanbanLabel): KanbanLabel {
  return typeof label === "string" ? { text: label } : label;
}

/** The words a card's state adds to its name. */
export const STATE_TEXT = { busy: "Working", blocked: "Needs you", failed: "Failed" } as const;

/** Accessible name of a card: "INV-182, Webhook retries with jittered backoff, failed". */
export function cardLabel(card: KanbanCard): string {
  return [card.key, card.title, card.state && STATE_TEXT[card.state].toLowerCase(), card.locked && "locked"].filter(Boolean).join(", ");
}

/** The colour of a column's tone dot. */
export const TONE_DOT: Record<KanbanTone, string> = {
  info: "bg-sky-500",
  neutral: "bg-muted-foreground/60",
  accent: "bg-[color:var(--su-accent,var(--color-indigo-500))]",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
};

/* ── Announcements ── */

/** "Backlog, position 1 of 4" (with the row in assignee grouping: "Backlog, Mai Tran, position 1 of 4"). */
export function placeText(column: string, lane: string | undefined, index: number, count: number): string {
  return [column, lane, `position ${index + 1} of ${count}`].filter(Boolean).join(", ");
}

export const announce = {
  lift: (title: string, place: string) => `Picked up ${title}. ${place}. Arrow keys move it. Space drops, Escape cancels.`,
  move: (place: string) => `Moved to ${place}`,
  drop: (title: string, place: string) => `Dropped ${title}. ${place}.`,
  cancel: (title: string, where: string) => `Move cancelled. ${title} is back in ${where}.`,
  rejected: (title: string, where: string) => `Move not allowed. ${title} is back in ${where}.`,
  locked: (title: string) => `${title} is locked: agents move this card.`,
};
