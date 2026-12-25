"use client";
/** @registry name="reasoning-tree" type="ui" title="Reasoning Tree" description="Shows a model exploring several lines of thought: ideas branch from a question, each is rated, poor ones grey out and their links shrink back, the best grow children up to three levels, and the route to the strongest final idea lights up. A beam control compares greedy and wider searches." */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Check, CircleCheck, CircleDot, Pause, Play, RotateCcw, StepForward } from "lucide-react";
import { cn, NONE, orSample } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, SwapText } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { MOTION_GATE, useInView, useLive, usePageVisible } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { beamSearch, type ReasoningThought, type SearchPlan, type ThoughtNode } from "./reasoning-tree-search";

export type { ReasoningThought } from "./reasoning-tree-search";

export interface ReasoningTreeAnswer {
  answer: { id: string; label: string; text: string; score: number };
  path: { id: string; label: string; score: number }[];
  beamWidth: number;
}

export interface ReasoningTreeProps {
  /** Short question on the root node, about three short lines at most. */
  question?: string;
  /** The full question for hover, focus and screen readers. Defaults to the question. */
  questionDetail?: string;
  /** Thoughts at the first depth; read to a depth of 3. */
  thoughts?: ReasoningThought[];
  /** Thoughts kept per depth, 1 to 3, controlled. */
  beamWidth?: number;
  /** Starting beam width when uncontrolled. Default 2. */
  defaultBeamWidth?: number;
  /** Called with the new beam; the search then replays from the top. */
  onBeamWidthChange?: (beamWidth: number) => void;
  /** Seeds scores for thoughts without one. Default 7. */
  seed?: number;
  /** Start the first time the tree is in view. Reduced motion shows the answer instead. Default true. */
  autoPlay?: boolean;
  /** Start over a few seconds after the answer. Default false. */
  loop?: boolean;
  /** Pace multiplier; 0 holds still. Default 1. */
  speed?: number;
  /** Shows the footer: playback buttons and the beam width. Default true. */
  controls?: boolean;
  /** Named in the header; null shows only the title. */
  model?: { name: string; mark?: ReactNode } | null;
  title?: string;
  /** Runs when a search finishes. */
  onAnswer?: (result: ReasoningTreeAnswer) => void;
  className?: string;
  /** Set `--su-reasoning-tree-accent` to recolour kept thoughts and the best path. */
  style?: CSSProperties;
}

const SAMPLE_QUESTION = "How do we cut the cloud bill by a third?";
const SAMPLE: ReasoningThought[] = [
  {
    label: "Right-size instances",
    score: 0.74,
    text: "Match every service's machine size to the load it actually sees.",
    children: [
      { label: "Profile peak load", score: 0.79, text: "Record two weeks of usage before touching anything.", children: [
        { label: "Drop to medium nodes", score: 0.86, text: "Most services peak at 40% CPU, so halve their node size." },
        { label: "Burst on demand", score: 0.52, text: "Keep small nodes and allow short bursts above the baseline." },
      ] },
      { label: "Commit to reservations", score: 0.6, text: "Prepay for the capacity that never changes.", children: [
        { label: "Three-year commit", score: 0.64, text: "Lock in the deepest discount for the steady fleet." },
        { label: "Interruptible batch", score: 0.71, text: "Run nightly batch work on interruptible machines." },
      ] },
    ],
  },
  {
    label: "Move cold data",
    score: 0.69,
    text: "Stop paying hot-storage prices for data nobody reads.",
    children: [
      { label: "Archive old logs", score: 0.83, text: "Ship old logs out of the search cluster.", children: [
        { label: "Tiered storage", score: 0.93, text: "Let logs age into colder, cheaper storage classes automatically." },
        { label: "Compress in place", score: 0.58, text: "Keep logs where they are but compress them harder." },
      ] },
      { label: "Prune old snapshots", score: 0.57, text: "Delete disk snapshots nobody has restored in a year.", children: [{ label: "Weekly cleanup job", score: 0.62, text: "A scheduled job removes snapshots past their retention." }] },
    ],
  },
  { label: "Renegotiate rates", score: 0.38, text: "Ask the provider for a better rate at renewal.", children: [{ label: "Ask for credits", score: 0.55, text: "Trade a longer term for service credits." }] },
];

