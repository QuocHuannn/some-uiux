import type { Kpi, KpiBreakdownRow } from "@/components/ui/some-uiux/kpi-drilldown/kpi-drilldown";

/** A deterministic generator, so the server and the browser draw the same series. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const END = "2026-12-14";
const DAYS = 180;

/** A daily series: base, a drift per day, a weekly rhythm (Dec 14, 2026 is a Monday) and noise. */
function series(seed: number, base: number, drift: number, weekly: number, noise: number): number[] {
  const rnd = seeded(seed);
  return Array.from({ length: DAYS }, (_, i) => {
    const weekday = (((i - (DAYS - 1)) % 7) + 7 + 1) % 7;
    const week = weekday === 0 || weekday === 6 ? 1 - weekly : 1 + weekly * 0.4;
    return base * (1 + drift * i) * week * (1 + (rnd() - 0.5) * noise);
  });
}

/** Splits a total into rows by share, each share wobbling a little from day to day. */
function split(total: number[], parts: [string, string, number][], seed: number): KpiBreakdownRow[] {
  const rnd = seeded(seed);
  const wobble = total.map(() => parts.map(([, , w]) => w * (1 + (rnd() - 0.5) * 0.2)));
  return parts.map(([id, label], p) => ({ id, label, values: total.map((v, i) => (v * wobble[i]![p]!) / wobble[i]!.reduce((s, x) => s + x, 0)) }));
}

/** Rates per row around the overall rate. */
function around(total: number[], parts: [string, string, number][], seed: number): KpiBreakdownRow[] {
  const rnd = seeded(seed);
  return parts.map(([id, label, f]) => ({ id, label, values: total.map((v) => v * f * (1 + (rnd() - 0.5) * 0.06)) }));
}

const CHANNELS: [string, string, number][] = [
  ["web", "Web shop", 0.46],
  ["app", "Mobile app", 0.29],
  ["market", "Marketplaces", 0.17],
  ["trade", "Trade accounts", 0.08],
];
const REGIONS: [string, string, number][] = [
  ["uk", "United Kingdom", 0.52],
  ["ie", "Ireland", 0.14],
  ["nl", "Netherlands", 0.19],
  ["nordics", "Nordics", 0.15],
];

const revenue = series(11, 21_400, 0.0016, 0.18, 0.22);
const orders = series(12, 312, 0.0012, 0.2, 0.2);
const conversion = series(13, 2.6, 0.0009, 0.1, 0.12);
const repeat = series(14, 34, 0.0006, 0.04, 0.08);
const returns = series(15, 8.9, -0.0011, 0.05, 0.14);

/** A homeware shop's trading overview, in pounds. */
export const SHOP_KPIS: Kpi[] = [
  { id: "revenue", label: "Net sales", unit: "currency", aggregate: "sum", description: "Order value after discounts and refunds, excluding VAT and shipping.", values: revenue, breakdowns: { channel: split(revenue, CHANNELS, 21), region: split(revenue, REGIONS, 22) } },
  { id: "orders", label: "Orders", unit: "count", aggregate: "sum", description: "Paid orders, counted on the day they were placed.", values: orders, breakdowns: { channel: split(orders, CHANNELS, 23), region: split(orders, REGIONS, 24) } },
  { id: "aov", label: "Average basket", unit: "currency", aggregate: "mean", description: "Net sales per order, averaged by day.", values: revenue.map((v, i) => v / orders[i]!) },
  { id: "conversion", label: "Visit to order", unit: "percent", aggregate: "mean", description: "Share of sessions that ended in a paid order.", values: conversion, breakdowns: { channel: around(conversion, [["web", "Web shop", 0.92], ["app", "Mobile app", 1.31], ["market", "Marketplaces", 0.86], ["trade", "Trade accounts", 1.9]], 25) } },
  { id: "repeat", label: "Returning buyers", unit: "percent", aggregate: "mean", description: "Orders from customers who had ordered before.", values: repeat },
  { id: "returns", label: "Return rate", unit: "percent", aggregate: "mean", lowerIsBetter: true, description: "Items sent back as a share of items shipped.", values: returns, breakdowns: { channel: around(returns, [["web", "Web shop", 1.04], ["app", "Mobile app", 0.88], ["market", "Marketplaces", 1.27], ["trade", "Trade accounts", 0.42]], 26) } },
];

export const SHOP_DIMENSIONS = [
  { value: "channel", label: "Channel" },
  { value: "region", label: "Region" },
];

/** A developer platform's health strip: four metrics for the compact cards with tabs. */
export const API_KPIS: Kpi[] = [
  { id: "requests", label: "API requests", shortLabel: "Requests", unit: "count", aggregate: "sum", description: "Authenticated requests across every region.", values: series(31, 1_840_000, 0.0021, 0.24, 0.16) },
  { id: "developers", label: "Active developers", shortLabel: "Developers", unit: "count", aggregate: "last", description: "Distinct keys with a request in the last 28 days.", values: series(32, 3_120, 0.0018, 0.01, 0.015).map((v, i, a) => (i ? Math.max(v, a[i - 1]! * 0.995) : v)) },
  { id: "errors", label: "Error rate", shortLabel: "Errors", unit: "percent", aggregate: "mean", lowerIsBetter: true, description: "Responses with a 5xx status.", values: series(33, 0.42, -0.0012, 0.05, 0.4) },
  { id: "latency", label: "p95 latency, ms", shortLabel: "Latency", unit: "count", aggregate: "mean", lowerIsBetter: true, description: "95th percentile response time at the edge, in milliseconds.", values: series(34, 212, -0.0004, 0.06, 0.12) },
];
