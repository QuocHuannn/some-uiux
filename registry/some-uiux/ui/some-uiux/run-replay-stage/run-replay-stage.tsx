"use client";
/** @registry name="run-replay-stage" type="block" title="Run Replay Stage" description="Scroll replays a recorded agent run: the stage opens on the question and the first call that landed, the agent graph ticks as each call lands, what each call found builds into the answer, and the run stops for an approval the visitor decides (a no plays the denied branch and changes the answer and the chart). A scrubber with a handle jumps call to call. Three still frames on phones and under reduced motion." */
/**
 * RunReplayStage: a recorded run told by the scroll.
 *
 * Pinned (640px and wider, 600px tall, motion allowed): a track `1 + scrollLength` views tall with a sticky stage. The
 * scroll is the run's clock, from the first call that landed to the end. At every moment the stage shows the run as it
 * was: the graph with each actor's state, the latest calls, what the landed calls found, the ask, then the answer. The
 * chart keeps its real rows the whole time; the rows the answer is about grow in with it.
 *
 * Frames (phones, short screens, reduced motion, before JavaScript, or layout="frames"): working, asks first and done,
 * as an ordered list, with the same decision in frame two.
 */
import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { AgentGraph, type AgentGraphLayout } from "@/components/ui/some-uiux/agent-graph/agent-graph";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { actorIcon } from "@/lib/some-uiux/icons/actor-icon";
import { scrollStageTo, useReducedScroll, useScrollStage, type ScrollStageOptions } from "@/lib/some-uiux/scroll-stage";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { clockAt, clockLabel, durationLabel, frameTimes, progressAt, runBounds, snapshot, ticks, type Decision, type ReplayRun, type ReplaySnapshot } from "./run-replay-utils";

export type { ReplayChart, ReplayRun, ReplaySpan } from "./run-replay-utils";

export interface RunReplayStageLabels {
  replay: string;
  /** After "1/6": "calls landed". */
  calls: string;
  waiting: string;
  asked: string;
  soFar: string;
  answer: string;
  /** The scrubber's name. */
  scrub: string;
  /** A no with no denied branch. */
  stopped: string;
  /** Above the decided ask in the frames. */
  yourCall: string;
  copy: string;
  frames: { working: string; asks: string; done: string };
}

export const RUN_REPLAY_STAGE_LABELS: RunReplayStageLabels = {
  replay: "Replay",
  calls: "calls landed",
  waiting: "Waiting for your yes",
  asked: "Asked",
  soFar: "Found so far",
  answer: "Answer",
  scrub: "Run clock",
  stopped: "You said no, so the run stopped at the ask.",
  yourCall: "Your call",
  copy: "Copy the answer",
  frames: { working: "Working", asks: "Asks first", done: "Done" },
};

export interface RunReplayStageProps {
  run: ReplayRun;
  title?: ReactNode;
  description?: ReactNode;
  /** Extra scroll while pinned, in views. Default 3. */
  scrollLength?: number;
  root?: ScrollStageOptions["root"];
  subscribe?: ScrollStageOptions["subscribe"];
  /** One view as a CSS length. Default "100svh"; the container's height with root. */
  viewHeight?: string;
  /** "auto": pinned where it fits; "frames": always the three still frames. */
  layout?: "auto" | "frames";
  /** The visitor's decision, controlled. Leave it out to keep it inside. */
  decision?: Decision;
  onDecision?: (decision: "approved" | "denied") => void;
  /** The graph's height on the stage. Default 240. */
  graphHeight?: number;
  /** How the team is laid out. Default "horizontal". */
  graphLayout?: AgentGraphLayout;
  /** Draws the graph this many times larger in the same panel (CSS zoom). Default 1. */
  graphScale?: number;
  /** Wraps the pinned stage, e.g. in your page's sheet with a caption. */
  frame?: (stage: ReactNode) => ReactNode;
  /** Shown under the answer once it lands. */
  endMark?: ReactNode;
  labels?: Partial<RunReplayStageLabels>;
  as?: "h2" | "h3";
  className?: string;
}

/** The clock at a point of the track, in steps of a quarter second. */
const clockStep = (run: ReplayRun, p: number) => Math.round(clockAt(run, p) / 250) * 250;
const fitsStage = (w: number, h: number) => w >= 640 && h >= 600;
const CARD = "rounded-[20px] border bg-card text-card-foreground";

