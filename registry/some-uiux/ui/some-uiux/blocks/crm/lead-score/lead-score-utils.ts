/* Pure helpers for LeadScore (no React). */

export interface LeadSignal {
  id: string;
  label: string;
  /** -100 to 100: positive adds to the score, negative takes away. */
  weight: number;
  source?: string;
  detail?: string;
}

export interface ScorePoint {
  /** When the score was taken: a moment, written as the reader's day. A day alone, "2026-11-06", is that day for everyone. */
  at: string | number | Date;
  score: number;
}

export interface ExplainChange {
  label: string;
  delta: number;
  source?: string;
}

export interface ExplainAnswer {
  summary: string;
  changes: ExplainChange[];
}

export interface ExplainContext {
  from: number | undefined;
  to: number;
  signals: LeadSignal[];
}

export type Band = "cold" | "warm" | "hot";

/** 0 to 100, whole number; anything that is not a finite number reads as 0. */
export function clampScore(n: unknown): number {
  const v = typeof n === "number" && Number.isFinite(n) ? n : 0;
  return Math.round(Math.min(100, Math.max(0, v)));
}

export const bandOf = (score: number): Band => (score >= 70 ? "hot" : score >= 40 ? "warm" : "cold");

export const BAND_LABEL: Record<Band, string> = { cold: "Cold", warm: "Warm", hot: "Hot" };

/** Valid signals, weight clamped to -100..100, largest effect first (stable). */
export function sortSignals(signals: LeadSignal[] | undefined): LeadSignal[] {
  return (signals ?? [])
    .filter((s) => s && s.id && s.label && Number.isFinite(s.weight))
    .map((s) => ({ ...s, weight: Math.max(-100, Math.min(100, Math.round(s.weight))) }))
    .map((s, i) => ({ s, i }))
    .sort((a, b) => Math.abs(b.s.weight) - Math.abs(a.s.weight) || a.i - b.i)
    .map(({ s }) => s);
}

/** "+18", "-16", "0". */
export const signedAscii = (n: number) => (n > 0 ? `+${n}` : String(n));

/** The longest bar's weight: every bar is drawn against it. At least 1, so a list of zeros draws nothing. */
export const scaleOf = (signals: LeadSignal[]): number => Math.max(1, ...signals.map((s) => Math.abs(s.weight)));

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Nov 6" on the reader's calendar, or in `timeZone`: "UTC" until the reader's zone is known. */
export function shortDate(at: ScorePoint["at"], timeZone?: "UTC"): string {
  const day = typeof at === "string" && /^\d{4}-\d{2}-\d{2}$/.test(at);
  const d = new Date(day ? `${at}T12:00:00Z` : at);
  if (Number.isNaN(d.getTime())) return String(at);
  return day || timeZone ? `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}` : `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** The trend: since the first history point (two or more points), else since previousScore, else none. */
export function trendOf(score: number, history: ScorePoint[] | undefined, previousScore: number | undefined, timeZone?: "UTC"): { delta: number; since?: string } | undefined {
  const pts = (history ?? []).filter((p) => Number.isFinite(p?.score));
  if (pts.length >= 2) return { delta: score - clampScore(pts[0].score), since: shortDate(pts[0].at, timeZone) };
  if (typeof previousScore === "number" && Number.isFinite(previousScore)) return { delta: score - clampScore(previousScore) };
  return undefined;
}

/** The sparkline path in a w x h box, the first point on the left and the last (the current score) on the right, `pad` in from each edge so the end dot fits. */
export function sparkPath(history: ScorePoint[], w: number, h: number, pad = 3): { line: string; area: string; end: [number, number] } | undefined {
  const pts = history.filter((p) => Number.isFinite(p?.score)).map((p) => clampScore(p.score));
  if (pts.length < 2) return undefined;
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const xy = pts.map((v, i): [number, number] => [pad + (i / (pts.length - 1)) * (w - pad * 2), pad + (1 - (v - min) / span) * (h - pad * 2)]);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  return { line, area: `${line} L${xy[xy.length - 1][0].toFixed(1)} ${h} L${xy[0][0].toFixed(1)} ${h} Z`, end: xy[xy.length - 1] };
}

/** Accepts only a well formed answer; anything else is unreadable (undefined). */
export function readAnswer(raw: unknown): ExplainAnswer | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as { summary?: unknown; changes?: unknown };
  if (typeof r.summary !== "string" || !r.summary.trim() || !Array.isArray(r.changes)) return undefined;
  const changes = r.changes
    .filter((c): c is ExplainChange => !!c && typeof c.label === "string" && typeof c.delta === "number" && Number.isFinite(c.delta))
    .map((c) => ({ label: c.label, delta: Math.round(c.delta), source: typeof c.source === "string" ? c.source : undefined }));
  return { summary: r.summary.trim(), changes };
}
