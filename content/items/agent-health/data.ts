import type { HealthInput, HealthPeriod } from "@/components/ui/some-uiux/agent-health/agent-health";

const DAY = 86_400_000;
/** Fixed so the countdowns read the same on every visit. */
export const AS_OF = new Date("2026-11-13T09:00:00");
const at = (days: number) => new Date(AS_OF.getTime() + days * DAY);
/** Sparkline y positions (top is high) turned into values. */
const v = (ys: number[]) => ys.map((y) => 24 - y);

export const AGENT = { name: "support-triage", environment: "production", owner: "Owner: Northwind Support Platform" };

const ROLLBACK = { label: "Roll back to prompt v13", secondaryLabel: "Open failing runs" };

export const PERIODS: Record<string, HealthPeriod> = {
  "24h": {
    score: 64,
    previousScore: 70,
    milestone: { label: "Daily budget resets", date: at(1), startedAt: at(1 - 1.724) },
    signals: [
      { id: "success", kind: "rate", label: "Success rate", description: "Down since prompt v14 went live.", value: "91.8%", status: "risk", values: v([3, 3, 6, 6, 9, 12, 15, 15, 18, 18, 21, 18]) },
      { id: "cost", kind: "cost", label: "Cost vs budget", description: "Spend today against the daily budget.", value: "$41 of $55", status: "good", values: v([21, 19.62, 17.77, 15.92, 14.08, 12.23, 10.38, 8.54, 6.69, 5.31, 3.92, 3]) },
      { id: "latency", kind: "latency", label: "Latency p95", description: "Slowest 5 percent of replies.", value: "3.4 s", status: "watch", values: v([21, 19.88, 18.75, 16.5, 14.25, 12, 8.63, 7.5, 6.37, 4.13, 3, 3]) },
      { id: "eval", kind: "eval", label: "Eval score", description: "Nightly regression suite.", value: "79", status: "watch", values: v([3, 3, 5.57, 8.14, 8.14, 10.71, 13.29, 15.86, 18.43, 18.43, 21, 21]) },
      { id: "override", kind: "override", label: "Override rate", description: "Replies a person edited or rejected.", value: "17%", status: "risk", values: v([21, 21, 19.2, 17.4, 15.6, 13.8, 12, 10.2, 8.4, 6.6, 4.8, 3]) },
    ],
    action: { text: "Errors are up 2.4x since prompt v14 went live yesterday afternoon.", ...ROLLBACK },
  },
  "7d": {
    score: 72,
    previousScore: 81,
    milestone: { label: "Budget resets", date: at(12), startedAt: at(-19.6) },
    signals: [
      { id: "success", kind: "rate", label: "Success rate", description: "Down since prompt v14 went live.", value: "93.1%", status: "risk", values: v([3, 3, 6, 3, 6, 9, 12, 15, 18, 18, 21, 18]) },
      { id: "cost", kind: "cost", label: "Cost vs budget", description: "Spend this month against the monthly budget.", value: "$412 of $600", status: "good", values: v([21, 19.45, 17.43, 15.57, 13.86, 11.69, 9.98, 7.81, 6.1, 4.71, 3.78, 3]) },
      { id: "latency", kind: "latency", label: "Latency p95", description: "Slowest 5 percent of replies.", value: "2.6 s", status: "watch", values: v([21, 19, 19, 17, 15, 13, 11, 9, 7, 5, 3, 3]) },
      { id: "eval", kind: "eval", label: "Eval score", description: "Nightly regression suite.", value: "82", status: "watch", values: v([3, 3, 6, 6, 9, 9, 12, 15, 15, 18, 21, 21]) },
      { id: "override", kind: "override", label: "Override rate", description: "Replies a person edited or rejected.", value: "11%", status: "watch", values: v([21, 21, 17.4, 17.4, 13.8, 13.8, 10.2, 10.2, 6.6, 6.6, 3, 3]) },
    ],
    action: { text: "Errors are up 2.4x since prompt v14 went live on Nov 4.", ...ROLLBACK },
  },
  "30d": {
    score: 84,
    previousScore: 83,
    milestone: { label: "Prompt review due", date: at(21), startedAt: at(-9) },
    signals: [
      { id: "success", kind: "rate", label: "Success rate", description: "Tickets resolved without a retry.", value: "97.2%", status: "good", values: v([21, 21, 3, 21, 3, 3, 21, 21, 3, 21, 21, 21]) },
      { id: "cost", kind: "cost", label: "Cost vs budget", description: "Spend over 30 days against the budget.", value: "$412 of $600", status: "good", values: v([21, 19.3, 17.8, 16.24, 14.87, 13.18, 11.58, 10.07, 8.23, 6.39, 4.51, 3]) },
      { id: "latency", kind: "latency", label: "Latency p95", description: "Slowest 5 percent of replies.", value: "1.9 s", status: "good", values: v([21, 3, 21, 3, 21, 3, 3, 21, 3, 3, 3, 3]) },
      { id: "eval", kind: "eval", label: "Eval score", description: "Nightly regression suite.", value: "86", status: "good", values: v([21, 12, 12, 3, 12, 3, 3, 12, 12, 3, 12, 12]) },
      { id: "override", kind: "override", label: "Override rate", description: "Replies a person edited or rejected.", value: "8%", status: "good", values: v([12, 21, 12, 12, 3, 12, 12, 21, 12, 12, 12, 12]) },
    ],
    action: { text: "Nothing needs doing right now." },
  },
};

export const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

const SUMMARY: Record<string, string> = {
  "24h":
    "Score is 64 over the last 24 hours, down 6. Success rate (91.8%) and override rate (17%) are at risk. Latency p95 (3.4 s) and eval score (79) are on watch. Cost vs budget ($41 of $55) is fine. Errors began with prompt v14 yesterday afternoon and latency followed, which points to a quality regression, not load, so rolling back is the safest next step.",
  "7d":
    "Score is 72 over the last 7 days, down 9. Success rate (93.1%) is at risk. Latency p95 (2.6 s), eval score (82) and override rate (11%) are on watch. Cost vs budget ($412 of $600) is fine. Success rate slipped after prompt v14 went live on Nov 4, and eval score and override rate drifted the same week, so this reads as a quality regression, not load.",
  "30d": "Score is 84 over the last 30 days, up 1. Every signal is good: nothing needs doing right now.",
};

/** A stand-in for a model call: thinks for a moment, then streams words. `failAfter` stops half way with an error. */
export async function* demoSummary(input: HealthInput, signal: AbortSignal, failAfter?: number): AsyncGenerator<string> {
  await sleep(700, signal);
  const words = (SUMMARY[input.period] ?? SUMMARY["7d"]!).split(" ");
  for (let i = 0; i < words.length; i++) {
    if (failAfter !== undefined && i === failAfter) throw new Error("The model stopped responding. Try again.");
    await sleep(28, signal);
    yield (i ? " " : "") + words[i];
  }
}

export async function demoAction(signal: AbortSignal, fail?: boolean): Promise<string> {
  await sleep(1000, signal);
  if (fail) throw new Error("The deploy API did not answer. Nothing was changed.");
  return "Rolled back to prompt v13";
}
