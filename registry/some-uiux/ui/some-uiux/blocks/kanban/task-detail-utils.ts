/** @registry part-of="task-detail" */
import type { ReactNode } from "react";
import type { BadgeTone } from "@/components/ui/some-uiux/badge";
import type { KanbanCard, KanbanCardState, KanbanColumn, KanbanLabel, KanbanPerson } from "./kanban-types";

/* ── Shared types ── */

/** The status pill: a label in a badge tone. */
export interface DetailStatus {
  label: string;
  tone?: BadgeTone;
}

/** One item of the header's meta row: an optional icon and muted label, then the value. */
export interface PageHeaderMeta {
  id: string;
  icon?: ReactNode;
  label?: ReactNode;
  value: ReactNode;
}

/** A header action. `items` makes it a submenu inside the ⋯ menu. */
export interface PageHeaderAction {
  id: string;
  label: string;
  icon?: ReactNode;
  onSelect?: () => void;
  /** Primary actions are dark; "destructive" is the soft red chip. Default "secondary". */
  variant?: "primary" | "secondary" | "destructive";
  danger?: boolean;
  disabled?: boolean;
  items?: PageHeaderAction[];
}

export type DetailStepStatus = "done" | "running" | "planned" | "failed";

export interface DetailStep {
  id: string;
  title: ReactNode;
  status: DetailStepStatus;
  /** Right-aligned: a duration, a date, "Running". */
  meta?: ReactNode;
  /** A 16px glyph or logo after the status mark (the tool or agent it called). */
  icon?: ReactNode;
  /** Content the row opens in place (a ToolCallCard, a diff, a log). */
  expand?: ReactNode;
}

export interface DetailChecklistItem {
  id: string;
  title: ReactNode;
  done: boolean;
  meta?: ReactNode;
}

export interface DetailActivity {
  id: string;
  /** Who did it: "Mai Tran", "You", "Orchestrator". */
  who: ReactNode;
  /** The rest of the line: "commented on the tier mapping". */
  text: ReactNode;
  /** Epoch ms. */
  at: number;
  /** A person or agent, for the avatar (initials, or the model logo for an agent). */
  person?: KanbanPerson;
  /** A glyph in a round chip instead of an avatar. */
  icon?: ReactNode;
  /** A comment body: the drawer timeline shows it in a bubble. */
  comment?: ReactNode;
}

export interface DetailFile {
  id: string;
  label: ReactNode;
  /** Lost on the way (a hand-off that did not make it): struck through, with the reason as a title. */
  lost?: boolean | { reason: string };
}

/** The four levels a priority menu can offer; "none" is always there as "No priority". */
export type DetailPriority = "urgent" | "high" | "medium" | "low";
export const DETAIL_PRIORITIES: readonly DetailPriority[] = ["urgent", "high", "medium", "low"];

/** Built-in status glyphs for the drawer's Status row. */
export type DetailStatusKind = "backlog" | "todo" | "progress" | "review" | "done" | "canceled";

