"use client";
/** @registry name="agent-loop" type="ui" title="Agent Loop" description="A diagram of what a tool-using agent does between request and answer: a glowing marker laps three stops (read, act, check), memory blocks fill a column, tool calls and verdicts hang from short threads, and a failed verdict buys another lap." */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Check, CircleAlert, CircleCheck, CircleDot, Database, Layers, ListChecks, Mail, Pause, Play, RotateCcw, StepForward, Terminal, Wrench, X } from "lucide-react";
import { cn, NONE, orSample } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, SwapText } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { MOTION_GATE, useInView, useLive, usePageVisible } from "@/components/ui/some-uiux/illustrations/use-in-view";

export type AgentLoopStation = "gather" | "act" | "verify";

export interface AgentLoopContext {
  /** One to three words, e.g. "Job config". */
  label: string;
  /** Under about 30 characters. */
  detail?: string;
  /** Tokens this block adds to the context. */
  tokens: number;
  /** 14px glyph, decorative. Defaults to a stacked-layers glyph. */
  icon?: ReactNode;
}

export interface AgentLoopCall {
  /** Tool name, read to screen readers with the result. */
  tool: string;
  /** 14px glyph for the tool, decorative. Defaults to a wrench. */
  icon?: ReactNode;
  /** Two to four words, e.g. "Rerun export". */
  action: string;
  /** Under about 30 characters. */
  result: string;
  /** `"error"` draws a cross and says the call failed. Default `"ok"`. */
  status?: "ok" | "error";
}

export interface AgentLoopIteration {
  gather: AgentLoopContext;
  /** One to three tool calls, shown one after another in the same lane. */
  calls: AgentLoopCall[];
  /** passed: false shows a Retry verdict and starts another lap. */
  verify: { passed: boolean; note: string };
}

export interface AgentLoopProps {
  /** The loops, in order. An empty list leaves the ring idle and disables the controls. */
  iterations?: AgentLoopIteration[];
  /** Caption while the run is ready or playing. */
  task?: string;
  /** Caption after the last beat. Without it the card counts laps and calls, or says the last check failed. */
  summary?: string;
  /** The model in the middle of the ring; `null`, or left out beside your own run, shows only the loop counter. */
  model?: { name: string; mark?: ReactNode } | null;
  title?: string;
  /** Your names for the three stops; short ones fit beside the circle. */
  labels?: Partial<Record<AgentLoopStation, string>>;
  /** Begins once at least half the card is on screen. Under reduced motion it opens on the finished run instead. Default true. */
  autoPlay?: boolean;
  /** Play again a few seconds after the end. Default false. */
  loop?: boolean;
  /** Controlled playback speed; 0 holds still. */
  speed?: number;
  /** Starting speed when uncontrolled. Default 1. */
  defaultSpeed?: number;
  onSpeedChange?: (speed: number) => void;
  /** Play or pause, step, restart and speed. Default true. */
  controls?: boolean;
  /** The head reached a station (zero-based loop). Once per beat. */
  onStation?: (station: AgentLoopStation, iteration: number) => void;
  /** Playback reached the end. */
  onDone?: (result: { passed: boolean; loops: number; calls: number }) => void;
  className?: string;
  /** `--su-agent-loop-accent` here changes the marker, tail, threads and highlighted stops. */
  style?: CSSProperties;
}

const SAMPLE: AgentLoopIteration[] = [
  {
    gather: { label: "Export log", detail: "Run 2207 wrote 0 rows", tokens: 2600 },
    calls: [{ tool: "Warehouse SQL", icon: <Database />, action: "Count source rows", result: "41,920 rows since Monday" }],
    verify: { passed: false, note: "Rows exist, export still empty" },
  },
  {
    gather: { label: "Job config", detail: "export.yaml, 62 lines", tokens: 1400 },
    calls: [
      { tool: "Shell", icon: <Terminal />, action: "Diff the date filter", result: "Year typed as 2052" },
      { tool: "Shell", icon: <Terminal />, action: "Rerun with the fix", result: "Exit 1: lock still held", status: "error" },
    ],
    verify: { passed: false, note: "Rerun blocked by a stale lock" },
  },
  {
    gather: { label: "Lock table", detail: "One lock from 02:10", tokens: 600 },
    calls: [
      { tool: "Warehouse SQL", icon: <Database />, action: "Release stale lock", result: "Lock released" },
      { tool: "Shell", icon: <Terminal />, action: "Rerun the export", result: "41,920 rows written" },
      { tool: "Mail", icon: <Mail />, action: "Tell the data team", result: "Sent to data-eng" },
    ],
    verify: { passed: true, note: "Warehouse matches the source" },
  },
];
const SAMPLE_TASK = "The nightly warehouse export landed with zero rows. Get the data back and leave a note for data-eng.";
const SAMPLE_SUMMARY = "A typo in the date filter, then a stale lock. Both fixed: 41,920 rows landed and the team has the note.";

