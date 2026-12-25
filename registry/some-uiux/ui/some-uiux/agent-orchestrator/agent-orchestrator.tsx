"use client";
/**
 * Agent Orchestrator: a lead agent writes a plan, hands each subtask down a connector to a worker lane, and merges what
 * comes back into one summary. Lanes show their model, the tool they are using, one streaming line of output, tokens,
 * cost and time; a limit on parallel lanes makes the rest wait in view, and the totals set the wall time against
 * running every subtask one after another.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useReducer, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronDown, CircleCheck, CircleDashed, CircleSlash, CircleX, Clock, Database, FileText, GitCompare, Globe, Hourglass, Images, PenLine, Play, RotateCcw, Search, Square, TriangleAlert, Wrench } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";
import { Fold, MotionStyle, SwapText, TickNumber, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { AGENT_PALETTE } from "@/lib/some-uiux/status";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import {
  sampleGoal,
  sampleLead,
  samplePlan,
  sampleWorkers,
  simulateOrchestration,
  type OrchestratorEvent,
  type OrchestratorLaneResult,
  type OrchestratorResult,
  type OrchestratorRun,
  type OrchestratorSubtask,
  type OrchestratorWorker,
} from "./agent-orchestrator-data";

export { PACKET_MS, sampleGoal, sampleLead, samplePlan, sampleWorkers, simulateOrchestration } from "./agent-orchestrator-data";
export type { OrchestratorEvent, OrchestratorLaneResult, OrchestratorResult, OrchestratorRun, OrchestratorRunContext, OrchestratorSubtask, OrchestratorWorker } from "./agent-orchestrator-data";

export interface AgentOrchestratorProps {
  /** What the lead is asked to do; the card heading. */
  goal?: string;
  /** Subtasks passed to the run hook. Lanes show their titles before the run starts. */
  plan?: OrchestratorSubtask[];
  /** Worker models in order. */
  workers?: OrchestratorWorker[];
  lead?: { name: string; mark?: ReactNode };
  /** Your orchestration as an async generator. Without it the sample has a labelled demo run, and your own goal or plan has no Run button. */
  run?: OrchestratorRun;
  concurrency?: number;
  defaultConcurrency?: number;
  onConcurrencyChange?: (value: number) => void;
  /** Start once when the card scrolls into view. Never with reduced motion. */
  autoStart?: boolean;
  onComplete?: (result: OrchestratorResult) => void;
  className?: string;
}

type Phase = "idle" | "planning" | "running" | "merging" | "done" | "stopped" | "failed";
type LaneStatus = "waiting" | "planned" | "starting" | "running" | "retrying" | "returned" | "failed" | "stopped";

interface Entry {
  kind: "tool" | "result" | "text" | "error";
  text: string;
}

interface Lane {
  subtask: OrchestratorSubtask;
  workerId?: string;
  status: LaneStatus;
  tool?: { name: string; target?: string };
  toolCalls: number;
  line: string;
  log: Entry[];
  tokens: number;
  cost: number;
  startedAt?: number;
  endedAt?: number;
  retryAt?: number;
  message?: string;
  result?: string;
}

interface RunState {
  phase: Phase;
  order: string[];
  lanes: Record<string, Lane>;
  summary: string;
  leadTokens: number;
  leadCost: number;
  startedAt?: number;
  firstDispatch?: number;
  lastReturn?: number;
  endedAt?: number;
  error?: string;
  /** Bumped by every reset so stale events of an aborted run are dropped. */
  run: number;
}

type Action = { type: "reset"; plan: OrchestratorSubtask[]; now?: number; run: number } | { type: "event"; event: OrchestratorEvent; now: number; run: number } | { type: "end"; phase: "stopped" | "failed"; now: number; error?: string; run: number };

const blankLane = (subtask: OrchestratorSubtask, status: LaneStatus = "waiting"): Lane => ({ subtask, workerId: subtask.workerId, status, toolCalls: 0, line: "", log: [], tokens: 0, cost: 0 });

function initial(plan: OrchestratorSubtask[], run = 0, now?: number): RunState {
  return {
    phase: now === undefined ? "idle" : "planning",
    // Every lane keeps its place (and the card its height) while the lead plans; a hook may add lanes with plan events.
    order: plan.map((s) => s.id),
    lanes: Object.fromEntries(plan.map((s) => [s.id, blankLane(s)])),
    summary: "",
    leadTokens: 0,
    leadCost: 0,
    startedAt: now,
    run,
  };
}

function patch(s: RunState, id: string, p: Partial<Lane>): RunState {
  const lane = s.lanes[id];
  return lane ? { ...s, lanes: { ...s.lanes, [id]: { ...lane, ...p } } } : s;
}

