import type { ChoroplethGeography, ChoroplethMap, ChoroplethMetric, ChoroplethValues } from "@/components/ui/some-uiux/choropleth-explorer/choropleth-explorer";

const MINUS = "\u2212";

/** A stable number in [0, 1) from a string: the invented figures never change between renders or builds. */
function unit(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 100000) / 100000;
}

const money = (symbol: string) => (v: number) => {
  const a = Math.abs(v);
  const s = a >= 1e9 ? `${(a / 1e9).toFixed(2)}B` : a >= 1e6 ? `${(a / 1e6).toFixed(1)}M` : a >= 1e3 ? `${Math.round(a / 1e3)}k` : `${Math.round(a)}`;
  return `${v < 0 ? MINUS : ""}${symbol}${s}`;
};
const change = (v: number) => `${v < 0 ? MINUS : v > 0 ? "+" : ""}${Math.abs(v).toFixed(1)}%`;
const share = (v: number) => `${v.toFixed(1)}%`;

export function metricsFor(symbol: string): ChoroplethMetric[] {
  return [
    { id: "revenue", label: "Sales", headline: "Total sales", format: money(symbol), scale: "sequential", total: "sum" },
    { id: "growth", label: "Year on year", headline: "Average change", format: change, scale: "diverging", total: "mean" },
    { id: "penetration", label: "Repeat buyers", headline: "Average repeat rate", format: share, scale: "sequential", total: "mean" },
  ];
}
export const METRICS = metricsFor("$");

/** Rough size of a few large markets, so the biggest states lead the way a real sales map would. */
const WEIGHT: Record<string, number> = { "us:ca": 4.2, "us:tx": 3.4, "us:ny": 3, "us:fl": 2.6, "us:il": 1.9, "us:wa": 1.8, "us:pa": 1.7, "us:ga": 1.5, "us:ma": 1.5, "us:nj": 1.4, "us:co": 1.3, "us:oh": 1.3, "us:nc": 1.3, "us:va": 1.2, "us:az": 1.1 };

/**
 * Invented figures for a coffee subscription by region: sales skewed so a few regions lead, change on both sides of
 * zero, a repeat-buyer share between 2% and 34%, and a couple of regions without repeat data.
 */
export function valuesFor(geo: ChoroplethGeography, scale: number): ChoroplethValues {
  const out: ChoroplethValues = {};
  const put = (id: string, weight: number, missing: boolean) => {
    const a = unit(`${geo.id}:${id}:r`);
    const b = unit(`${geo.id}:${id}:g`);
    const c = unit(`${geo.id}:${id}:p`);
    out[id] = {
      revenue: Math.round(scale * weight * (0.6 + a * 1.4)),
      growth: Math.round((b * 46 - 14) * 10) / 10,
      penetration: missing ? null : Math.round((2 + c * 32) * 10) / 10,
    };
  };
  for (const r of geo.regions) {
    put(r.id, WEIGHT[`${geo.id}:${r.id}`] ?? 0.55, unit(`${geo.id}:${r.id}:m`) > 0.95);
    for (const s of r.children?.shapes ?? []) put(s.id, 0.08, unit(`${geo.id}:${s.id}:m`) > 0.97);
  }
  return out;
}

export const withValues = (geo: ChoroplethGeography, scale: number, symbol?: string): ChoroplethMap => ({ ...geo, data: valuesFor(geo, scale), metrics: symbol ? metricsFor(symbol) : undefined });
