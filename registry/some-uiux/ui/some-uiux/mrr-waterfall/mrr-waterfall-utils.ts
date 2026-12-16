/** Pure helpers for MRR Waterfall: the bridge bars, the fitted axis, the SaaS ratios and money text. No React. */

import { niceTicks } from "../chart/chart-utils";

export type MrrMoveKind = "new" | "expansion" | "reactivation" | "contraction" | "churn";

export interface MrrAccount {
  id: string;
  name: string;
  /** A short line under the name: when it happened and what changed. */
  detail?: string;
  /** Size of the move in MRR, always positive; the movement kind gives the sign. */
  amount: number;
}

export interface MrrMovement {
  kind: MrrMoveKind;
  /** Total size of the movement in MRR, always positive. */
  amount: number;
  /** How many accounts moved, listed or not. */
  count: number;
  /** Its biggest customers; the part of the amount they leave uncovered becomes one "everyone else" row. */
  accounts?: MrrAccount[];
  /** Overrides the default name ("New customers") and the short axis label ("New"). */
  label?: string;
  short?: string;
}

export interface MrrPeriod {
  id: string;
  /** In the switch: "Q3", "Aug". */
  label: string;
  /** Under the title: "Jul 1 to Sep 30, 2026". */
  caption: string;
  /** "Jul 1": used in "since Jul 1" and the start bar. */
  startLabel: string;
  /** "Sep 30": used in "Ending MRR on Sep 30". */
  endLabel: string;
  /** MRR on the first day. */
  startMrr: number;
  /** Paying accounts on the first day, for logo churn. Leave out to hide it. */
  startAccounts?: number;
  movements: MrrMovement[];
}

export type MrrUnit = "currency" | "percent";
/** A bar key: "start", "end" or a movement kind. */
export type MrrBarKey = "start" | "end" | MrrMoveKind;

export const KIND_ORDER: MrrMoveKind[] = ["new", "expansion", "reactivation", "contraction", "churn"];
export const isLoss = (k: MrrMoveKind) => k === "contraction" || k === "churn";

// Name, axis label, and the count phrase (plural, singular).
const NAMES: Record<MrrMoveKind, [string, string, string, string]> = {
  new: ["New customers", "New", "customers signed", "customer signed"],
  expansion: ["Upgrades", "Up", "customers upgraded", "customer upgraded"],
  reactivation: ["Win-backs", "Back", "customers returned", "customer returned"],
  contraction: ["Downgrades", "Down", "customers downgraded", "customer downgraded"],
  churn: ["Cancellations", "Lost", "customers left", "customer left"],
};
export const moveName = (m: Pick<MrrMovement, "kind" | "label">) => m.label ?? NAMES[m.kind][0];
export const moveShort = (m: Pick<MrrMovement, "kind" | "short">) => m.short ?? NAMES[m.kind][1];
export const countNoun = (kind: MrrMoveKind, n: number) => NAMES[kind][n === 1 ? 3 : 2];

export interface MrrBar {
  key: MrrBarKey;
  /** Where the bar starts and ends on the value axis (from below to for a gain, above to for a loss). */
  from: number;
  to: number;
  /** Signed change for a movement, the level for start and end. */
  value: number;
}

/** The movement kinds present in any period, in bridge order, so every period has the same bars and they can morph. */
export function kindsOf(periods: MrrPeriod[]): MrrMoveKind[] {
  const seen = new Set(periods.flatMap((p) => p.movements.map((m) => m.kind)));
  return KIND_ORDER.filter((k) => seen.has(k));
}

export const movementOf = (p: MrrPeriod, kind: MrrMoveKind): MrrMovement => p.movements.find((m) => m.kind === kind) ?? { kind, amount: 0, count: 0 };

export function endMrr(p: MrrPeriod): number {
  return p.movements.reduce((s, m) => s + (isLoss(m.kind) ? -1 : 1) * Math.max(0, m.amount), p.startMrr);
}

/** Start, one floating bar per kind, end. In percent units every value is a share of the starting MRR (start = 100). */
export function barsOf(p: MrrPeriod, kinds: MrrMoveKind[], unit: MrrUnit): MrrBar[] {
  const k = unit === "percent" && p.startMrr > 0 ? 100 / p.startMrr : 1;
  const start = p.startMrr * k;
  const out: MrrBar[] = [{ key: "start", from: 0, to: start, value: start }];
  let level = start;
  for (const kind of kinds) {
    const d = Math.max(0, movementOf(p, kind).amount) * k * (isLoss(kind) ? -1 : 1);
    out.push({ key: kind, from: level, to: level + d, value: d });
    level += d;
  }
  out.push({ key: "end", from: 0, to: level, value: level });
  return out;
}

/**
 * The value axis: fitted to the levels the bridge passes through, with room under the lowest level so start and end
 * still read as tall bars (drawn with a break mark), and zero when the fit would reach it anyway.
 */
