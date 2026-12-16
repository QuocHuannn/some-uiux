/** Pure helpers for Budget Variance: sums per window, the shared scale, variance status and money text. No React. */

export interface BudgetLineItem {
  /** Stable key, shared across windows. */
  id: string;
  name: string;
  /** Planned spend by window id. */
  budget: Record<string, number>;
  /** Actual spend by window id. */
  actual: Record<string, number>;
}

export interface BudgetDepartment {
  id: string;
  name: string;
  /** Who answers for the spend: shown as an avatar and read out with the row. */
  owner?: { name: string; avatar?: string };
  lines: BudgetLineItem[];
}

export interface BudgetWindow {
  id: string;
  /** In the switch: "Month". */
  label: string;
  /** Under the title: "November 2026". */
  caption: string;
  /** For sentences read aloud: "in November". Defaults to "for" plus the caption. */
  phrase?: string;
}

export type VarianceStatus = "over" | "under" | "on-plan";

export interface Figure {
  actual: number;
  budget: number;
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const at = (r: Record<string, number>, w: string) => (Number.isFinite(r[w]) ? r[w]! : 0);

export const lineFigure = (l: BudgetLineItem, w: string): Figure => ({ actual: at(l.actual, w), budget: at(l.budget, w) });

/** A department's figure is the sum of its lines, so the table always reconciles. */
export const departmentFigure = (d: BudgetDepartment, w: string): Figure => ({
  actual: sum(d.lines.map((l) => at(l.actual, w))),
  budget: sum(d.lines.map((l) => at(l.budget, w))),
});

export const totalFigure = (ds: BudgetDepartment[], w: string): Figure => {
  const f = ds.map((d) => departmentFigure(d, w));
  return { actual: sum(f.map((x) => x.actual)), budget: sum(f.map((x) => x.budget)) };
};

/** Every figure for one window, keyed "total", "d:<id>" and "l:<dept>/<line>". */
export function figuresFor(ds: BudgetDepartment[], w: string): Map<string, Figure> {
  const out = new Map<string, Figure>();
  out.set("total", totalFigure(ds, w));
  for (const d of ds) {
    out.set(`d:${d.id}`, departmentFigure(d, w));
    for (const l of d.lines) out.set(`l:${d.id}/${l.id}`, lineFigure(l, w));
  }
  return out;
}

/**
 * The end of the shared scale as a multiple of budget: at least 1.2, rounded up to a tenth so the largest ratio of any
 * line, department or total in any window fits. The budget tick then sits at the same x in every row and window.
 */
export function scaleMax(ds: BudgetDepartment[], windows: string[]): number {
  let hi = 1.2;
  for (const w of windows) {
    for (const f of figuresFor(ds, w).values()) if (f.budget > 0) hi = Math.max(hi, f.actual / f.budget);
  }
  return Math.ceil(hi * 10 - 1e-9) / 10;
}

/** Over budget is unfavourable for spend; a variance under `onPlan` of budget is neutral. */
export function varianceStatus(f: Figure, onPlan = 0.005): VarianceStatus {
  if (f.budget <= 0) return f.actual > 0 ? "over" : "on-plan";
  const share = (f.actual - f.budget) / f.budget;
  return Math.abs(share) < onPlan ? "on-plan" : share > 0 ? "over" : "under";
}

export const varianceShare = (f: Figure) => (f.budget > 0 ? (f.actual - f.budget) / f.budget : 0);

const MINUS = "\u2212";

/** $820, $93.1k, $1.37M. Negative amounts take a true minus. */
export function money(v: number, currency = "$"): string {
  const a = Math.abs(v);
  const sign = v < 0 ? MINUS : "";
  if (a >= 1e6) return `${sign}${currency}${(a / 1e6).toFixed(2)}M`;
  if (a >= 1e3) return `${sign}${currency}${(a / 1e3).toFixed(1)}k`;
  return `${sign}${currency}${Math.round(a)}`;
}

/** The variance with its sign: +$34.6k, −$2.9k. Rounds to what is drawn, so a tiny variance never reads −$0. */
export function signedMoney(v: number, currency = "$"): string {
  const text = money(Math.abs(v), currency);
  if (text === money(0, currency)) return text;
  return `${v < 0 ? MINUS : "+"}${text}`;
}

/** +19.0% over, −4.0% under, +0.2% on plan. */
export function shareText(share: number, status: VarianceStatus): string {
  const pct = `${share < 0 ? MINUS : "+"}${Math.abs(share * 100).toFixed(1)}%`;
  return `${pct} ${status === "over" ? "over" : status === "under" ? "under" : "on plan"}`;
}

/** The sentence a screen reader hears for one row. */
export function figureSentence(name: string, f: Figure, status: VarianceStatus, currency = "$"): string {
  if (f.budget <= 0) return `${name}: spent ${money(f.actual, currency)} with no budget set.`;
  const gap = Math.abs(f.actual - f.budget);
  const pct = `${Math.abs(varianceShare(f) * 100).toFixed(1)} percent`;
  const verdict = status === "on-plan" ? `on plan, ${money(gap, currency)} ${f.actual >= f.budget ? "over" : "under"}` : status === "over" ? `${money(gap, currency)} over budget, ${pct}, unfavorable` : `${money(gap, currency)} under budget, ${pct}, favorable`;
  return `${name}: spent ${money(f.actual, currency)} of ${money(f.budget, currency)}, ${verdict}.`;
}