const LABELS: Record<AgentLoopStation, string> = { gather: "Read up", act: "Use tools", verify: "Check work" };
const STATION_ICON: Record<AgentLoopStation, ReactNode> = { gather: <Layers />, act: <Wrench />, verify: <ListChecks /> };
const SPEEDS = [0.5, 1, 2];

/* ── Timeline: one pure list of beats built from the iterations ── */

type Beat =
  | { k: "start"; it: 0; ms: number }
  | { k: "travel"; to: AgentLoopStation; it: number; ms: number }
  | { k: "gather"; it: number; ms: number }
  | { k: "call"; it: number; c: number; phase: "run" | "result"; ms: number }
  | { k: "verify"; it: number; ms: number }
  | { k: "end"; it: number; ms: number };

const MS = { start: 500, travel: 820, gather: 900, run: 560, result: 820, verify: 940 };

export function agentLoopBeats(iterations: AgentLoopIteration[]): Beat[] {
  const beats: Beat[] = [{ k: "start", it: 0, ms: MS.start }];
  iterations.forEach((iter, it) => {
    if (it > 0) beats.push({ k: "travel", to: "gather", it, ms: MS.travel });
    beats.push({ k: "gather", it, ms: MS.gather });
    beats.push({ k: "travel", to: "act", it, ms: MS.travel });
    iter.calls.forEach((_, c) => {
      beats.push({ k: "call", it, c, phase: "run", ms: MS.run });
      beats.push({ k: "call", it, c, phase: "result", ms: MS.result });
    });
    beats.push({ k: "travel", to: "verify", it, ms: MS.travel });
    beats.push({ k: "verify", it, ms: MS.verify });
  });
  beats.push({ k: "end", it: Math.max(0, iterations.length - 1), ms: 0 });
  return beats;
}

/** Step halts on beats that add something: memory, a call result, a verdict or the final frame. */
const isStop = (b: Beat) => b.k === "gather" || b.k === "verify" || b.k === "end" || (b.k === "call" && b.phase === "result");

/** The station a beat sits at, or travels to. */
function stationOf(b: Beat): AgentLoopStation {
  if (b.k === "travel") return b.to;
  if (b.k === "call") return "act";
  if (b.k === "verify") return "verify";
  if (b.k === "end") return "verify";
  return "gather";
}

/** Unwrapped angle (degrees, clockwise from 3 o'clock) of each station on the way round. */
function stationAngle(s: AgentLoopStation, g: Geo, lap: number) {
  const base = s === "gather" ? 270 : s === "act" ? 360 + g.act : 360 + g.verify;
  return base + lap * 360;
}

/** Where the head is at beat `b`, `e` ms into it. Reduced motion jumps at the end of a travel. */
function headAt(beats: Beat[], b: number, e: number, g: Geo, reduced: boolean): { angle: number; span: number } {
  const beat = beats[b] ?? beats[0]!;
  const lap = beat.it;
  if (beat.k !== "travel") return { angle: stationAngle(stationOf(beat), g, lap), span: 0 };
  const from = beat.to === "gather" ? stationAngle("verify", g, lap - 1) : beat.to === "act" ? stationAngle("gather", g, lap) : stationAngle("act", g, lap);
  const to = stationAngle(beat.to, g, lap);
  const p = reduced ? 0 : Math.min(1, Math.max(0, e / beat.ms));
  const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const slope = p < 0.5 ? 12 * p * p : 12 * (1 - p) * (1 - p); // 0 at both ends, 3 at the middle
  return { angle: from + (to - from) * eased, span: reduced ? 0 : (to - from) * 0.32 * (slope / 3) };
}

interface Snapshot {
  loop: number;
  blocks: number;
  tokens: number;
  call: { it: number; c: number; done: boolean } | null;
  check: { it: number } | null;
  /** The lane that changed last (one lane on narrow cards). */
  latest: "act" | "verify" | null;
  active: AgentLoopStation | null;
  ended: boolean;
  calls: number;
}

function snapshotAt(beats: Beat[], b: number, iterations: AgentLoopIteration[]): Snapshot {
  const s: Snapshot = { loop: 0, blocks: 0, tokens: 0, call: null, check: null, latest: null, active: null, ended: false, calls: 0 };
  for (let i = 0; i <= b && i < beats.length; i++) {
    const beat = beats[i]!;
    s.active = null;
    if (beat.k === "gather") {
      // The counter turns when the head lands on Gather, not when it sets off.
      s.loop = beat.it;
      s.blocks += 1;
      s.tokens += iterations[beat.it]?.gather.tokens ?? 0;
      s.active = "gather";
    } else if (beat.k === "call") {
      s.call = { it: beat.it, c: beat.c, done: beat.phase === "result" };
      if (beat.phase === "result") s.calls += 1;
      s.latest = "act";
      s.active = "act";
    } else if (beat.k === "verify") {
      s.check = { it: beat.it };
      s.latest = "verify";
      s.active = "verify";
    } else if (beat.k === "end") s.ended = true;
  }
  return s;
}