function reducer(s: RunState, a: Action): RunState {
  if (a.type === "reset") return initial(a.plan, a.run, a.now);
  if (a.run !== s.run) return s;
  if (a.type === "end") {
    const lanes = Object.fromEntries(Object.entries(s.lanes).map(([k, l]) => [k, l.status === "returned" || l.status === "failed" || l.status === "waiting" ? l : { ...l, status: "stopped" as const, endedAt: l.startedAt !== undefined ? (l.endedAt ?? a.now) : undefined }]));
    return { ...s, phase: a.phase, lanes, endedAt: a.now, error: a.error };
  }
  const e = a.event;
  const now = a.now;
  switch (e.type) {
    case "plan": {
      const lane = s.lanes[e.subtask.id] ?? blankLane(e.subtask);
      return { ...s, order: s.order.includes(e.subtask.id) ? s.order : [...s.order, e.subtask.id], lanes: { ...s.lanes, [e.subtask.id]: { ...lane, subtask: e.subtask, workerId: e.subtask.workerId ?? lane.workerId, status: "planned" } } };
    }
    case "dispatch":
      return { ...patch(s, e.subtaskId, { status: "starting", startedAt: now, workerId: e.workerId ?? s.lanes[e.subtaskId]?.workerId }), phase: "running", firstDispatch: s.firstDispatch ?? now };
    case "tool": {
      const lane = s.lanes[e.subtaskId];
      if (!lane) return s;
      return patch(s, e.subtaskId, { status: "running", tool: { name: e.tool, target: e.target }, toolCalls: lane.toolCalls + 1, retryAt: undefined, log: [...lane.log, { kind: "tool", text: e.target ? `${e.tool} · ${e.target}` : e.tool }] });
    }
    case "toolResult": {
      const lane = s.lanes[e.subtaskId];
      return lane && e.text ? patch(s, e.subtaskId, { log: [...lane.log, { kind: "result", text: e.text }] }) : s;
    }
    case "output": {
      const lane = s.lanes[e.subtaskId];
      if (!lane) return s;
      const line = e.newLine ? e.delta : lane.line + e.delta;
      const log = [...lane.log];
      const last = log[log.length - 1];
      if (!e.newLine && last?.kind === "text") log[log.length - 1] = { kind: "text", text: line };
      else log.push({ kind: "text", text: line });
      return patch(s, e.subtaskId, { line, log });
    }
    case "usage": {
      if (!e.subtaskId) return { ...s, leadTokens: s.leadTokens + e.tokens, leadCost: s.leadCost + e.cost };
      const lane = s.lanes[e.subtaskId];
      return lane ? patch(s, e.subtaskId, { tokens: lane.tokens + e.tokens, cost: lane.cost + e.cost }) : s;
    }
    case "error": {
      const lane = s.lanes[e.subtaskId];
      if (!lane) return s;
      return patch(s, e.subtaskId, { status: "retrying", message: e.message, retryAt: e.retryInMs ? now + e.retryInMs : undefined, log: [...lane.log, { kind: "error", text: e.message }] });
    }
    case "retry":
      return patch(s, e.subtaskId, { status: "starting", retryAt: undefined });
    case "result":
      return { ...patch(s, e.subtaskId, { status: "returned", result: e.text, line: e.text, endedAt: now }), lastReturn: now };
    case "fail": {
      const lane = s.lanes[e.subtaskId];
      return lane ? { ...patch(s, e.subtaskId, { status: "failed", message: e.message, endedAt: now, log: [...lane.log, { kind: "error", text: e.message }] }), lastReturn: now } : s;
    }
    case "summary":
      return { ...s, phase: "merging", summary: s.summary + e.delta };
    case "done":
      return { ...s, phase: "done", endedAt: now };
  }
}

/** Totals for a finished (or stopped) run. */
function totals(s: RunState) {
  const lanes = s.order.map((id) => s.lanes[id]).filter((l): l is Lane => !!l);
  const tokens = s.leadTokens + lanes.reduce((n, l) => n + l.tokens, 0);
  const cost = s.leadCost + lanes.reduce((n, l) => n + l.cost, 0);
  const wallMs = s.startedAt !== undefined && s.endedAt !== undefined ? s.endedAt - s.startedAt : 0;
  const own = lanes.reduce((n, l) => n + (l.startedAt !== undefined && l.endedAt !== undefined ? l.endedAt - l.startedAt : 0), 0);
  const stretch = s.firstDispatch !== undefined && s.lastReturn !== undefined ? s.lastReturn - s.firstDispatch : 0;
  const sequentialMs = Math.max(wallMs, wallMs - stretch + own);
  return { lanes, tokens, cost, wallMs, sequentialMs, speedup: wallMs ? sequentialMs / wallMs : 1 };
}

const fmtTokens = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n)));
const fmtCost = (n: number) => `$${n.toFixed(3)}`;
const fmtSecs = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
const ordinal = (n: number) => `${n}${n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th"}`;

function toolIcon(tool?: string): ReactNode {
  const t = (tool ?? "").toLowerCase();
  if (/search|find/.test(t)) return <Search />;
  if (/query|metric|sql/.test(t)) return <Database />;
  if (/fetch|web|page|url/.test(t)) return <Globe />;
  if (/screenshot|image/.test(t)) return <Images />;
  if (/diff|compare/.test(t)) return <GitCompare />;
  if (/write|draft/.test(t)) return <PenLine />;
  if (/read|log|file|open/.test(t)) return <FileText />;
  return <Wrench />;
}

function Spark() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 1.5l1.6 4.9 4.9 1.6-4.9 1.6L8 14.5l-1.6-4.9L1.5 8l4.9-1.6z" />
    </svg>
  );
}

/* ── One clock for every elapsed time and countdown on the card ── */

type Tick = (now: number) => void;
interface Ticker {
  subscribe: (f: Tick) => () => void;
}
function useTicker(active: boolean): Ticker {
  const subs = useRef(new Set<Tick>());
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      // Tenths are enough: write at most every 50ms.
      if (now - last >= 50) {
        last = now;
        subs.current.forEach((f) => f(now));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active]);
  return useMemo(
    () => ({
      subscribe(f: Tick) {
        subs.current.add(f);
        return () => void subs.current.delete(f);
      },
    }),
    [],
  );
}

/** Text written straight to the DOM from the shared clock, so a running lane does not re-render every tick. */
function Ticking({ ticker, render, className }: { ticker: Ticker; render: (now: number) => string; className?: string }) {
  const el = useRef<HTMLSpanElement>(null);
  const fn = useRef(render);
  useLayoutEffect(() => {
    fn.current = render;
    if (el.current) el.current.textContent = render(performance.now());
  });
  useEffect(() => ticker.subscribe((now) => el.current && (el.current.textContent = fn.current(now))), [ticker]);
  return <span ref={el} className={className} />;
}

