"use client";
/** @registry name="agent-timeline" type="ui" title="Agent Timeline" description="A lead agent and its helpers on one clock: a row each, bars for reasoning, tool use and waiting, and connectors where work changes hands. Play walks a playhead through the run as seconds, tokens and dollars climb; the ruler scrubs; pressing a bar pins it and fades agents it never traded work with. Also trails a run that is still going." */

import { Fragment, memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Check, Pause, Play, RotateCcw, RotateCw, XCircle } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { fmtSec, fmtUsd, KIND_WORD, liveAxis, normalizeRun, SAMPLE_RUN, speedup, tickStep, totalsAt, type NStep, type TimelineRun, type TimelineStep } from "./agent-timeline-data";

export * from "./agent-timeline-data";

export interface AgentTimelineProps {
  /** The run. Defaults to a sample release-notes run with four agents, a failed call and its retry. */
  run?: TimelineRun;
  /** Heading text; falls back to run.title, otherwise "Agent run". */
  title?: string;
  /** Begin a replay at zero once the card is mostly visible. On by default only for the sample; your data opens on the last frame. Reduced motion always opens on the last frame. */
  autoPlay?: boolean;
  /** Starting playback speed. Default 1 (real time). */
  speed?: number;
  /** Speeds offered in the speed control; hidden with fewer than two. Default [1, 2, 4]. */
  speeds?: number[];
  /** Trail an unfinished run: time counts from run.startedAt (or mounting), bars without an end stretch to now, the axis lengthens 5 s at a time and play controls are removed. Switch off at the end. */
  live?: boolean;
  /** A step was pinned (the step) or unpinned (null). */
  onStepSelect?: (step: TimelineStep | null) => void;
  /** A replay reached the end, or a live run ended. */
  onComplete?: () => void;
  className?: string;
  style?: CSSProperties;
}

const ROW_H = 40;

function describe(s: NStep, agent: string): string {
  const parts = [agent, KIND_WORD[s.kind]];
  if (s.tool) parts.push(s.tool);
  if (s.failed) parts.push("failed");
  if (s.retry) parts.push("retry");
  parts.push(s.title);
  parts.push(`${s.start.toFixed(1)} to ${s.end.toFixed(1)} seconds${s.open ? ", still running" : ""}`);
  if (s.tokens) parts.push(`${s.tokens.toLocaleString("en-US")} tokens`);
  return parts.join(", ");
}