/* Step durations in ms at speed 1. */
const MS = { start: 500, propose: 560, score: 760, prune: 680, path: 1000, answer: 0 };
const ROW = 48; // wide row pitch
const LINE = 44; // outline row pitch
const COL_GAP = 28;
// Buttons that are only unavailable for a moment use aria-disabled, not disabled, so keyboard focus stays on them.
const ICON_BTN = "[&_svg]:size-3.5 aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

type Fate = "hidden" | "proposed" | "scored" | "kept" | "pruned" | "path" | "answer";

/** Each thought's fate after `step` steps of the plan (0 = nothing proposed yet). */
function fatesAt(plan: SearchPlan, step: number): Map<string, Fate> {
  const fates = new Map<string, Fate>();
  for (const id of plan.nodes.keys()) fates.set(id, "hidden");
  plan.steps.slice(0, step).forEach((s) => {
    if (s.kind === "propose") plan.levels[s.depth - 1]!.forEach((id) => fates.set(id, "proposed"));
    if (s.kind === "score") plan.levels[s.depth - 1]!.forEach((id) => fates.set(id, "scored"));
    if (s.kind === "prune") plan.levels[s.depth - 1]!.forEach((id) => fates.set(id, plan.kept[s.depth - 1]!.includes(id) ? "kept" : "pruned"));
    if (s.kind === "path") plan.path.forEach((id) => fates.set(id, "path"));
    if (s.kind === "answer" && plan.answer) fates.set(plan.answer, "answer");
  });
  return fates;
}

const FATE_WORD: Record<Fate, string> = { hidden: "", proposed: "waiting for a score", scored: "scored", kept: "kept", pruned: "cut", path: "on the winning route", answer: "the answer" };

/** Display order: the question, then each thought followed by its proposed children (an outline). */
function outlineOrder(plan: SearchPlan): string[] {
  const proposed = new Set(plan.levels.flat());
  const out: string[] = [];
  const walk = (ids: string[]) =>
    ids.forEach((id) => {
      if (!proposed.has(id)) return;
      out.push(id);
      walk(plan.nodes.get(id)!.children);
    });
  walk(plan.levels[0] ?? []);
  return out;
}

