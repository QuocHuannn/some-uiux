"use client";

import { useEffect, useMemo, useState } from "react";
import { AgentMonitor, type MonitorState, type MonitorStep } from "@/components/ui/some-uiux/agent-monitor/agent-monitor";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Agent Monitor";

/* ---------- Atlas Max 5: a release, step by step ---------- */

interface Beat {
  doing: string;
  done: string;
  tool: string;
  /** How long the step runs, ms. */
  ms: number;
  /** Cost shown while it runs. */
  cost: number;
  detail: string;
  output: string;
}

const BEATS: Beat[] = [
  { doing: "Collecting the closed issues", done: "Collected 14 issues", tool: "Ticketry", ms: 1700, cost: 0.01, detail: "Ticketry: issues closed since v3.1.4", output: "14 issues, 6 labelled bug" },
  { doing: "Comparing v3.1.4…main", done: "Compared 38 commits", tool: "Forge", ms: 2300, cost: 0.01, detail: "git log v3.1.4..main", output: "38 commits, 42 files changed" },
  { doing: "Drafting the release notes", done: "Drafted the release notes", tool: "Pagebook", ms: 2800, cost: 0.02, detail: "Pagebook: Release notes / v3.2.0", output: "3 sections, 14 bullets" },
  { doing: "Building the preview", done: "Built the preview in 41s", tool: "Deployhub", ms: 2600, cost: 0.03, detail: "deployhub deploy --prebuilt", output: "https://web-app-v3-2.deployhub.app" },
  { doing: "Publishing the release", done: "Published v3.2.0", tool: "Forge", ms: 1500, cost: 0.04, detail: "forge release create v3.2.0 --latest", output: "https://forge.example.com/acme/web-app/releases/tag/v3.2.0" },
  { doing: "Announcing in #releases", done: "Posted in #releases", tool: "Huddle", ms: 900, cost: 0.06, detail: "Huddle: #releases", output: "Message sent" },
];
/** The agent stops after this many steps to ask for the go-ahead. */
const ASK_AFTER = 4;
const ASK = { title: "Ready to ship", command: "forge release create v3.2.0 --latest", tool: "Forge" };
const ASK_AUTO_MS = 6000;
const HOLD_MS = 2500;

type Phase = "run" | "ask" | "done" | "failed";
interface Release {
  phase: Phase;
  /** Index of the step now running (or the next one while asking). */
  i: number;
  stepStart: number;
  askSince?: number;
  since: number;
  until?: number;
  pausedFor: number;
  pausedAt?: number;
  error?: string;
  cycle: number;
  /** A step the run stopped on. */
  stopped?: MonitorStep;
}

const fresh = (cycle: number, now: number): Release => ({ phase: "run", i: 0, stepStart: now, since: now, pausedFor: 0, cycle });