export function axisOf(bars: MrrBar[]): { lo: number; hi: number; ticks: number[]; broken: boolean } {
  const levels = bars.flatMap((b) => (b.key === "start" || b.key === "end" ? [b.to] : [b.from, b.to]));
  const min = Math.min(...levels);
  const max = Math.max(...levels);
  const span = Math.max(max - min, Math.abs(max) * 0.02, 1e-9);
  const low = min - span * 0.45;
  const ticks = niceTicks(low <= 0 ? 0 : low, max + span * 0.08, 6);
  const lo = ticks[0] ?? 0;
  const hi = ticks[ticks.length - 1] ?? 1;
  return { lo, hi, ticks, broken: lo > 0 };
}

export interface MrrRatios {
  end: number;
  change: number;
  /** Change as a share of the starting MRR. */
  growth: number;
  /** (start + expansion + reactivation − contraction − churn) / start. */
  nrr: number | null;
  /** Gains over losses; null when nothing was lost. */
  quick: number | null;
  /** Cancelled accounts over accounts at the start. */
  logoChurn: number | null;
}

export function ratiosOf(p: MrrPeriod): MrrRatios {
  const a = (k: MrrMoveKind) => Math.max(0, movementOf(p, k).amount);
  const end = endMrr(p);
  const losses = a("contraction") + a("churn");
  const churned = movementOf(p, "churn").count;
  return {
    end,
    change: end - p.startMrr,
    growth: p.startMrr > 0 ? (end - p.startMrr) / p.startMrr : 0,
    nrr: p.startMrr > 0 ? (p.startMrr + a("expansion") + a("reactivation") - losses) / p.startMrr : null,
    quick: losses > 0 ? (a("new") + a("expansion") + a("reactivation")) / losses : null,
    logoChurn: p.startAccounts && p.startAccounts > 0 ? churned / p.startAccounts : null,
  };
}

/** The listed accounts, largest first, then one row for the rest when the listed ones do not cover the movement. */
export function accountRows(m: MrrMovement, limit: number): { rows: MrrAccount[]; rest: { amount: number; count: number } | null } {
  const rows = [...(m.accounts ?? [])].sort((x, y) => y.amount - x.amount).slice(0, Math.max(0, limit));
  const listed = rows.reduce((s, r) => s + r.amount, 0);
  const amount = Math.max(0, m.amount - listed);
  const count = Math.max(0, m.count - rows.length);
  return { rows, rest: count > 0 || amount > 0.5 ? { amount, count } : null };
}

const MINUS = "\u2212";

/** $465,650 */
export function fullMoney(v: number, currency = "$"): string {
  return `${v < 0 ? MINUS : ""}${currency}${Math.round(Math.abs(v)).toLocaleString("en-US")}`;
}

/** 412.4k, 1.24M, 860 (no symbol: bar labels). */
export function compactNumber(v: number): string {
  const a = Math.abs(v);
  if (a >= 1e6) return `${(a / 1e6).toFixed(2)}M`;
  if (a >= 1e3) return `${(a / 1e3).toFixed(1)}k`;
  return String(Math.round(a));
}

/** A value on the bars or the axis, in the chosen unit. Signed when `signed`. */
export function unitText(v: number, unit: MrrUnit, { currency = "$", signed = false, axis = false }: { currency?: string; signed?: boolean; axis?: boolean } = {}): string {
  const body = unit === "percent" ? (axis ? `${Math.round(Math.abs(v) * 10) / 10}%` : Math.abs(v).toFixed(1)) : `${axis ? currency : ""}${axis ? compactAxis(Math.abs(v)) : compactNumber(v)}`;
  if (!signed) return v < 0 ? `${MINUS}${body}` : body;
  if (body === "0.0" || body === "0") return body;
  return `${v < 0 ? MINUS : "+"}${body}`;
}

/** $350k, $1.2M on the axis. */
function compactAxis(a: number): string {
  if (a >= 1e6) return `${Number((a / 1e6).toFixed(2))}M`;
  if (a >= 1e3) return `${Number((a / 1e3).toFixed(1))}k`;
  return String(Math.round(a));
}

/** +$6,400 or +1.37% of start, for account rows and the panel total. */
export function moveText(amount: number, start: number, unit: MrrUnit, currency = "$"): string {
  const sign = amount < 0 ? MINUS : "+";
  if (unit === "percent") return `${sign}${(start > 0 ? (Math.abs(amount) / start) * 100 : 0).toFixed(2)}%`;
  return `${sign}${fullMoney(Math.abs(amount), currency)}`;
}

export const pctText = (share: number, digits = 1) => `${share < 0 ? MINUS : share > 0 ? "+" : ""}${Math.abs(share * 100).toFixed(digits)}%`;
