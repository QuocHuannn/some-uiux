"use client";
/* Demo-only: a scripted deploy on a virtual clock, sped up so a 1m 18s run plays in about 13 seconds. */

import { useCallback, useEffect, useRef, useState } from "react";
import type { DeployFix, DeployLogLine, DeployRunStatus, DeployStep } from "@/components/ui/some-uiux/deploy-run/deploy-run";

const T0 = Date.UTC(2026, 11, 13, 9, 30, 0);
const PLAN = [
  { id: "clone", name: "Clone repository", detail: "main at 4f2c9e1", s: 8, lines: ["Fetching origin", "Checked out 4f2c9e1"] },
  { id: "install", name: "Install dependencies", detail: "bun, 412 packages", s: 12, lines: ["Resolving 412 packages", "Linked 412 packages in 9.4s"] },
  { id: "build", name: "Build image", detail: "linux/arm64, 4 of 9 layers cached", s: 24, lines: ["Step 1/9 : FROM oven/bun:1.2-alpine", "Step 3/9 : COPY . .", "Step 5/9 : RUN bun install --production", "Step 8/9 : RUN bun run build", "Pushed registry.relaybox.example/api:v2.14.3"] },
  { id: "checks", name: "Run checks", detail: "unit and smoke", s: 12, lines: ["412 tests passed", "Smoke test on the canary passed"] },
  { id: "migrate", name: "Migrate database", detail: "2 pending migrations", s: 6, lines: ["Applied 0042_invoice_index", "Applied 0043_drop_legacy_flags"] },
  { id: "rollout", name: "Roll out", detail: "3 regions, 10% then 100%", s: 16, lines: ["Canary at 10% in eu-west", "Healthy in 3 of 3 regions"] },
];
const FAIL_AT = { step: "build", s: 12 };
const FAIL_LINES: [number, string, "info" | "error"][] = [
  [21, "Step 3/9 : COPY . .", "info"],
  [25, "Step 5/9 : RUN bun install --production", "info"],
  [29, "error: sharp@0.36.0 has no prebuilt binary for linux-arm64 (musl)", "error"],
  [32, "The command 'bun install --production' returned a non-zero code: 1", "info"],
];
export const DEMO_FIX: Omit<DeployFix, "requestedAt"> = {
  id: "pin-sharp",
  title: "Pin sharp to 0.35.5 and rebuild",
  summary: "sharp 0.36.0 ships no prebuilt binary for linux-arm64 on musl yet, so the install step fails on this runner. 0.35.5 has one and the image code does not use anything newer.",
  patch: '   "dependencies": {\n-    "sharp": "^0.36.0",\n+    "sharp": "0.35.5",\n     "zod": "^4.2.1"',
};

/** The run at `t` seconds of virtual time. */
export function runAt(t: number, failing: boolean): { steps: DeployStep[]; logs: DeployLogLine[]; status: DeployRunStatus; now: number } {
  const steps: DeployStep[] = [];
  const logs: DeployLogLine[] = [];
  let at = 0;
  let status: DeployRunStatus = "running";
  for (const p of PLAN) {
    const failsHere = failing && p.id === FAIL_AT.step;
    const len = failsHere ? FAIL_AT.s : p.s;
    if (status !== "running" || t < at) {
      steps.push({ id: p.id, name: p.name, detail: p.detail, status: "pending" });
      continue;
    }
    const doneAt = at + len;
    const finished = t >= doneAt;
    steps.push({ id: p.id, name: p.name, detail: p.detail, status: finished ? (failsHere ? "failed" : "done") : "running", startedAt: T0 + at * 1000, endedAt: finished ? T0 + doneAt * 1000 : undefined });
    if (failsHere) {
      for (const [s, text, level] of FAIL_LINES) if (t >= s) logs.push({ at: T0 + s * 1000, text, level, step: p.id });
    } else
      p.lines.forEach((text, i) => {
        const s = at + ((i + 1) * len) / (p.lines.length + 1);
        if (t >= s) logs.push({ at: T0 + s * 1000, text, step: p.id });
      });
    if (finished && failsHere) status = "failed";
    at = doneAt;
  }
  if (status === "running" && t >= at) status = "done";
  const end = status === "running" ? t : Math.min(t, at);
  return { steps, logs, status, now: T0 + end * 1000 };
}

export const RUN_END = PLAN.reduce((n, p) => n + p.s, 0);
export const FAIL_END = PLAN.slice(0, 2).reduce((n, p) => n + p.s, 0) + FAIL_AT.s;

/** Plays a run at 6x; `start(failing)` restarts it. */
export function useDemoRun(initial: { t: number; failing: boolean }) {
  const [state, setState] = useState(initial);
  const timer = useRef(0);
  useEffect(() => () => window.clearInterval(timer.current), []);
  const start = useCallback((failing: boolean) => {
    window.clearInterval(timer.current);
    const t0 = performance.now();
    setState({ t: 0, failing });
    timer.current = window.setInterval(() => {
      const t = ((performance.now() - t0) / 1000) * 6;
      const end = failing ? FAIL_END : RUN_END;
      setState({ t: Math.min(t, end), failing });
      if (t >= end) window.clearInterval(timer.current);
    }, 100);
  }, []);
  const cancel = useCallback(() => window.clearInterval(timer.current), []);
  return { ...runAt(state.t, state.failing), t: state.t, failing: state.failing, start, cancel };
}