/* ── Geometry: pixel positions computed from the column width ── */

interface Geo {
  w: number;
  h: number;
  cx: number;
  cy: number;
  r: number;
  /** Clockwise angles of the two lower stations (degrees past 3 o'clock). */
  act: number;
  verify: number;
  compact: boolean;
}

function geometry(w: number): Geo {
  const room = w < 360 ? 92 : 112; // label room on each side
  let a = 30;
  let r = Math.min(100, (w / 2 - room) / Math.cos((a * Math.PI) / 180));
  if (r < 66) {
    a = 56;
    r = Math.max(52, Math.min(80, (w / 2 - room) / Math.cos((a * Math.PI) / 180)));
  }
  const cy = r + 34;
  return { w, h: Math.round(cy + r + 6), cx: w / 2, cy, r, act: a, verify: 180 - a, compact: w < 360 };
}

const pt = (g: Geo, deg: number) => {
  const t = (deg * Math.PI) / 180;
  return { x: g.cx + g.r * Math.cos(t), y: g.cy + g.r * Math.sin(t) };
};

/* ── Lane chips ── */

function CallChip({ call, done, active, playing }: { call: AgentLoopCall; done: boolean; active: boolean; playing: boolean }) {
  const failed = call.status === "error";
  return (
    <div data-active={active || undefined} className="flex h-14 min-w-0 items-center gap-2.5 rounded-[10px] bg-card px-3 shadow-[0_0_0_1px_var(--border)] transition-shadow duration-(--su-dur) data-active:shadow-[0_0_0_1px_color-mix(in_oklab,var(--su-agent-loop-accent)_55%,var(--border))]">
      <span aria-hidden="true" className="flex size-4 flex-none items-center justify-center text-muted-foreground [&_svg]:size-3.5">
        {call.icon ?? <Wrench />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium">{call.action}</span>
        <span className="block h-[18px] truncate text-[12px] text-muted-foreground">
          {done ? (
            <span className="inline-block animate-[su-agent-loop-fade_var(--su-dur)_var(--su-ease-out)_backwards] motion-reduce:animate-none">
              {call.result}
            </span>
          ) : (
            <span className="sr-only">Running</span>
          )}
        </span>
      </span>
      <span className="sr-only">
        {call.tool}
        {done ? (failed ? " failed" : " returned") : ""}
      </span>
      <span aria-hidden="true" className="relative flex size-4 flex-none items-center justify-center">
        {done ? (
          failed ? (
            <X className="size-4 animate-[su-agent-loop-fade_var(--su-dur)_var(--su-ease-out)_backwards] text-destructive motion-reduce:animate-none" />
          ) : (
            <Check className="size-4 animate-[su-agent-loop-fade_var(--su-dur)_var(--su-ease-out)_backwards] text-emerald-700 motion-reduce:animate-none dark:text-emerald-400" />
          )
        ) : (
          <Spinner label="" className={cn("size-3.5 text-muted-foreground", !playing && "[animation-play-state:paused]")} />
        )}
      </span>
    </div>
  );
}

function CheckChip({ check, active }: { check: AgentLoopIteration["verify"]; active: boolean }) {
  return (
    <div data-active={active || undefined} className="flex h-14 min-w-0 items-center gap-2.5 rounded-[10px] bg-card px-3 shadow-[0_0_0_1px_var(--border)] transition-shadow duration-(--su-dur) data-active:shadow-[0_0_0_1px_color-mix(in_oklab,var(--su-agent-loop-accent)_55%,var(--border))]">
      <span aria-hidden="true" className={cn("flex size-4 flex-none items-center justify-center [&_svg]:size-4", check.passed ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400")}>
        {check.passed ? <CircleCheck /> : <RotateCcw />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium">{check.passed ? "Check passed" : "Check failed"}</span>
        <span className="block truncate text-[12px] text-muted-foreground">{check.note}</span>
      </span>
    </div>
  );
}

/** A calm light band over a label while its station is active. The label itself stays solid, so contrast holds. */
function Shimmer({ text, on }: { text: string; on: boolean }) {
  return (
    <span className="relative min-w-0 truncate">
      {text}
      {on && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 animate-[su-agent-loop-shimmer_2.4s_linear_infinite] truncate bg-clip-text bg-no-repeat text-transparent motion-reduce:hidden"
          style={{ backgroundImage: "linear-gradient(100deg, transparent 38%, color-mix(in oklab, var(--card) 75%, transparent) 50%, transparent 62%)", backgroundSize: "250% 100%" }}
        >
          {text}
        </span>
      )}
    </span>
  );
}

/** One lane: the chip for `id` drops in from its pin; the one it replaces fades out in place, so nothing reflows. */
function Lane({ id, render }: { id: string | null; render: (id: string) => ReactNode }) {
  const [shown, setShown] = useState(id);
  const [leaving, setLeaving] = useState<string | null>(null);
  if (shown !== id) {
    setLeaving(shown);
    setShown(id);
  }
  return (
    <div className="grid min-w-0 [grid-template-areas:'lane']">
      {leaving && id && (
        <div key={`out-${leaving}`} aria-hidden="true" className="pointer-events-none min-w-0 animate-[su-agent-loop-out_80ms_linear_forwards] [grid-area:lane] motion-reduce:hidden" onAnimationEnd={() => setLeaving(null)}>
          {render(leaving)}
        </div>
      )}
      {id ? (
        <div key={id} className="min-w-0 origin-top animate-[su-agent-loop-drop_var(--su-dur-glide)_var(--su-ease-glide)_180ms_backwards] [grid-area:lane] motion-reduce:animate-none">
          {render(id)}
        </div>
      ) : (
        <div aria-hidden="true" className="h-14 rounded-[10px] border border-dashed border-border [grid-area:lane]" />
      )}
    </div>
  );
}

function compact(n: number) {
  return n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K` : String(n);
}

// Buttons that are only unavailable for a moment use aria-disabled, not disabled, so keyboard focus stays on them.
const ICON_BTN = "[&_svg]:size-3.5 aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

export function AgentLoop(props: AgentLoopProps) {
  // The sample shows when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { iterations: SAMPLE, task: SAMPLE_TASK, summary: SAMPLE_SUMMARY });
  return <Loop key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function Loop({ data, sample }: { data: AgentLoopProps; sample: boolean }) {
  const {
    iterations = NONE,
    task,
    summary,
    model = !sample ? null : { name: "Lumen 4 Pro" },
    title = "Agent run",
    labels,
    autoPlay = true,
    loop = false,
    speed: speedProp,
    defaultSpeed = 1,
    onSpeedChange,
    controls = true,
    onStation,
    onDone,
    className,
    style,
  } = data;
  const caption = task ?? "";
  const names = useMemo(() => ({ ...LABELS, ...labels }), [labels]);
  const beats = useMemo(() => agentLoopBeats(iterations), [iterations]);
  const last = beats.length - 1;
  const empty = iterations.length === 0;

  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const head = useRef<SVGGElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const grad = useRef<SVGLinearGradientElement>(null);
  const [width, setWidth] = useState(480);
  const g = useMemo(() => geometry(width), [width]);

  const [innerSpeed, setInnerSpeed] = useState(defaultSpeed);
  const speed = speedProp ?? innerSpeed;
  const [playing, setPlaying] = useState(false);
  const [stepping, setStepping] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const { live, reduced } = useLive(root);
  // The clock runs whenever the card is on screen in a visible tab, reduced motion included (beats then apply in place).
  const inView = useInView(root);
  const tabVisible = usePageVisible();
  const onScreen = inView && tabVisible;
  const trailId = `su-agent-loop-trail-${useId().replace(/:/g, "")}`;
  // Reduced motion opens on the finished run; otherwise on the ready state.
  const [pos, setPos] = useState<{ b: number; reducedStart: boolean; jump: number }>({ b: 0, reducedStart: false, jump: 0 });
  if (reduced && !pos.reducedStart && !playing && pos.b === 0) setPos((p) => ({ b: last, reducedStart: true, jump: p.jump + 1 }));
  const b = Math.min(pos.b, last);
  const elapsed = useRef(0);
  const [announce, setAnnounce] = useState("");
  const [seen, setSeen] = useState(false);

  const snap = useMemo(() => snapshotAt(beats, b, iterations), [beats, b, iterations]);
  const lastCheck = iterations[iterations.length - 1]?.verify;
  const passed = !empty && Boolean(lastCheck?.passed);
  const status: "ready" | "running" | "paused" | "done" | "stopped" = snap.ended ? (passed ? "done" : "stopped") : playing ? "running" : b === 0 ? "ready" : "paused";
  const totalCalls = iterations.reduce((n, it) => n + it.calls.length, 0);
  const endCaption = summary ?? (passed ? `Done in ${iterations.length} ${iterations.length === 1 ? "loop" : "loops"} with ${totalCalls} tool ${totalCalls === 1 ? "call" : "calls"}.` : `Stopped after ${iterations.length} ${iterations.length === 1 ? "loop" : "loops"}: the last check failed.`);

  // The circle, stops and labels are positioned in pixels from this column width.
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setWidth(Math.max(240, Math.round(el.clientWidth)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Autoplay once half the card is visible.
  useEffect(() => {
    const el = root.current;
    if (!el || seen || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.intersectionRatio >= 0.5)) setSeen(true);
    }, { threshold: [0, 0.5] });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  const [autoStarted, setAutoStarted] = useState(false);
  // It waits for a run to play: the loops can come after mount.
  if (seen && !autoStarted && !empty) {
    setAutoStarted(true);
    // Only when the reader has not taken over yet (paused, stepped or restarted).
    if (autoPlay && !reduced && !userPaused && b === 0 && !playing) setPlaying(true);
  }

  const describe = (bi: number): string => {
    const beat = beats[bi];
    if (!beat) return "";
    const iter = iterations[beat.it];
    if (beat.k === "gather" && iter) return `Loop ${beat.it + 1}: gathered ${iter.gather.label}, ${compact(iter.gather.tokens)} tokens.`;
    if (beat.k === "call" && iter) {
      const call = iter.calls[beat.c]!;
      return beat.phase === "run" ? `Calling ${call.tool}: ${call.action}.` : call.status === "error" ? `${call.tool} failed: ${call.result}.` : `${call.tool} returned: ${call.result}.`;
    }
    if (beat.k === "verify" && iter) return iter.verify.passed ? `Check passed: ${iter.verify.note}.` : `Retry: ${iter.verify.note}.`;
    if (beat.k === "travel") return `Moving to ${names[beat.to]}.`;
    if (beat.k === "end") return endCaption;
    return "Ready.";
  };

  const draw = useCallback(
    (bi: number, e: number) => {
      const { angle, span } = headAt(beats, bi, e, g, reduced);
      const p = pt(g, angle);
      head.current?.setAttribute("transform", `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`);
      const t = trail.current;
      const gr = grad.current;
      if (!t || !gr) return;
      if (span < 0.6) {
        t.setAttribute("d", "");
        return;
      }
      const tail = pt(g, angle - span);
      t.setAttribute("d", `M ${tail.x.toFixed(2)} ${tail.y.toFixed(2)} A ${g.r} ${g.r} 0 0 1 ${p.x.toFixed(2)} ${p.y.toFixed(2)}`);
      gr.setAttribute("x1", tail.x.toFixed(2));
      gr.setAttribute("y1", tail.y.toFixed(2));
      gr.setAttribute("x2", p.x.toFixed(2));
      gr.setAttribute("y2", p.y.toFixed(2));
    },
    [beats, g, reduced],
  );

  // Keep the head where the clock left it after any render or resize.
  useLayoutEffect(() => draw(b, elapsed.current), [draw, b]);

  // The clock reads the latest render's helpers through one ref, so a new beat never restarts it. Callbacks fire from
  // the clock, once per beat, never inside a state updater.
  const latest = useRef({ describe, draw, endCaption, onStation, onDone, passed, loops: iterations.length, calls: totalCalls, b });
  useLayoutEffect(() => {
    latest.current = { describe, draw, endCaption, onStation, onDone, passed, loops: iterations.length, calls: totalCalls, b };
  });

  const running = playing && onScreen && speed > 0 && !empty;

  // The clock: one rAF loop while playing, on screen and in a visible tab. React renders once per beat.
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let prev = performance.now();
    let bi = latest.current.b;
    const tick = (now: number) => {
      const L = latest.current;
      const dt = Math.min(64, now - prev) * speed;
      prev = now;
      let e = elapsed.current + dt;
      let changed = false;
      let stop = false;
      while (bi < last && e >= beats[bi]!.ms) {
        e -= beats[bi]!.ms;
        bi += 1;
        changed = true;
        const beat = beats[bi]!;
        if (beat.k === "gather" || beat.k === "verify" || (beat.k === "call" && beat.c === 0 && beat.phase === "run")) L.onStation?.(stationOf(beat), beat.it);
        if (beat.k === "end") L.onDone?.({ passed: L.passed, loops: L.loops, calls: L.calls });
        if (stepping && isStop(beat)) {
          e = 0;
          stop = true;
          break;
        }
      }
      elapsed.current = e;
      if (changed) setPos((p) => ({ ...p, b: bi }));
      L.draw(bi, e);
      if (bi >= last || stop) {
        setPlaying(false);
        setStepping(false);
        setAnnounce(bi >= last ? L.endCaption : L.describe(bi));
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, speed, beats, last, stepping, pos.jump]);

  // Loop: start over a few seconds after the end.
  useEffect(() => {
    if (!loop || !snap.ended || userPaused || !onScreen || reduced) return;
    const id = window.setTimeout(() => {
      elapsed.current = 0;
      setPos((p) => ({ ...p, b: 0, jump: p.jump + 1 }));
      setPlaying(true);
    }, 4000);
    return () => clearTimeout(id);
  }, [loop, snap.ended, userPaused, onScreen, reduced]);

  const restart = (play: boolean) => {
    elapsed.current = 0;
    setPos((p) => ({ ...p, b: 0, jump: p.jump + 1 }));
    setStepping(false);
    setPlaying(play);
  };
  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      setUserPaused(true);
      setAnnounce(`Paused. ${describe(b)}`);
      return;
    }
    setUserPaused(false);
    setAnnounce("");
    if (snap.ended) restart(true);
    else setPlaying(true);
  };
  const step = () => {
    if (snap.ended) return;
    setUserPaused(true);
    setStepping(true);
    setPlaying(true);
  };

  const setSpeed = (v: number) => {
    if (speedProp === undefined) setInnerSpeed(v);
    onSpeedChange?.(v);
  };

  const gatherPt = pt(g, 270);
  const actPt = pt(g, g.act);
  const verifyPt = pt(g, g.verify);
  const stationPts: Record<AgentLoopStation, { x: number; y: number }> = { gather: gatherPt, act: actPt, verify: verifyPt };
  const callId = snap.call ? `c${snap.call.it}-${snap.call.c}` : null;
  const checkId = snap.check ? `v${snap.check.it}` : null;
  /** Chips by lane id ("c<loop>-<call>" or "v<loop>"); a chip that is leaving is always finished. */
  const renderChip = (id: string) => {
    const [it, c] = id.slice(1).split("-").map(Number);
    const iter = iterations[it ?? 0];
    if (!iter) return null;
    const current = id === callId || id === checkId;
    if (id[0] === "v") return <CheckChip check={iter.verify} active={current && snap.active === "verify" && !snap.ended} />;
    const call = iter.calls[c ?? 0];
    return call ? <CallChip call={call} done={!current || Boolean(snap.call?.done)} active={current && snap.active === "act" && !snap.ended} playing={playing} /> : null;
  };
  const wideLanes = g.w >= 460;
  const narrowLane = snap.latest ?? "act";
  const laneTop = g.h + 10;
  const chevrons = [(270 + 360 + g.act) / 2, (g.act + g.verify) / 2, (g.verify + 270) / 2];
  const done = status === "done";
  const ended = snap.ended;

  const statusIcon = {
    ready: <CircleDot className="size-3.5" />,
    running: <Spinner label="" className="size-3.5" />,
    paused: <Pause className="size-3.5" />,
    done: <CircleCheck className="size-3.5 text-emerald-700 dark:text-emerald-400" />,
    stopped: <CircleAlert className="size-3.5 text-amber-700 dark:text-amber-400" />,
  }[status];
  const statusLabel = { ready: "Ready", running: "Running", paused: "Paused", done: "Done", stopped: "Stopped" }[status];

  const pin = (s: "act" | "verify", show: boolean) => {
    const p = stationPts[s];
    return (
      <span
        aria-hidden="true"
        data-on={show || undefined}
        className="pointer-events-none absolute w-px origin-top scale-y-0 bg-[color-mix(in_oklab,var(--su-agent-loop-accent)_60%,var(--border))] transition-transform duration-[180ms] ease-(--su-ease-out) data-on:scale-y-100 motion-reduce:transition-none"
        style={{ left: Math.round(p.x), top: Math.round(p.y + 6), height: Math.max(0, laneTop - p.y - 6) }}
      />
    );
  };

  return (
    <div
      ref={root}
      role="group"
      aria-label={title}
      data-su-ill="agent-loop"
      data-live={live}
      style={{ "--su-agent-loop-accent": "var(--chart-1)", ...style } as CSSProperties}
      className={cn("@container w-full max-w-[760px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      <style href="su-ill-gate" precedence="default">
        {MOTION_GATE}
      </style>
      <div className="p-4 @min-[480px]:p-6">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[15px] font-semibold">{title}</h3>
          <span className="flex flex-none items-center gap-1.5 text-[13px] text-muted-foreground" aria-hidden="true">
            <span className="flex size-3.5 items-center justify-center">{statusIcon}</span>
            <SwapText value={status}>{statusLabel}</SwapText>
          </span>
        </div>
        <p className="mt-1 min-h-10 text-[13.5px] leading-5 text-muted-foreground @min-[480px]:min-h-5">
          <SwapText value={ended}>{ended ? endCaption : caption}</SwapText>
        </p>

        <div className="mt-4 grid gap-5 @min-[640px]:grid-cols-[minmax(0,1fr)_216px] @min-[640px]:gap-6">
          {/* Ring and lanes */}
          <div ref={stage} className="relative min-w-0 overflow-x-clip" style={{ height: laneTop + 56 }}>
            <svg aria-hidden="true" width={g.w} height={g.h} className="absolute inset-x-0 top-0 block overflow-visible">
              <defs>
                <linearGradient ref={grad} id={trailId} gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="var(--su-agent-loop-accent)" stopOpacity="0" />
                  <stop offset="1" stopColor="var(--su-agent-loop-accent)" stopOpacity="0.85" />
                </linearGradient>
              </defs>
              <circle cx={g.cx} cy={g.cy} r={g.r} fill="none" stroke="var(--border)" strokeWidth={1.5} className="dark:stroke-[color-mix(in_oklab,var(--foreground)_22%,transparent)]" />
              <circle
                cx={g.cx}
                cy={g.cy}
                r={g.r}
                fill="none"
                stroke="var(--su-agent-loop-accent)"
                strokeWidth={2}
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset={done ? 0 : 1}
                transform={`rotate(-90 ${g.cx} ${g.cy})`}
                className={cn(done ? "transition-[stroke-dashoffset] duration-(--su-dur-celebrate) ease-(--su-ease-inout)" : "transition-none", "motion-reduce:transition-none")}
              />
              {chevrons.map((deg, i) => {
                const p = pt(g, deg);
                return <path key={i} d="M -2.5 -3.5 L 1.5 0 L -2.5 3.5" transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(deg + 90) % 360})`} fill="none" stroke="var(--muted-foreground)" strokeOpacity={0.7} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />;
              })}
              <path ref={trail} d="" fill="none" stroke={`url(#${trailId})`} strokeWidth={3} strokeLinecap="round" className={cn(ended && "opacity-0")} />
              {(Object.keys(stationPts) as AgentLoopStation[]).map((s) => {
                const p = stationPts[s];
                const on = snap.active === s && !ended;
                return (
                  <g key={s} transform={`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`}>
                    <circle r={9} fill="none" stroke="var(--su-agent-loop-accent)" strokeOpacity={0.35} strokeWidth={1.5} className={cn("origin-center transition-[opacity,scale] duration-(--su-dur-slow) ease-(--su-ease-out) [transform-box:fill-box] motion-reduce:transition-none", on ? "scale-100 opacity-100" : "scale-50 opacity-0")} />
                    <circle r={4.5} strokeWidth={1.5} className={cn("transition-[fill,stroke] duration-(--su-dur)", on ? "fill-(--su-agent-loop-accent) stroke-(--su-agent-loop-accent)" : "fill-card stroke-(--su-agent-loop-accent)")} />
                  </g>
                );
              })}
              <g ref={head} className={cn("transition-opacity duration-(--su-dur-slow)", (ended || empty) && "opacity-0")}>
                <circle r={9} fill="var(--su-agent-loop-accent)" fillOpacity={0.18} />
                <circle r={4.5} fill="var(--su-agent-loop-accent)" />
                <circle r={1.6} fill="var(--card)" />
              </g>
            </svg>

            {/* Station labels */}
            {(Object.keys(stationPts) as AgentLoopStation[]).map((s) => {
              const p = stationPts[s];
              const on = snap.active === s && !ended;
              const place: CSSProperties =
                s === "gather"
                  ? { left: p.x, top: p.y - 14, transform: "translate(-50%, -100%)", maxWidth: g.w - 16 }
                  : s === "act"
                    ? { left: p.x + 13, top: p.y, transform: "translateY(-50%)", maxWidth: g.w - p.x - 13 }
                    : { right: g.w - p.x + 13, top: p.y, transform: "translateY(-50%)", maxWidth: p.x - 13 };
              return (
                <span key={s} className={cn("absolute flex items-center gap-1.5 whitespace-nowrap text-[13px] leading-5", g.compact && "text-[12px]", s === "verify" && "flex-row-reverse", on ? "text-foreground" : "text-muted-foreground")} style={place}>
                  {!g.compact && (
                    <span aria-hidden="true" className="flex flex-none [&_svg]:size-3.5">
                      {STATION_ICON[s]}
                    </span>
                  )}
                  <Shimmer text={names[s]} on={on && playing && !reduced} />
                </span>
              );
            })}

            {/* Center: model and loop counter, or the outcome */}
            <div className="absolute flex w-[60%] max-w-36 -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center" style={{ left: g.cx, top: g.cy }}>
              <span aria-hidden="true" className="relative flex h-5 items-center justify-center [&_svg]:size-4.5">
                {ended ? (
                  <span key={status} className="flex animate-[su-agent-loop-pop_var(--su-dur-pop)_var(--su-ease-pop)_backwards] motion-reduce:animate-none">
                    {done ? <CircleCheck className="text-emerald-700 dark:text-emerald-400" /> : <CircleAlert className="text-amber-700 dark:text-amber-400" />}
                  </span>
                ) : model ? (
                  <span className="text-(--su-agent-loop-accent)">{model.mark ?? <SparkMark />}</span>
                ) : null}
              </span>
              {model && <span className="mt-1 w-full truncate text-[13px] font-medium">{model.name}</span>}
              <span className={cn("flex items-center gap-1 text-[12px] text-muted-foreground", !model && "mt-1 text-[13px]")}>
                Loop <Odometer value={empty ? 0 : snap.loop + 1} />
                {!empty && <span className="sr-only"> of {iterations.length}</span>}
              </span>
            </div>

            {/* Pins and lanes */}
            {wideLanes ? (
              <>
                {pin("verify", Boolean(checkId))}
                {pin("act", Boolean(callId))}
                <div className="absolute inset-x-0 grid grid-cols-2 gap-3" style={{ top: laneTop }}>
                  <Lane id={checkId} render={renderChip} />
                  <Lane id={callId} render={renderChip} />
                </div>
              </>
            ) : (
              <>
                {pin("verify", narrowLane === "verify" && Boolean(checkId))}
                {pin("act", narrowLane === "act" && Boolean(callId))}
                <div className="absolute inset-x-0" style={{ top: laneTop }}>
                  <Lane id={narrowLane === "verify" ? checkId : callId} render={renderChip} />
                </div>
              </>
            )}
          </div>

          {/* Context stack */}
          <div className="min-w-0 border-t border-border pt-4 @min-[640px]:border-t-0 @min-[640px]:border-l @min-[640px]:pt-0 @min-[640px]:pl-6">
            <div className="flex items-baseline justify-between gap-2">
              <h4 className="text-[13px] font-medium">Context</h4>
              <span className="text-[12px] text-muted-foreground">
                <span aria-hidden="true" className="inline-flex">
                  <Odometer value={snap.tokens} format={compact} />
                </span>
                <span className="sr-only">{snap.tokens}</span> tokens
              </span>
            </div>
            <ol className="mt-3 grid gap-2 @min-[460px]:grid-cols-2 @min-[640px]:grid-cols-1">
              {iterations.map((iter, i) =>
                i < snap.blocks ? (
                  <li key={i} className="flex h-14 min-w-0 animate-[su-agent-loop-block_var(--su-dur-slow)_var(--su-ease-out)_backwards] items-center gap-2.5 rounded-[10px] bg-card px-3 shadow-[0_0_0_1px_var(--border)] motion-reduce:animate-none">
                    <span aria-hidden="true" className="flex size-4 flex-none items-center justify-center text-muted-foreground [&_svg]:size-3.5">
                      {iter.gather.icon ?? <Layers />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[13px] font-medium">{iter.gather.label}</span>
                        <span className="flex-none text-[12px] text-muted-foreground tabular-nums">
                          <span aria-hidden="true">{compact(iter.gather.tokens)}</span>
                          <span className="sr-only">, {iter.gather.tokens} tokens</span>
                        </span>
                      </span>
                      {iter.gather.detail && <span className="block truncate text-[12px] text-muted-foreground">{iter.gather.detail}</span>}
                    </span>
                  </li>
                ) : (
                  <li key={i} aria-hidden="true" className="h-14 rounded-[10px] border border-dashed border-border" />
                ),
              )}
            </ol>
          </div>
        </div>
      </div>

      {controls && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-border px-4 py-3 @min-[480px]:px-6">
          <div className="flex items-center gap-2">
            <Tooltip content={playing ? "Pause" : ended ? "Play again" : "Play"}>
              <Button variant="secondary" size="sm" className={ICON_BTN} aria-label={playing ? "Pause" : ended ? "Play again" : "Play"} icon={playing ? <Pause /> : <Play />} onClick={togglePlay} disabled={empty} />
            </Tooltip>
            <Tooltip content="Next step">
              <Button variant="secondary" size="sm" className={ICON_BTN} aria-label="Next step" icon={<StepForward />} onClick={step} disabled={empty} aria-disabled={ended || undefined} />
            </Tooltip>
            <Tooltip content="Restart">
              <Button variant="secondary" size="sm" className={ICON_BTN} aria-label="Restart" icon={<RotateCcw />} onClick={() => (b === 0 && !playing ? undefined : restart(false))} disabled={empty} aria-disabled={(b === 0 && !playing) || undefined} />
            </Tooltip>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="hidden text-[12.5px] text-muted-foreground @min-[400px]:inline">Speed</span>
            <SegmentedControl aria-label="Speed" size="sm" value={String(speed)} onValueChange={(v) => setSpeed(Number(v))} disabled={empty} options={SPEEDS.map((s) => ({ value: String(s), label: `${s}×` }))} />
          </div>
        </div>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}

/** A neutral eight-point spark used as the default model mark. */
function SparkMark() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M8 1.5v4M8 10.5v4M1.5 8h4M10.5 8h4M3.4 3.4l2.5 2.5M10.1 10.1l2.5 2.5M12.6 3.4l-2.5 2.5M5.9 10.1l-2.5 2.5" />
    </svg>
  );
}
