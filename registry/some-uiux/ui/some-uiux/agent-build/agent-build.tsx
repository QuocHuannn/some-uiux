"use client";
/** @registry name="agent-build" type="ui" title="Agent build" description="Agents build your screen: a few agent cursors draw the boxes of a real section on a blank canvas, type its text, snap it to ruler guides, copy repeated rows and drop in images, then the real working section fades in and the agents leave." */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { CursorPointer } from "@/components/ui/some-uiux/agent-cursors/cursor-parts";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { cn } from "@/lib/some-uiux/utils";
import { actionLabel, DEFAULT_AGENTS, derivePlan, schedule, typeMs, type BuildAgent, type BuildTask, type Schedule, type Step } from "./build-plan";

export type { BuildAgent, BuildTask } from "./build-plan";

export interface AgentBuildProps {
  /** The section to build. It renders in place, so the canvas takes its real size, and stays hidden and inert until it goes live. */
  target: ReactNode;
  /** A plan by hand, in px inside the target. Without it the plan is read from the laid-out target. */
  plan?: BuildTask[];
  /** id, label, model (picks the mark) and color, in the order they join. */
  agents?: BuildAgent[];
  /** Clock speed. Default 1. */
  speed?: number;
  /** Start when the canvas scrolls into view. Default true. */
  autoplay?: boolean;
  /** Controlled: false pauses, true plays. */
  play?: boolean;
  /** Change it to build again from the start. */
  replay?: number | string;
  /** After the section is live and the agents have left. */
  onDone?: () => void;
  /** A controlled clock in ms, for video: the frame at that time and no clock of its own. */
  time?: number;
  /** The scheduled plan, e.g. its total length. */
  onPlan?: (plan: { tasks: BuildTask[]; total: number }) => void;
  /** The status line and the Replay button under the canvas. Default true. */
  controls?: boolean;
  /** The canvas margin, where the rulers sit. Default 24. */
  pad?: number;
  className?: string;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOut = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
/** The pop spring: overshoots a little, settles. */
const pop = (t: number) => {
  const x = clamp01(t);
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reduced;
}

const names = (agents: BuildAgent[]) => (agents.length < 2 ? `${agents[0]?.label ?? "An agent"} is` : `${agents.slice(0, -1).map((a) => a.label).join(", ")} and ${agents.at(-1)!.label} are`);

const HAIRLINE = "[border-color:color-mix(in_srgb,var(--foreground)_22%,transparent)]";

/* ── The drawn layers ── */

function Mark({ agent }: { agent: BuildAgent }) {
  const icon = modelIcon(agent.model ?? agent.label);
  return (
    <span aria-hidden className="grid size-3.5 flex-none place-items-center [&>*]:size-full">
      {icon ?? <span className="grid size-full place-items-center rounded-[4px] bg-foreground/80 text-[9px] leading-none font-semibold text-background">{agent.label.charAt(0)}</span>}
    </span>
  );
}

interface LayerCtx {
  t: number;
  agents: BuildAgent[];
  color: (a: number) => string;
}

/** What a step has drawn by `t`, or null before its cursor lands. */
function layer(s: Step, ctx: LayerCtx, key: string): ReactNode {
  const { t } = ctx;
  if (t < s.at) return null;
  const el = t - s.at;
  const dur = s.end - s.at;
  const c = ctx.color(s.agent);
  const task = s.task;
  switch (task.type) {
    case "box": {
      const e = easeOut(el / 420);
      const drawing = el < 420 + 300;
      return (
        <div
          key={key}
          aria-hidden
          className="absolute"
          style={{ left: task.x, top: task.y, width: task.w, height: task.h, clipPath: `inset(0 ${(1 - e) * 100}% ${(1 - e) * 100}% 0)` }}
        >
          <div className={cn("size-full border bg-foreground/[0.035] transition-[border-color] duration-(--su-dur-slow)", drawing ? "" : HAIRLINE)} style={{ borderRadius: task.radius, borderColor: drawing ? `color-mix(in srgb, ${c} 70%, transparent)` : undefined, borderWidth: drawing ? 1.5 : 1 }} />
        </div>
      );
    }
    case "text": {
      const per = typeMs(task.text.length);
      const n = Math.min(task.text.length, Math.floor(el / per));
      const typing = n < task.text.length;
      const snapAt = task.text.length * per + 120;
      const off = task.snap ? 7 * (1 - easeOut((el - snapAt) / 340)) : 0;
      return (
        <div
          key={key}
          aria-hidden
          className="absolute"
          style={{ left: task.x + off, top: task.y, width: task.w + 8, minHeight: task.h, fontSize: task.size, fontWeight: task.weight, color: task.color, fontFamily: task.family, letterSpacing: task.spacing, lineHeight: `${task.lineHeight}px`, whiteSpace: task.h > (task.lineHeight ?? 0) * 1.5 ? "normal" : "nowrap" }}
        >
          {task.text.slice(0, n)}
          {typing && <span className="ml-px inline-block h-[1em] w-[2px] translate-y-[0.12em]" style={{ background: c }} />}
        </div>
      );
    }
    case "image": {
      const place = easeOut(el / (dur * 0.4));
      const reveal = easeInOut((el - dur * 0.4) / (dur * 0.6));
      return (
        <div key={key} aria-hidden className="absolute" style={{ left: task.x, top: task.y, width: task.w, height: task.h, opacity: place, transform: `scale(${0.96 + 0.04 * place})` }}>
          <div className="absolute inset-0 border border-dashed bg-foreground/[0.06]" style={{ borderRadius: task.radius ?? 12, borderColor: `color-mix(in srgb, ${c} 60%, transparent)` }} />
          <div className="absolute inset-0 overflow-hidden [&_svg]:size-full" style={{ borderRadius: task.radius ?? 12, clipPath: `inset(0 0 ${(1 - reveal) * 100}% 0)` }}>
            {task.src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={task.src} alt="" className="size-full object-cover" />
            ) : (
              <div className="size-full" dangerouslySetInnerHTML={{ __html: task.html ?? "" }} />
            )}
          </div>
        </div>
      );
    }
    case "icon":
      return (
        <div key={key} aria-hidden className="absolute [&_svg]:size-full" style={{ left: task.x, top: task.y, width: task.w, height: task.h, color: task.color, transform: `scale(${pop(el / 260)})`, opacity: clamp01(el / 90) }} dangerouslySetInnerHTML={{ __html: task.html ?? "" }} />
      );
    case "guide":
      return null;
    case "duplicate":
      return <DuplicateLayer key={key} s={s} task={task} ctx={ctx} />;
  }
}