export function ReasoningTree(props: ReasoningTreeProps) {
  // The sample search plays when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { question: SAMPLE_QUESTION, questionDetail: undefined, thoughts: SAMPLE });
  return <Tree key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function Tree({ data, sample }: { data: ReasoningTreeProps; sample: boolean }) {
  const {
    question = "The question",
    questionDetail,
    thoughts = NONE,
    beamWidth: beamProp,
    defaultBeamWidth = 2,
    onBeamWidthChange,
    seed = 7,
    autoPlay = true,
    loop = false,
    speed = 1,
    controls = true,
    model = !sample ? null : { name: "Lumen 4 Pro" },
    title = "Branch search",
    onAnswer,
    className,
    style,
  } = data;
  const [innerBeam, setInnerBeam] = useState(defaultBeamWidth);
  const beam = Math.max(1, Math.min(3, beamProp ?? innerBeam));
  const plan = useMemo(() => beamSearch(thoughts, beam, seed), [thoughts, beam, seed]);
  const total = plan.steps.length; // step index runs 0..total
  const order = useMemo(() => outlineOrder(plan), [plan]);

  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const items = useRef(new Map<string, HTMLElement>());
  const { live, reduced } = useLive(root);
  // The clock runs whenever the card is on screen in a visible tab, reduced motion included (changes then apply in place).
  const inView = useInView(root);
  const tabVisible = usePageVisible();
  const onScreen = inView && tabVisible;
  const [width, setWidth] = useState(720);
  const wide = width >= 670;
  const [playing, setPlaying] = useState(false);
  const [stepping, setStepping] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [pos, setPos] = useState({ step: 0, reducedStart: false, jump: 0 });
  if (reduced && !pos.reducedStart) setPos((p) => ({ step: total, reducedStart: true, jump: p.jump + 1 }));
  const step = Math.min(pos.step, total);
  const elapsed = useRef(0);
  const [focusId, setFocusId] = useState("root");
  const [announce, setAnnounce] = useState("");
  const [seen, setSeen] = useState(false);
  const [autoStarted, setAutoStarted] = useState(false);

  // A new plan (beam width or data) starts over.
  const [planSeen, setPlanSeen] = useState(plan);
  if (planSeen !== plan) {
    setPlanSeen(plan);
    setPos((p) => ({ ...p, step: reduced ? total : 0, jump: p.jump + 1 }));
    setFocusId("root");
  }

  const fates = useMemo(() => fatesAt(plan, step), [plan, step]);
  const found = step >= total && plan.answer !== null;
  const status: "ready" | "searching" | "paused" | "found" = found ? "found" : playing ? "searching" : step === 0 ? "ready" : "paused";

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setWidth(Math.round(el.clientWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el || seen || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.intersectionRatio >= 0.4)) setSeen(true);
    }, { threshold: [0, 0.4] });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  // It waits for something to play: the thoughts can come after mount.
  if (seen && !autoStarted && total > 0) {
    setAutoStarted(true);
    // Only when the reader has not taken over yet (paused, stepped or restarted).
    if (autoPlay && !reduced && !userPaused && step === 0 && !playing) setPlaying(true);
  }

  const describeStep = (i: number): string => {
    const s = plan.steps[i - 1];
    if (!s) return "Ready.";
    const level = plan.levels[s.depth - 1] ?? [];
    if (s.kind === "propose") return `Depth ${s.depth}: ${level.length} thoughts proposed.`;
    if (s.kind === "score") return `Depth ${s.depth} scored. Best: ${plan.nodes.get(level.slice().sort((a, b) => plan.nodes.get(b)!.score - plan.nodes.get(a)!.score)[0]!)!.label}.`;
    if (s.kind === "prune") return `Depth ${s.depth}: kept ${plan.kept[s.depth - 1]!.map((id) => plan.nodes.get(id)!.label).join(", ")}.`;
    if (s.kind === "path") return "Drawing the best path.";
    const a = plan.answer ? plan.nodes.get(plan.answer)! : null;
    return a ? `Solved. Best path ends at ${a.label}, score ${a.score.toFixed(2)}.` : "";
  };

  const latest = useRef({ describeStep, onAnswer, plan, beam, step, total });
  useLayoutEffect(() => {
    latest.current = { describeStep, onAnswer, plan, beam, step, total };
  });

  const running = playing && onScreen && speed > 0 && total > 0;
  const durations = useMemo(() => Array.from({ length: total + 1 }, (_, i) => (i === 0 ? MS.start : MS[plan.steps[i - 1]!.kind])), [plan, total]);

  // The clock: one rAF loop while searching, on screen and in a visible tab. React renders once per step.
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let prev = performance.now();
    let si = latest.current.step;
    const tick = (now: number) => {
      const L = latest.current;
      const dt = Math.min(64, now - prev) * speed;
      prev = now;
      let e = elapsed.current + dt;
      let changed = false;
      let stop = false;
      // `durations[si]` is how long the search waits on step si before the next one lands.
      while (si < L.total && e >= durations[si]!) {
        e -= durations[si]!;
        si += 1;
        changed = true;
        if (stepping) {
          e = 0;
          stop = true;
          break;
        }
      }
      elapsed.current = e;
      if (changed) setPos((p) => ({ ...p, step: si }));
      if (si >= L.total) {
        setPlaying(false);
        setStepping(false);
        const p = L.plan;
        if (p.answer) {
          const a = p.nodes.get(p.answer)!;
          L.onAnswer?.({ answer: { id: a.id, label: a.label, text: a.text, score: a.score }, path: p.path.map((id) => ({ id, label: p.nodes.get(id)!.label, score: p.nodes.get(id)!.score })), beamWidth: L.beam });
        }
        setAnnounce(L.describeStep(si));
        return;
      }
      if (stop) {
        setPlaying(false);
        setStepping(false);
        setAnnounce(L.describeStep(si));
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, speed, durations, stepping, pos.jump]);

  useEffect(() => {
    if (!loop || !found || userPaused || !onScreen || reduced) return;
    const id = window.setTimeout(() => {
      elapsed.current = 0;
      setPos((p) => ({ ...p, step: 0, jump: p.jump + 1 }));
      setPlaying(true);
    }, 4000);
    return () => clearTimeout(id);
  }, [loop, found, userPaused, onScreen, reduced]);

  const restart = () => {
    if (step === 0 && !playing) return;
    elapsed.current = 0;
    setStepping(false);
    setPlaying(false);
    setPos((p) => ({ ...p, step: 0, jump: p.jump + 1 }));
    setAnnounce("Search reset.");
  };
  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      setUserPaused(true);
      setAnnounce(`Paused. ${describeStep(step)}`);
      return;
    }
    setUserPaused(false);
    setAnnounce("");
    if (found) {
      elapsed.current = 0;
      setPos((p) => ({ ...p, step: 0, jump: p.jump + 1 }));
    }
    setPlaying(true);
  };
  const doStep = () => {
    if (step >= total) return;
    setUserPaused(true);
    if (reduced) {
      setPos((p) => ({ ...p, step: p.step + 1, jump: p.jump + 1 }));
      setAnnounce(describeStep(step + 1));
      return;
    }
    setStepping(true);
    setPlaying(true);
  };
  const setBeam = (v: string) => {
    const n = Number(v);
    if (beamProp === undefined) setInnerBeam(n);
    onBeamWidthChange?.(n);
    elapsed.current = 0;
    setAnnounce(`Keeping ${n} ${n === 1 ? "path" : "paths"}. The search starts over.`);
    if (!reduced) setPlaying(true);
  };

  /* ── Layout ── */
  const visible = order.filter((id) => fates.get(id) !== "hidden");
  // The question column is a little narrower than the thought columns, which need room for a label and a score.
  const avail = width - 3 * COL_GAP;
  const qW = Math.round(avail * 0.19);
  const colW = wide ? (avail - qW) / 3 : width;
  const levelIds = plan.levels.map((ids) => ids);
  const maxRows = Math.max(2, ...levelIds.map((l) => l.length));
  const wideH = maxRows * ROW;
  const qH = 76;
  const narrowH = qH + 8 + order.length * LINE;
  const box = new Map<string, { x: number; y: number; w: number; h: number }>();
  if (wide) {
    box.set("root", { x: 0, y: wideH / 2 - qH / 2, w: qW, h: qH });
    levelIds.forEach((ids, d) => {
      const top = (wideH - ids.length * ROW) / 2;
      ids.forEach((id, i) => box.set(id, { x: qW + COL_GAP + d * (colW + COL_GAP), y: top + i * ROW + 2, w: colW, h: ROW - 6 }));
    });
  } else {
    box.set("root", { x: 0, y: 0, w: width, h: qH - 16 });
    let row = 0;
    order.forEach((id) => {
      const n = plan.nodes.get(id)!;
      const indent = n.depth * 14;
      // Hidden rows take no room yet: the lines below glide down when a thought appears.
      const shown = fates.get(id) !== "hidden";
      box.set(id, { x: indent, y: qH - 8 + row * LINE, w: width - indent, h: LINE - 6 });
      if (shown) row += 1;
    });
  }

  const edgeFor = (id: string) => {
    const n = plan.nodes.get(id)!;
    const a = box.get(n.parent ?? "root")!;
    const c = box.get(id)!;
    if (wide) {
      const x1 = a.x + a.w;
      const y1 = a.y + a.h / 2;
      const x2 = c.x;
      const y2 = c.y + c.h / 2;
      const mx = (x1 + x2) / 2;
      return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${mx.toFixed(1)} ${y1.toFixed(1)}, ${mx.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    }
    const x = a.x + 7;
    return `M ${x.toFixed(1)} ${(a.y + a.h).toFixed(1)} L ${x.toFixed(1)} ${(c.y + c.h / 2 - 6).toFixed(1)} Q ${x.toFixed(1)} ${(c.y + c.h / 2).toFixed(1)} ${(x + 6).toFixed(1)} ${(c.y + c.h / 2).toFixed(1)} L ${c.x.toFixed(1)} ${(c.y + c.h / 2).toFixed(1)}`;
  };

  /* ── Keyboard ── */
  const focusable = ["root", ...visible];
  // The roving stop falls back to the question when the focused thought is gone (restart, a new beam width).
  const activeId = focusable.includes(focusId) ? focusId : "root";
  const focusTo = (id: string | undefined) => {
    if (!id) return;
    setFocusId(id);
    items.current.get(id)?.focus();
  };
  const onTreeKey = (e: KeyboardEvent) => {
    const cur = activeId;
    const node = plan.nodes.get(cur);
    let next: string | undefined;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const dir = e.key === "ArrowDown" ? 1 : -1;
      if (wide && node) {
        const level = (plan.levels[node.depth - 1] ?? []).filter((id) => fates.get(id) !== "hidden");
        next = level[level.indexOf(cur) + dir];
      } else next = focusable[focusable.indexOf(cur) + dir];
    } else if (e.key === "ArrowRight") {
      const kids = (cur === "root" ? (plan.levels[0] ?? []) : (node?.children ?? [])).filter((id) => fates.get(id) !== "hidden");
      next = kids.find((id) => ["kept", "path", "answer"].includes(fates.get(id)!)) ?? kids[0];
    } else if (e.key === "ArrowLeft") next = node ? (node.parent ?? "root") : undefined;
    else if (e.key === "Home") next = "root";
    else if (e.key === "End") next = found ? plan.answer! : undefined;
    else return;
    e.preventDefault();
    focusTo(next);
  };

  // If the focused thought was removed while it had focus, the page got it: hand it to the question instead.
  const treeFocused = useRef(false);
  useEffect(() => {
    if (activeId !== focusId && treeFocused.current && (document.activeElement === document.body || document.activeElement === null)) items.current.get("root")?.focus();
  }, [activeId, focusId]);

  const pathEdges = found || plan.steps[step - 1]?.kind === "path";
  const qText = questionDetail ?? question;
  const keptAt = (d: number) => (step >= plan.steps.findIndex((s) => s.kind === "prune" && s.depth === d) + 1 && plan.steps.some((s) => s.kind === "prune" && s.depth === d) ? plan.kept[d - 1]!.length : null);

  const statusIcon = { ready: <CircleDot />, searching: <span className="size-1.5 rounded-full bg-current" />, paused: <Pause />, found: <CircleCheck className="text-emerald-700 dark:text-emerald-400" /> }[status];
  const statusLabel = { ready: "Ready", searching: "Searching", paused: "Paused", found: "Solved" }[status];

  const nodeEl = (id: string) => {
    const n = plan.nodes.get(id) as ThoughtNode;
    const fate = fates.get(id)!;
    if (fate === "hidden") return null;
    const b = box.get(id)!;
    const scored = fate !== "proposed";
    const onPath = fate === "path" || fate === "answer";
    const pathIndex = plan.path.indexOf(id);
    const level = plan.levels[n.depth - 1] ?? [];
    const bar = fate === "answer" ? "bg-emerald-600 dark:bg-emerald-400" : fate === "kept" || fate === "path" ? "bg-(--su-reasoning-tree-accent)" : fate === "pruned" ? "bg-[color-mix(in_oklab,var(--foreground)_18%,transparent)]" : "bg-[color-mix(in_oklab,var(--foreground)_38%,transparent)]";
    return (
      <Tooltip key={id} content={n.text} side={wide ? "bottom" : "top"} className="absolute block transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none" style={{ left: 0, top: 0, width: b.w, transform: `translate(${b.x}px, ${b.y}px)` }}>
        <span
          ref={(el) => {
            if (el) items.current.set(id, el);
            else items.current.delete(id);
          }}
          role="treeitem"
          aria-level={n.depth + 1}
          aria-setsize={level.length}
          aria-posinset={level.indexOf(id) + 1}
          aria-selected={activeId === id}
          aria-label={`${n.text.replace(/[.!?]+$/, "")}. ${scored ? `Score ${n.score.toFixed(2)}, ` : ""}${FATE_WORD[fate]}.`}
          tabIndex={activeId === id ? 0 : -1}
          onFocus={() => setFocusId(id)}
          data-fate={fate}
          className={cn(
            "flex w-full animate-[su-reasoning-tree-in_var(--su-dur)_var(--su-ease-out)_backwards] flex-col justify-center gap-1.5 rounded-[10px] bg-card px-3 outline-none transition-[box-shadow,color,background-color] duration-(--su-dur-slow) motion-reduce:animate-none",
            "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            onPath ? "shadow-[0_0_0_1.5px_var(--su-path)]" : fate === "pruned" ? "shadow-[0_0_0_1px_color-mix(in_oklab,var(--border)_70%,transparent)]" : "shadow-[0_0_0_1px_var(--border)]",
            fate === "pruned" ? "text-muted-foreground" : "text-foreground",
            fate === "answer" && "animate-[su-reasoning-tree-press_var(--su-dur-slow)_var(--su-ease-out)]",
          )}
          style={{ height: b.h, animationDelay: `${Math.max(0, level.indexOf(id)) * 20}ms`, "--su-path": fate === "answer" ? "var(--color-emerald-600)" : "var(--su-reasoning-tree-accent)", transitionDelay: onPath && found ? "0ms" : onPath ? `${pathIndex * 220}ms` : "0ms" } as CSSProperties}
        >
          <span className="flex min-w-0 items-center gap-2 text-[13px] leading-4">
            {fate === "answer" && <Check aria-hidden="true" className="size-3.5 flex-none text-emerald-700 dark:text-emerald-400" />}
            <span className="min-w-0 flex-1 truncate">{n.label}</span>
            <span aria-hidden="true" className={cn("inline-flex flex-none text-[12px] tabular-nums", fate === "pruned" ? "text-muted-foreground" : "text-muted-foreground")}>
              {scored ? <Odometer value={Math.round(n.score * 100)} format={(v) => (v / 100).toFixed(2)} ms={640} /> : "–"}
            </span>
          </span>
          <span aria-hidden="true" className="relative h-[3px] overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]">
            <span className={cn("absolute inset-0 origin-left rounded-full transition-[transform,background-color] duration-[640ms] ease-(--su-ease-out) motion-reduce:transition-none", bar)} style={{ transform: `scaleX(${scored ? n.score : 0})` }} />
          </span>
        </span>
      </Tooltip>
    );
  };

  const stageH = wide ? wideH : narrowH;

  return (
    <div
      ref={root}
      role="group"
      aria-label={`${model ? `${model.name} ` : ""}${title}`}
      data-su-ill="reasoning-tree"
      data-live={live}
      style={{ "--su-reasoning-tree-accent": "var(--chart-1)", ...style } as CSSProperties}
      className={cn("@container w-full max-w-[880px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      <style href="su-ill-gate" precedence="default">
        {MOTION_GATE}
      </style>
      <div className="p-4 @min-[480px]:p-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="flex min-w-0 items-center gap-2 text-[14px]">
            {model && (
              <>
                {model.mark && (
                  <span aria-hidden="true" className="flex [&_svg]:size-4">
                    {model.mark}
                  </span>
                )}
                <span className="truncate font-semibold">{model.name}</span>
              </>
            )}
            <span className={cn("truncate", model ? "text-muted-foreground" : "font-semibold")}>{title}</span>
          </h3>
          <span aria-hidden="true" className="flex flex-none items-center gap-1.5 text-[13px] text-muted-foreground [&_svg]:size-3.5">
            <span className={cn("flex size-3.5 items-center justify-center", status === "searching" && "animate-pulse text-(--su-reasoning-tree-accent) motion-reduce:animate-none")}>{statusIcon}</span>
            <SwapText value={status}>{statusLabel}</SwapText>
          </span>
        </div>

        {wide && (
          <div aria-hidden="true" className="mt-4 grid text-[12px] text-muted-foreground" style={{ columnGap: COL_GAP, gridTemplateColumns: `${qW}px repeat(3, minmax(0, 1fr))` }}>
            <span>Question</span>
            {[1, 2, 3].map((d) => {
              const kept = keptAt(d);
              return (
                <span key={d} className={cn(!plan.levels[d - 1] && "opacity-0")}>
                  Depth {d}
                  {kept !== null && <span className="text-foreground"> · {kept} kept</span>}
                </span>
              );
            })}
          </div>
        )}

        <div ref={stage} role="tree" aria-label="Thoughts" onKeyDown={onTreeKey} onFocus={() => (treeFocused.current = true)} onBlur={(e) => (treeFocused.current = e.currentTarget.contains(e.relatedTarget as Node | null))} className="relative mt-3" style={{ height: stageH }}>
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
            {visible.map((id) => {
              const fate = fates.get(id)!;
              const pruned = fate === "pruned";
              return (
                <path
                  key={`${id}-${wide ? "w" : "n"}`}
                  d={edgeFor(id)}
                  fill="none"
                  pathLength={1}
                  strokeDasharray="1"
                  strokeDashoffset={pruned ? 1 : 0}
                  strokeWidth={1.25}
                  className="animate-[su-reasoning-tree-draw_var(--su-dur-slow)_var(--su-ease-out)_backwards] transition-[stroke-dashoffset,stroke] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:animate-none motion-reduce:transition-none"
                  stroke={fate === "kept" || fate === "path" || fate === "answer" ? "color-mix(in oklab, var(--su-reasoning-tree-accent) 45%, var(--border))" : "color-mix(in oklab, var(--foreground) 22%, transparent)"}
                />
              );
            })}
            {pathEdges &&
              plan.path.map((id, i) => (
                <path
                  key={`path-${id}-${wide ? "w" : "n"}`}
                  d={edgeFor(id)}
                  fill="none"
                  pathLength={1}
                  strokeDasharray="1"
                  strokeWidth={2}
                  stroke="var(--su-reasoning-tree-accent)"
                  className="animate-[su-reasoning-tree-draw_260ms_linear_backwards] motion-reduce:animate-none"
                  style={{ animationDelay: `${i * 240}ms` }}
                />
              ))}
          </svg>

          <Tooltip content={qText} side={wide ? "bottom" : "top"} className="absolute block" style={{ left: 0, top: 0, width: box.get("root")!.w, transform: `translate(${box.get("root")!.x}px, ${box.get("root")!.y}px)` }}>
            <span
              ref={(el) => {
                if (el) items.current.set("root", el);
                else items.current.delete("root");
              }}
              role="treeitem"
              aria-level={1}
              aria-setsize={1}
              aria-posinset={1}
              aria-selected={activeId === "root"}
              aria-label={`Question: ${qText}`}
              tabIndex={activeId === "root" ? 0 : -1}
              onFocus={() => setFocusId("root")}
              className={cn("flex w-full items-center rounded-[12px] bg-muted px-3.5 text-[13.5px] leading-5 font-medium outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", found && "shadow-[0_0_0_1.5px_var(--su-reasoning-tree-accent)]")}
              style={{ height: box.get("root")!.h }}
            >
              <span className="line-clamp-3">{question}</span>
            </span>
          </Tooltip>

          {order.map(nodeEl)}
        </div>
      </div>

      {controls && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-border px-4 py-3 @min-[480px]:px-6">
          <div className="flex items-center gap-2">
            <Tooltip content={playing ? "Pause" : found ? "Search again" : "Play"}>
              <Button variant="secondary" size="sm" className="[&_svg]:size-3.5" aria-label={playing ? "Pause" : found ? "Search again" : "Play"} icon={playing ? <Pause /> : <Play />} onClick={togglePlay} disabled={total === 0} />
            </Tooltip>
            <Tooltip content="Next step">
              <Button variant="secondary" size="sm" className={ICON_BTN} aria-label="Next step" icon={<StepForward />} onClick={doStep} disabled={total === 0} aria-disabled={step >= total || undefined} />
            </Tooltip>
            <Tooltip content="Restart">
              <Button variant="secondary" size="sm" className={ICON_BTN} aria-label="Restart" icon={<RotateCcw />} onClick={restart} disabled={total === 0} aria-disabled={(step === 0 && !playing) || undefined} />
            </Tooltip>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-[12.5px] text-muted-foreground">Paths kept</span>
            <SegmentedControl aria-label="Paths kept" size="sm" value={String(beam)} onValueChange={setBeam} options={["1", "2", "3"].map((v) => ({ value: v, label: v }))} />
          </div>
        </div>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
