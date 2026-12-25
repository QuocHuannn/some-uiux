"use client";
/** @registry name="call-insights" type="block" title="Call Insights" description="A recorded sales call on one card: talk time split by speaker and side, flagged pricing, competitor and objection moments on a timeline with a playable quote and seekable waveform, a streamed summary with copy, and next steps with owners whose completion lowers the deal risk." */

/*
 * Call Insights. Picking a moment extends the timeline fill to its marker and swaps the quote in one grid cell, so the well
 * keeps its height. Playback keeps its position in a ref and writes a CSS variable that clips the played layer of
 * the waveform on every frame (dt capped at 64ms); React renders once per whole second for the readout. The clock
 * only runs while the card is on screen and the tab is visible, and it runs under reduced motion too, because
 * playing is something the reader asked for. The summary streams once, the first time the card is seen. The sample
 * walks through the moments, playing each clip, until the reader presses or types inside the card.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { CircleAlert, CircleCheck, Flag, LoaderCircle, Pause, Play, RotateCcw, ShieldAlert, Tag, TriangleAlert, Video } from "lucide-react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText } from "@/lib/some-uiux/motion";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";
import { SERIES_COLORS } from "@/components/ui/some-uiux/chart/chart-utils";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import {
  SAMPLE_CALL,
  SAMPLE_MOMENTS,
  SAMPLE_NEXT_STEPS,
  SAMPLE_SPEAKERS,
  SAMPLE_SUMMARY,
  clock,
  deriveRisk,
  summaryChunks,
  talkShares,
  waveform,
  type CallDetails,
  type CallMoment,
  type CallMomentKind,
  type CallNextStep,
  type CallRisk,
  type CallSpeaker,
} from "./call-insights-data";

export { deriveRisk } from "./call-insights-data";
export type { CallDetails, CallMoment, CallMomentKind, CallNextStep, CallRisk, CallSpeaker } from "./call-insights-data";

export interface CallInsightsProps {
  call?: CallDetails;
  speakers?: CallSpeaker[];
  moments?: CallMoment[];
  /** Streams in once, the first time the card is seen. Pass an empty string for a waiting message. */
  summary?: string;
  /** Credited beside the summary heading. */
  summaryModel?: string;
  nextSteps?: CallNextStep[];
  /** A fixed risk. Left out, it follows the open next steps (see deriveRisk). */
  risk?: CallRisk;
  /** Walks through every moment and plays its clip while visible, until someone presses or types inside. Off with reduced motion. Default true. */
  autoPlay?: boolean;
  defaultMomentId?: string;
  /** Resolves when the clip can play; a rejection shows Retry. Aborted when another moment is picked. Simulated when omitted. */
  loadClip?: (moment: CallMoment, signal: AbortSignal) => Promise<void>;
  onMomentChange?: (moment: CallMoment) => void;
  onNextStepChange?: (step: CallNextStep, done: boolean) => void;
  /**
   * Mirrors playback for a real player: called on play, pause, seek, the end of a clip, and when the card leaves the
   * screen or the tab is hidden (playing false). Without it playback is visual only.
   */
  onPlaybackChange?: (moment: CallMoment, state: { playing: boolean; position: number }) => void;
  className?: string;
}

const TYPE: Record<CallMomentKind, { label: string; icon: ReactNode }> = {
  pricing: { label: "Price talk", icon: <Tag /> },
  competitor: { label: "Other vendor", icon: <Flag /> },
  objection: { label: "Pushback", icon: <ShieldAlert /> },
};

const RISK: Record<CallRisk, { label: string; icon: ReactNode; className: string }> = {
  high: { label: "At risk", icon: <TriangleAlert />, className: "text-red-700 dark:text-red-400 bg-red-500/10 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-red-500)_30%,transparent)]" },
  medium: { label: "Needs care", icon: <CircleAlert />, className: "text-amber-700 dark:text-amber-400 bg-amber-500/10 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-amber-500)_30%,transparent)]" },
  low: { label: "On track", icon: <CircleCheck />, className: "text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-emerald-500)_30%,transparent)]" },
};