function DuplicateLayer({ s, task, ctx }: { s: Step; task: Extract<BuildTask, { type: "duplicate" }>; ctx: LayerCtx }) {
  const el = ctx.t - s.at;
  const [a, b] = s.drag ?? [320, 840];
  const c = ctx.color(s.agent);
  const drag = easeInOut((el - a) / (b - a));
  const dx = (task.source.x - task.x) * (1 - drag);
  const dy = (task.source.y - task.y) * (1 - drag);
  const retyping = el >= b;
  /** When each item starts retyping: the ones before it are typed first. */
  const starts: number[] = [];
  let used = 0;
  for (const it of task.items) {
    starts.push(used);
    if (it.type === "text") used += it.text.length * typeMs(it.text.length);
  }
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {el < b && (
        <div className="absolute rounded-lg border border-dashed" style={{ left: task.source.x - 3, top: task.source.y - 3, width: task.source.w + 6, height: task.source.h + 6, borderColor: c, opacity: el < a ? 1 : 1 - drag }} />
      )}
      <div className="absolute inset-0" style={{ transform: `translate(${dx}px, ${dy}px)`, opacity: el < a ? 0 : 1 }}>
        {task.items.map((it, i) => {
          if (it.type !== "text") return layer({ task: it, index: i, agent: s.agent, from: 0, at: 0, end: 1, px: 0, py: 0, label: "" }, { ...ctx, t: 1e6 }, `i${i}`);
          const per = typeMs(it.text.length);
          const n = retyping ? Math.min(it.text.length, Math.max(0, Math.floor((el - b - starts[i]!) / per))) : 0;
          const shown = retyping ? it.text.slice(0, n) : (it.srcText ?? it.text);
          return (
            <div key={i} className="absolute" style={{ left: it.x, top: it.y, width: it.w + 8, minHeight: it.h, fontSize: it.size, fontWeight: it.weight, color: it.color, fontFamily: it.family, letterSpacing: it.spacing, lineHeight: `${it.lineHeight}px`, whiteSpace: it.h > (it.lineHeight ?? 0) * 1.5 ? "normal" : "nowrap" }}>
              {shown}
              {retyping && n < it.text.length && n > 0 && <span className="ml-px inline-block h-[1em] w-[2px] translate-y-[0.12em]" style={{ background: c }} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── Cursors ── */

interface Pose {
  x: number;
  y: number;
  opacity: number;
  label: string;
}

function poseAt(sc: Schedule, a: number, t: number, steps: Step[]): Pose {
  const join = sc.joins[a] ?? 0;
  const start = { x: -36, y: sc.size.h * 0.42 + a * 26 };
  const first = steps[0];
  const last = steps.at(-1);
  const fade = clamp01((t - join) / 300);
  if (!first || t < first.from) return { ...start, opacity: fade, label: a === 0 ? "join" : "waiting" };
  const leaveEnd = sc.leaves[a] ?? Infinity;
  const leaveStart = leaveEnd - 420;
  if (last && t >= leaveStart) {
    const e = easeInOut((t - leaveStart) / 420);
    return { x: last.px + (sc.size.w + 60 - last.px) * e, y: last.py + (sc.size.h + 40 - last.py) * e, opacity: 1 - e, label: "done" };
  }
  let prev = start;
  for (const s of steps) {
    if (t < s.from) return { ...prev, opacity: 1, label: "waiting" };
    if (t < s.at) {
      const e = easeInOut((t - s.from) / (s.at - s.from));
      const dx = s.px - prev.x;
      const dy = s.py - prev.y;
      const arc = Math.sin(Math.PI * e) * Math.min(40, Math.hypot(dx, dy) * 0.12);
      const len = Math.hypot(dx, dy) || 1;
      return { x: prev.x + dx * e - (dy / len) * arc, y: prev.y + dy * e + (dx / len) * arc, opacity: 1, label: s.label };
    }
    if (t < s.end) return { x: s.px, y: s.py, opacity: 1, label: actionLabel(s, t) };
    prev = { x: s.px, y: s.py };
  }
  return { ...prev, opacity: 1, label: "done" };
}

/* ── Component ── */

export function AgentBuild({ target, plan, agents = DEFAULT_AGENTS, speed = 1, autoplay = true, play, replay, onDone, time, onPlan, controls = true, pad = 24, className }: AgentBuildProps) {
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<HTMLDivElement>(null);
  const [read, setRead] = useState<{ tasks: BuildTask[]; regions: number[]; size: { w: number; h: number } } | null>(null);
  const [t, setT] = useState(0);
  const [started, setStarted] = useState(replay !== undefined);
  const [visible, setVisible] = useState(false);
  const doneRef = useRef(false);
  const live = useRef({ onDone, onPlan });
  useEffect(() => {
    live.current = { onDone, onPlan };
  });

  // Another plan or a replay starts from the beginning.
  const [seen, setSeen] = useState({ plan, replay });
  if (plan !== seen.plan || replay !== seen.replay) {
    setSeen({ plan, replay });
    setT(0);
    if (replay !== undefined) setStarted(true);
  }
  if (autoplay && visible && !started) setStarted(true);

  // Read the plan from the laid-out target (or take the one given) at mount and on every replay.
  useLayoutEffect(() => {
    const el = targetRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const derived = plan ? { tasks: plan, regions: plan.map((p) => (p.type === "box" ? 0 : 1)) } : derivePlan(el);
    const regions = plan ? plan.map((_, i) => derived.regions[i] ?? 0) : derived.regions;
    setRead({ tasks: derived.tasks, regions, size: { w: r.width, h: r.height } });
    doneRef.current = false;
  }, [plan, replay]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => e && setVisible(e.isIntersecting), { rootMargin: "0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const sc = useMemo(() => (read ? schedule(read.tasks, read.regions, agents.length, read.size) : null), [read, agents.length]);
  const byAgent = useMemo(() => agents.map((_, a) => (sc?.steps ?? []).filter((s) => s.agent === a).sort((p, q) => p.from - q.from)), [sc, agents]);
  useEffect(() => {
    if (sc && read) live.current.onPlan?.({ tasks: read.tasks, total: sc.total });
  }, [sc, read]);

  const playing = (play ?? true) && started && time === undefined && !reduced;
  useEffect(() => {
    if (!playing || !sc || !visible) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (!document.hidden) {
        setT((v) => {
          const next = Math.min(sc.total, v + dt * speed);
          if (next >= sc.total && !doneRef.current) {
            doneRef.current = true;
            queueMicrotask(() => live.current.onDone?.());
          }
          return next;
        });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, sc, visible, speed]);

  const restart = useCallback(() => {
    setT(0);
    doneRef.current = false;
    setStarted(true);
  }, []);

  const clock = reduced ? Infinity : (time ?? t);
  const finished = sc ? clock >= sc.doneAt : false;
  const swapped = sc ? clamp01((clock - sc.liveAt) / (sc.doneAt - sc.liveAt)) : 0;
  const canvasOpacity = reduced ? 0 : 1 - easeInOut(swapped * 1.4);
  const colors = agents.map((a, i) => a.color ?? DEFAULT_AGENTS[i % DEFAULT_AGENTS.length]!.color!);
  const ctx: LayerCtx = { t: Number.isFinite(clock) ? clock : 1e9, agents, color: (a) => colors[a] ?? "#6366f1" };
  const poses = sc ? agents.map((_, a) => poseAt(sc, a, ctx.t, byAgent[a] ?? [])) : [];
  const guides = (sc?.steps ?? []).filter((s) => s.task.type === "guide" && ctx.t >= s.at);

  return (
    <div ref={rootRef} data-slot="agent-build" className={cn("flex flex-col", className)}>
      <div role="group" aria-label="Agents building a section" className="relative overflow-hidden rounded-2xl" style={{ padding: pad }}>
        {!reduced && (
          <div aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl border border-dashed border-border bg-[radial-gradient(color-mix(in_srgb,var(--foreground)_10%,transparent)_1px,transparent_1px)] bg-size-[16px_16px] bg-muted/40" style={{ opacity: canvasOpacity }}>
            <div className="absolute inset-x-0 top-0 border-b border-border bg-background/70" style={{ height: 12, backgroundImage: "repeating-linear-gradient(90deg, color-mix(in srgb, var(--foreground) 18%, transparent) 0 1px, transparent 1px 8px)", backgroundSize: "100% 40%", backgroundRepeat: "no-repeat", backgroundPosition: "0 100%" }} />
            <div className="absolute inset-y-0 left-0 border-r border-border bg-background/70" style={{ width: 12, backgroundImage: "repeating-linear-gradient(180deg, color-mix(in srgb, var(--foreground) 18%, transparent) 0 1px, transparent 1px 8px)", backgroundSize: "40% 100%", backgroundRepeat: "no-repeat", backgroundPosition: "100% 0" }} />
          </div>
        )}
        <div
          ref={targetRef}
          {...(finished || reduced ? {} : { inert: true, "aria-hidden": true })}
          className="relative"
          style={{ opacity: reduced || finished ? 1 : easeOut(swapped) * (swapped > 0 ? 1 : 0) }}
        >
          {target}
        </div>
        {sc && !reduced && !finished && (
          <div aria-hidden className="pointer-events-none absolute" style={{ left: pad, top: pad, width: sc.size.w, height: sc.size.h, opacity: canvasOpacity }}>
            {sc.steps.map((s) => layer(s, ctx, `s${s.index}`))}
            {guides.map((g) => {
              const task = g.task as Extract<BuildTask, { type: "guide" }>;
              const e = easeOut((ctx.t - g.at) / 420);
              return (
                <div key={`g${g.index}`} className="absolute" style={{ left: task.at, top: -pad }}>
                  <div className="absolute top-0 left-0 w-px border-l border-dashed" style={{ height: (sc.size.h + pad * 2) * e, borderColor: "color-mix(in srgb, var(--foreground) 55%, transparent)" }} />
                  <span className="absolute top-0 left-0 -translate-x-1/2 rounded-[4px] bg-sky-500 px-1.5 text-[11px] leading-4 font-medium text-white tabular-nums" style={{ opacity: e }}>
                    {Math.round(task.at)}
                  </span>
                </div>
              );
            })}
            {agents.map((a, i) => {
              const p = poses[i];
              if (!p) return null;
              const left = p.x + 10 + 150 > sc.size.w + pad ? p.x - 140 : p.x + 10;
              return (
                <div key={a.id} className="absolute left-0 top-0" style={{ transform: `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`, opacity: p.opacity } as CSSProperties}>
                  <CursorPointer color={colors[i]!} className="absolute" />
                  <div className="absolute flex flex-col rounded-lg border bg-popover px-2 py-1 whitespace-nowrap text-popover-foreground shadow-[0_4px_12px_-4px_rgb(0_0_0/0.18)] [border-color:color-mix(in_srgb,var(--foreground)_9%,transparent)]" style={{ left: left - p.x, top: 16 }}>
                    <span className="flex items-center gap-1.5 text-[11.5px] leading-4 font-medium">
                      <span className="size-1.5 flex-none rounded-full" style={{ background: colors[i] }} />
                      <Mark agent={a} />
                      {a.label}
                    </span>
                    <span className="pl-3 font-mono text-[10.5px] leading-4 text-muted-foreground">{p.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {controls && (
        <div className="flex min-h-9 items-center justify-between gap-3 px-1 pt-2 text-[12.5px] text-muted-foreground">
          <span role="status" className="flex min-w-0 items-center gap-2">
            {finished || reduced ? (
              <>
                <span className="inline-flex animate-[su-pop_var(--su-dur)_var(--su-ease-out)_both] items-center gap-1.5 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11.5px] font-medium text-emerald-700 motion-reduce:animate-none dark:text-emerald-300">
                  <span aria-hidden className="size-1.5 rounded-full bg-current" />
                  Live
                </span>
                <span className="truncate">Built and live</span>
              </>
            ) : (
              <>
                <span aria-hidden className="flex gap-1">
                  {colors.map((c, i) => (
                    <span key={i} className="size-1.5 rounded-full" style={{ background: c }} />
                  ))}
                </span>
                <span className="truncate">{names(agents)} building</span>
              </>
            )}
          </span>
          {!reduced && (
            <Button variant="ghost" size="sm" onClick={restart}>
              Replay
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export default AgentBuild;
