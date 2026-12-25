"use client";
/** @registry name="mixture-of-experts" type="ui" title="Mixture of Experts" description="A close-up of one sparse layer: for each word a gate rates every specialist, the word goes to the one or two best, their results combine at the output, and counters, a capacity limit, the active size and a balance bar show the cost of each choice." */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { Braces, Calendar, Hash, Link2, MapPin, Pause, Play, Quote, RotateCcw, TriangleAlert, UserRound, Zap } from "lucide-react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, SwapText } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { MOTION_GATE, useInView, useLive, usePageVisible } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { balanceOf, planRoutes, type MoeRoute, type MoeTokenInput } from "./mixture-of-experts-plan";

export type { MoeRoute, MoeTokenInput } from "./mixture-of-experts-plan";

export interface MoeExpert {
  /** One word; narrow cards show only the icon. */
  name: string;
  /** What this expert tends to take, shown when it is inspected. */
  handles?: string;
  /** 14px glyph, decorative. Falls back to the first letter. */
  icon?: ReactNode;
}

export interface MixtureOfExpertsProps {
  /** Words to route, leading spaces kept. Words without scores get made-up ones, always the same for the same text. */
  tokens?: MoeTokenInput[];
  /** The routed experts, 2 to 12. Left out beside your own scored tokens, they are numbered. */
  experts?: MoeExpert[];
  /** Experts per token, controlled. */
  topK?: 1 | 2;
  /** Experts per token when uncontrolled. Default 2. */
  defaultTopK?: 1 | 2;
  onTopKChange?: (topK: 1 | 2) => void;
  /** Billions, used by the header figure (shared + topK × perExpert). Left out beside your own data, the figure is not shown. */
  parameters?: { total: number; shared: number; perExpert: number };
  /** How many tokens each expert may take, relative to a perfectly even split; once full it skips further tokens. Infinity never drops. Default 1. */
  capacityFactor?: number;
  /** Pace multiplier; 0 holds still. Default 1. */
  speed?: number;
  paused?: boolean;
  defaultPaused?: boolean;
  onPausedChange?: (paused: boolean) => void;
  /** Start over after the summary. Never under reduced motion. Default true. */
  loop?: boolean;
  /** A token was sent to its experts. */
  onRoute?: (route: MoeRoute) => void;
  /** Accessible name of the card. */
  label?: string;
  className?: string;
  /** `--su-moe-first` / `--su-moe-second` here set the two winner colours. */
  style?: CSSProperties;
}

const SAMPLE_EXPERTS: MoeExpert[] = [
  { name: "Code", handles: "Identifiers, versions and build words", icon: <Braces /> },
  { name: "Math", handles: "Digits, decimals and quantities", icon: <Hash /> },
  { name: "Places", handles: "Cities, countries and directions", icon: <MapPin /> },
  { name: "People", handles: "Names, teams and roles", icon: <UserRound /> },
  { name: "Time", handles: "Clock times, dates and order words", icon: <Calendar /> },
  { name: "Actions", handles: "Verbs and what was done", icon: <Zap /> },
  { name: "Glue", handles: "Short function words that join a sentence", icon: <Link2 /> },
  { name: "Marks", handles: "Punctuation and separators", icon: <Quote /> },
];

const SAMPLE_TOKENS: MoeTokenInput[] = [
  { text: "Before", scores: [2, 3, 4, 2, 50, 6, 30, 3] },
  { text: " 22", scores: [3, 40, 1, 1, 48, 2, 2, 3] },
  { text: ":40", scores: [3, 18, 1, 1, 46, 2, 1, 28] },
  { text: ",", scores: [3, 2, 1, 1, 3, 2, 28, 60] },
  { text: " can", scores: [4, 2, 2, 4, 3, 30, 52, 3] },
  { text: " Jonas", scores: [2, 1, 12, 64, 3, 6, 10, 2] },
  { text: " move", scores: [14, 2, 6, 4, 5, 60, 7, 2] },
  { text: " the", scores: [5, 2, 3, 3, 3, 6, 58, 4] },
  { text: " v", scores: [55, 20, 1, 2, 3, 4, 6, 9] },
  { text: "2", scores: [30, 50, 1, 1, 6, 2, 3, 7] },
  { text: " release", scores: [50, 3, 2, 4, 6, 28, 5, 2] },
  { text: " to", scores: [3, 2, 20, 3, 6, 8, 55, 3] },
  { text: " Oslo", scores: [2, 2, 66, 16, 4, 3, 3, 4] },
  { text: "?", scores: [3, 2, 1, 1, 2, 3, 26, 62] },
];

const SAMPLE_PARAMETERS = { total: 480, shared: 6, perExpert: 14 };