type Clip = { kind: "idle" } | { kind: "loading" } | { kind: "playing" } | { kind: "paused" } | { kind: "ended" } | { kind: "error"; message: string };

/** A wait that rejects as soon as `signal` aborts. */
function wait(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const timer = setTimeout(resolve, ms);
  signal.addEventListener(
    "abort",
    () => {
      clearTimeout(timer);
      reject(signal.reason);
    },
    { once: true },
  );
  return promise;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^\p{L}/u.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

export function CallInsights(props: CallInsightsProps) {
  // The sample call plays when nothing of a call is given. Of a call that is given, a missing part has no section.
  const data = orSample(props, { call: SAMPLE_CALL, speakers: SAMPLE_SPEAKERS, moments: SAMPLE_MOMENTS, summary: SAMPLE_SUMMARY, nextSteps: SAMPLE_NEXT_STEPS });
  return <CallInsightsView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function CallInsightsView({ data, sample }: { data: CallInsightsProps; sample: boolean }) {
  const {
    call,
    speakers = NONE,
    moments = NONE,
    summary,
    summaryModel = sample ? "Lumen 4 Pro" : undefined,
    nextSteps = NONE,
    risk,
    autoPlay = true,
    defaultMomentId,
    loadClip,
    onMomentChange,
    onNextStepChange,
    onPlaybackChange,
    className,
  } = data;
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const inView = useInView(root, "0px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const [announce, setAnnounce] = useState("");
  const [touched, setTouched] = useState(false);
  // The tour plays silently; anything the reader does is announced.
  const quiet = useRef(false);

  const speakerOf = (id: string) => speakers.find((s) => s.id === id);
  const ordered = [...speakers.filter((s) => s.side === "ours"), ...speakers.filter((s) => s.side === "theirs")];
  const shares = talkShares(ordered);
  const colorOf = (i: number) => {
    const s = ordered[i]!;
    const sameSide = ordered.filter((o) => o.side === s.side);
    const k = sameSide.indexOf(s);
    const base = s.side === "ours" ? SERIES_COLORS[0] : SERIES_COLORS[2];
    return k === 0 ? base : `color-mix(in oklab, ${base} ${Math.max(40, 100 - k * 30)}%, var(--card))`;
  };
  const ourShare = ordered.reduce((sum, s, i) => sum + (s.side === "ours" ? shares[i]! : 0), 0);

  /* ── Moments and playback ── */

  const sortedMoments = [...moments].sort((a, b) => a.at - b.at);
  const [selectedId, setSelectedId] = useState(defaultMomentId ?? sortedMoments[0]?.id ?? "");
  const selIndex = Math.max(0, sortedMoments.findIndex((m) => m.id === selectedId));
  const selected = sortedMoments[selIndex];
  const [clip, setClip] = useState<Clip>({ kind: "idle" });
  const [sec, setSec] = useState(0);
  const pos = useRef(0);
  const loaded = useRef<string | null>(null);
  const loadCtl = useRef<AbortController | null>(null);
  const wave = useRef<HTMLDivElement>(null);
  const clipLen = Math.max(1, selected?.length ?? 1);

  const paint = () => wave.current?.style.setProperty("--su-ci-played", String(Math.min(1, pos.current / clipLen)));


  const select = (m: CallMoment, by: "user" | "tour" = "user") => {
    if (m.id === selected?.id) return;
    loadCtl.current?.abort();
    loadCtl.current = null;
    loaded.current = null;
    pos.current = 0;
    setSec(0);
    setClip({ kind: "idle" });
    setSelectedId(m.id);
    onMomentChange?.(m);
    if (by === "user") setAnnounce(`${TYPE[m.kind].label} at ${clock(m.at)}, ${speakerOf(m.speaker)?.name ?? "unknown speaker"}.`);
  };

  const startPlaying = (m: CallMoment) => {
    if (pos.current >= m.length) {
      pos.current = 0;
      setSec(0);
      paint();
    }
    setClip({ kind: "playing" });
    if (!quiet.current) setAnnounce(`Playing the clip.${loadClip ? "" : " Simulated, no audio plays."}`);
  };

  const play = () => {
    if (!selected) return;
    if (clip.kind === "playing") {
      setClip({ kind: "paused" });
      setAnnounce(`Paused at ${clock(pos.current)}.`);
      return;
    }
    if (clip.kind === "loading") {
      loadCtl.current?.abort();
      loadCtl.current = null;
      setClip({ kind: "idle" });
      setAnnounce("Loading cancelled.");
      return;
    }
    if (loaded.current === selected.id) {
      startPlaying(selected);
      return;
    }
    const m = selected;
    const ctl = new AbortController();
    loadCtl.current = ctl;
    setClip({ kind: "loading" });
    (loadClip ? loadClip(m, ctl.signal) : wait(350, ctl.signal)).then(
      () => {
        if (ctl.signal.aborted) return;
        loadCtl.current = null;
        loaded.current = m.id;
        startPlaying(m);
      },
      (err: unknown) => {
        if (ctl.signal.aborted) return;
        loadCtl.current = null;
        const message = err instanceof Error && err.message ? err.message : "The recording could not be loaded.";
        setClip({ kind: "error", message });
        setAnnounce(`Clip unavailable. ${message}`);
      },
    );
  };

  useEffect(() => () => loadCtl.current?.abort(), []);

  const ticking = clip.kind === "playing" && inView && visible;
  // Tell a host player whenever the visible playhead starts or stops (play, pause, end, off screen, hidden tab).
  const playbackRef = useRef({ onPlaybackChange, selected });
  useEffect(() => {
    playbackRef.current = { onPlaybackChange, selected };
  });
  const reportedTicking = useRef(false);
  useEffect(() => {
    if (reportedTicking.current === ticking) return;
    reportedTicking.current = ticking;
    const { onPlaybackChange: cb, selected: m } = playbackRef.current;
    if (m) cb?.(m, { playing: ticking, position: pos.current });
  }, [ticking]);
  const latest = useRef({ clipLen, paint });
  useEffect(() => {
    latest.current = { clipLen, paint };
  });
  // A new moment, or the waveform coming back after an error, paints from the current position.
  const waveShown = clip.kind !== "error";
  useLayoutEffect(() => {
    latest.current.paint();
  }, [selectedId, waveShown]);
  useEffect(() => {
    if (!ticking) return;
    let raf = 0;
    let last = performance.now();
    let lastSec = Math.floor(pos.current);
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const len = latest.current.clipLen;
      pos.current = Math.min(len, pos.current + dt / 1000);
      latest.current.paint();
      const whole = Math.floor(pos.current);
      if (whole !== lastSec) {
        lastSec = whole;
        setSec(whole);
      }
      if (pos.current >= len) {
        setSec(len);
        setClip({ kind: "ended" });
        if (!quiet.current) setAnnounce("Clip finished.");
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ticking, selectedId]);

  const seek = (to: number) => {
    pos.current = Math.min(clipLen, Math.max(0, to));
    if (selected) onPlaybackChange?.(selected, { playing: ticking, position: pos.current });
    setSec(Math.floor(pos.current));
    paint();
    if (clip.kind === "ended" && pos.current < clipLen) setClip({ kind: "paused" });
  };

  const onWaveKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const map: Record<string, number> = { ArrowRight: pos.current + 1, ArrowUp: pos.current + 1, ArrowLeft: pos.current - 1, ArrowDown: pos.current - 1, Home: 0, End: clipLen };
    const to = map[e.key];
    if (to === undefined) return;
    e.preventDefault();
    seek(e.key === "ArrowLeft" || e.key === "ArrowDown" ? Math.ceil(to - 0.001) : e.key === "ArrowRight" || e.key === "ArrowUp" ? Math.floor(to + 0.001) : to);
  };
  const dragging = useRef(false);
  const seekFromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    seek(((e.clientX - rect.left) / Math.max(1, rect.width)) * clipLen);
  };

  const markers = useRef<(HTMLButtonElement | null)[]>([]);
  const onMarkerKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const n = sortedMoments.length;
    const map: Record<string, number> = { ArrowRight: selIndex + 1, ArrowDown: selIndex + 1, ArrowLeft: selIndex - 1, ArrowUp: selIndex - 1, Home: 0, End: n - 1 };
    const target = map[e.key];
    if (target === undefined) return;
    e.preventDefault();
    const j = (target + n) % n;
    select(sortedMoments[j]!);
    markers.current[j]?.focus();
  };

  /* ── Tour ── */

  const touring = autoPlay && !touched && !reduced && inView && visible && sortedMoments.length > 0;
  useEffect(() => {
    quiet.current = touring;
  });
  const touch = () => {
    quiet.current = false;
    setTouched(true);
  };
  const tourActs = useRef({ play, select, sortedMoments, selIndex });
  useEffect(() => {
    tourActs.current = { play, select, sortedMoments, selIndex };
  });
  useEffect(() => {
    if (!touring) return;
    let timer = 0;
    if (clip.kind === "idle" || clip.kind === "paused") timer = window.setTimeout(() => tourActs.current.play(), 800);
    else if (clip.kind === "ended" || clip.kind === "error") {
      timer = window.setTimeout(() => {
        const t = tourActs.current;
        t.select(t.sortedMoments[(t.selIndex + 1) % t.sortedMoments.length]!, "tour");
      }, 1100);
    }
    return () => clearTimeout(timer);
  }, [touring, clip.kind, selectedId]);

  /* ── Summary ── */

  const chunks = summary ? summaryChunks(summary) : [];
  const chunkCount = chunks.length;
  const [shown, setShown] = useState(0);
  const [phase, setPhase] = useState<"waiting" | "streaming" | "done">("waiting");
  // A new summary (another call, a regenerated recap) streams again from the start.
  const [summarySeen, setSummarySeen] = useState(summary);
  if (summarySeen !== summary) {
    setSummarySeen(summary);
    setShown(0);
    setPhase("waiting");
  }
  if (reduced && phase !== "done" && summary) {
    setPhase("done");
    setShown(chunkCount);
  }
  if (phase === "streaming" && shown >= chunkCount) setPhase("done");
  useEffect(() => {
    if (phase !== "waiting" || !inView || !summary) return;
    // A calm moment on the shimmer first, then the stream.
    const start = window.setTimeout(() => setPhase("streaming"), 700);
    return () => clearTimeout(start);
  }, [phase, inView, summary]);
  useEffect(() => {
    // Streams only while the card is on screen.
    if (phase !== "streaming" || !inView) return;
    const timer = window.setInterval(() => setShown((n) => Math.min(n + 1, chunkCount)), 35);
    return () => clearInterval(timer);
  }, [phase, chunkCount, inView]);

  /* ── Next steps and risk ── */

  const doneFromProps = () => Object.fromEntries(nextSteps.map((s) => [s.id, !!s.done]));
  const [done, setDone] = useState<Record<string, boolean>>(doneFromProps);
  // New steps (another call) start from their own done flags.
  const stepKey = nextSteps.map((s) => `${s.id}:${s.done ? 1 : 0}`).join("|");
  const [stepsSeen, setStepsSeen] = useState(stepKey);
  if (stepsSeen !== stepKey) {
    setStepsSeen(stepKey);
    setDone(doneFromProps());
  }
  // Without steps to count there is no risk to derive.
  const currentRisk = risk ?? (data.nextSteps && deriveRisk(nextSteps, done));
  const doneCount = nextSteps.filter((s) => done[s.id]).length;
  const toggleStep = (s: CallNextStep, on: boolean) => {
    const next = { ...done, [s.id]: on };
    setDone(next);
    onNextStepChange?.(s, on);
    const after = risk ?? deriveRisk(nextSteps, next);
    setAnnounce(`${on ? "Done" : "Reopened"}: ${s.text}.${after && after !== currentRisk ? ` Deal status: ${RISK[after].label}.` : ""}`);
  };

  /* ── Render ── */

  const talkLabel = `Share of speaking time: ${ordered.map((s, i) => `${s.name} ${shares[i]}%`).join(", ")}`;
  const span = Math.max(1, call?.duration ?? Math.max(0, ...moments.map((m) => m.at + m.length)));
  const fillPct = selected ? Math.min(100, (selected.at / span) * 100) : 0;
  const bars = selected ? waveform(selected.id) : waveform("none");
  const playLabel = clip.kind === "playing" ? "Pause clip" : clip.kind === "loading" ? "Cancel loading" : clip.kind === "error" ? "Retry loading the clip" : "Play clip";
  const r = currentRisk && RISK[currentRisk];
  const sectionPad = "px-4 py-4 @min-[460px]:px-5";

  return (
    <section
      ref={root}
      aria-label={call ? `Call with ${call.company}` : "Recorded call"}
      onPointerDownCapture={touch}
      onKeyDownCapture={touch}
      onFocusCapture={touch}
      className={cn("@container w-full max-w-[680px] divide-y divide-border rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      {/* Header */}
      <header className={cn("flex items-center gap-3", sectionPad)}>
        {call && <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-[9px] bg-foreground text-[13px] font-semibold text-background [&_svg]:size-5">
          {call.logo ?? initials(call.company)}
        </span>}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[14.5px] font-semibold leading-5">{call?.title ?? "Recorded call"}</h3>
          {call && <p className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-[12.5px] leading-5 text-muted-foreground">
            <span className="truncate @max-[459px]:hidden">{call.company}</span>
            {call.platform && (
              <>
                <span aria-hidden="true" className="@max-[459px]:hidden">·</span>
                <Video aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="truncate @max-[459px]:sr-only">{call.platform}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="shrink-0">{call.date}</span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0 tabular-nums">{Math.round(call.duration / 60)} min</span>
          </p>}
        </div>
        {r && <span className={cn("inline-grid h-7 shrink-0 items-center rounded-full px-2.5 text-[12px] font-medium transition-colors duration-200", r.className)}>
          {(Object.keys(RISK) as CallRisk[]).map((k) => (
            <span key={k} aria-hidden="true" className="invisible flex items-center gap-1.5 [grid-area:1/1] [&_svg]:size-3.5">
              {RISK[k].icon}
              {RISK[k].label}
            </span>
          ))}
          <SwapText value={currentRisk} className="[grid-area:1/1]">
            <span className="flex items-center gap-1.5 [&_svg]:size-3.5">
              <span aria-hidden="true" className="flex">
                {r.icon}
              </span>
              {r.label}
            </span>
          </SwapText>
        </span>}
        {speakers.length > 0 && <span className="flex shrink-0 pl-1 @max-[559px]:hidden" aria-label={`Attendees: ${speakers.map((s) => s.name).join(", ")}`} role="img">
          {speakers.slice(0, 4).map((s) => (
            <Avatar key={s.id} label={s.name} src={s.avatar} size="sm" shape="circle" ring decorative className="-ml-1" />
          ))}
        </span>}
      </header>

      {/* Talk time */}
      {speakers.length > 0 && <div className={sectionPad}>
        <div className="flex items-baseline justify-between gap-3">
          <h4 className="shrink-0 text-[13px] font-medium">Who spoke</h4>
          <p className="min-w-0 truncate text-[12px] tabular-nums text-muted-foreground">
            Our side {ourShare}% <span aria-hidden="true">/</span> <span className="sr-only">,</span> {call?.company ?? "Their side"} {100 - ourShare}%
          </p>
        </div>
        <div role="img" aria-label={talkLabel} className="mt-2.5 overflow-hidden rounded-full">
          <div className={cn("flex h-2 origin-left gap-0.5", inView && "animate-[su-call-insights-reveal_600ms_var(--su-ease-out)_both] motion-reduce:animate-none")}>
            {ordered.map((s, i) => (
              <span key={s.id} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${shares[i]}%`, backgroundColor: colorOf(i) }} />
            ))}
          </div>
        </div>
        <ul aria-hidden="true" className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[12.5px] @min-[560px]:grid-cols-4">
          {ordered.map((s, i) => (
            <li key={s.id} className="flex min-w-0 items-center gap-2">
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: colorOf(i) }} />
              <span className="min-w-0 flex-1 truncate">{s.name}</span>
              <span className="tabular-nums text-muted-foreground">{shares[i]}%</span>
            </li>
          ))}
        </ul>
      </div>}

      {/* Key moments */}
      {data.moments && <div className={sectionPad}>
        <div className="flex items-baseline justify-between">
          <h4 id={`${uid}-moments`} className="text-[13px] font-medium">
            Moments to replay
          </h4>
          <span className="text-[12px] tabular-nums text-muted-foreground">
            {sortedMoments.length} {sortedMoments.length === 1 ? "moment" : "moments"}
          </span>
        </div>
        {sortedMoments.length === 0 ? (
          <p className="mt-3 text-[13px] text-muted-foreground">Nothing was flagged on this call.</p>
        ) : (
          <>
            <div className="relative mx-3 mt-3 h-10">
              <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-border" />
              <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-0.5 origin-left rounded-full bg-foreground transition-transform duration-[240ms] ease-out motion-reduce:transition-none" style={{ transform: `translateY(-50%) scaleX(${fillPct / 100})` }} />
              <div role="radiogroup" aria-labelledby={`${uid}-moments`} className="absolute inset-0">
                {sortedMoments.map((m, i) => {
                  const pct = Math.min(100, (m.at / span) * 100);
                  const checked = i === selIndex;
                  const who = speakerOf(m.speaker)?.name;
                  return (
                    <button
                      key={m.id}
                      ref={(el) => {
                        markers.current[i] = el;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={checked}
                      aria-label={`${TYPE[m.kind].label} at ${clock(m.at)}${who ? `, ${who}` : ""}`}
                      tabIndex={checked ? 0 : -1}
                      onClick={() => select(m)}
                      onKeyDown={onMarkerKey}
                      className={cn("group absolute top-0 flex size-10 -translate-x-1/2 items-center justify-center rounded-full", focusRing)}
                      style={{ left: `clamp(8px, ${pct}%, calc(100% - 8px))` }}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-6 items-center justify-center rounded-full transition-[background-color,color,box-shadow] duration-150 [&_svg]:size-3.5",
                          checked ? "bg-foreground text-background" : "bg-card text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)] group-hover:text-foreground",
                        )}
                      >
                        {TYPE[m.kind].icon}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mt-1 flex items-center justify-between gap-3 text-[12px] tabular-nums text-muted-foreground">
              <span>0:00</span>
              <span aria-hidden="true" className="flex items-center gap-3 @max-[459px]:hidden">
                {(Object.keys(TYPE) as CallMomentKind[])
                  .filter((t) => sortedMoments.some((m) => m.kind === t))
                  .map((t) => (
                    <span key={t} className="flex items-center gap-1 [&_svg]:size-3">
                      {TYPE[t].icon}
                      {TYPE[t].label}
                    </span>
                  ))}
              </span>
              {call && <span>{clock(call.duration)}</span>}
            </div>

            <div className="mt-3 rounded-[12px] bg-muted/50 p-3 shadow-[inset_0_0_0_1px_var(--border)]">
              <div className="grid">
                {sortedMoments.map((m, i) => {
                  const who = speakerOf(m.speaker);
                  const on = i === selIndex;
                  return (
                    <div key={m.id} aria-hidden={on ? undefined : true} className={cn("min-w-0 [grid-area:1/1]", on ? "animate-[su-call-insights-in_160ms_var(--su-ease-out)_both] motion-reduce:animate-none" : "invisible")}>
                      <div className="flex min-w-0 items-center gap-2 text-[12.5px]">
                        <Avatar label={who?.name ?? "Unknown"} src={who?.avatar} size="xs" shape="circle" decorative />
                        <span className="truncate font-medium">{who?.name ?? "Unknown speaker"}</span>
                        {who?.title && <span className="truncate text-muted-foreground @max-[459px]:hidden">{who.title}</span>}
                        <span className="ml-auto flex shrink-0 items-center gap-1.5 text-muted-foreground [&_svg]:size-3.5">
                          {TYPE[m.kind].icon}
                          <span className="@max-[459px]:sr-only">{TYPE[m.kind].label}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{clock(m.at)}</span>
                        </span>
                      </div>
                      <blockquote className="mt-2 line-clamp-2 min-h-10 text-pretty text-[13.5px] leading-5">“{m.quote}”</blockquote>
                    </div>
                  );
                })}
              </div>
              <div className="mt-2.5 flex items-center gap-3">
                <button
                  type="button"
                  aria-label={playLabel}
                  onClick={play}
                  className={cn("flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-transform duration-100 active:scale-95 [&_svg]:size-3.5", focusRing)}
                >
                  {clip.kind === "playing" ? <Pause className="fill-current" /> : clip.kind === "loading" ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : clip.kind === "error" ? <RotateCcw /> : <Play className="translate-x-px fill-current" />}
                </button>
                {clip.kind === "error" ? (
                  <p className="flex min-w-0 flex-1 items-center gap-1.5 text-[12.5px] text-red-700 dark:text-red-400">
                    <CircleAlert aria-hidden="true" className="size-3.5 shrink-0" />
                    <span className="truncate">Clip unavailable. {clip.message}</span>
                  </p>
                ) : (
                  <div
                    ref={wave}
                    role="slider"
                    tabIndex={0}
                    aria-label="Clip position"
                    aria-valuemin={0}
                    aria-valuemax={clipLen}
                    aria-valuenow={sec}
                    aria-valuetext={`${clock(sec)} of ${clock(clipLen)}`}
                    onKeyDown={onWaveKey}
                    onPointerDown={(e) => {
                      dragging.current = true;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      seekFromPointer(e);
                    }}
                    onPointerMove={(e) => {
                      if (dragging.current) seekFromPointer(e);
                    }}
                    onPointerUp={() => {
                      dragging.current = false;
                    }}
                    onPointerCancel={() => {
                      dragging.current = false;
                    }}
                    className={cn("relative h-8 min-w-0 flex-1 cursor-pointer touch-none rounded-[6px]", focusRing)}
                    style={{ "--su-ci-played": 0 } as CSSProperties}
                  >
                    <WaveBars bars={bars} className="text-foreground/25" />
                    <WaveBars bars={bars} className="text-foreground [clip-path:inset(0_calc((1_-_var(--su-ci-played))*100%)_0_0)]" />
                  </div>
                )}
                <span className="w-[76px] shrink-0 text-right text-[12px] tabular-nums text-muted-foreground">
                  {clock(sec)} / {clock(clipLen)}
                </span>
              </div>
            </div>
          </>
        )}
      </div>}

      {/* Summary */}
      {summary !== undefined && <div className={sectionPad}>
        <div className="flex h-7 items-center gap-2">
          <span aria-hidden="true" className="flex size-4 items-center justify-center text-primary [&_svg]:size-4">
            <SparkGlyph />
          </span>
          <h4 className="text-[13px] font-medium">Recap</h4>
          {summaryModel && <span className="truncate text-[12px] text-muted-foreground">by {summaryModel}</span>}
          <span className="ml-auto">{summary && phase === "done" && <CopyButton value={summary} iconOnly variant="ghost" size="xs" label="Copy recap" />}</span>
        </div>
        {summary ? (
          <div className="mt-2 grid text-pretty text-[13.5px] leading-[1.6]" aria-busy={phase !== "done"}>
            <p aria-hidden="true" className="invisible [grid-area:1/1]">
              {summary}
            </p>
            <p className="[grid-area:1/1]" aria-hidden={phase === "done" ? undefined : true}>
              {phase === "waiting" ? (
                <span aria-hidden="true" className="text-muted-foreground">
                  <ShimmerText text="Writing the recap" variant="sweep" duration={1.2} />
                </span>
              ) : (
                chunks.slice(0, shown).map((c, i) => (
                  <span key={i} className="animate-[su-call-insights-fade_140ms_ease-out_both] motion-reduce:animate-none">
                    {c}
                  </span>
                ))
              )}
            </p>
          </div>
        ) : (
          <p className="mt-2 text-[13px] text-muted-foreground">No recap yet. It appears once the recording has been processed.</p>
        )}
      </div>}

      {/* Next steps */}
      {data.nextSteps && <div className={sectionPad}>
        <div className="flex items-baseline justify-between">
          <h4 className="text-[13px] font-medium">Follow-ups</h4>
          <span className="text-[12px] tabular-nums text-muted-foreground">
            {nextSteps.length - doneCount} open
          </span>
        </div>
        {nextSteps.length === 0 ? (
          <p className="mt-2 text-[13px] text-muted-foreground">No follow-ups were agreed.</p>
        ) : (
          <ul className="mt-1.5">
            {nextSteps.map((s) => {
              const owner = speakerOf(s.owner);
              const isDone = !!done[s.id];
              return (
                <li key={s.id} className="flex min-h-11 items-center gap-3">
                  <Checkbox checked={isDone} onChange={(e) => toggleStep(s, e.target.checked)} label={<span className={cn("transition-colors duration-150", isDone && "text-muted-foreground line-through decoration-foreground/40")}>{s.text}</span>} className="min-w-0 flex-1" />
                  {owner && (
                    <span className="flex shrink-0 items-center gap-1.5 text-[12.5px] text-muted-foreground">
                      <Avatar label={owner.name} src={owner.avatar} size="xs" shape="circle" decorative />
                      <span className="@max-[459px]:sr-only">{owner.name.split(" ")[0]}</span>
                    </span>
                  )}
                  <span className="w-12 shrink-0 text-right text-[12.5px] tabular-nums text-muted-foreground">{s.due}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>}
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}

function WaveBars({ bars, className }: { bars: number[]; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("pointer-events-none absolute inset-0 flex items-center justify-between gap-px", className)}>
      {bars.map((h, i) => (
        <span key={i} className="h-full w-[2px] origin-center rounded-full bg-current transition-transform duration-[240ms] ease-out motion-reduce:transition-none" style={{ transform: `scaleY(${h})` }} />
      ))}
    </span>
  );
}

function SparkGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 1.5c.3 2.9 1.6 4.2 4.5 4.5-2.9.3-4.2 1.6-4.5 4.5-.3-2.9-1.6-4.2-4.5-4.5 2.9-.3 4.2-1.6 4.5-4.5Z" />
      <path d="M12.5 10c.15 1.3.7 1.85 2 2-1.3.15-1.85.7-2 2-.15-1.3-.7-1.85-2-2 1.3-.15 1.85-.7 2-2Z" opacity=".6" />
    </svg>
  );
}