/* ── Streaming output line ── */

/**
 * One line of output, typed on a steady clock that speeds up when it falls behind. When it runs longer than the lane
 * it slides left under a faded edge so the latest words remain visible; a finished line shows from its first word and
 * ends in an ellipsis.
 */
function StreamLine({ text, settled, reduced }: { text: string; settled: boolean; reduced: boolean }) {
  const box = useRef<HTMLSpanElement>(null);
  const span = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const target = useRef(text);
  useLayoutEffect(() => {
    // A new line (not an extension of the old one) starts from nothing.
    if (!text.startsWith(target.current.slice(0, Math.min(shown.current, target.current.length)))) shown.current = 0;
    target.current = text;
    const s = span.current;
    const b = box.current;
    if (!s || !b) return;
    if (settled || reduced) {
      shown.current = text.length;
      s.textContent = text;
      s.style.transform = "";
      b.style.maskImage = "";
      return;
    }
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const behind = target.current.length - shown.current;
      shown.current = Math.min(target.current.length, shown.current + (dt / 1000) * (45 + behind * 4));
      s.textContent = target.current.slice(0, Math.floor(shown.current));
      const over = s.scrollWidth - b.clientWidth;
      s.style.transform = over > 0 ? `translateX(${-over}px)` : "";
      // The soft edge only shows once the line has slid under it.
      b.style.maskImage = over > 0 ? "linear-gradient(to right, transparent, black 20px)" : "";
      if (shown.current < target.current.length) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [text, settled, reduced]);
  const gliding = !settled && !reduced;
  return (
    <span ref={box} className="block min-w-0 overflow-hidden">
      <span className="sr-only">{text}</span>
      <span ref={span} aria-hidden="true" className={cn("block", gliding ? "w-max whitespace-nowrap" : "truncate")} />
    </span>
  );
}

/* ── Connectors ── */

interface Geometry {
  w: number;
  h: number;
  wide: boolean;
  lead: { x: number; y: number };
  summary: { x: number; y: number };
  ports: Record<string, { x: number; y: number; bottom: number; cx: number }>;
}

function sameGeometry(a: Geometry | null, b: Geometry) {
  return !!a && JSON.stringify(a) === JSON.stringify(b);
}

export function AgentOrchestrator(props: AgentOrchestratorProps) {
  // The sample goal runs when no data is given. A goal, plan or team of your own runs only through `run`, which never gets the sample goal.
  const data = orSample(props, { goal: sampleGoal, plan: samplePlan, workers: sampleWorkers, lead: sampleLead, run: undefined });
  return <Orchestrator key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function Orchestrator({ data, sample }: { data: AgentOrchestratorProps; sample: boolean }) {
  const {
    goal = "Agent run",
    plan = NONE,
    workers = NONE,
    lead,
    run,
    concurrency: concurrencyProp,
    defaultConcurrency,
    onConcurrencyChange,
    autoStart = true,
    onComplete,
    className,
  } = data;
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const pulses = useRef<SVGGElement>(null);
  const runBtn = useRef<HTMLButtonElement>(null);
  const inView = useInView(root, "0px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const simulated = !run;
  const canRun = sample || !!run;
  // It starts by itself only with something to work on, which can come after mount.
  const starts = canRun && autoStart && (data.goal !== undefined || data.plan !== undefined);

  const maxConcurrency = Math.max(1, Math.min(4, data.workers ? workers.length : 4));
  const [ownConcurrency, setOwnConcurrency] = useState(defaultConcurrency ?? 3);
  const concurrency = Math.min(maxConcurrency, Math.max(1, concurrencyProp ?? ownConcurrency));
  const concurrencyRef = useRef(concurrency);
  useEffect(() => {
    concurrencyRef.current = concurrency;
  }, [concurrency]);

  const runCount = useRef(0);
  const [state, dispatch] = useReducer(reducer, plan, (p) => initial(p));
  // A new plan prop shows up at once while nothing runs.
  const idle = state.phase === "idle";
  useEffect(() => {
    if (idle) dispatch({ type: "reset", plan, run: runCount.current });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a changed plan resets; starting a run must not
  }, [plan]);
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [say, setSay] = useState("");
  const abort = useRef<AbortController | null>(null);
  const engaged = useRef(false);
  const latest = useRef({ goal, plan, workers, run, onComplete, simulated });
  useEffect(() => {
    latest.current = { goal, plan, workers, run, onComplete, simulated };
  });

  const workerOf = useCallback((wid?: string) => workers.find((w) => w.id === wid), [workers]);
  const colorOf = (sid: string) => AGENT_PALETTE[Math.max(0, state.order.indexOf(sid)) % AGENT_PALETTE.length]!;

  /* Pulses: a short packet along a connector, drawn with the Web Animations API and removed when it lands. */
  const geometry = useRef<Geometry | null>(null);
  const pulse = useCallback((sid: string, back: boolean, color: string) => {
    const g = geometry.current;
    const layer = pulses.current;
    const port = g?.ports[sid];
    if (!g || !layer || !port || prefersReducedMotion()) return;
    const d = pathFor(g, sid, back ? "back" : "out");
    if (!d) return;
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", d);
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", color);
    p.setAttribute("stroke-width", "2.5");
    p.setAttribute("stroke-linecap", "round");
    layer.appendChild(p);
    // A packet of fixed length, whatever the connector's length.
    const len = p.getTotalLength();
    const dash = 22;
    p.setAttribute("stroke-dasharray", `${dash} ${len + dash}`);
    const a = p.animate([{ strokeDashoffset: dash }, { strokeDashoffset: -len }], { duration: 460, easing: "cubic-bezier(.45,0,.25,1)", fill: "backwards" });
    a.onfinish = a.oncancel = () => p.remove();
  }, []);

  // Announcements only follow what the reader started; an autostarted run stays quiet.
  const announce = (msg: string) => engaged.current && setSay(msg);

  const start = useCallback(
    async (byUser: boolean) => {
      abort.current?.abort();
      const ctrl = new AbortController();
      abort.current = ctrl;
      const runId = ++runCount.current;
      engaged.current = byUser;
      setOpen(new Set());
      const { goal: g, plan: p, workers: w, run: hook, simulated: sim } = latest.current;
      dispatch({ type: "reset", plan: p, now: performance.now(), run: runId });
      if (byUser) setSay(`Planning.${sim ? " This run is a simulation." : ""}`);
      const hookFn = hook ?? simulateOrchestration;
      // Lane colours follow plan order, like the lanes themselves.
      const planned = p.map((s) => s.id);
      try {
        for await (const event of hookFn({ goal: g, plan: p, workers: w, concurrency: () => concurrencyRef.current, signal: ctrl.signal })) {
          if (ctrl.signal.aborted) break;
          const now = performance.now();
          if (event.type === "plan" && !planned.includes(event.subtask.id)) planned.push(event.subtask.id);
          if (event.type === "dispatch" || event.type === "result" || event.type === "fail") {
            const k = planned.indexOf(event.subtaskId);
            pulse(event.subtaskId, event.type !== "dispatch", AGENT_PALETTE[Math.max(0, k) % AGENT_PALETTE.length]!);
          }
          dispatch({ type: "event", event, now, run: runId });
        }
      } catch (e) {
        if (!ctrl.signal.aborted) {
          dispatch({ type: "end", phase: "failed", now: performance.now(), error: e instanceof Error && e.message ? e.message : "The run did not finish.", run: runId });
          if (engaged.current) setSay(`The run failed. ${e instanceof Error ? e.message : ""}`);
        }
      }
    },
    [pulse],
  );

  const stop = () => {
    engaged.current = true;
    abort.current?.abort();
    // Applied now, even if a hook ignores the signal and never yields again.
    dispatch({ type: "end", phase: "stopped", now: performance.now(), run: runCount.current });
    setSay("Stopped. Lanes that had not returned were stopped.");
  };

  useEffect(() => () => abort.current?.abort(), []);

  // Autostart once in view; never with reduced motion.
  const started = useRef(false);
  useEffect(() => {
    const el = root.current;
    if (!starts || started.current || !el || prefersReducedMotion()) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting) || started.current || prefersReducedMotion()) return;
        started.current = true;
        io.disconnect();
        void start(false);
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [starts, start]);

  const active = state.phase === "planning" || state.phase === "running" || state.phase === "merging";
  const ticker = useTicker(active && inView && visible);

  // Announce milestones of a run the reader started.
  const returned = state.order.filter((sid) => state.lanes[sid]?.status === "returned").length;
  const failedCount = state.order.filter((sid) => state.lanes[sid]?.status === "failed").length;
  const retrying = state.order.filter((sid) => state.lanes[sid]?.status === "retrying");
  const milestone = `${state.phase}|${returned}|${retrying.join(",")}`;
  const lastMilestone = useRef("");
  const completed = useRef(-1);
  useEffect(() => {
    if (lastMilestone.current === milestone) return;
    lastMilestone.current = milestone;
    const t = totals(state);
    if (state.phase === "done" && completed.current !== state.run) {
      completed.current = state.run;
      const result: OrchestratorResult = {
        summary: state.summary,
        tokens: t.tokens,
        cost: t.cost,
        wallMs: t.wallMs,
        sequentialMs: t.sequentialMs,
        speedup: t.speedup,
        lanes: t.lanes.map((l): OrchestratorLaneResult => ({ subtask: l.subtask, worker: workerOf(l.workerId), status: l.status === "returned" ? "returned" : l.status === "failed" ? "failed" : "stopped", text: l.result ?? l.message ?? "", tokens: l.tokens, cost: l.cost, ms: l.startedAt !== undefined && l.endedAt !== undefined ? l.endedAt - l.startedAt : 0 })),
      };
      latest.current.onComplete?.(result);
      announce(`Done in ${fmtSecs(t.wallMs)}${t.speedup >= 1.05 ? `, ${t.speedup.toFixed(1)} times faster than one at a time` : ""}. ${fmtTokens(t.tokens)} tokens, ${fmtCost(t.cost)}.`);
      return;
    }
    if (state.phase === "merging" && !state.summary.includes("\n")) announce(`All lanes are back. ${lead?.name ?? "The lead"} is writing the summary.`);
    else if (retrying.length) announce(`${retrying.map((sid) => state.lanes[sid]?.subtask.title).join(", ")} failed and will retry.`);
    else if (state.phase === "running" && returned) announce(`${returned} of ${state.order.length} returned.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the milestone string, which covers what is read
  }, [milestone]);

  /* Geometry: measured from the rendered layout and re-measured on resize. */
  const [geo, setGeo] = useState<Geometry | null>(null);
  const measure = useCallback(() => {
    const b = body.current;
    if (!b) return;
    const origin = b.getBoundingClientRect();
    const at = (el: Element | null) => (el ? el.getBoundingClientRect() : null);
    const leadBox = at(b.querySelector("[data-su-orch-anchor='lead']"));
    const sumBox = at(b.querySelector("[data-su-orch-anchor='summary']"));
    if (!leadBox || !sumBox) return;
    const ports: Geometry["ports"] = {};
    let wide = false;
    b.querySelectorAll<HTMLElement>("[data-su-orch-port]").forEach((el) => {
      const r = el.getBoundingClientRect();
      const card = el.parentElement!.getBoundingClientRect();
      wide = el.dataset.wide === "true";
      ports[el.dataset.suOrchPort!] = { x: r.left + r.width / 2 - origin.left, y: r.top + r.height / 2 - origin.top, bottom: card.bottom - origin.top, cx: card.left + card.width / 2 - origin.left };
    });
    const next: Geometry = {
      w: Math.round(origin.width),
      h: Math.round(origin.height),
      wide,
      lead: { x: leadBox.left + leadBox.width / 2 - origin.left, y: leadBox.bottom - origin.top + 4 },
      summary: { x: sumBox.left + sumBox.width / 2 - origin.left, y: sumBox.top - origin.top - 4 },
      ports,
    };
    if (sameGeometry(geometry.current, next)) return;
    geometry.current = next;
    setGeo(next);
  }, []);
  useLayoutEffect(() => {
    measure();
  });
  useEffect(() => {
    const b = body.current;
    if (!b || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(b);
    b.querySelectorAll("[data-su-orch-lane]").forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [measure, state.order.length]);

  const lanes = state.order.map((sid) => state.lanes[sid]).filter((l): l is Lane => !!l);
  const working = lanes.filter((l) => l.status === "starting" || l.status === "running" || l.status === "retrying").length;
  const busySlots = working;
  const wideLayout = lanes.length > 0 && lanes.length <= 4;
  const t = state.phase === "done" ? totals(state) : null;

  const leadStatus =
    state.phase === "idle"
      ? { icon: <CircleDashed />, label: "Ready", tone: "text-muted-foreground" }
      : state.phase === "planning"
        ? { icon: null, label: "Planning", tone: "text-indigo-600 dark:text-indigo-400" }
        : state.phase === "running"
          ? { icon: null, label: `${working} working`, tone: "text-indigo-600 dark:text-indigo-400" }
          : state.phase === "merging"
            ? { icon: null, label: "Merging", tone: "text-indigo-600 dark:text-indigo-400" }
            : state.phase === "done"
              ? { icon: <CircleCheck />, label: "Done", tone: "text-emerald-700 dark:text-emerald-400" }
              : state.phase === "stopped"
                ? { icon: <CircleSlash />, label: "Stopped", tone: "text-muted-foreground" }
                : { icon: <CircleX />, label: "Failed", tone: "text-red-700 dark:text-red-400" };

  const runClick = () => {
    started.current = true;
    void start(true);
  };
  const actionLabel = active ? "Stop" : state.phase === "idle" ? "Run" : "Run again";

  const setConcurrency = (v: string) => {
    const n = Number(v);
    if (concurrencyProp === undefined) setOwnConcurrency(n);
    onConcurrencyChange?.(n);
  };

  const summaryStatus = state.phase === "done" ? `Merged ${returned} result${returned === 1 ? "" : "s"}` : state.phase === "merging" ? "Merging" : state.phase === "idle" ? "Waiting for the lanes" : `${returned} of ${lanes.length} back${failedCount ? `, ${failedCount} failed` : ""}`;

  return (
    <section ref={root} aria-labelledby={`${id}-goal`} className={cn("@container w-full max-w-[880px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}>
      <MotionStyle />
      <header className="border-b border-border px-4 pb-3.5 pt-4 @min-[440px]:px-5">
        <h3 id={`${id}-goal`} className="text-[15px] font-semibold leading-6 tracking-[-0.01em] [overflow-wrap:anywhere]">
          {goal}
        </h3>
        {canRun && <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span id={`${id}-cc`} className="text-[12.5px] text-muted-foreground @max-[439px]:sr-only">
              At once
            </span>
            <SegmentedControl aria-label="Lanes at once" size="sm" value={String(concurrency)} onValueChange={setConcurrency} options={Array.from({ length: maxConcurrency }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))} />
          </div>
          <Button ref={runBtn} size="sm" variant={active ? "secondary" : "primary"} icon={active ? <Square /> : state.phase === "idle" ? <Play /> : <RotateCcw />} onClick={active ? stop : runClick}>
            <span className="grid [&>*]:[grid-area:1/1]">
              {["Run", "Stop", "Run again"].map((l) => (
                <span key={l} aria-hidden={actionLabel !== l || undefined} className={cn("whitespace-nowrap transition-opacity motion-reduce:transition-none", actionLabel === l ? "opacity-100 duration-160" : "invisible opacity-0 duration-100")}>
                  {l}
                </span>
              ))}
            </span>
          </Button>
        </div>}
      </header>

      <div ref={body} className="relative px-4 pb-4 pt-4 @min-[440px]:px-5">
        {geo && (
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible" width={geo.w} height={geo.h}>
            <Connectors geo={geo} lanes={lanes} colorOf={colorOf} concurrencyFull={busySlots >= concurrency} />
            <g ref={pulses} />
          </svg>
        )}

        <section aria-labelledby={`${id}-lead`} className="relative">
          <div className="flex items-center gap-2.5">
            <span data-su-orch-anchor="lead" aria-hidden="true" className="relative z-[1] inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-card text-primary [&_svg]:size-4">
              {lead?.mark ?? <Spark />}
            </span>
            <h4 id={`${id}-lead`} className="min-w-0 flex-1 truncate text-[13.5px] font-medium leading-5">
              {lead ? <>{lead.name} <span className="font-normal text-muted-foreground">Lead</span></> : "Lead"}
            </h4>
            <span className={cn("inline-flex shrink-0 items-center gap-1.5 text-[12.5px] leading-5", leadStatus.tone)}>
              <span aria-hidden="true" className="inline-flex size-3.5 items-center justify-center [&_svg]:size-3.5">
                {leadStatus.icon ?? <Spinner label="" className="size-3.5" />}
              </span>
              <SwapText value={leadStatus.label}>{leadStatus.label}</SwapText>
            </span>
            {state.startedAt !== undefined && (
              <Ticking ticker={ticker} className="w-11 shrink-0 text-right text-[12px] tabular-nums text-muted-foreground @max-[439px]:hidden" render={(now) => fmtSecs((state.endedAt ?? now) - state.startedAt!)} />
            )}
          </div>
          <ul aria-label="Plan" className="mt-1.5 flex flex-col gap-1 pl-[30px]">
            {state.phase === "idle" && <li className="text-[12.5px] leading-5 text-muted-foreground">The lead splits the goal into subtasks here, one line each.</li>}
            {state.phase !== "idle" &&
              lanes
                .filter((l) => l.status !== "waiting")
                .map((l) => (
                  <li key={l.subtask.id} className="flex items-start gap-2 text-[13px] leading-5 animate-[su-agent-orchestrator-grow_260ms_var(--su-ease-glide)_backwards] motion-reduce:animate-none">
                    <span aria-hidden="true" className="mt-[7px] size-1.5 shrink-0 rounded-full" style={{ background: colorOf(l.subtask.id) }} />
                    <Chunked text={l.subtask.instruction ?? l.subtask.title} reduced={reduced} />
                  </li>
                ))}
          </ul>
        </section>

        <ol aria-label="Lanes" className={cn("relative mt-4 grid gap-3", wideLayout ? "pl-[30px] @min-[720px]:pl-0 @min-[720px]:pt-5 @min-[720px]:pb-5 @min-[720px]:[grid-template-columns:repeat(var(--su-orch-n),minmax(0,1fr))]" : "pl-[30px]")} style={{ "--su-orch-n": lanes.length } as CSSProperties}>
          {lanes.map((lane, i) => {
            const queuedAhead = lanes.slice(0, i).filter((l) => l.status === "planned").length;
            return (
              <LaneCard
                key={lane.subtask.id}
                lane={lane}
                worker={workerOf(lane.workerId)}
                color={colorOf(lane.subtask.id)}
                queuedPlace={lane.status === "planned" && state.phase === "running" && busySlots >= concurrency ? queuedAhead + 1 : 0}
                wide={wideLayout}
                expanded={open.has(lane.subtask.id)}
                onToggle={() =>
                  setOpen((o) => {
                    const n = new Set(o);
                    if (n.has(lane.subtask.id)) n.delete(lane.subtask.id);
                    else n.add(lane.subtask.id);
                    return n;
                  })
                }
                ticker={ticker}
                reduced={reduced}
              />
            );
          })}
        </ol>

        <section aria-labelledby={`${id}-summary`} className="relative mt-4">
          <div className="flex items-center gap-2.5">
            <span data-su-orch-anchor="summary" aria-hidden="true" className="relative z-[1] inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-card text-primary [&_svg]:size-4">
              {lead?.mark ?? <Spark />}
            </span>
            <h4 id={`${id}-summary`} className="min-w-0 flex-1 text-[13.5px] font-medium leading-5">
              Summary
            </h4>
            <span className={cn("inline-flex shrink-0 items-center gap-1.5 text-[12.5px] leading-5", state.phase === "done" ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>
              <span aria-hidden="true" className="inline-flex size-3.5 items-center justify-center [&_svg]:size-3.5">
                {state.phase === "done" ? <CircleCheck /> : state.phase === "merging" ? <Spinner label="" className="size-3.5" /> : <Hourglass />}
              </span>
              <SwapText value={summaryStatus}>{summaryStatus}</SwapText>
            </span>
          </div>
          <div className="mt-1.5 pl-[30px] text-[13.5px] leading-[22px]">
            {state.summary ? <Summary text={state.summary} reduced={reduced} /> : <p className="text-[12.5px] leading-5 text-muted-foreground">{state.phase === "failed" ? state.error : state.phase === "stopped" ? "Stopped before the lead could merge the results." : "Empty until every lane has reported."}</p>}
          </div>
        </section>
      </div>

      <Fold open={!!t} ms={320}>
        {t && (
          <div className="border-t border-border px-4 py-3.5 @min-[440px]:px-5">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 @min-[440px]:grid-cols-4">
              <Stat label="Tokens">
                <TickNumber value={t.tokens} format={fmtTokens} />
              </Stat>
              <Stat label="Cost">
                <TickNumber value={t.cost} format={fmtCost} />
              </Stat>
              <Stat label="Wall time">{fmtSecs(t.wallMs)}</Stat>
              <Stat label="One at a time">
                {fmtSecs(t.sequentialMs)}{" "}
                {t.speedup >= 1.05 ? <span className="text-[12px] font-normal text-emerald-700 dark:text-emerald-400">{t.speedup.toFixed(1)}× slower</span> : <span className="text-[12px] font-normal text-muted-foreground">about the same</span>}
              </Stat>
            </dl>
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-[12.5px] leading-5 text-muted-foreground">{simulated ? "Simulated run. Prices are sample values." : `${lanes.length} lanes, at most ${concurrency} at once.`}</p>
              <CopyButton size="sm" value={state.summary} label="Copy summary" />
            </div>
          </div>
        )}
      </Fold>

      <p role="status" aria-live="polite" className="sr-only">
        {say}
      </p>
    </section>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] leading-4 text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-[14px] font-medium leading-5 tabular-nums">{children}</dd>
    </div>
  );
}

/** Plan lines appear three words at a time, fading without moving. */
function Chunked({ text, reduced }: { text: string; reduced: boolean }) {
  const words = text.split(" ");
  const groups: string[] = [];
  for (let i = 0; i < words.length; i += 3) groups.push(words.slice(i, i + 3).join(" "));
  return (
    <span className="min-w-0">
      {groups.map((g, i) => (
        <span key={i} className={cn(!reduced && "animate-[su-agent-orchestrator-in_160ms_ease-out_backwards]")} style={reduced ? undefined : { animationDelay: `${i * 45}ms` }}>
          {g}
          {i < groups.length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}

/** The streamed summary: paragraphs and "- " bullets; every new word fades in once, old words never replay. */
function Summary({ text, reduced }: { text: string; reduced: boolean }) {
  const blocks: { bullet: boolean; lines: string[] }[] = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) {
      blocks.push({ bullet: false, lines: [] });
      continue;
    }
    const bullet = line.startsWith("- ");
    const lastBlock = blocks[blocks.length - 1];
    if (bullet && lastBlock?.bullet) lastBlock.lines.push(line.slice(2));
    else blocks.push({ bullet, lines: [bullet ? line.slice(2) : line] });
  }
  const words = (s: string, key: string) =>
    s.split(/(\s+)/).map((w, i) => (
      <span key={`${key}-${i}`} className={cn(!reduced && "animate-[su-agent-orchestrator-in_160ms_ease-out_backwards]")}>
        {w}
      </span>
    ));
  return (
    <div className="flex flex-col gap-2">
      {blocks
        .map((b, i) => ({ b, i }))
        .filter(({ b }) => b.lines.length)
        .map(({ b, i }) =>
          b.bullet ? (
            <ul key={i} className="flex list-disc flex-col gap-0.5 pl-4 marker:text-muted-foreground">
              {b.lines.map((l, k) => (
                <li key={k}>{words(l, `${i}-${k}`)}</li>
              ))}
            </ul>
          ) : (
            <p key={i}>{words(b.lines[0]!, String(i))}</p>
          ),
        )}
    </div>
  );
}

function pathFor(g: Geometry, sid: string, dir: "out" | "back" | "branch" | "return"): string | null {
  const p = g.ports[sid];
  if (!p) return null;
  const ports = Object.values(g.ports);
  if (!g.wide) {
    if (dir === "branch") return `M${g.lead.x} ${p.y}H${p.x}`;
    if (dir === "out") return `M${g.lead.x} ${g.lead.y}V${p.y}H${p.x}`;
    if (dir === "back") return `M${p.x} ${p.y}H${g.lead.x}V${g.summary.y}`;
    return null;
  }
  const busY = Math.min(...ports.map((q) => q.y)) - 12;
  const bus2Y = Math.max(...ports.map((q) => q.bottom)) + 12;
  if (dir === "branch") return `M${p.x} ${busY}V${p.y}`;
  if (dir === "return") return `M${p.cx} ${p.bottom}V${bus2Y}`;
  if (dir === "out") return `M${g.lead.x} ${g.lead.y}V${busY}H${p.x}V${p.y}`;
  return `M${p.cx} ${p.bottom}V${bus2Y}H${g.lead.x}V${g.summary.y}`;
}

function Connectors({ geo, lanes, colorOf, concurrencyFull }: { geo: Geometry; lanes: Lane[]; colorOf: (sid: string) => string; concurrencyFull: boolean }) {
  const ports = Object.values(geo.ports);
  const muted = "color-mix(in srgb, var(--border) 100%, var(--muted-foreground) 25%)";
  const trunk = geo.wide ? `M${geo.lead.x} ${geo.lead.y}V${Math.min(...ports.map((q) => q.y)) - 12}H${Math.max(geo.lead.x, ...ports.map((q) => q.x))}` : `M${geo.lead.x} ${geo.lead.y}V${geo.summary.y}`;
  const back = geo.wide && ports.length ? `M${Math.max(...ports.map((q) => q.cx))} ${Math.max(...ports.map((q) => q.bottom)) + 12}H${geo.lead.x}V${geo.summary.y}` : null;
  return (
    <g fill="none" strokeWidth="1.5" strokeLinecap="round">
      <path d={trunk} stroke={muted} />
      {back && <path d={back} stroke={muted} />}
      {lanes.map((l) => {
        const d = pathFor(geo, l.subtask.id, "branch");
        if (!d) return null;
        const reached = l.status !== "waiting" && l.status !== "planned";
        const dashed = l.status === "planned" && concurrencyFull;
        const r = geo.wide ? pathFor(geo, l.subtask.id, "return") : null;
        return (
          <g key={l.subtask.id}>
            <path d={d} stroke={reached ? colorOf(l.subtask.id) : muted} strokeDasharray={dashed ? "3 3" : undefined} className="transition-[stroke] duration-300 motion-reduce:transition-none" />
            {r && <path d={r} stroke={l.status === "returned" ? colorOf(l.subtask.id) : muted} className="transition-[stroke] duration-300 motion-reduce:transition-none" />}
          </g>
        );
      })}
    </g>
  );
}

function LaneCard({
  lane,
  worker,
  color,
  queuedPlace,
  wide,
  expanded,
  onToggle,
  ticker,
  reduced,
}: {
  lane: Lane;
  worker?: OrchestratorWorker;
  color: string;
  queuedPlace: number;
  wide: boolean;
  expanded: boolean;
  onToggle: () => void;
  ticker: Ticker;
  reduced: boolean;
}) {
  const panel = useId();
  const st = lane.status;
  const reached = st !== "waiting" && st !== "planned";
  const settled = st === "returned" || st === "failed" || st === "stopped";
  const label =
    st === "waiting"
      ? "Waiting for the plan"
      : st === "planned"
        ? queuedPlace
          ? `Queued, ${ordinal(queuedPlace)} in line`
          : "Planned"
        : st === "starting"
          ? "Starting"
          : st === "running"
            ? lane.tool
              ? lane.tool.target
                ? `${lane.tool.name} · ${lane.tool.target}`
                : lane.tool.name
              : "Working"
            : st === "retrying"
              ? `${lane.message ?? "Failed"}`
              : st === "returned"
                ? `Returned after ${lane.toolCalls} tool call${lane.toolCalls === 1 ? "" : "s"}`
                : st === "failed"
                  ? `Gave up: ${lane.message ?? "error"}`
                  : "Stopped";
  const icon =
    st === "waiting" || st === "planned" ? (
      queuedPlace ? <Clock /> : <CircleDashed />
    ) : st === "starting" ? (
      <Spinner label="" className="size-3.5" />
    ) : st === "running" ? (
      toolIcon(lane.tool?.name)
    ) : st === "retrying" ? (
      <TriangleAlert />
    ) : st === "returned" ? (
      <CircleCheck />
    ) : st === "failed" ? (
      <CircleX />
    ) : (
      <CircleSlash />
    );
  const tone = st === "returned" ? "text-emerald-700 dark:text-emerald-400" : st === "failed" ? "text-red-700 dark:text-red-400" : st === "retrying" ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground";
  const spoken = st === "retrying" ? `${label}, retrying` : label;

  return (
    <li data-su-orch-lane={lane.subtask.id} className={cn("relative min-w-0 rounded-[12px] bg-card shadow-[0_0_0_1px_var(--border)] transition-[box-shadow] duration-300", st === "running" && "shadow-[0_0_0_1px_color-mix(in_srgb,var(--su-lane)_45%,var(--border))]")} style={{ "--su-lane": color } as CSSProperties}>
      <span
        data-su-orch-port={lane.subtask.id}
        data-wide={wide ? "true" : "false"}
        aria-hidden="true"
        className={cn(
          "absolute z-[1] size-[9px] rounded-full border-[1.5px] transition-colors duration-300 motion-reduce:transition-none",
          wide ? "-left-[5px] top-[17px] @min-[720px]:-top-[5px] @min-[720px]:left-[calc(50%-4.5px)]" : "-left-[5px] top-[17px]",
          reached ? "border-[color:var(--su-lane)] bg-[color:var(--su-lane)]" : "border-border bg-card",
        )}
      />
      <button type="button" aria-expanded={expanded} aria-controls={panel} aria-label={`${lane.subtask.title}, ${worker?.name ?? "unassigned"}, ${spoken}`} onClick={onToggle} className={cn("block w-full rounded-[12px] px-3.5 py-3 text-left focus-visible:-outline-offset-2", focusRing)}>
        <span className="flex items-center justify-between gap-2 text-[12px] leading-4 text-muted-foreground">
          <span className="flex min-w-0 items-center gap-1.5">
            <span aria-hidden="true" className="inline-flex size-3.5 shrink-0 items-center justify-center text-foreground/70 [&_svg]:size-3.5">
              {worker?.mark ?? <Spark />}
            </span>
            <span className="truncate">{worker?.name ?? "Any worker"}</span>
          </span>
          {lane.startedAt !== undefined && <Ticking ticker={ticker} className="shrink-0 tabular-nums" render={(now) => fmtSecs((lane.endedAt ?? now) - lane.startedAt!)} />}
        </span>
        <span className="mt-1 block truncate text-[13.5px] font-medium leading-5">{lane.subtask.title}</span>
        <span className={cn("mt-1 flex min-w-0 items-center gap-1.5 text-[12.5px] leading-5", tone)}>
          <span aria-hidden="true" className="inline-flex size-3.5 shrink-0 items-center justify-center [&_svg]:size-3.5">
            {icon}
          </span>
          <SwapText value={label} className="min-w-0 truncate">
            {st === "running" && !reduced ? <ShimmerText text={label} variant="sweep" duration={1.8} /> : label}
          </SwapText>
          {st === "retrying" && lane.retryAt !== undefined && (
            <Ticking ticker={ticker} className="shrink-0 tabular-nums" render={(now) => `, retry in ${Math.max(0, Math.ceil((lane.retryAt! - now) / 1000))}s`} />
          )}
        </span>
        {(lane.line || settled) && (
          <span className="mt-1 block text-[12.5px] leading-5 text-foreground/80">
            <StreamLine text={lane.result ?? lane.line} settled={settled} reduced={reduced} />
          </span>
        )}
        {reached && (
          <span className="mt-1.5 flex items-center justify-between gap-2 text-[12px] leading-4 text-muted-foreground">
            <span className="tabular-nums">
              <TickNumber value={lane.tokens} format={fmtTokens} /> tokens · <TickNumber value={lane.cost} format={fmtCost} />
            </span>
            <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none", expanded && "rotate-180")} />
          </span>
        )}
      </button>
      <Fold open={expanded} ms={240}>
        <div id={panel} className="border-t border-border px-3.5 py-2.5">
          {lane.log.length === 0 ? (
            <p className="text-[12.5px] leading-5 text-muted-foreground">{lane.subtask.instruction ?? "Nothing has happened in this lane yet."}</p>
          ) : (
            <ol aria-label={`${lane.subtask.title} transcript`} className="flex flex-col gap-1 text-[12.5px] leading-5">
              {lane.log.map((e, i) => (
                <li key={i} className={cn("flex min-w-0 items-start gap-1.5", e.kind === "tool" ? "text-foreground" : e.kind === "error" ? "text-red-700 dark:text-red-400" : "text-muted-foreground", e.kind !== "tool" && "pl-5")}>
                  {e.kind === "tool" && (
                    <span aria-hidden="true" className="mt-[3px] inline-flex size-3.5 shrink-0 text-muted-foreground [&_svg]:size-3.5">
                      {toolIcon(e.text)}
                    </span>
                  )}
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    {e.kind === "error" && <span className="sr-only">Error: </span>}
                    {e.kind === "result" && <span className="sr-only">Result: </span>}
                    {e.text}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </Fold>
    </li>
  );
}