/* Phases of one token, in ms at speed 1. Reduced motion lands each token in place on a slower cadence. */
const PHASES = ["in", "toRouter", "score", "toExperts", "light", "merge", "hold"] as const;
type Phase = (typeof PHASES)[number];
const DUR = [240, 340, 420, 440, 240, 440, 340];
const DUR_REDUCED = [0, 0, 0, 0, 0, 0, 1600];
const SUMMARY_MS = 2800;
const at = (phase: Phase) => PHASES.indexOf(phase);

interface Pt {
  x: number;
  y: number;
}
interface Geo {
  input: Pt;
  routerIn: Pt;
  bars: Pt[];
  tilesIn: Pt[];
  tilesOut: Pt[];
  merge: Pt;
  out: Pt;
}

const f = (n: number) => n.toFixed(1);
const show = (text: string) => (text.trim() === "" ? "␣" : text.trim());
const quoted = (text: string) => `“${show(text)}”`;

export function MixtureOfExperts(props: MixtureOfExpertsProps) {
  // The sample sentence plays when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { tokens: SAMPLE_TOKENS, experts: SAMPLE_EXPERTS, parameters: SAMPLE_PARAMETERS });
  return <MixtureOfExpertsView key={data === props ? "data" : "sample"} data={data} />;
}

