import type { BeeswarmCategory, BeeswarmDatum, BeeswarmMetric } from "@/components/ui/some-uiux/beeswarm/beeswarm";

/** A small seeded generator, so the demo is the same on the server and in the browser. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
const rand = seeded(20261216);
const normal = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());

export const TIERS: BeeswarmCategory[] = [
  { key: "large", label: "Large model" },
  { key: "small", label: "Small model" },
  { key: "open", label: "Open weights" },
];

const TASKS = ["Research", "Coding", "Support"];
const REGIONS = ["Americas", "Europe", "Asia Pacific"];
const PROFILE: Record<string, { latency: number; cost: number; tokens: number }> = {
  large: { latency: 18, cost: 0.42, tokens: 38000 },
  small: { latency: 3.2, cost: 0.018, tokens: 14000 },
  open: { latency: 7.5, cost: 0.06, tokens: 22000 },
};
const TASK_WEIGHT: Record<string, number> = { Research: 1.9, Coding: 1.3, Support: 0.45 };

export const RUNS: BeeswarmDatum[] = Array.from({ length: 280 }, (_, i) => {
  const tier = rand() < 0.22 ? "large" : rand() < 0.62 ? "small" : "open";
  const task = TASKS[Math.floor(rand() * 3)]!;
  const region = REGIONS[rand() < 0.45 ? 0 : rand() < 0.65 ? 1 : 2]!;
  const p = PROFILE[tier]!;
  const w = TASK_WEIGHT[task]!;
  const tokens = Math.round(p.tokens * w * Math.exp(normal() * 0.55));
  return {
    id: `run-${i + 1}`,
    label: `Run ${String(4100 + i * 7)}`,
    category: tier,
    values: {
      latency: Number((p.latency * w * Math.exp(normal() * 0.5)).toFixed(2)),
      cost: Number(((p.cost * tokens) / p.tokens).toFixed(4)),
      tokens,
    },
    groups: { task, region },
  };
});

const money = (v: number) => (v >= 1 ? `$${v.toFixed(2)}` : v >= 0.01 ? `${(v * 100).toFixed(1)}¢` : `${(v * 100).toFixed(2)}¢`);
export const METRICS: BeeswarmMetric[] = [
  { key: "latency", label: "Latency", scale: "log", format: (v) => (v >= 10 ? `${v.toFixed(0)}s` : `${v.toFixed(1)}s`), formatTick: (v) => `${v}s` },
  { key: "cost", label: "Cost", scale: "log", format: money, formatTick: (v) => (v >= 1 ? `$${v}` : `${Number((v * 100).toPrecision(2))}¢`) },
  { key: "tokens", label: "Tokens", scale: "log", format: (v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v)), formatTick: (v) => (v >= 1000 ? `${v / 1000}k` : String(v)) },
];

export const ROW_ORDER = { task: TASKS, region: REGIONS };