function useRelease() {
  // The run's clock starts after mount, so the server render matches; until then the release waits on its first step.
  const [s, setS] = useState<Release>(() => fresh(0, 0));
  const [started, setStarted] = useState(false);
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches */
    setS(fresh(0, Date.now()));
    setStarted(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  const paused = s.pausedAt !== undefined;

  useEffect(() => {
    if (paused || !started) return;
    let ms: number;
    let next: (cur: Release, now: number) => Release;
    if (s.phase === "run") {
      ms = Math.max(0, BEATS[s.i].ms - (Date.now() - s.stepStart));
      next = (cur, now) => (cur.i === ASK_AFTER - 1 ? { ...cur, phase: "ask", i: cur.i + 1, askSince: now } : cur.i === BEATS.length - 1 ? { ...cur, phase: "done", i: cur.i + 1, until: now } : { ...cur, i: cur.i + 1, stepStart: now });
    } else if (s.phase === "ask") {
      ms = ASK_AUTO_MS;
      next = (cur, now) => ({ ...cur, phase: "run", stepStart: now });
    } else {
      ms = HOLD_MS;
      next = (cur, now) => fresh(cur.cycle + 1, now);
    }
    const t = setTimeout(() => setS((cur) => next(cur, Date.now())), ms);
    return () => clearTimeout(t);
  }, [s.phase, s.i, s.cycle, paused, started, s.stepStart, s.askSince]);

  const allow = () => setS((cur) => (cur.phase === "ask" ? { ...cur, phase: "run", stepStart: Date.now() } : cur));
  const decline = () => setS((cur) => (cur.phase === "ask" ? { ...cur, phase: "failed", until: Date.now(), error: "Declined by you." } : cur));
  const pause = () => setS((cur) => (cur.phase === "run" && cur.pausedAt === undefined ? { ...cur, pausedAt: Date.now() } : cur));
  const resume = () =>
    setS((cur) => {
      if (cur.pausedAt === undefined) return cur;
      const gap = Date.now() - cur.pausedAt;
      return { ...cur, pausedAt: undefined, pausedFor: cur.pausedFor + gap, stepStart: cur.stepStart + gap };
    });
  const cancel = () =>
    setS((cur) => {
      if (cur.phase !== "run" && cur.phase !== "ask") return cur;
      const now = cur.pausedAt ?? Date.now();
      const beat = BEATS[Math.min(cur.i, BEATS.length - 1)];
      const stopped: MonitorStep | undefined =
        cur.phase === "run" ? { id: `c${cur.cycle}-${cur.i}`, label: beat.doing, tool: beat.tool, state: "failed", took: Math.min(beat.ms, now - cur.stepStart), detail: beat.detail } : undefined;
      return { ...cur, phase: "failed", until: now, pausedAt: undefined, error: "Cancelled by you.", stopped };
    });

  const steps = useMemo<MonitorStep[]>(() => {
    const finished = s.phase === "run" || s.phase === "ask" ? s.i : s.phase === "done" ? BEATS.length : Math.min(s.i, BEATS.length);
    const out: MonitorStep[] = BEATS.slice(0, finished).map((b, k) => ({
      id: `c${s.cycle}-${k}`,
      label: b.done,
      tool: b.tool,
      state: "done",
      took: b.ms,
      detail: b.detail,
      output: b.output,
    }));
    if (s.phase === "run") {
      const b = BEATS[s.i];
      out.push({ id: `c${s.cycle}-${s.i}`, label: b.doing, tool: b.tool, state: "running", since: s.stepStart, detail: b.detail });
    }
    if (s.phase === "failed" && s.stopped) out.push(s.stopped);
    const start = s.phase === "failed" && s.stopped ? finished + 1 : s.phase === "run" ? finished + 1 : finished;
    for (let k = start; k < BEATS.length; k++) out.push({ id: `c${s.cycle}-${k}`, label: BEATS[k].doing, tool: BEATS[k].tool, state: "queued" });
    return out;
  }, [s]);

  const state: MonitorState = s.phase === "run" ? (paused ? "paused" : "running") : s.phase === "ask" ? "waiting" : s.phase === "done" ? "finished" : "failed";
  const cost = BEATS[Math.min(s.phase === "ask" ? ASK_AFTER - 1 : s.i, BEATS.length - 1)].cost;
  return { s, state, steps, cost, allow, decline, pause, resume, cancel };
}

function Release() {
  const r = useRelease();
  const { s } = r;
  return (
    <AgentMonitor
      agent={{ name: "Atlas Max 5", role: "Release agent · web-app v3.2", model: "Atlas Max 5" }}
      state={r.state}
      steps={r.steps}
      since={s.since}
      until={s.until}
      pausedFor={s.pausedFor}
      cost={r.cost}
      ask={s.phase === "ask" ? { ...ASK, since: s.askSince } : undefined}
      outcome={s.phase === "done" ? { added: 1284, removed: 316, files: 42, note: "Tagged v3.2.0" } : undefined}
      error={s.error}
      onAllow={r.allow}
      onDecline={r.decline}
      onPause={r.pause}
      onResume={r.resume}
      onCancel={r.cancel}
      onLog={() => {}}
    />
  );
}

/* ---------- Writer: idle until it is asked to post ---------- */

type WriterPhase = "idle" | "ask" | "run" | "done" | "failed";
const POST_MS = 2500;
const POST_ASK = {
  title: "Post the pricing report to #pricing",
  command: "Hi team 👋 The pricing comparison is ready.\nPlan A $8 · Plan B $6.99 · Plan C $7.75 per seat.\nFull report: docs.example.com/pricing-report",
  tool: undefined,
};

function useWriter() {
  const [p, setP] = useState<{ phase: WriterPhase; since: number; until?: number; n: number }>({ phase: "idle", since: 0, n: 0 });
  useEffect(() => {
    if (p.phase !== "run") return;
    const t = setTimeout(() => setP((c) => (c.phase === "run" ? { ...c, phase: "done", until: Date.now() } : c)), POST_MS);
    return () => clearTimeout(t);
  }, [p.phase, p.n]);
  const request = () => setP((c) => (c.phase === "ask" || c.phase === "run" ? c : { phase: "ask", since: Date.now(), n: c.n + 1 }));
  const allow = () => setP((c) => (c.phase === "ask" ? { ...c, phase: "run", since: Date.now() } : c));
  const decline = () => setP((c) => (c.phase === "ask" ? { ...c, phase: "failed", until: Date.now() } : c));
  return { p, request, allow, decline };
}

function Writer({ w }: { w: ReturnType<typeof useWriter> }) {
  const { p } = w;
  const state: MonitorState = p.phase === "idle" ? "idle" : p.phase === "ask" ? "waiting" : p.phase === "run" ? "running" : p.phase === "done" ? "finished" : "failed";
  const id = `w${p.n}`;
  const steps: MonitorStep[] =
    p.phase === "idle"
      ? []
      : p.phase === "ask"
        ? [{ id, label: "Post to #pricing", tool: "Huddle", state: "running", since: p.since }]
        : p.phase === "run"
          ? [{ id, label: "post #pricing", tool: "Huddle", state: "running", since: p.since }]
          : p.phase === "done"
            ? [{ id, label: "Post to #pricing", tool: "Huddle", state: "done", took: POST_MS }]
            : [{ id, label: "Post to #pricing", tool: "Huddle", state: "failed", took: Math.max(0, (p.until ?? p.since) - p.since) }];
  const role = p.phase === "ask" ? "Waiting for approval to post in #pricing" : p.phase === "run" ? "Posting the report" : undefined;
  return (
    <AgentMonitor
      agent={{ name: "Writer", model: "Atlas 5", role }}
      state={state}
      steps={steps}
      since={p.phase === "idle" ? undefined : p.since}
      until={p.until}
      cost={0.04}
      ask={p.phase === "ask" ? { ...POST_ASK, since: p.since } : undefined}
      error={p.phase === "failed" ? "Failed" : undefined}
      onAllow={w.allow}
      onDecline={w.decline}
      onPause={state === "running" ? () => {} : undefined}
      onLog={() => {}}
    />
  );
}

/* ---------- Nova 5 failed, Lumen folded ---------- */

// These two runs are over: the cards show how long they took, so the clock can start at 0.
const T0 = 0;

const MIGRATION: MonitorStep[] = [
  { id: "m1", label: "Read the schema", tool: "Main DB", state: "done", took: 3100, detail: "SELECT table_name FROM information_schema.tables", output: "42 tables" },
  { id: "m2", label: "Wrote migration 0042", kind: "file", state: "done", took: 8400, detail: "migrations/0042_add_plans.sql", output: "+38 lines" },
  { id: "m3", label: "Ran the migration", tool: "Main DB", state: "failed", took: 1900, detail: "psql -f migrations/0042_add_plans.sql", output: 'ERROR: permission denied for table plans' },
  { id: "m4", label: "Verified the plans table", tool: "Main DB", state: "queued" },
];

const RESEARCH: MonitorStep[] = [
  { id: "g1", label: "Searched 12 pages", tool: "Web search", state: "done", took: 9000, detail: "competitor pricing pages", output: "12 pages, 5 relevant" },
  { id: "g2", label: "Read the competitor doc", tool: "Pagebook", state: "done", took: 4200, detail: "Pagebook: Competitor pricing", output: "3 plans compared" },
  { id: "g3", label: "Queried plan prices", tool: "Main DB", state: "done", took: 2400, detail: "SELECT name, price FROM plans", output: "3 rows" },
  { id: "g4", label: "Posted the summary", tool: "Huddle", state: "done", took: 1100, detail: "Huddle: #pricing", output: "Message sent" },
  { id: "g5", label: "Filed a follow-up", tool: "Ticketry", state: "done", took: 900, detail: "Ticketry: PRC-214", output: "Issue created" },
];

export default function AgentMonitorExample() {
  const writer = useWriter();
  return (
    <>
      <div className="grid items-start justify-items-center gap-8 py-4 lg:grid-cols-2">
        <div className="flex flex-col items-center gap-2">
          <Release />
        </div>
        <div className="flex flex-col items-center gap-2">
          <Writer w={writer} />
        </div>
        <AgentMonitor
          agent={{ name: "Nova 5", role: "Migration agent · billing-db", model: "Nova 5" }}
          state="failed"
          steps={MIGRATION}
          since={T0}
          until={T0 + 74_000}
          cost={0.21}
          error="Main DB: permission denied for table plans"
          onLog={() => {}}
        />
        <AgentMonitor
          agent={{ name: "Lumen 2 Pro", model: "Lumen 2 Pro" }}
          state="finished"
          steps={RESEARCH}
          since={T0}
          until={T0 + 52_000}
          cost={0.12}
          outcome={{ files: 3, note: "Report in Pagebook" }}
          defaultCollapsed
          onLog={() => {}}
        />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div />
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={writer.request}>
              Ask for approval
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
