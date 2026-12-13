/** @registry part-of="template-saas-crm-landing" */

export type DealStage = "Qualified" | "Proposal" | "Negotiation";

export interface Lead {
  initials: string;
  name: string;
  company: string;
  email: string;
  stage: DealStage;
  value: number;
  next: string;
}

/** Leads in a stage ("All" keeps every one) whose name, company or email holds the query. */
export function filterLeads(leads: readonly Lead[], stage: DealStage | "All", query: string): Lead[] {
  const q = query.trim().toLowerCase();
  return leads.filter((l) => (stage === "All" || l.stage === stage) && (!q || `${l.name} ${l.company} ${l.email}`.toLowerCase().includes(q)));
}

/** Whole dollars with thousands separators: 24500 → "$24,500". */
export function usd(n: number): string {
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

/** A short dollar amount: 24500 → "$24.5k". */
export function usdShort(n: number): string {
  return n >= 1000 ? `$${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : `$${n}`;
}

/** A plausible email: a name and the domain shape. */
export function isEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
}

/**
 * Points of a smooth line through values on a w × h box (top padding pad), as an SVG path. Uses a monotone-ish
 * cardinal curve so the line never overshoots between two months.
 */
export function linePath(values: readonly number[], w: number, h: number, max: number, pad = 8): { d: string; pts: [number, number][] } {
  const step = values.length > 1 ? w / (values.length - 1) : 0;
  const pts = values.map((v, i) => [i * step, pad + (h - pad) * (1 - v / max)] as [number, number]);
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const cx = (x0 + x1) / 2;
    d += ` C${cx.toFixed(1)} ${y0.toFixed(1)} ${cx.toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return { d, pts };
}

/** The yearly price per month after a discount, rounded down like a price sheet: 29 at 20% → 23. */
export function annualMonthly(monthly: number, discount: number): number {
  return Math.floor(monthly * (1 - discount));
}