/* ── Time and dates ── */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "just now", "12s ago", "5m ago", "2h ago", "31d ago". */
export function relTime(at: number, now: number): string {
  const s = Math.floor((now - at) / 1000);
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

/** Parse "2026-06-14" as a local day (no timezone shift). */
export function parseDay(iso: string): Date {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** "2026-06-14" from a local Date. */
export function toIsoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "Jun 10". */
export function formatDay(iso: string): string {
  const d = parseDay(iso);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** Whole days from `now`'s day to the due day: "today", "tomorrow", "in 15 days", "yesterday", "3 days ago". */
export function dueIn(iso: string, now: number): string {
  const today = new Date(now);
  const a = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const d = parseDay(iso);
  const b = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((b - a) / 86_400_000);
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days === -1) return "yesterday";
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}

/** 916 -> "916 ms", 1640 -> "1.6s", 74000 -> "1m 14s". */
export function formatDuration(ms: number): string {
  const v = Math.max(0, Math.round(ms));
  if (v < 1000) return `${v} ms`;
  if (v < 60_000) return `${(v / 1000).toFixed(1)}s`;
  return `${Math.floor(v / 60_000)}m ${Math.round((v % 60_000) / 1000)}s`;
}

/* ── Cards and columns ── */

export const labelText = (l: string | KanbanLabel) => (typeof l === "string" ? l : l.text);
export const toLabel = (l: string | KanbanLabel): KanbanLabel => (typeof l === "string" ? { text: l } : l);

/** The first unlocked column after the card's own; none for a locked card or the last column. */
export function nextColumn(columns: KanbanColumn[], card: Pick<KanbanCard, "column" | "locked">): KanbanColumn | undefined {
  if (card.locked) return undefined;
  const i = columns.findIndex((c) => c.id === card.column);
  if (i === -1) return undefined;
  return columns.slice(i + 1).find((c) => !c.locked);
}

/** Columns a card can move to: every other unlocked column. */
export function moveTargets(columns: KanbanColumn[], card: Pick<KanbanCard, "column" | "locked">): KanbanColumn[] {
  return card.locked ? [] : columns.filter((c) => c.id !== card.column && !c.locked);
}

const STATE_STATUS: Record<KanbanCardState, DetailStatus> = {
  busy: { label: "Working", tone: "info" },
  blocked: { label: "Needs you", tone: "warning" },
  failed: { label: "Failed", tone: "danger" },
};

/** The status pill: a live card state wins, else the card's column (in its tone, accent by default). */
export function cardStatus(card: Pick<KanbanCard, "state" | "column">, columns: KanbanColumn[]): DetailStatus | undefined {
  if (card.state) return STATE_STATUS[card.state];
  const col = columns.find((c) => c.id === card.column);
  return col ? { label: col.title, tone: col.tone ?? "accent" } : undefined;
}

/** Done and total for the progress bar: the checklist, else the steps, else card.checklist. */
export function progressOf(checklist: DetailChecklistItem[] | undefined, steps: DetailStep[] | undefined, card?: Pick<KanbanCard, "checklist">): { done: number; total: number; noun: "checklist" | "steps" } | null {
  if (checklist?.length) return { done: checklist.filter((c) => c.done).length, total: checklist.length, noun: "checklist" };
  if (steps?.length) return { done: steps.filter((s) => s.status === "done").length, total: steps.length, noun: "steps" };
  if (card?.checklist && card.checklist.total > 0) return { ...card.checklist, noun: "checklist" };
  return null;
}

/* ── Header actions ── */

/** Fold the actions to icons when the whole action row would take more than this share of the header row. */
export const ACTION_SHARE = 0.55;

/**
 * How the action row fits: "full" (labels), "icons" (actions with an icon lose their label) or "menu" (the
 * secondary actions move into ⋯ as well). Widths in px; `gap` between buttons.
 */
export function foldActions(row: number, widths: { actions: number[]; icon: number; primary: number; more: number }, iconable: boolean[], gap = 8): "full" | "icons" | "menu" {
  const budget = row * ACTION_SHARE;
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0) + gap * Math.max(0, xs.length - 1);
  const tail = [widths.more, widths.primary].filter((w) => w > 0);
  if (sum([...widths.actions, ...tail]) <= budget) return "full";
  const iconWidths = widths.actions.map((w, i) => (iconable[i] ? widths.icon : w));
  if (sum([...iconWidths, widths.more || widths.icon, widths.primary].filter((w) => w > 0)) <= budget) return "icons";
  return "menu";
}

/* ── Labels and lists ── */

/**
 * Freeform labels: comma separated, trimmed, repeats dropped (case aside). A label you keep keeps its tone.
 */
export function parseLabels(text: string, current: KanbanLabel[]): KanbanLabel[] {
  const seen = new Set<string>();
  const out: KanbanLabel[] = [];
  for (const raw of text.split(",")) {
    const t = raw.trim();
    const k = t.toLowerCase();
    if (!t || seen.has(k)) continue;
    seen.add(k);
    const kept = current.find((l) => l.text.toLowerCase() === k);
    out.push(kept ? { ...kept, text: t } : { text: t });
  }
  return out;
}

/** Toggle a label by text (case aside), keeping the option's tone. */
export function toggleLabel(current: KanbanLabel[], option: KanbanLabel): KanbanLabel[] {
  const k = option.text.toLowerCase();
  return current.some((l) => l.text.toLowerCase() === k) ? current.filter((l) => l.text.toLowerCase() !== k) : [...current, option];
}

/** Move the item at `i` by `dir`; out of range leaves the list as it is. */
export function moveItem<T>(list: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (i < 0 || j < 0 || i >= list.length || j >= list.length) return list;
  const next = list.slice();
  [next[i], next[j]] = [next[j] as T, next[i] as T];
  return next;
}

export const defaultCountLabel = (done: number, total: number) => `${done} of ${total}`;

/** Newest first. */
export const newestFirst = (a: DetailActivity, b: DetailActivity) => b.at - a.at;