/** One step: a full-size button for focus and pointer, and the fill that grows with the clock (pure CSS). */
const StepBar = memo(function StepBar({
  s,
  label,
  color,
  duration,
  pinned,
  dim,
  active,
  tab,
  onPick,
  onHover,
  onKey,
  btnRef,
}: {
  s: NStep;
  label: string;
  color: string;
  duration: number;
  pinned: boolean;
  dim: boolean;
  active: boolean;
  tab: boolean;
  onPick: (s: NStep) => void;
  onHover: (s: NStep | null) => void;
  onKey: (e: ReactKeyboardEvent<HTMLButtonElement>, s: NStep) => void;
  btnRef: (el: HTMLButtonElement | null) => void;
}) {
  const len = Math.max(0.0001, s.end - s.start);
  const fill: CSSProperties =
    s.kind === "wait"
      ? { backgroundImage: `repeating-linear-gradient(135deg, color-mix(in oklab, ${color} 45%, transparent) 0 1.5px, transparent 1.5px 6px)`, boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${color} 45%, transparent)` }
      : s.failed
        ? { background: "color-mix(in oklab, var(--destructive) 14%, var(--background))", boxShadow: "inset 0 0 0 1px color-mix(in oklab, var(--destructive) 70%, transparent)" }
        : { background: s.kind === "tool" ? color : `color-mix(in oklab, ${color} 34%, var(--background))` };
  return (
    <button
      ref={btnRef}
      type="button"
      tabIndex={tab ? 0 : -1}
      aria-pressed={pinned}
      aria-label={describe(s, label)}
      data-step={s.id}
      onClick={() => onPick(s)}
      onPointerEnter={() => onHover(s)}
      onPointerLeave={() => onHover(null)}
      onFocus={() => onHover(s)}
      onKeyDown={(e) => onKey(e, s)}
      className={cn("absolute top-1/2 h-6 -translate-y-1/2 rounded-[5px] transition-opacity duration-200 motion-reduce:transition-none", dim && "opacity-35", focusRing)}
      style={{ left: `${(s.start / duration) * 100}%`, width: `max(4px, ${(len / duration) * 100}%)` }}
    >
      {/* The fill grows with the clock by scaleX only (no layout per frame). */}
      <span aria-hidden="true" className="absolute inset-0 origin-left overflow-hidden rounded-[5px]" style={{ ...fill, transform: `scaleX(clamp(0, (var(--su-t) - ${s.start}) / ${len}, 1))` }}>
        {active ? <span className="absolute inset-y-0 -left-1/2 w-1/2 animate-[su-agent-timeline-sheen_1.1s_linear_infinite] bg-linear-to-r from-transparent via-white/45 to-transparent motion-reduce:hidden" /> : null}
      </span>
      {pinned ? <span aria-hidden="true" className="pointer-events-none absolute -inset-[3px] rounded-[7px] ring-2 ring-foreground" /> : null}
      {s.failed || s.retry ? (
        <span aria-hidden="true" className="absolute top-1/2 left-1 -translate-y-1/2" style={{ opacity: `clamp(0, (var(--su-t) - ${s.start}) * 4, 1)` }}>
          {s.failed ? <XCircle className="size-3.5 text-destructive" /> : <RotateCw className="size-3.5 text-white" />}
        </span>
      ) : null}
    </button>
  );
});

/**
 * The clock is one number in a ref. While playing, one frame loop advances it and writes it to a CSS variable on the
 * root (`--su-t`); every bar, connector and the playhead are pure CSS of it, so nothing renders in React per frame.
 * React updates the counters and step states about ten times a second. The loop runs only while playing, on screen and
 * in a visible tab. Reduced motion starts finished and drops the sheen and the connector draw; Play still works.
 */
export function AgentTimeline(props: AgentTimelineProps) {
  // Data that comes after the sample starts afresh.
  return <AgentTimelineView key={props.run ? "data" : "sample"} {...props} />;
}

function AgentTimelineView({ run = SAMPLE_RUN, title, autoPlay, speed = 1, speeds = [1, 2, 4], live = false, onStepSelect, onComplete, className, style }: AgentTimelineProps) {
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  const playBtn = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const stepBtns = useRef(new Map<string, HTMLButtonElement>());
  const reduced = useReducedMotion();
  const inView = useInView(root, "0px");
  const visible = usePageVisible();
  const auto = autoPlay ?? run === SAMPLE_RUN;

  // Live runs: the clock comes from the wall time, read after mount.
  const [liveNow, setLiveNow] = useState(0);
  const norm = useMemo(() => normalizeRun(run, live ? liveNow : 0), [run, live, liveNow]);
  const empty = norm.steps.length === 0;
  // Live and empty runs get a calm axis that grows in 5 s steps; a finished run spans exactly its length.
  const duration = live || empty ? liveAxis(liveNow) : norm.duration;

  const startAt = live || auto || empty ? 0 : norm.duration;
  const clock = useRef(startAt);
  const [t, setT] = useState(startAt);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(speed);
  const [pinned, setPinned] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [rove, setRove] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const userPlay = useRef(false);
  const autoState = useRef<"idle" | "running" | "done">(auto && !live ? "idle" : "done");
  const dragging = useRef(false);

  const writeT = useCallback((v: number) => {
    clock.current = v;
    root.current?.style.setProperty("--su-t", v.toFixed(3));
  }, []);
  // The first steps can come after mount: the clock starts where it would have with them there.
  const [wasEmpty, setWasEmpty] = useState(empty);
  if (wasEmpty !== empty) {
    setWasEmpty(empty);
    if (!empty) setT(startAt);
  }
  const filled = useRef(!empty);
  useLayoutEffect(() => {
    if (!empty && !filled.current) clock.current = startAt;
    filled.current = !empty;
    writeT(clock.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- startAt matters only when the first steps come
  }, [writeT, empty]);

  // Data shrank or a new run: keep the clock inside it and drop pins that no longer exist.
  const pinnedStep = norm.steps.find((s) => s.id === pinned) ?? null;
  const hoverStep = norm.steps.find((s) => s.id === hover) ?? null;
  const roveId = norm.steps.some((s) => s.id === rove) ? rove : (norm.steps[0]?.id ?? null);

  const emitSelect = useRef(onStepSelect);
  const emitDone = useRef(onComplete);
  useLayoutEffect(() => {
    emitSelect.current = onStepSelect;
    emitDone.current = onComplete;
  });

  const finished = !live && t >= norm.duration - 1e-6;
  const announce = (m: string) => setMessage((x) => (x === m ? `${m}\u00a0` : m));
  const summaryParts = [`${norm.agents.length} agents`, fmtSec(norm.last), `${speedup(norm).toFixed(1)}× quicker than one agent alone`, fmtUsd(totalsAt(norm, norm.last).cost)];
  const summary = summaryParts.join(" · ");

  /* ── Replay loop ── */
  const running = playing && !live && inView && visible;
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = 0;
    let lastPush = 0;
    const step = (now: number) => {
      const dt = Math.min(64, last ? now - last : 16) / 1000;
      last = now;
      const next = Math.min(norm.duration, clock.current + dt * rate);
      writeT(next);
      if (next >= norm.duration) {
        setT(next);
        setPlaying(false);
        autoState.current = "done";
        emitDone.current?.();
        if (userPlay.current) announce(`Finished. ${summary}.`);
        userPlay.current = false;
        return;
      }
      if (now - lastPush > 100) {
        lastPush = now;
        setT(next);
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      setT(clock.current);
    };
    // summary only feeds the announcement at the end; restarting the loop for it is not needed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, rate, norm.duration, writeT]);

  /* ── Live clock ── */
  const wasLive = useRef(live);
  useEffect(() => {
    if (!live) {
      if (wasLive.current) {
        wasLive.current = false;
        writeT(norm.duration);
        setT(norm.duration);
        emitDone.current?.();
      }
      return;
    }
    wasLive.current = true;
    const t0 = run.startedAt ?? performance.timeOrigin + performance.now();
    let raf = 0;
    let lastPush = 0;
    const step = (now: number) => {
      const v = Math.max(0, (performance.timeOrigin + now - t0) / 1000);
      writeT(v);
      if (now - lastPush > 100) {
        lastPush = now;
        setLiveNow(v);
        setT(v);
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [live, run.startedAt, writeT, norm.duration]);

  /* ── Autoplay: once, the first time it is on screen; any input on the card stops it ── */
  useEffect(() => {
    const el = root.current;
    if (autoState.current !== "idle" || empty || !el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting) || autoState.current !== "idle") return;
        io.disconnect();
        if (reduced) {
          autoState.current = "done";
          writeT(norm.duration);
          setT(norm.duration);
          return;
        }
        autoState.current = "running";
        writeT(0);
        setT(0);
        setPlaying(true);
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced, empty, norm.duration, writeT]);
  /**
   * Any input hands the replay to the person: autoplay never starts after it. Input on the chart (steps, ruler) also
   * pauses a running autoplay so nothing moves under the pointer; the playback controls just take over.
   */
  const stopAuto = (target?: EventTarget | null) => {
    if (autoState.current === "done") return;
    const wasRunning = autoState.current === "running";
    autoState.current = "done";
    const inControls = target instanceof Element && !!target.closest("[data-controls]");
    if (wasRunning && target && !inControls) setPlaying(false);
  };

  /* ── Controls ── */
  const togglePlay = () => {
    stopAuto();
    if (empty) {
      announce("Nothing to replay yet.");
      return;
    }
    if (playing) {
      setPlaying(false);
      userPlay.current = false;
      announce(`Paused at ${fmtSec(clock.current)}.`);
      return;
    }
    if (clock.current >= norm.duration - 1e-6) {
      writeT(0);
      setT(0);
    }
    userPlay.current = true;
    setPlaying(true);
    announce(`Replaying at ${rate}× speed.`);
  };
  const restart = () => {
    stopAuto();
    if (empty) {
      announce("Nothing to replay yet.");
      return;
    }
    writeT(0);
    setT(0);
    userPlay.current = true;
    setPlaying(true);
    announce(`Replaying from the start at ${rate}× speed.`);
  };
  const seek = (v: number) => {
    stopAuto();
    const n = Math.min(norm.duration, Math.max(0, v));
    writeT(n);
    setT(n);
  };

  /* ── Scrubber ── */
  const seekFromX = (clientX: number) => {
    const el = plot.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    seek(((clientX - r.left) / Math.max(1, r.width)) * norm.duration);
  };
  const onRulerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (live || e.button !== 0) return;
    e.preventDefault();
    dragging.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setPlaying(false);
    userPlay.current = false;
    (e.currentTarget.querySelector("[role=slider]") as HTMLElement | null)?.focus({ preventScroll: true });
    seekFromX(e.clientX);
  };
  const onRulerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragging.current) seekFromX(e.clientX);
  };
  const onRulerUp = () => {
    dragging.current = false;
  };
  const onSliderKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const big = 5;
    const small = 0.5;
    const map: Record<string, number> = { ArrowLeft: e.shiftKey ? -big : -small, ArrowDown: e.shiftKey ? -big : -small, ArrowRight: e.shiftKey ? big : small, ArrowUp: e.shiftKey ? big : small, PageUp: big, PageDown: -big };
    if (e.key in map) {
      e.preventDefault();
      setPlaying(false);
      userPlay.current = false;
      seek(clock.current + map[e.key]!);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      setPlaying(false);
      userPlay.current = false;
      seek(e.key === "Home" ? 0 : norm.duration);
    }
  };

  /* ── Steps: pin, hover, roving keys ── */
  // The callback runs outside the state updater, so a parent can set its own state from onStepSelect.
  const pinnedRef = useRef<string | null>(null);
  useLayoutEffect(() => {
    pinnedRef.current = pinned;
  });
  const pick = useCallback((s: NStep) => {
    const next = pinnedRef.current === s.id ? null : s.id;
    pinnedRef.current = next;
    setPinned(next);
    emitSelect.current?.(next ? s : null);
  }, []);
  const onHover = useCallback((s: NStep | null) => setHover(s?.id ?? null), []);
  const focusStep = useCallback((s: NStep | undefined) => {
    if (!s) return;
    setRove(s.id);
    stepBtns.current.get(s.id)?.focus();
  }, []);
  const onStepKey = useCallback(
    (e: ReactKeyboardEvent<HTMLButtonElement>, s: NStep) => {
      const row = norm.rows[s.row]!;
      let to: NStep | undefined;
      if (e.key === "ArrowRight") to = row[s.col + 1];
      else if (e.key === "ArrowLeft") to = row[s.col - 1];
      else if (e.key === "Home") to = row[0];
      else if (e.key === "End") to = row[row.length - 1];
      else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        const dir = e.key === "ArrowUp" ? -1 : 1;
        for (let r = s.row + dir; r >= 0 && r < norm.rows.length && !to; r += dir) {
          const cand = norm.rows[r]!;
          if (!cand.length) continue;
          to = cand.reduce((b, c) => (Math.abs(c.start - s.start) < Math.abs(b.start - s.start) ? c : b), cand[0]!);
        }
      } else if (e.key === "Escape") {
        if (pinned) {
          e.preventDefault();
          setPinned(null);
          emitSelect.current?.(null);
        }
        return;
      } else return;
      e.preventDefault();
      focusStep(to);
    },
    [norm.rows, pinned, focusStep],
  );

  // Escape anywhere inside unpins.
  const onRootKey = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key === "Escape" && pinned && !e.defaultPrevented) {
      setPinned(null);
      emitSelect.current?.(null);
    }
  };

  // Live mode hides the controls. Removing a focused element does not reliably fire blur, so focus inside the controls
  // is tracked as it happens; if it was there when they went away, the heading takes it.
  const controlsFocused = useRef(false);
  useLayoutEffect(() => {
    if (!live || !controlsFocused.current) return;
    controlsFocused.current = false;
    const a = document.activeElement;
    if (!a || a === document.body || !a.isConnected) heading.current?.focus();
  }, [live]);

  // Related to the pinned step: its agent and every agent it handed work to or got work from.
  const related = useMemo(() => {
    if (!pinnedStep) return null;
    const agentId = norm.agents[pinnedStep.row]!.id;
    const rows = new Set<number>([pinnedStep.row]);
    const hs = new Set<string>();
    for (const h of norm.handoffs) {
      if (h.from === agentId || h.to === agentId) {
        hs.add(h.id);
        rows.add(h.fromRow);
        rows.add(h.toRow);
      }
    }
    return { rows, hs };
  }, [pinnedStep, norm]);

  const shown = pinnedStep ?? hoverStep;
  const totals = totalsAt(norm, t);
  const ticks = useMemo(() => {
    const st = tickStep(duration);
    const out: number[] = [];
    for (let v = 0; v <= duration + 1e-6; v += st) out.push(Math.round(v * 10) / 10);
    return out;
  }, [duration]);
  const state = live ? "live" : !norm.steps.length ? "empty" : playing ? "playing" : finished ? "done" : "paused";

  return (
    <section
      ref={root}
      aria-labelledby={`${uid}-h`}
      data-su-agent-timeline=""
      onKeyDown={onRootKey}
      onPointerDownCapture={(e) => stopAuto(e.target)}
      onFocusCapture={(e) => {
        if (e.target !== root.current && e.target !== heading.current) stopAuto(e.target);
      }}
      className={cn("@container w-full rounded-2xl border border-border bg-card text-card-foreground shadow-xs", className)}
      style={{ ...style, ["--su-d" as string]: duration } as CSSProperties}
    >
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-4 pt-4 pb-3">
        <div className="min-w-0">
          <h3 ref={heading} id={`${uid}-h`} tabIndex={-1} className="text-[15px] leading-6 font-semibold outline-none">
            {title ?? run.title ?? "Agent run"}
          </h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
            {state === "done" ? <Check aria-hidden="true" className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" /> : <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", state === "live" || state === "playing" ? "bg-indigo-500" : "bg-muted-foreground/50")} />}
            <span className="min-w-0">
              {state === "done"
                ? // Each part keeps its separator, so a line only ever breaks after one: at the space outside the part.
                  summaryParts.map((p, i) => (
                    <Fragment key={i}>
                      <span className="whitespace-nowrap">
                        {p}
                        {i < summaryParts.length - 1 ? " ·" : ""}
                      </span>{" "}
                    </Fragment>
                  ))
                : state === "live"
                  ? "Live"
                  : state === "empty"
                    ? "Nothing recorded yet"
                    : state === "playing"
                      ? "Replaying"
                      : "Paused"}
            </span>
          </p>
        </div>
        {!live ? (
          <div
            data-controls
            onFocus={() => (controlsFocused.current = true)}
            onBlur={(e) => {
              // Only a real move elsewhere clears it; a removal blurs with no relatedTarget.
              if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) controlsFocused.current = false;
            }}
            className="flex items-center gap-1.5"
          >
            <button ref={playBtn} type="button" onClick={togglePlay} aria-label={playing ? "Pause replay" : "Play replay"} aria-disabled={empty || undefined} className={cn("grid size-8 place-items-center rounded-full bg-foreground text-background transition-transform active:scale-95", empty && "opacity-40", focusRing)}>
              {playing ? <Pause aria-hidden="true" className="size-3.5 fill-current" /> : <Play aria-hidden="true" className="size-3.5 translate-x-px fill-current" />}
            </button>
            <button type="button" onClick={restart} aria-label="Replay from the start" aria-disabled={empty || undefined} className={cn("grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground", empty && "opacity-40", focusRing)}>
              <RotateCcw aria-hidden="true" className="size-4" />
            </button>
            {speeds.length > 1 ? (
              <SegmentedControl
                aria-label="Replay speed"
                size="sm"
                value={String(rate)}
                onValueChange={(v) => {
                  setRate(Number(v));
                  stopAuto();
                }}
                options={speeds.map((s) => ({ value: String(s), label: `${s}×` }))}
              />
            ) : null}
          </div>
        ) : null}
      </header>

      <dl className="grid grid-cols-3 gap-px border-y border-border bg-border text-[12px]">
        {[
          ["Elapsed", fmtSec(Math.min(t, live ? t : norm.duration)), fmtSec(norm.duration)],
          ["Tokens", totals.tokens.toLocaleString("en-US"), totalsAt(norm, norm.duration).tokens.toLocaleString("en-US")],
          ["Cost", fmtUsd(totals.cost), fmtUsd(totalsAt(norm, norm.duration).cost)],
        ].map(([k, v, widest]) => (
          <div key={k} className="bg-card px-4 py-2">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="grid font-medium text-foreground tabular-nums">
              {/* The widest value reserves the width, so the row never shifts while it counts. */}
              <span aria-hidden="true" className="invisible col-start-1 row-start-1">
                {widest}
              </span>
              <span className="col-start-1 row-start-1">{v}</span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="overflow-x-auto overscroll-x-contain px-4 pt-3 pb-2">
        <div className="grid min-w-[260px] grid-cols-[minmax(0,4.75rem)_minmax(180px,1fr)] @[32.5rem]:grid-cols-[minmax(0,9.5rem)_minmax(300px,1fr)]">
          {/* Ruler + scrubber */}
          <div aria-hidden="true" className="sticky left-0 z-10 bg-card" />
          <div className={cn("relative h-7 select-none", !live && "cursor-ew-resize touch-none")} onPointerDown={onRulerDown} onPointerMove={onRulerMove} onPointerUp={onRulerUp} onPointerCancel={onRulerUp}>
            {ticks.map((v) => (
              <span key={v} aria-hidden="true" className={cn("absolute top-0 text-[11px] text-muted-foreground tabular-nums", v === 0 ? "" : v >= duration - 1e-6 ? "-translate-x-full" : "-translate-x-1/2")} style={{ left: `${(v / duration) * 100}%` }}>
                {v}s
              </span>
            ))}
            {/* The thumb rides a full-width layer moved by translateX; the layer is clipped 8px outside the plot so its ring shows. */}
            <div className="pointer-events-none absolute -inset-x-2 bottom-[-4px] h-5 overflow-hidden">
              <div className="absolute inset-x-2 inset-y-0" style={{ transform: "translateX(calc(var(--su-t) / var(--su-d) * 100%))" }}>
            <div
              role="slider"
              tabIndex={live ? -1 : 0}
              aria-label="Replay position"
              aria-valuemin={0}
              aria-valuemax={Math.round(norm.duration * 10) / 10}
              aria-valuenow={Math.round(Math.min(t, norm.duration) * 10) / 10}
              aria-valuetext={`${fmtSec(Math.min(t, norm.duration))} of ${fmtSec(norm.duration)}`}
              aria-disabled={live || undefined}
              onKeyDown={live ? undefined : onSliderKey}
              className={cn("pointer-events-auto absolute top-1 left-0 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-background bg-foreground shadow-sm transition-opacity", state === "done" && "opacity-60", focusRing)}
            />
              </div>
            </div>
          </div>

          {/* Rows */}
          {norm.agents.map((a, r) => (
            <div key={a.id} className="contents">
              <div className={cn("sticky left-0 z-10 flex min-w-0 items-center gap-2 bg-card pr-2 transition-opacity", related && !related.rows.has(r) && "opacity-45")} style={{ height: ROW_H }}>
                <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: a.color }} />
                <span className="min-w-0">
                  <span className="block truncate text-[13px] leading-4 font-medium">
                    {a.short ? (
                      <>
                        <span className="@[32.5rem]:hidden">{a.short}</span>
                        <span className="hidden @[32.5rem]:inline">{a.label}</span>
                      </>
                    ) : (
                      a.label
                    )}
                  </span>
                  {a.model ? <span className="hidden truncate text-[11.5px] leading-4 text-muted-foreground @[32.5rem]:block">{a.model}</span> : null}
                </span>
              </div>
              <div role="group" aria-label={`${a.label}${a.model ? `, ${a.model}` : ""}`} className="relative border-t border-dashed border-border/70" style={{ height: ROW_H }}>
                {norm.rows[r]!.map((s) => (
                  <StepBar
                    key={s.id}
                    s={s}
                    label={a.label}
                    color={a.color}
                    duration={duration}
                    pinned={pinned === s.id}
                    dim={!!related && !related.rows.has(r)}
                    active={!reduced && (playing || live) && t >= s.start && t < s.end && s.kind !== "wait"}
                    tab={roveId === s.id}
                    onPick={pick}
                    onHover={onHover}
                    onKey={onStepKey}
                    btnRef={(el) => {
                      if (el) stepBtns.current.set(s.id, el);
                      else stepBtns.current.delete(s.id);
                    }}
                  />
                ))}
              </div>
            </div>
          ))}

          {/* Connectors and playhead over the plot column */}
          <div aria-hidden="true" />
          <div ref={plot} aria-hidden="true" className="pointer-events-none relative -mt-[calc(var(--su-rows)*40px)] h-[calc(var(--su-rows)*40px)]" style={{ ["--su-rows" as string]: norm.agents.length } as CSSProperties}>
            {norm.handoffs.map((h) => {
              const top = Math.min(h.fromRow, h.toRow);
              const down = h.toRow > h.fromRow;
              const color = norm.agents[h.fromRow]!.color;
              const dimmed = related && !related.hs.has(h.id);
              return (
                <div
                  key={h.id}
                  className={cn("absolute w-0", dimmed && "opacity-25")}
                  style={{ left: `${(h.at / duration) * 100}%`, top: top * ROW_H + ROW_H / 2, height: Math.abs(h.toRow - h.fromRow) * ROW_H }}
                >
                  <span
                    className="absolute inset-y-0 -left-px w-0.5 rounded-full"
                    style={{
                      background: color,
                      transformOrigin: down ? "top" : "bottom",
                      opacity: `clamp(0, (var(--su-t) - ${h.at}) * 20, 1)`,
                      transform: reduced ? undefined : `scaleY(clamp(0, (var(--su-t) - ${h.at}) * 3, 1))`,
                    }}
                  />
                  <span className="absolute -left-[3.5px] size-[7px] rounded-full ring-2 ring-card" style={{ background: color, [down ? "top" : "bottom"]: -3.5, opacity: `clamp(0, (var(--su-t) - ${h.at}) * 20, 1)` }} />
                  <span
                    className="absolute -left-[4px] size-0 border-x-4 border-x-transparent"
                    style={{
                      [down ? "bottom" : "top"]: -2,
                      [down ? "borderTop" : "borderBottom"]: `6px solid ${color}`,
                      opacity: `clamp(0, (var(--su-t) - ${h.at} - 0.3) * 20, 1)`,
                    }}
                  />
                </div>
              );
            })}
            <div className="absolute inset-0 overflow-hidden">
              <div className={cn("absolute inset-0 transition-opacity duration-300", state === "done" && "opacity-0")} style={{ transform: "translateX(calc(var(--su-t) / var(--su-d) * 100%))" }}>
                <span className="absolute inset-y-0 left-0 w-px bg-foreground/70" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* What the hovered, focused or pinned step did. The button names already say it, so it is hidden from AT. */}
      <div aria-hidden="true" className="mx-4 mb-3 min-h-[3.25rem] rounded-xl bg-muted/60 px-3 py-2 text-[12.5px]">
        {shown ? (
          <>
            <p className="flex flex-wrap items-center gap-x-1.5 text-muted-foreground">
              <span className="size-2 rounded-full" style={{ background: norm.agents[shown.row]!.color }} />
              <span className="font-medium text-foreground">{norm.agents[shown.row]!.label}</span>
              <span className="hidden @max-[32.5rem]:inline">· {norm.agents[shown.row]!.model}</span>
              <span>· {KIND_WORD[shown.kind]}</span>
              {shown.tool ? <span>· {shown.tool}</span> : null}
              <span className="tabular-nums">
                · {shown.start.toFixed(1)}–{shown.end.toFixed(1)} s
              </span>
              {shown.tokens ? <span className="tabular-nums">· {shown.tokens.toLocaleString("en-US")} tokens</span> : null}
              {pinnedStep?.id === shown.id ? <span className="rounded bg-background px-1.5 text-[11px] font-medium text-foreground">Pinned</span> : null}
            </p>
            <p className="mt-0.5 text-foreground">
              {shown.failed ? (
                <span className="mr-1 inline-flex items-center gap-1 font-medium text-red-600 dark:text-red-400">
                  <XCircle className="size-3.5" /> Failed:
                </span>
              ) : shown.retry ? (
                <span className="mr-1 inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400">
                  <RotateCw className="size-3.5" /> Retry:
                </span>
              ) : null}
              {shown.title}
              {shown.detail ? <span className="text-muted-foreground"> — {shown.detail}</span> : null}
            </p>
          </>
        ) : (
          <p className="pt-2 text-muted-foreground">Point at a step, or tab to the chart, to see what it did. Press one to trace its hand-offs.</p>
        )}
      </div>

      <ul aria-label="Legend" className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border px-4 py-2.5 text-[12px] text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-4 rounded-[3px] bg-foreground/25" /> Reasoning
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-4 rounded-[3px] bg-foreground/70" /> Tool use
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="h-2.5 w-4 rounded-[3px] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_40%,transparent)]" style={{ backgroundImage: "repeating-linear-gradient(135deg, color-mix(in oklab, var(--foreground) 35%, transparent) 0 1.5px, transparent 1.5px 5px)" }} /> Waiting
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="relative h-3 w-2">
            <span className="absolute inset-y-0 left-[3px] w-0.5 rounded-full bg-foreground/60" />
          </span>
          Hand-off
        </li>
        <li className="flex items-center gap-1.5">
          <XCircle aria-hidden="true" className="size-3.5 text-red-600 dark:text-red-400" /> Failed
        </li>
        <li className="flex items-center gap-1.5">
          <RotateCw aria-hidden="true" className="size-3.5" /> Retry
        </li>
      </ul>
      <p role="status" aria-live="polite" className="sr-only">
        {message}
      </p>
    </section>
  );
}