function MixtureOfExpertsView({ data }: { data: MixtureOfExpertsProps }) {
  const {
    tokens: words = NONE,
    experts: named,
    topK,
    defaultTopK = 2,
    onTopKChange,
    parameters,
    capacityFactor = 1,
    speed = 1,
    paused: pausedProp,
    defaultPaused = false,
    onPausedChange,
    loop = true,
    onRoute,
    label = "Mixture of experts routing",
    className,
    style,
  } = data;
  // Without experts, one for each score a word has, by number.
  const experts = useMemo(
    () => named ?? Array.from({ length: Math.max(0, ...words.map((w) => w.scores?.length ?? 0)) }, (_, e): MoeExpert => ({ name: `Expert ${e + 1}`, icon: <span className="text-[11px] font-semibold">{e + 1}</span> })),
    [named, words],
  );
  const E = experts.length;
  // No experts, nothing to route to.
  const tokens = E ? words : NONE;
  const T = tokens.length;
  const [innerK, setInnerK] = useState<1 | 2>(defaultTopK);
  const k = topK ?? innerK;
  const plan = useMemo(() => planRoutes(tokens, E, k, capacityFactor), [tokens, E, k, capacityFactor]);

  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const inputEl = useRef<HTMLSpanElement>(null);
  const routerEl = useRef<HTMLDivElement>(null);
  const barEls = useRef<(HTMLSpanElement | null)[]>([]);
  const tileEls = useRef<(HTMLButtonElement | null)[]>([]);
  const mergeEl = useRef<HTMLSpanElement>(null);
  const outEl = useRef<HTMLSpanElement>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const dots = useRef<(SVGGElement | null)[]>([]);
  const tokenBtns = useRef<(HTMLButtonElement | null)[]>([]);

  const { live, reduced } = useLive(root);
  // The clock runs whenever the card is on screen in a visible tab, reduced motion included (changes then apply in place).
  const inView = useInView(root);
  const tabVisible = usePageVisible();
  const onScreen = inView && tabVisible;
  const [innerPaused, setInnerPaused] = useState(defaultPaused);
  const paused = pausedProp ?? innerPaused;
  // Position: token index and phase. i === T is the summary.
  const [pos, setPos] = useState({ i: 0, p: 0, reducedStart: false, jump: 0 });
  if (reduced && !pos.reducedStart) setPos((q) => ({ i: T, p: 0, reducedStart: true, jump: q.jump + 1 }));
  const i = Math.min(pos.i, T);
  const ended = i >= T;
  const elapsed = useRef(0);
  const [finished, setFinished] = useState(false); // the summary has run its course (no loop)
  const [looking, setInspect] = useState<{ kind: "token" | "expert"; index: number; pinned: boolean } | null>(null);
  // What it points at can go when the tokens or experts change.
  const inspect = looking && looking.index < (looking.kind === "token" ? T : E) ? looking : null;
  const [tokenFocus, setTokenFocus] = useState(0);
  const [tileFocus, setTileFocus] = useState(0);
  const [announce, setAnnounce] = useState("");
  const [width, setWidth] = useState(560);
  const [geo, setGeo] = useState<Geo | null>(null);
  const wide = width >= 600;

  // A new plan (top k, data) starts over from the first token.
  const [planSeen, setPlanSeen] = useState(plan);
  if (planSeen !== plan) {
    setPlanSeen(plan);
    setPos((q) => ({ ...q, i: reduced ? T : 0, p: 0, jump: q.jump + 1 }));
    setFinished(false);
  }

  const setPaused = (v: boolean) => {
    if (pausedProp === undefined) setInnerPaused(v);
    onPausedChange?.(v);
  };

  const inspecting = inspect !== null;
  // Roving stops stay inside the lists when tokens or experts shrink.
  const tokenStop = Math.min(tokenFocus, Math.max(0, T - 1));
  const tileStop = Math.min(tileFocus, Math.max(0, E - 1));
  const durs = reduced ? DUR_REDUCED : DUR;
  const running = onScreen && !paused && !inspecting && speed > 0 && !finished && T > 0;

  // Measure the stage width (layout switch) and the anchors the connectors join.
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      const box = el.getBoundingClientRect();
      const rel = (r: DOMRect, x: number, y: number): Pt => ({ x: r.left - box.left + r.width * x, y: r.top - box.top + r.height * y });
      setWidth(Math.round(box.width));
      const inR = inputEl.current?.getBoundingClientRect();
      const rtR = routerEl.current?.getBoundingClientRect();
      const mR = mergeEl.current?.getBoundingClientRect();
      const oR = outEl.current?.getBoundingClientRect();
      if (!inR || !rtR || !mR || !oR) return;
      const horizontal = box.width >= 600;
      setGeo({
        input: horizontal ? rel(inR, 1, 0.5) : rel(inR, 0.5, 1),
        routerIn: horizontal ? rel(rtR, 0, 0.5) : rel(rtR, 0.5, 0),
        bars: experts.map((_, e) => {
          const r = barEls.current[e]?.getBoundingClientRect();
          return r ? (horizontal ? { x: rtR.right - box.left, y: r.top - box.top + r.height / 2 } : { x: r.left - box.left + r.width / 2, y: rtR.bottom - box.top }) : { x: 0, y: 0 };
        }),
        tilesIn: experts.map((_, e) => {
          const r = tileEls.current[e]?.getBoundingClientRect();
          return r ? (horizontal ? rel(r, 0, 0.5) : rel(r, 0.5, 0)) : { x: 0, y: 0 };
        }),
        tilesOut: experts.map((_, e) => {
          const r = tileEls.current[e]?.getBoundingClientRect();
          return r ? (horizontal ? rel(r, 1, 0.5) : rel(r, 0.5, 1)) : { x: 0, y: 0 };
        }),
        merge: rel(mR, 0.5, 0.5),
        out: horizontal ? rel(oR, 0, 0.5) : rel(oR, 0.5, 0),
      });
    };
    measure();
    // Positions can move without the stage resizing (web fonts, a sibling's wrap): measure again once they settle.
    const raf = requestAnimationFrame(measure);
    let alive = true;
    document.fonts?.ready.then(() => alive && measure());
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const t of [inputEl.current, routerEl.current, outEl.current]) if (t) ro.observe(t);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [experts, wide]);

  // Connector paths: 0 input → router, 1..E router bar → tile, E+1..2E tile → merge → output.
  const d = useMemo(() => {
    // Measured for another number of experts: drawn once the new tiles are measured.
    if (!geo || geo.bars.length !== E) return [] as string[];
    const out: string[] = [`M ${f(geo.input.x)} ${f(geo.input.y)} L ${f(geo.routerIn.x)} ${f(geo.routerIn.y)}`];
    for (let e = 0; e < E; e++) out.push(`M ${f(geo.bars[e]!.x)} ${f(geo.bars[e]!.y)} L ${f(geo.tilesIn[e]!.x)} ${f(geo.tilesIn[e]!.y)}`);
    for (let e = 0; e < E; e++) {
      const a = geo.tilesOut[e]!;
      const m = geo.merge;
      const c = wide ? `C ${f(a.x + (m.x - a.x) * 0.6)} ${f(a.y)}, ${f(m.x - (m.x - a.x) * 0.1)} ${f(m.y)}, ${f(m.x)} ${f(m.y)}` : `C ${f(a.x)} ${f(a.y + (m.y - a.y) * 0.6)}, ${f(m.x)} ${f(m.y - (m.y - a.y) * 0.1)}, ${f(m.x)} ${f(m.y)}`;
      out.push(`M ${f(a.x)} ${f(a.y)} ${c} L ${f(geo.out.x)} ${f(geo.out.y)}`);
    }
    return out;
  }, [geo, E, wide]);

  // The view: the inspected token, or the token the clock is on.
  const viewI = inspect?.kind === "token" ? inspect.index : Math.min(i, T - 1);
  const viewP = inspect?.kind === "token" || ended ? at("hold") : pos.p;
  const route = plan.routes[viewI];
  const loadsNow = ended ? plan.loads : pos.p >= at("light") ? (plan.routes[i]?.loads ?? plan.loads) : i > 0 ? plan.routes[i - 1]!.loads : new Array<number>(E).fill(0);
  const routed = ended ? T : pos.p >= at("light") ? i + 1 : i;
  const balance = balanceOf(loadsNow);
  const active = parameters && parameters.shared + k * parameters.perExpert;

  const placeDots = (pi: number, progress: number) => {
    // Dots: 0 the input packet, 1-2 packets to the chosen experts, 3-4 packets from them to the output.
    const r = plan.routes[Math.min(pos.i, T - 1)];
    const phase = PHASES[pi];
    const p = Math.min(1, progress);
    const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const put = (slot: number, path: SVGPathElement | null | undefined, t: number, on: boolean) => {
      const g = dots.current[slot];
      if (!g) return;
      if (!on || !path || reduced) {
        g.style.opacity = "0";
        return;
      }
      const len = path.getTotalLength();
      const q = path.getPointAtLength(len * t);
      const q2 = path.getPointAtLength(Math.max(0, len * t - 10));
      g.style.opacity = "1";
      g.setAttribute("transform", `translate(${f(q.x)} ${f(q.y)})`);
      g.children[0]?.setAttribute("x2", f(q2.x - q.x));
      g.children[0]?.setAttribute("y2", f(q2.y - q.y));
    };
    put(0, paths.current[0], ease, phase === "toRouter" && !inspecting && pos.i < T);
    for (let s = 0; s < 2; s++) {
      const ex = r?.experts[s];
      const kept = ex !== undefined && !r!.dropped.includes(ex);
      put(1 + s, ex === undefined ? null : paths.current[1 + ex], ease, phase === "toExperts" && ex !== undefined && !inspecting && pos.i < T);
      put(3 + s, ex === undefined ? null : paths.current[1 + E + ex], ease, phase === "merge" && kept && !inspecting && pos.i < T);
    }
  };

  // The latest render's helpers for the clock, so a phase change never restarts it.
  const latest = useRef({ placeDots, onRoute, plan, durs, loop, reduced, i: pos.i, p: pos.p });
  useLayoutEffect(() => {
    latest.current = { placeDots, onRoute, plan, durs, loop, reduced, i: pos.i, p: pos.p };
  });
  useLayoutEffect(() => placeDots(pos.p, durs[pos.p] ? elapsed.current / durs[pos.p]! : 1));

  // The clock: one rAF loop while running. React renders once per phase.
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let prev = performance.now();
    let ci = latest.current.i;
    let cp = latest.current.p;
    const tick = (now: number) => {
      const L = latest.current;
      const dt = Math.min(64, now - prev) * speed;
      prev = now;
      let e = elapsed.current + dt;
      let changed = false;
      for (;;) {
        const dur = ci >= T ? SUMMARY_MS : L.durs[cp]!;
        if (e < dur) break;
        e -= dur;
        changed = true;
        if (ci >= T) {
          if (L.loop && !L.reduced) {
            ci = 0;
            cp = 0;
            continue;
          }
          e = 0;
          setFinished(true);
          break;
        }
        cp += 1;
        if (cp >= PHASES.length) {
          cp = 0;
          ci += 1;
        }
        if (ci < T && cp === at("toExperts")) L.onRoute?.(L.plan.routes[ci]!);
      }
      elapsed.current = e;
      if (changed) setPos((p) => ({ ...p, i: ci, p: cp }));
      const dur = ci >= T ? SUMMARY_MS : L.durs[cp]!;
      L.placeDots(cp, dur ? e / dur : 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, speed, T, plan, pos.jump]);

  const say = (text: string) => setAnnounce(text);
  const describeRoute = (r: MoeRoute) => {
    const kept = r.experts.filter((e) => !r.dropped.includes(e));
    const parts = kept.map((e) => `${experts[e]!.name} ${Math.round(r.weights[r.experts.indexOf(e)]! * 100)}%`);
    const skipped = r.dropped.map((e) => `${experts[e]!.name} was full and skipped it`);
    return `${quoted(r.token)}: ${parts.length ? parts.join(", ") : "every choice was full, so it passes through unchanged"}${skipped.length ? `; ${skipped.join("; ")}` : ""}`;
  };

  const togglePlay = () => {
    if (finished || (ended && reduced && !inspecting)) {
      elapsed.current = 0;
      setFinished(false);
      setPos((q) => ({ ...q, i: 0, p: 0, jump: q.jump + 1 }));
      setPaused(false);
      say("Replaying from the first token.");
      return;
    }
    setPaused(!paused);
    say(paused ? "Routing resumed." : "Routing paused.");
  };

  const changeK = (v: string) => {
    const next = (v === "1" ? 1 : 2) as 1 | 2;
    if (topK === undefined) setInnerK(next);
    onTopKChange?.(next);
    setInspect(null);
    elapsed.current = 0;
    say(`Top ${next}${parameters ? `: ${parameters.shared + next * parameters.perExpert}B of ${parameters.total}B parameters active per token` : ""}. Starting over.`);
  };

  const pin = (kind: "token" | "expert", index: number) => {
    const same = inspect?.kind === kind && inspect.index === index && inspect.pinned;
    setInspect(same ? null : { kind, index, pinned: true });
    if (same) say("Unpinned. Routing resumes.");
    else say(kind === "token" ? `Pinned ${describeRoute(plan.routes[index]!)}.` : `Pinned ${experts[index]!.name}.`);
  };
  const hover = (kind: "token" | "expert", index: number | null) => {
    setInspect((cur) => (cur?.pinned ? cur : index === null ? null : { kind, index, pinned: false }));
  };
  const roving = (e: KeyboardEvent, n: number, cur: number, set: (v: number) => void, refs: (HTMLButtonElement | null)[], kind: "token" | "expert") => {
    let next = cur;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = Math.min(n - 1, cur + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = Math.max(0, cur - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    else if (e.key === "Escape") {
      if (inspect) {
        e.preventDefault();
        setInspect(null);
        say("Unpinned. Routing resumes.");
      }
      return;
    } else return;
    e.preventDefault();
    set(next);
    refs[next]?.focus();
    setInspect((c) => (c?.pinned ? c : { kind, index: next, pinned: false }));
  };

  const expertView = inspect?.kind === "expert" ? inspect.index : null;
  const choiceOf = (e: number) => (route && viewP >= at("light") ? route.experts.indexOf(e) : -1);
  const tokensTaken = (e: number) => plan.routes.slice(0, routed).filter((r) => r.experts.includes(e) && !r.dropped.includes(e));
  const full = (e: number) => loadsNow[e]! >= plan.capacity;
  const icon = (e: number) => experts[e]!.icon ?? <span className="text-[11px] font-semibold">{experts[e]!.name.slice(0, 1)}</span>;
  const tone = (s: number) => (s === 0 ? "var(--su-moe-first)" : "var(--su-moe-second)");

  const playLabel = finished || (ended && reduced) ? "Replay" : paused ? "Play" : "Pause";
  const header = (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3">
      <SegmentedControl className="col-start-1 row-start-1 justify-self-start" aria-label="Experts per token" size="sm" value={String(k)} onValueChange={changeK} options={[{ value: "1", label: "1 expert" }, { value: "2", label: "2 experts" }]} />
      {parameters && active !== undefined && <span className="col-span-full col-start-1 row-start-2 flex items-baseline gap-1.5 text-[13px] text-muted-foreground @min-[520px]:col-span-1 @min-[520px]:col-start-2 @min-[520px]:row-start-1">
        Per token
        <span aria-hidden="true" className="inline-flex font-semibold text-foreground">
          <Odometer value={active} />B
        </span>
        <span aria-hidden="true">of {parameters.total}B weights</span>
        <span className="sr-only">
          {active}B of {parameters.total}B parameters active per token
        </span>
      </span>}
      <Tooltip content={playLabel} className="col-start-3 row-start-1">
        <Button variant="secondary" size="sm" className="[&_svg]:size-3.5" aria-label={playLabel} icon={finished || (ended && reduced) ? <RotateCcw /> : paused ? <Play /> : <Pause />} onClick={togglePlay} disabled={T === 0} />
      </Tooltip>
    </div>
  );

  const tokenChip = (r: MoeRoute | undefined, on: boolean, ref?: Ref<HTMLSpanElement>, dotsOn = false) => (
    <span ref={ref} className={cn("relative inline-flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-[9px] bg-card px-2.5 text-[13.5px] font-medium shadow-[0_0_0_1px_var(--border)] transition-colors duration-(--su-dur)", !on && "font-normal text-muted-foreground")}>
      {dotsOn && on && r && (
        <span aria-hidden="true" className="flex -space-x-0.5">
          {r.experts
            .filter((e) => !r.dropped.includes(e))
            .map((e) => (
              <span key={e} className="size-2 rounded-full ring-2 ring-card" style={{ background: tone(r.experts.indexOf(e)) }} />
            ))}
        </span>
      )}
      <span className="max-w-24 truncate">{r ? show(r.token) : "\u00a0"}</span>
    </span>
  );

  const inputOn = viewP >= at("in");
  const barsOn = viewP >= at("score");

  const routerBars = experts.map((ex, e) => {
    const s = route?.scores[e] ?? 0;
    const c = route && barsOn ? route.experts.indexOf(e) : -1;
    const pct = Math.round(s * 100);
    return (
      <span key={e} ref={(el) => void (barEls.current[e] = el)} className={cn("flex min-w-0 items-center", wide ? "h-9 gap-2" : "flex-col gap-1.5")}>
        <span className={cn("tabular-nums transition-colors duration-(--su-dur)", wide ? "order-2 w-9 flex-none text-right text-[12px]" : "text-[11px]", c >= 0 ? "font-semibold text-foreground" : "text-muted-foreground")}>{barsOn ? `${pct}%` : "–"}</span>
        <span className={cn("relative overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_9%,transparent)]", wide ? "h-1.5 min-w-0 flex-1" : "h-14 w-1.5")}>
          <span
            className={cn("absolute rounded-full transition-[transform,background-color] duration-[420ms] ease-(--su-ease-out) motion-reduce:transition-none", wide ? "inset-y-0 left-0 w-full origin-left" : "inset-x-0 bottom-0 h-full origin-bottom")}
            style={{ transform: wide ? `scaleX(${barsOn ? Math.max(0.02, s) : 0})` : `scaleY(${barsOn ? Math.max(0.03, s) : 0})`, background: c >= 0 ? tone(c) : "color-mix(in oklab, var(--foreground) 35%, transparent)" }}
          />
        </span>
      </span>
    );
  });

  const tiles = experts.map((ex, e) => {
    const c = choiceOf(e);
    const dropped = Boolean(route && viewP >= at("light") && route.dropped.includes(e));
    const lit = c >= 0 && !dropped;
    const isFull = full(e);
    const name = `${ex.name}, ${loadsNow[e]} ${loadsNow[e] === 1 ? "token" : "tokens"}${isFull ? ", at capacity" : ""}${dropped ? `, full, skipped ${quoted(route!.token)}` : lit ? `, ${c === 0 ? "first" : "second"} choice for ${quoted(route!.token)}` : ""}`;
    return (
      <button
        key={e}
        ref={(el) => void (tileEls.current[e] = el)}
        type="button"
        tabIndex={e === tileStop ? 0 : -1}
        aria-label={name}
        aria-pressed={inspect?.kind === "expert" && inspect.index === e && inspect.pinned}
        onPointerEnter={() => hover("expert", e)}
        onPointerLeave={() => hover("expert", null)}
        onFocus={() => {
          setTileFocus(e);
          setInspect((cur) => (cur?.pinned ? cur : { kind: "expert", index: e, pinned: false }));
        }}
        onBlur={() => hover("expert", null)}
        onClick={() => pin("expert", e)}
        onKeyDown={(ev) => roving(ev, E, tileStop, setTileFocus, tileEls.current, "expert")}
        data-lit={lit || undefined}
        data-view={expertView === e || undefined}
        className={cn(
          "relative flex min-w-0 cursor-pointer items-center rounded-[9px] bg-card text-muted-foreground shadow-[0_0_0_1px_var(--border)] transition-[box-shadow,color,background-color] duration-(--su-dur) data-lit:text-foreground data-view:bg-muted",
          wide ? "h-9 gap-2 px-2.5 text-left" : "h-12 flex-col justify-center gap-0.5 px-0.5",
          dropped && "shadow-none outline-1 outline-offset-[-1px] outline-amber-600 outline-dashed dark:outline-amber-400",
          focusRing,
        )}
        style={lit ? { boxShadow: `0 0 0 1.5px ${tone(c)}`, background: `color-mix(in oklab, ${tone(c)} 9%, var(--card))` } : undefined}
      >
        <span aria-hidden="true" className={cn("flex size-4 flex-none items-center justify-center [&_svg]:size-3.5", lit && "text-foreground")} style={lit ? { color: tone(c) } : undefined}>
          {dropped ? <TriangleAlert className="text-amber-700 dark:text-amber-400" /> : icon(e)}
        </span>
        {wide && <span className="min-w-0 flex-1 truncate text-[13px]">{ex.name}</span>}
        <span aria-hidden="true" className={cn("inline-flex text-[12px] tabular-nums", isFull && "font-semibold text-amber-700 dark:text-amber-400")}>
          <Odometer value={loadsNow[e]!} />
        </span>
      </button>
    );
  });

  const lines = d.map((path, n) => {
    const e = n >= 1 && n <= E ? n - 1 : n > E ? n - 1 - E : -1;
    const c = e >= 0 && route && viewP >= at(n <= E ? "toExperts" : "merge") ? route.experts.indexOf(e) : -1;
    const keptLine = c >= 0 && !(n > E && route!.dropped.includes(e));
    return (
      <path
        key={n}
        ref={(el) => void (paths.current[n] = el)}
        d={path}
        fill="none"
        strokeWidth={keptLine ? 1.5 : 1}
        className="transition-[stroke] duration-(--su-dur)"
        stroke={keptLine ? tone(c) : "color-mix(in oklab, var(--foreground) 14%, transparent)"}
      />
    );
  });

  const readout = (() => {
    if (expertView !== null) {
      const ex = experts[expertView]!;
      const taken = tokensTaken(expertView).map((r) => quoted(r.token));
      return (
        <>
          <p className="flex min-w-0 items-center gap-2 text-[13px] font-medium">
            <span aria-hidden="true" className="flex size-4 items-center justify-center [&_svg]:size-3.5">
              {icon(expertView)}
            </span>
            {ex.name}
            <span className="font-normal text-muted-foreground">
              {loadsNow[expertView]} of {Number.isFinite(plan.capacity) ? plan.capacity : "∞"} slots
            </span>
          </p>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {ex.handles ? `${ex.handles}. ` : ""}
            {taken.length ? `Took ${taken.join(", ")}.` : "Has not taken a token yet."}
          </p>
        </>
      );
    }
    if (!route || viewP < at("light")) {
      return <p className="text-[13px] text-muted-foreground">{!route ? (words.length ? "No experts to route to." : "No tokens to route.") : ended ? "" : `Scoring ${quoted(route.token)} against ${E} experts…`}</p>;
    }
    const kept = route.experts.filter((e) => !route.dropped.includes(e));
    return (
      <>
        <p className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
          <span className="hidden min-w-0 items-center gap-2 @min-[420px]:flex">
            {tokenChip(route, true)}
            <span aria-hidden="true" className="text-muted-foreground">→</span>
          </span>
          {route.experts.map((e, s) => (
            <span key={e} className={cn("flex items-center gap-1.5", route.dropped.includes(e) && "text-muted-foreground line-through")}>
              <span aria-hidden="true" className="size-2 rounded-full" style={{ background: tone(s) }} />
              {experts[e]!.name}
              <span className="text-muted-foreground tabular-nums">{route.dropped.includes(e) ? "full" : `${Math.round(route.weights[s]! * 100)}%`}</span>
            </span>
          ))}
        </p>
        <p className="mt-1 text-[13px] text-muted-foreground">
          <SwapText value={`${viewI}-${k}`}>
            {kept.length === 0
              ? `Every chosen expert is full, so ${quoted(route.token)} passes through unchanged.`
              : route.dropped.length
                ? `${experts[route.dropped[0]!]!.name} is at capacity, so only ${experts[kept[0]!]!.name} processes ${quoted(route.token)}.`
                : kept.length === 1
                  ? `Only ${experts[kept[0]!]!.name} handles ${quoted(route.token)}.`
                  : `${quoted(route.token)} goes to ${experts[kept[0]!]!.name} (${Math.round(route.weights[0]! * 100)}%) and ${experts[kept[1]!]!.name} (${Math.round(route.weights[1]! * 100)}%), mixed by those weights.`}
          </SwapText>
        </p>
      </>
    );
  })();

  const cols = { gridTemplateColumns: `repeat(${E}, minmax(0, 1fr))` };

  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      data-su-ill="mixture-of-experts"
      data-live={live}
      style={{ "--su-moe-first": "var(--chart-1)", "--su-moe-second": "var(--color-sky-500)", ...style } as CSSProperties}
      className={cn("@container w-full max-w-[720px] rounded-[14px] bg-card p-4 text-card-foreground shadow-[0_0_0_1px_var(--border)] @min-[480px]:p-6", className)}
    >
      <MotionStyle />
      <style href="su-ill-gate" precedence="default">
        {MOTION_GATE}
      </style>
      {header}

      {E > 0 && <div ref={stage} className={cn("relative mt-5", wide ? "grid grid-cols-[96px_minmax(0,1fr)_minmax(0,1.15fr)_28px_96px] items-center gap-x-5" : "flex flex-col")}>
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
          {lines}
          {[0, 1, 2, 3, 4].map((s) => (
            <g key={s} ref={(el) => void (dots.current[s] = el)} style={{ opacity: 0 }}>
              <line x1={0} y1={0} x2={0} y2={0} strokeWidth={4} strokeLinecap="round" strokeOpacity={0.35} stroke={s === 0 ? "var(--foreground)" : tone(s === 1 || s === 3 ? 0 : 1)} />
              <circle r={3.5} fill={s === 0 ? "var(--foreground)" : tone(s === 1 || s === 3 ? 0 : 1)} />
            </g>
          ))}
        </svg>

        {/* Input */}
        <div className={cn("relative flex items-center", wide ? "flex-col gap-1.5" : "justify-center pb-4")}>
          <span className={cn("text-[12px] text-muted-foreground", !wide && "absolute left-0")}>Input</span>
          <span key={`in-${viewI}-${inspect ? "i" : ""}`} className={cn(!reduced && !inspecting && "animate-[su-moe-in_var(--su-dur)_var(--su-ease-out)_backwards]")}>
            {tokenChip(route, inputOn, inputEl)}
          </span>
        </div>

        {/* Router */}
        <div ref={routerEl} className={cn("relative rounded-[12px] bg-[color-mix(in_oklab,var(--foreground)_3%,var(--card))] shadow-[0_0_0_1px_var(--border)]", wide ? "flex flex-col gap-1.5 px-3 py-2" : "grid gap-1 px-1 pt-2 pb-2.5")} style={wide ? undefined : cols}>
          {routerBars}
        </div>

        {/* Experts */}
        <div role="group" aria-label="Experts" className={cn(wide ? "flex flex-col gap-1.5 py-2" : "mt-4 grid gap-1")} style={wide ? undefined : cols}>
          {tiles}
        </div>

        {/* Merge point and output */}
        <span ref={mergeEl} aria-hidden="true" className={cn("relative z-10 mx-auto size-2 rounded-full bg-card ring-1 ring-[color-mix(in_oklab,var(--foreground)_30%,transparent)]", wide ? "" : "mt-6")} />
        <div className={cn("relative flex items-center", wide ? "flex-col gap-1.5" : "justify-center pt-3")}>
          <span className={cn("text-[12px] text-muted-foreground", !wide && "absolute left-0")}>Output</span>
          {tokenChip(route, viewP >= at("hold"), outEl, true)}
        </div>
      </div>}

      {/* Sequence */}
      <div className="mt-5 border-t border-border pt-4">
        <div role="group" aria-label="Tokens" className="flex flex-wrap gap-1">
          {plan.routes.map((r, n) => {
            const current = n === viewI && !ended;
            const done = n < routed;
            return (
              <button
                key={n}
                ref={(el) => void (tokenBtns.current[n] = el)}
                type="button"
                tabIndex={n === tokenStop ? 0 : -1}
                aria-label={describeRoute(r)}
                aria-pressed={inspect?.kind === "token" && inspect.index === n && inspect.pinned}
                onPointerEnter={() => hover("token", n)}
                onPointerLeave={() => hover("token", null)}
                onFocus={() => {
                  setTokenFocus(n);
                  setInspect((cur) => (cur?.pinned ? cur : { kind: "token", index: n, pinned: false }));
                }}
                onBlur={() => hover("token", null)}
                onClick={() => pin("token", n)}
                onKeyDown={(ev) => roving(ev, T, tokenStop, setTokenFocus, tokenBtns.current, "token")}
                className={cn(
                  "relative h-7 min-w-7 cursor-pointer rounded-[7px] px-2 text-[13px] whitespace-pre transition-[background-color,color,box-shadow] duration-(--su-dur)",
                  done ? "bg-muted text-foreground" : "text-muted-foreground",
                  current && "shadow-[0_0_0_1px_color-mix(in_oklab,var(--foreground)_45%,transparent)]",
                  inspect?.kind === "token" && inspect.index === n && "bg-[color-mix(in_oklab,var(--su-moe-first)_14%,var(--card))] text-foreground",
                  focusRing,
                )}
              >
                {show(r.token)}
              </button>
            );
          })}
        </div>

        <div className="mt-4 min-h-[58px]">
          {readout}
        </div>
      </div>

      {/* Load evenness */}
      {E > 0 && <div className="mt-4">
        <div className="flex items-baseline justify-between gap-2 text-[13px]">
          <span className="text-muted-foreground">Load evenness</span>
          <span className="font-semibold tabular-nums">
            <span aria-hidden="true" className="inline-flex">
              <Odometer value={Math.round(balance * 100)} />%
            </span>
            <span className="sr-only">
              Load evenness {Math.round(balance * 100)} percent, capacity {Number.isFinite(plan.capacity) ? `${plan.capacity} tokens per expert` : "unlimited"}
            </span>
          </span>
        </div>
        <div aria-hidden="true" className="mt-2 flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_7%,transparent)]">
          {loadsNow.map((l, e) => (
            <span key={e} className={cn("h-full transition-[flex-grow] duration-(--su-dur-slow) ease-(--su-ease-out)", l >= plan.capacity ? "bg-amber-600 dark:bg-amber-400" : "bg-[color-mix(in_oklab,var(--foreground)_32%,transparent)]")} style={{ flexGrow: l, flexBasis: 0 }} />
          ))}
        </div>
      </div>}

      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