export function RunReplayStage({ run, title, description, scrollLength = 3, root, subscribe, viewHeight = "100svh", layout = "auto", decision: decisionProp, onDecision, graphHeight = 240, graphLayout = "horizontal", graphScale = 1, frame, endMark, labels: labelsProp, as: Heading = "h2", className }: RunReplayStageProps) {
  const labels = { ...RUN_REPLAY_STAGE_LABELS, ...labelsProp, frames: { ...RUN_REPLAY_STAGE_LABELS.frames, ...labelsProp?.frames } };
  const reduced = useReducedScroll();
  const [fits, setFits] = useState(false);
  useLayoutEffect(() => {
    const check = () => {
      const box = root?.current;
      setFits(fitsStage(box ? box.clientWidth : window.innerWidth, box ? box.clientHeight : window.innerHeight));
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [root]);
  const live = layout === "auto" && fits && !reduced;

  const [own, setOwn] = useState<Decision>(null);
  const chosen = decisionProp !== undefined ? decisionProp : own;
  const decide = (d: "approved" | "denied") => {
    setOwn(d);
    onDecision?.(d);
  };
  const bounds = useMemo(() => runBounds(run), [run]);

  /* ------------------------------------------------------------------------------------------------ the clock */
  const track = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  // The clock and how far down the track it was read: another run, or one that comes after mount, reads its own clock there.
  const [shown, setShown] = useState({ run, t: bounds.first, p: 0 });
  const t = shown.run === run ? shown.t : clockStep(run, shown.p);
  const tRef = useRef(t);
  useLayoutEffect(() => {
    tRef.current = t;
  }, [t]);
  useScrollStage(
    track,
    (p) => {
      const pct = `${(p * 100).toFixed(3)}%`;
      if (handle.current) handle.current.style.left = pct;
      if (fill.current) fill.current.style.width = pct;
      const next = clockStep(run, p);
      if (next !== tRef.current) {
        tRef.current = next;
        setShown({ run, t: next, p });
      }
    },
    { root, subscribe, disabled: !live },
  );
  const snap = useMemo(() => snapshot(run, live ? t : bounds.end, chosen), [run, t, live, bounds.end, chosen]);
  const marks = useMemo(() => ticks(run, chosen), [run, chosen]);

  const seek = (to: number, smooth: boolean) => scrollStageTo(track.current, progressAt(run, to), { root: root?.current ?? null, behavior: smooth ? "smooth" : "auto" });
  const dragging = useRef(false);
  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    scrollStageTo(track.current, f, { root: root?.current ?? null });
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const now = tRef.current;
    let to: number | undefined;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") to = marks.find((m) => m.at > now + 300)?.at ?? bounds.end;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") to = [...marks].reverse().find((m) => m.at < now - 300)?.at ?? bounds.first;
    else if (e.key === "Home") to = bounds.first;
    else if (e.key === "End") to = bounds.end;
    if (to === undefined) return;
    e.preventDefault();
    seek(to + 1, true);
  };

  /* ------------------------------------------------------------------------------------------------ parts */
  const header =
    title || description ? (
      <header className="max-w-[640px]">
        {title && <Heading className="text-[clamp(30px,5vw,46px)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance">{title}</Heading>}
        {description && <p className="mt-4 text-[16px] leading-[1.55] text-pretty text-muted-foreground">{description}</p>}
      </header>
    ) : null;

  const asked = (
    <div className={cn(CARD, "p-4")}>
      <p className="text-[12.5px] text-muted-foreground">{labels.asked}</p>
      <p className="mt-1.5 text-[17px] leading-[1.42] font-medium text-pretty">{run.prompt}</p>
    </div>
  );
  const graph = (s: ReplaySnapshot, h: number) => (
    <div className={cn(CARD, "overflow-hidden")}>
      <div style={graphScale !== 1 ? { zoom: graphScale } : undefined}>
        <AgentGraph actors={s.actors} spans={s.spans} clock={s.t} layout={graphLayout} height={Math.round(h / graphScale)} header={false} canvas="plain" zoomControls={false} touch="scroll" fitPad={10} />
      </div>
    </div>
  );
  const calls = (s: ReplaySnapshot, summaries = true) =>
    s.latest.length > 0 && (
      <ul className={cn(CARD, "divide-y overflow-hidden")}>
        {s.latest.map(({ span, running, ms }) => {
          const to = run.actors.find((a) => a.id === span.to);
          return (
            <li key={span.id} className="flex items-center gap-2.5 px-3.5 py-2.5 text-[13px]">
              <span aria-hidden="true" className="grid size-4 flex-none place-items-center text-muted-foreground [&>*]:size-full">
                {to && actorIcon(to)}
              </span>
              <span className="min-w-0 flex-1 truncate">
                <span className={cn(to?.type === "tool" && "font-mono text-[12.5px]")}>{to?.label ?? span.to}</span>
                {summaries && span.summary && <span className="text-muted-foreground"> · {span.summary}</span>}
              </span>
              <span className={cn("flex-none font-mono text-[12px] tabular-nums", running ? "text-sky-700 dark:text-sky-400" : "text-muted-foreground")}>{durationLabel(ms, running)}</span>
            </li>
          );
        })}
      </ul>
    );
  const findings = (s: ReplaySnapshot) => (
    <div>
      <p className="flex items-baseline gap-2 text-[12.5px] text-muted-foreground">
        {labels.soFar}
        <span className="font-mono tabular-nums">{s.found.length}</span>
      </p>
      <ul className="mt-2.5 grid gap-2">
        {s.found.map((f) => (
          <li key={f.id} className="flex animate-[su-rise_var(--su-dur)_var(--su-ease-out)_both] gap-2.5 text-[14px] leading-[1.45]">
            <span aria-hidden="true" className="mt-[0.5em] size-[5px] flex-none rounded-full bg-foreground" />
            <span>
              <span className="font-medium">{f.title}</span>
              <span className="text-muted-foreground">: {f.text}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
  const chart = (s: ReplaySnapshot, h: number) =>
    s.chart && (
      <div>
        <p className="text-[12.5px] text-muted-foreground">{s.chart.spec.label}</p>
        <Chart type="bar" data={s.chart.data} x={s.chart.spec.x} series={s.chart.spec.series} label={s.chart.spec.label} height={h} legend={false} barColors={s.chart.spec.barColors} format={s.chart.spec.format} className="mt-2" />
      </div>
    );
  const answer = (s: ReplaySnapshot) => (
    <div className="animate-[su-rise_var(--su-dur)_var(--su-ease-out)_both]">
      <p className="text-[12.5px] text-muted-foreground">{labels.answer}</p>
      <div className="mt-2 text-[15.5px] leading-[1.6] text-pretty">{s.answer}</div>
      {typeof s.answer === "string" && (
        <button type="button" aria-label={labels.copy} onClick={() => void writeClipboard(s.answer as string)} className="mt-3 grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.4">
            <rect x="5" y="5" width="8.5" height="8.5" rx="1.6" />
            <path d="M3 10.5V3.6A1.1 1.1 0 0 1 4.1 2.5H10.5" strokeLinecap="round" />
          </svg>
        </button>
      )}
      {endMark && <div className="mt-3">{endMark}</div>}
    </div>
  );
  const ask = (s: ReplaySnapshot) =>
    run.approval && (
      <div className="animate-[su-rise_var(--su-dur)_var(--su-ease-out)_both]">
        <p className="mb-2 text-[13px] font-medium text-amber-700 dark:text-amber-400">{labels.waiting}</p>
        <ApprovalPrompt
          live={false}
          history={0}
          now={s.t}
          approvals={[{ id: "ask", actor: run.approval.actor, title: run.approval.title, detail: run.approval.detail, requestedAt: run.approval.at }]}
          actors={run.actors}
          detailAs={run.approval.detailAs}
          onDecision={(_, d) => decide(d)}
        />
      </div>
    );
  const decided = (s: ReplaySnapshot) =>
    s.decision && (
      <p className={cn("text-[13px] font-medium", s.decision === "approved" ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400")}>
        {labels.yourCall}: {s.decision === "approved" ? "Approved" : "Denied"}
      </p>
    );

  if (!live) {
    const ft = frameTimes(run);
    const frames: { name: string; at: number; body: (s: ReplaySnapshot) => ReactNode }[] = [
      {
        name: labels.frames.working,
        at: ft.working,
        body: (s) => (
          <>
            {asked}
            {graph(s, 180)}
            {calls(s, false)}
            <div className={cn(CARD, "p-4")}>{findings(s)}</div>
          </>
        ),
      },
      {
        name: labels.frames.asks,
        at: ft.ask,
        body: (s) => (
          <>
            {graph(s, 180)}
            {s.waiting ? ask(s) : <div className={cn(CARD, "p-4")}>{decided(s)}</div>}
          </>
        ),
      },
      {
        name: labels.frames.done,
        at: ft.done,
        body: (s) => (
          <div className={cn(CARD, "grid gap-4 p-4")}>
            {s.answer ? answer(s) : s.stopped ? <p className="text-[14px] text-muted-foreground">{labels.stopped}</p> : findings(s)}
            <div className="border-t pt-4">{chart(s, 96)}</div>
          </div>
        ),
      },
    ];
    // Frame two is the moment of the ask, before the recorded decision: it waits for the visitor's.
    return (
      <section data-layout="frames" className={cn("@container w-full", className)}>
        {header && <div className="mb-10">{header}</div>}
        <ol className="grid gap-6 @min-[640px]:grid-cols-3 @min-[640px]:gap-4">
          {frames.map((f, i) => {
            const s = snapshot(run, f.at, chosen);
            return (
              <li key={f.name} className="flex min-w-0 flex-col gap-3">
                <p className="flex items-center gap-2 text-[13.5px] font-medium">
                  <span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-muted text-[12px] text-muted-foreground tabular-nums">
                    {i + 1}
                  </span>
                  {f.name}
                  <span className="ml-auto font-mono text-[12px] font-normal text-muted-foreground tabular-nums">{clockLabel(f.at - bounds.start)}</span>
                </p>
                {f.body(s)}
              </li>
            );
          })}
        </ol>
      </section>
    );
  }

  const s = snap;
  const nowLabel = clockLabel(s.t - bounds.start);
  const stage = (
    <div className="flex flex-col gap-4 pt-5 pb-6">
      <div className="flex items-center gap-3">
        <span className="text-[13.5px] font-medium">{labels.replay}</span>
        <div
          role="slider"
          tabIndex={0}
          aria-label={labels.scrub}
          aria-valuemin={0}
          aria-valuemax={Math.round((bounds.end - bounds.start) / 1000)}
          aria-valuenow={Math.round((s.t - bounds.start) / 1000)}
          aria-valuetext={`${nowLabel}, ${s.landed} of ${s.total} ${labels.calls}`}
          onKeyDown={onKey}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            fromPointer(e);
          }}
          onPointerMove={(e) => dragging.current && fromPointer(e)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          className={cn("group relative h-6 flex-1 cursor-pointer touch-none rounded-full", focusRing)}
        >
          <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-muted" />
          <span ref={fill} aria-hidden="true" className="absolute top-1/2 left-0 h-[3px] -translate-y-1/2 rounded-full bg-foreground/25" />
          {marks.map((m, i) => (
            <span key={i} aria-hidden="true" className={cn("absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full", m.ask ? "size-2.5 bg-amber-500" : "size-1.5 bg-muted-foreground/70")} style={{ left: `${progressAt(run, m.at) * 100}%` }} />
          ))}
          <span ref={handle} aria-hidden="true" className="absolute top-1/2 left-0 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-foreground bg-background shadow-xs transition-[width,height] duration-(--su-dur-fast) group-active:size-4 group-focus-visible:ring-4 group-focus-visible:ring-ring/40" />
        </div>
        <span className="font-mono text-[12.5px] tabular-nums">{nowLabel}</span>
        <span className="font-mono text-[12.5px] text-muted-foreground tabular-nums">
          {s.landed}/{s.total} {labels.calls}
        </span>
      </div>
      <div className="grid grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] items-start gap-4">
        <div className="flex min-w-0 flex-col gap-3">
          {asked}
          {graph(s, graphHeight)}
          {calls(s)}
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          {s.waiting && ask(s)}
          <div className={cn(CARD, "grid gap-4 p-4")}>
            {s.answer ? answer(s) : findings(s)}
            {s.stopped && <p className="text-[13.5px] text-muted-foreground">{labels.stopped}</p>}
            <div className="border-t pt-4">{chart(s, 104)}</div>
          </div>
        </div>
      </div>
    </div>
  );
  return (
    <section data-layout="pinned" className={cn("w-full", className)}>
      {header && <div className="mb-10">{header}</div>}
      <div ref={track} className="relative" style={{ height: `calc(${viewHeight} * ${1 + scrollLength})` }}>
        <div className="sticky top-0 overflow-hidden" style={{ height: viewHeight }}>
          {frame ? frame(stage) : stage}
        </div>
      </div>
    </section>
  );
}

export default RunReplayStage;
