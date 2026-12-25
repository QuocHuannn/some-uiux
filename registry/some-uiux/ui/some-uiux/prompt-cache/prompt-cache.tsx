"use client";
/** @registry name="prompt-cache" type="ui" title="Prompt Cache" description="A worked example of prompt caching: calls that start with the same blocks store them once, later calls read them back and only their own question is processed, an edit cuts the match short, a timer ring drains until the store expires, and running totals show the money and time saved." */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Pause, PenLine, Play, RotateCcw, ScissorsIcon, Send, Zap } from "lucide-react";
import { cn, NONE, orSample } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, SPRING, SwapText, stepSpring } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { MOTION_GATE, useInView, useLive, usePageVisible } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { cacheSummary, defaultFirstToken, planCache, requestTimes, type FirstTokenModel, type PromptCacheKind, type PromptCacheRequest, type PromptCacheResult, type PromptCacheSegment } from "./prompt-cache-plan";

export { defaultFirstToken } from "./prompt-cache-plan";
export type { FirstTokenModel, PromptCacheKind, PromptCacheRequest, PromptCacheResult, PromptCacheSegment } from "./prompt-cache-plan";

export interface PromptCacheModel {
  name: string;
  mark?: ReactNode;
  /** Dollars per million input tokens. */
  inputPrice: number;
  cacheWritePrice: number;
  cacheReadPrice: number;
}

export interface PromptCacheProps {
  /** The stable prefix in prompt order: what changes least goes first. */
  segments?: PromptCacheSegment[];
  /** One to four requests per round. */
  requests?: PromptCacheRequest[];
  /** Name and prices behind every cost. Left out beside your own data, no cost is shown. */
  model?: PromptCacheModel;
  /** How long the cache survives without use, in seconds; each read restarts the countdown. Default 300. */
  ttl?: number;
  /** Id of the block the edit button changes; null hides the button. Default "rules". */
  changeSegment?: string | null;
  /** Runs whenever the card is visible. With reduced motion it shows a completed round and waits. Default true. */
  autoPlay?: boolean;
  /** Once every request is in, the cache runs out and a fresh round begins. Default true. */
  loop?: boolean;
  /** Multiplies the simulated clock and all motion; 0 freezes it. Default 1. */
  speed?: number;
  /** Time to first output token, in seconds, for a given prompt. Left out beside your own data, no wait is shown; `defaultFirstToken` is the sample's made-up formula. */
  firstToken?: FirstTokenModel;
  onRequest?: (result: PromptCacheResult) => void;
  onExpire?: () => void;
  /** Legend label for the uncached suffix. Default "Latest turn". */
  messageLabel?: string;
  title?: string;
  className?: string;
  style?: CSSProperties;
}

const SERIES = ["var(--chart-4)", "var(--chart-1)", "var(--chart-3)", "var(--color-sky-500)", "var(--chart-5)", "var(--chart-2)"];

export const SAMPLE_SEGMENTS: PromptCacheSegment[] = [
  { id: "tools", label: "Tool schemas", tokens: 1_600 },
  { id: "rules", label: "House rules", tokens: 900 },
  { id: "catalogue", label: "Product catalogue", tokens: 22_400 },
  { id: "returns", label: "Return policy", tokens: 5_100 },
  { id: "chat", label: "Chat so far", tokens: 2_700 },
];
const SAMPLE_REQUESTS: PromptCacheRequest[] = [
  { message: "Do the trail shoes run large?", tokens: 140 },
  { message: "Can I swap the blue jacket for a medium?", tokens: 260, gap: 22 },
  { message: "Which tents fit in a 40-litre pack?", tokens: 380, gap: 61 },
  { message: "Is the camping stove allowed on flights?", tokens: 120, gap: 18 },
];
export const SAMPLE_MODEL: PromptCacheModel = { name: "Lumen 4 Pro", inputPrice: 3, cacheWritePrice: 3.75, cacheReadPrice: 0.3 };
/** Stand in for a missing model or wait formula; what they give is never shown. */
const NO_PRICES = { inputPrice: 0, cacheWritePrice: 0, cacheReadPrice: 0 };
const NO_WAIT: FirstTokenModel = () => 0;

/* ── Timeline ── */

type Beat = { k: "ready" } | { k: "gap"; j: number } | { k: "process"; j: number } | { k: "store"; j: number } | { k: "settle"; j: number } | { k: "idle" } | { k: "expired" };
const MS = { ready: 700, gapPerSecond: 34, gapMin: 600, write: 1500, partial: 1300, hit: 900, store: 520, settle: 900, idle: 2600, expired: 2200 };

function beatsFor(results: PromptCacheResult[], times: number[]): { beat: Beat; ms: number }[] {
  const out: { beat: Beat; ms: number }[] = [{ beat: { k: "ready" }, ms: MS.ready }];
  results.forEach((r, j) => {
    if (j > 0) out.push({ beat: { k: "gap", j }, ms: Math.max(MS.gapMin, (times[j]! - times[j - 1]!) * MS.gapPerSecond) });
    out.push({ beat: { k: "process", j }, ms: MS[r.kind] });
    if (r.kind !== "hit") out.push({ beat: { k: "store", j }, ms: MS.store });
    out.push({ beat: { k: "settle", j }, ms: MS.settle });
  });
  out.push({ beat: { k: "idle" }, ms: MS.idle }, { beat: { k: "expired" }, ms: MS.expired });
  return out;
}

const tokensLabel = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n));
const money = (n: number) => `$${n.toFixed(4)}`;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
/** "5 minutes", "1 minute", "1 second": a duration on its own. */
const spokenDuration = (s: number) => (s % 60 === 0 ? `${s / 60} ${s === 60 ? "minute" : "minutes"}` : `${s} ${s === 1 ? "second" : "seconds"}`);

/** A number that rolls from the row above into its own value once it mounts. */
function RollFrom({ from, to, format }: { from: number | null; to: number; format: (n: number) => string }) {
  const [value, setValue] = useState(from ?? to);
  useEffect(() => {
    if (value === to) return;
    const id = requestAnimationFrame(() => setValue(to));
    return () => cancelAnimationFrame(id);
  }, [to, value]);
  return <Odometer value={value} format={format} />;
}

// Buttons that are only unavailable for a moment use aria-disabled, not disabled, so keyboard focus stays on them.
const ICON_BTN = "[&_svg]:size-3.5 aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

const KIND: Record<PromptCacheKind, { label: string; icon: ReactNode }> = {
  write: { label: "Stored", icon: <PenLine /> },
  hit: { label: "Reused", icon: <Zap /> },
  partial: { label: "Partly reused", icon: <ScissorsIcon /> },
};

export function PromptCache(props: PromptCacheProps) {
  // The sample round plays when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { segments: SAMPLE_SEGMENTS, requests: SAMPLE_REQUESTS, model: SAMPLE_MODEL, firstToken: defaultFirstToken });
  return <PromptCacheView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function PromptCacheView({ data, sample }: { data: PromptCacheProps; sample: boolean }) {
  const {
    segments = NONE,
    requests = NONE,
    model,
    ttl = 300,
    changeSegment = "rules",
    autoPlay = true,
    loop = true,
    speed = 1,
    firstToken,
    onRequest,
    onExpire,
    messageLabel = "Latest turn",
    title = "Prompt cache",
    className,
    style,
  } = data;
  const reqs = useMemo(() => requests.slice(0, 4), [requests]);
  const changeIndex = changeSegment ? segments.findIndex((s) => s.id === changeSegment) : -1;
  const [edits, setEdits] = useState<number[]>([]);
  const times = useMemo(() => requestTimes(reqs), [reqs]);
  const results = useMemo(() => planCache(segments, reqs, model ?? NO_PRICES, ttl, edits, changeIndex, firstToken ?? NO_WAIT), [segments, reqs, model, ttl, edits, changeIndex, firstToken]);
  // A round needs a prompt to keep and somebody to ask.
  const playable = segments.length > 0 && reqs.length > 0;
  const beats = useMemo(() => beatsFor(results, times), [results, times]);
  const last = beats.length - 1;
  const prefix = segments.reduce((a, s) => a + s.tokens, 0);
  const colors = segments.map((s, i) => s.color ?? SERIES[i % SERIES.length]!);
  // Bars grow with the square root of their tokens: on a linear scale a 200-token message would vanish next to a 30K handbook.
  const weights = [...segments.map((s) => Math.sqrt(s.tokens)), ...reqs.map((r) => Math.sqrt(Math.max(1, r.tokens)))];
  const messageWeight = Math.max(...reqs.map((r) => Math.sqrt(Math.max(1, r.tokens))), 1);

  const root = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const countdown = useRef<HTMLSpanElement>(null);
  const cacheBar = useRef<HTMLDivElement>(null);
  const rowBars = useRef<(HTMLDivElement | null)[]>([]);
  const ghost = useRef<HTMLDivElement>(null);
  const { live, reduced } = useLive(root);
  // The clock runs whenever the card is on screen in a visible tab, reduced motion included (changes then apply in place).
  const inView = useInView(root);
  const tabVisible = usePageVisible();
  const onScreen = inView && tabVisible;
  const [userPaused, setUserPaused] = useState(!autoPlay);
  const [stepping, setStepping] = useState(false);
  // Under reduced motion the first frame is a completed round: all calls settled, the store still valid.
  const settledEnd = beats.findIndex((b) => b.beat.k === "idle");
  const [pos, setPos] = useState({ b: 0, reducedStart: false, jump: 0 });
  if (reduced && !pos.reducedStart && playable) {
    setPos((p) => ({ b: settledEnd, reducedStart: true, jump: p.jump + 1 }));
    setUserPaused(true);
  }
  const b = Math.min(pos.b, last);
  const elapsed = useRef(0);
  const [stopped, setStopped] = useState(false);
  const [announce, setAnnounce] = useState("");

  // Snapshot of what the beat shows.
  const beat = beats[b]!.beat;
  const seenBeats = beats.slice(0, b + 1);
  const settledCount = seenBeats.filter((x) => x.beat.k === "settle").length;
  // The highest request whose processing has started; the next one is what Send and the edit button act on.
  const startedJ = seenBeats.filter((x) => x.beat.k === "process").length - 1;
  const nextJ = startedJ + 1;
  const done = results.slice(0, settledCount);
  const summary = cacheSummary(done);
  const expired = beat.k === "expired";
  const S = segments.length;
  // What the cache holds now (`held` segments), and from which segment on they are landing from a write.
  const cacheAfter = (() => {
    if (expired || (settledCount === 0 && beat.k !== "store")) return { held: 0, upTo: S };
    if (beat.k === "process") {
      const r = results[beat.j]!;
      return { held: r.kind === "hit" ? S : r.kind === "partial" ? r.breakAt : 0, upTo: S };
    }
    if (beat.k === "store") return { held: S, upTo: results[beat.j]!.breakAt };
    return { held: S, upTo: S };
  })();
  const cachedTokens = segments.slice(0, cacheAfter.held).reduce((a, s) => a + s.tokens, 0);
  const lastUse = settledCount > 0 ? times[settledCount - 1]! : null;
  const cacheStatus = expired ? "Expired" : beat.k === "process" || beat.k === "store" ? (results[beat.j]!.kind === "hit" ? "Reading" : "Writing") : cacheAfter.held === 0 ? "Empty" : "warm";

  const simAt = (bi: number, e: number) => {
    const x = beats[bi]!;
    const p = x.ms ? Math.min(1, e / x.ms) : 1;
    if (x.beat.k === "gap") return times[x.beat.j - 1]! + (times[x.beat.j]! - times[x.beat.j - 1]!) * p;
    if (x.beat.k === "idle") return (times[reqs.length - 1] ?? 0) + ttl * p;
    if (x.beat.k === "expired") return (times[reqs.length - 1] ?? 0) + ttl;
    if (x.beat.k === "ready") return 0;
    return times[x.beat.j]!;
  };

  const running = onScreen && !userPaused && !stopped && speed > 0 && playable;

  // The ring follows the time left on a critically damped spring; the countdown is written straight to the DOM.
  const ringState = useRef({ x: 0, v: 0 });
  const paintClock = (bi: number, e: number, dt: number, snap: boolean) => {
    const sim = simAt(bi, e);
    const warm = cacheStatus !== "Empty" && cacheStatus !== "Expired" && lastUse !== null;
    const remaining = warm ? Math.max(0, lastUse + ttl - sim) : 0;
    const target = cacheStatus === "Writing" || cacheStatus === "Reading" ? 1 : remaining / ttl;
    if (reduced || snap) ringState.current = { x: target, v: 0 };
    else if (dt > 0) ringState.current = stepSpring(ringState.current, target, dt, SPRING.glide);
    ring.current?.setAttribute("stroke-dashoffset", (1 - Math.max(0, Math.min(1, ringState.current.x))).toFixed(4));
    if (countdown.current) countdown.current.textContent = cacheStatus === "warm" ? `${clock(remaining)} left` : cacheStatus;
  };

  const latest = useRef({ paintClock, results, onRequest, onExpire, loop, b });
  useLayoutEffect(() => {
    latest.current = { paintClock, results, onRequest, onExpire, loop, b };
  });
  // Between frames (a render on a beat change) keep the ring where the spring has it; snap only while the clock is stopped.
  useLayoutEffect(() => paintClock(b, elapsed.current, 0, !running));


  // One requestAnimationFrame loop drives the clock while the card plays and can be seen; React renders per beat only.
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let prev = performance.now();
    let bi = latest.current.b;
    const tick = (now: number) => {
      const L = latest.current;
      const raw = Math.min(64, now - prev);
      const dt = raw * speed;
      prev = now;
      let e = elapsed.current + dt;
      let changed = false;
      let pause = false;
      let reset = false;
      while (e >= beats[bi]!.ms) {
        e -= beats[bi]!.ms;
        if (bi >= last) {
          if (L.loop) {
            reset = true;
            bi = 0;
          } else {
            e = 0;
            pause = true;
            setStopped(true);
            break;
          }
        } else bi += 1;
        changed = true;
        const nb = beats[bi]!.beat;
        if (nb.k === "settle") L.onRequest?.(L.results[nb.j]!);
        if (nb.k === "expired") L.onExpire?.();
        if (stepping && (nb.k === "gap" || nb.k === "idle")) {
          e = 0;
          pause = true;
          break;
        }
      }
      elapsed.current = e;
      if (reset) setEdits([]);
      if (changed) setPos((p) => ({ ...p, b: bi }));
      L.paintClock(bi, e, raw, false);
      if (pause) {
        setStepping(false);
        if (stepping) setUserPaused(true);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, speed, beats, last, stepping, pos.jump]);

  // The flight: the new part of the prompt lifts out of its row and lands in the cache panel.
  useLayoutEffect(() => {
    if (beat.k !== "store" || reduced) return;
    const g = ghost.current;
    const from = rowBars.current[beat.j];
    const to = cacheBar.current;
    const host = root.current;
    if (!g || !from || !to || !host || typeof g.animate !== "function") return;
    const r = results[beat.j]!;
    const h = host.getBoundingClientRect();
    const fr = from.getBoundingClientRect();
    const tr = to.getBoundingClientRect();
    const totalW = weights.slice(0, segments.length).reduce((a, w) => a + w, 0) + messageWeight;
    const share = (i0: number, i1: number) => weights.slice(i0, i1).reduce((a, w) => a + w, 0);
    const prefixW = share(0, segments.length);
    const x0 = fr.left - h.left + (fr.width * share(0, r.breakAt)) / totalW;
    const w0 = (fr.width * share(r.breakAt, segments.length)) / totalW;
    const x1 = tr.left - h.left + (tr.width * share(0, r.breakAt)) / prefixW;
    const w1 = (tr.width * share(r.breakAt, segments.length)) / prefixW;
    Object.assign(g.style, { left: `${x0}px`, top: `${fr.top - h.top}px`, width: `${w0}px`, height: `${fr.height}px`, display: "block" });
    const a = g.animate(
      [
        { transform: "translate(0, 0) scale(1, 1)", opacity: 1 },
        { transform: `translate(${x1 - x0}px, ${tr.top - fr.top}px) scale(${w1 / Math.max(1, w0)}, ${tr.height / Math.max(1, fr.height)})`, opacity: 0.9 },
      ],
      { duration: 460 / Math.max(0.1, speed), easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" },
    );
    a.finished.then(() => (g.style.display = "none")).catch(() => {});
    return () => {
      a.cancel();
      g.style.display = "none";
    };
  }, [b]); // eslint-disable-line react-hooks/exhaustive-deps

  const togglePlay = () => {
    if (stopped) {
      elapsed.current = 0;
      setEdits([]);
      setPos((p) => ({ ...p, b: 0, jump: p.jump + 1 }));
      setStopped(false);
      setUserPaused(false);
      setAnnounce("Playing a new round.");
      return;
    }
    setUserPaused(!userPaused);
    setStepping(false);
    setAnnounce(userPaused ? "Playing." : "Paused.");
  };
  /** The cost and the wait of one call, as far as they are known. */
  const costAndWait = (r: PromptCacheResult) => `${model ? `, input cost ${money(r.cost)}` : ""}${firstToken ? `, first token in ${r.firstToken.toFixed(2)} seconds` : ""}`;
  const sendNext = () => {
    if (nextJ >= reqs.length) return;
    const target = beats.findIndex((x) => x.beat.k === "process" && x.beat.j === nextJ);
    if (target < 0) return;
    elapsed.current = 0;
    setPos((p) => ({ ...p, b: target, jump: p.jump + 1 }));
    setStopped(false);
    setStepping(true);
    setUserPaused(false);
    const r = results[nextJ]!;
    setAnnounce(`Request ${nextJ + 1} sent. ${KIND[r.kind].label}: ${tokensLabel(r.cachedTokens)} tokens read from the cache, ${tokensLabel(r.processedTokens)} processed${costAndWait(r)}.`);
  };
  const reset = () => {
    if (b === 0) return;
    elapsed.current = 0;
    setEdits([]);
    setStepping(false);
    setStopped(false);
    setPos((p) => ({ ...p, b: 0, jump: p.jump + 1 }));
    setAnnounce("Reset. The cache is empty.");
  };
  const armed = edits.includes(nextJ) && nextJ < reqs.length;
  const toggleEdit = () => {
    if (nextJ >= reqs.length) return;
    setEdits((cur) => (cur.includes(nextJ) ? cur.filter((x) => x !== nextJ) : [...cur, nextJ]));
    const seg = segments[changeIndex]!;
    setAnnounce(armed ? `Edit cancelled. Request ${nextJ + 1} sends the same ${seg.label.toLowerCase()}.` : `Request ${nextJ + 1} will send an edited ${seg.label.toLowerCase()}; the cache matches only up to it.`);
  };

  const caption = (() => {
    if (!playable) return segments.length ? "No requests yet." : "No prompt blocks to cache yet.";
    if (expired) return `No request for ${spokenDuration(ttl)}, so the cache expired. The next request writes the whole prefix again.`;
    if (beat.k === "ready") return `Every request starts with the same ${tokensLabel(prefix)}-token prefix. Watch what the cache does with it.`;
    if (beat.k === "idle") return "No more requests. The cache keeps counting down until it expires.";
    const j = beat.k === "gap" ? beat.j - 1 : beat.j;
    const r = results[j];
    if (!r) return "";
    const writeCost = !model ? "" : model.cacheWritePrice === model.inputPrice ? " at no extra cost" : ` at ${(model.cacheWritePrice / model.inputPrice).toFixed(2)}x the input price`;
    if (r.kind === "write") return r.cold && j > 0 ? `The cache had expired: ${tokensLabel(r.writtenTokens)} tokens written again${writeCost}.` : j > 0 ? `The first segment changed, so nothing matches: ${tokensLabel(r.writtenTokens)} tokens written again${writeCost}.` : `First request: the whole prefix is processed and written to the cache${writeCost}.`;
    if (r.kind === "hit") return `Reused ${tokensLabel(r.cachedTokens)} tokens from the cache${model ? `, billed at ${(model.cacheReadPrice / model.inputPrice).toFixed(1)}x input` : ""}. ${tokensLabel(r.processedTokens)} fresh tokens went through the model.`;
    return `The ${segments[r.breakAt]!.label.toLowerCase()} changed, so the match stops there: ${tokensLabel(r.cachedTokens)} read, ${tokensLabel(r.writtenTokens)} written again.`;
  })();

  const fillFor = (i: number, processed: boolean) => (processed ? colors[i] : `color-mix(in oklab, ${colors[i]} 26%, var(--card))`);

  /** One prompt bar: segments, then the request's message. `mode` drives the sweep while the request is processed. */
  const promptBar = (j: number, mode: "future" | "process" | "done") => {
    const r = results[j]!;
    const msgW = Math.sqrt(Math.max(1, reqs[j]!.tokens));
    const items = [...segments.map((s, i) => ({ key: s.id, w: weights[i]!, color: colors[i]!, processed: i >= r.breakAt, i })), { key: "msg", w: msgW, color: "var(--foreground)", processed: true, i: -1 }];
    const processedW = items.filter((x) => x.processed).reduce((a, x) => a + x.w, 0);
    const ms = MS[r.kind] / Math.max(0.1, speed);
    let acc = 0;
    return (
      <div ref={(el) => void (rowBars.current[j] = el)} className="relative flex h-2.5 gap-0.5">
        {items.map((x) => {
          const delay = (acc / processedW) * ms;
          if (x.processed) acc += x.w;
          const dur = (x.w / processedW) * ms;
          const bg = x.i < 0 ? "var(--foreground)" : fillFor(x.i, x.processed);
          return (
            <span key={x.key} className="relative h-full overflow-hidden rounded-[3px] bg-[color-mix(in_oklab,var(--foreground)_7%,transparent)]" style={{ flexGrow: x.key === "msg" ? messageWeight : x.w, flexBasis: 0 }}>
              {mode !== "future" && (
                <span
                  className={cn("absolute inset-y-0 left-0 rounded-[3px]", !x.processed && "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--seg)_55%,transparent)]", mode === "process" && (x.processed ? "origin-left animate-[su-prompt-cache-fill_linear_backwards]" : "animate-[su-prompt-cache-fade_ease-out_backwards]"), "motion-reduce:animate-none", "group-data-[held]/pc:[animation-play-state:paused]")}
                  style={{ "--seg": x.color, background: bg, width: x.key === "msg" ? `${(100 * x.w) / messageWeight}%` : "100%", animationDuration: `${x.processed ? dur : 420}ms`, animationDelay: `${x.processed ? delay : 0}ms` } as CSSProperties}
                />
              )}
              {mode === "process" && !x.processed && <span aria-hidden="true" className="absolute inset-0 animate-[su-prompt-cache-band_ease-in-out_backwards] group-data-[held]/pc:[animation-play-state:paused] bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,var(--seg)_70%,transparent),transparent)] opacity-0 motion-reduce:hidden" style={{ "--seg": x.color, animationDuration: `${ms}ms` } as CSSProperties} />}
            </span>
          );
        })}
        {r.kind === "partial" && mode !== "future" && (
          <span aria-hidden="true" className="absolute -inset-y-1 w-0.5 origin-center animate-[su-prompt-cache-break_var(--su-dur-slow)_var(--su-ease-out)_backwards] rounded-full bg-amber-600 motion-reduce:animate-none dark:bg-amber-400" style={{ left: `calc(${(100 * weights.slice(0, r.breakAt).reduce((a, w) => a + w, 0)) / (weights.slice(0, segments.length).reduce((a, w) => a + w, 0) + messageWeight)}% - 1px)` }} />
        )}
      </div>
    );
  };

  const statusFor = (j: number) => {
    if (j > startedJ || startedJ < 0) return null;
    const k = KIND[results[j]!.kind];
    return (
      <span className={cn("flex items-center gap-1.5 text-[12.5px] [&_svg]:size-3.5", results[j]!.kind === "hit" ? "text-emerald-700 dark:text-emerald-400" : results[j]!.kind === "partial" ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>
        <span aria-hidden="true" className="flex">
          {k.icon}
        </span>
        <SwapText value={results[j]!.kind}>{k.label}</SwapText>
      </span>
    );
  };

  const metric = (j: number, pick: (r: PromptCacheResult) => number, format: (n: number) => string) => (j < settledCount ? <RollFrom key={`${j}-${results[j]!.kind}`} from={j > 0 ? pick(results[j - 1]!) : null} to={pick(results[j]!)} format={format} /> : <span className="text-muted-foreground">–</span>);

  const canSend = playable && nextJ < reqs.length;
  const canEdit = changeIndex >= 0 && canSend;
  const columns = { gridTemplateColumns: `repeat(${1 + Number(!!model) + Number(!!firstToken)}, minmax(0, 1fr))` };

  return (
    <div
      ref={root}
      role="group"
      aria-label={`${title}, a simulation${sample ? " with sample prices" : ""}`}
      data-su-ill="prompt-cache"
      data-live={live}
      data-held={userPaused || undefined}
      style={style}
      className={cn("group/pc @container relative w-full max-w-[720px] rounded-[14px] bg-card p-4 text-card-foreground shadow-[0_0_0_1px_var(--border)] @min-[480px]:p-6", className)}
    >
      <MotionStyle />
      <style href="su-ill-gate" precedence="default">
        {MOTION_GATE}
      </style>

      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold">{title}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted-foreground">
            {model?.mark && (
              <span aria-hidden="true" className="flex [&_svg]:size-3.5">
                {model.mark}
              </span>
            )}
            {model && <span className="truncate">{model.name}</span>}
            {model && <span aria-hidden="true">·</span>}
            <span className="whitespace-nowrap tabular-nums">TTL {clock(ttl)}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Tooltip content={stopped ? "Play again" : userPaused ? "Play" : "Pause"}>
            <Button variant="secondary" size="sm" className="[&_svg]:size-3.5" aria-label={stopped ? "Play again" : userPaused ? "Play" : "Pause"} icon={userPaused || stopped ? <Play /> : <Pause />} onClick={togglePlay} disabled={!playable} />
          </Tooltip>
          <Tooltip content="Send the next request">
            <Button variant="secondary" size="sm" className={ICON_BTN} aria-label="Send the next request" icon={<Send />} onClick={sendNext} disabled={!playable} aria-disabled={!canSend || undefined} />
          </Tooltip>
          <Tooltip content="Reset">
            <Button variant="secondary" size="sm" className={ICON_BTN} aria-label="Reset" icon={<RotateCcw />} onClick={reset} disabled={!playable} aria-disabled={b === 0 || undefined} />
          </Tooltip>
        </div>
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px]" aria-label="Prompt segments">
        {segments.map((s, i) => (
          <li key={s.id} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-[3px]" style={{ background: colors[i] }} />
            {s.label}
            <span className="text-muted-foreground tabular-nums">{tokensLabel(s.tokens)}</span>
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-foreground" />
          {messageLabel}
        </li>
      </ul>

      <div className="mt-4 grid gap-4 @min-[660px]:grid-cols-[minmax(0,1fr)_236px] @min-[660px]:gap-6">
        {/* Cache panel */}
        <div className="rounded-[12px] p-4 shadow-[0_0_0_1px_var(--border)] @min-[660px]:order-2 @min-[660px]:self-start">
          <div className="flex items-center gap-3">
            <svg aria-hidden="true" viewBox="0 0 32 32" className="size-8 flex-none -rotate-90">
              <circle cx="16" cy="16" r="13" fill="none" stroke="color-mix(in oklab, var(--foreground) 12%, transparent)" strokeWidth="3" />
              <circle ref={ring} cx="16" cy="16" r="13" fill="none" stroke="var(--foreground)" strokeWidth="3" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset="1" />
            </svg>
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium">Cache</div>
              <div className="text-[12.5px] text-muted-foreground tabular-nums">
                <span ref={countdown}>{cacheStatus === "warm" ? `${clock(ttl)} left` : cacheStatus}</span>
              </div>
            </div>
          </div>
          <div ref={cacheBar} aria-hidden="true" className="mt-3 flex h-2.5 gap-0.5">
            {segments.map((s, i) => (
              <span key={s.id} className="relative h-full overflow-hidden rounded-[3px] bg-[color-mix(in_oklab,var(--foreground)_6%,transparent)]" style={{ flexGrow: weights[i], flexBasis: 0 }}>
                {i < cacheAfter.held && (
                  <span
                    key={`${settledCount}-${i < cacheAfter.upTo ? "kept" : "new"}`}
                    className={cn("absolute inset-0 rounded-[3px] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--seg)_55%,transparent)]", i >= cacheAfter.upTo && "animate-[su-prompt-cache-land_var(--su-dur)_var(--su-ease-out)_380ms_backwards] motion-reduce:animate-none", cacheStatus === "Reading" && "after:absolute after:inset-0 after:animate-[su-prompt-cache-band_900ms_ease-in-out_backwards] after:bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,var(--seg)_70%,transparent),transparent)] after:opacity-0")}
                    style={{ "--seg": colors[i], background: fillFor(i, false) } as CSSProperties}
                  />
                )}
              </span>
            ))}
          </div>
          <p className="mt-2 text-[12.5px] text-muted-foreground">
            <span aria-hidden="true" className="inline-flex text-foreground">
              <Odometer value={cachedTokens} format={tokensLabel} />
            </span>
            <span className="sr-only">{cachedTokens}</span> tokens stored
          </p>
          {model && <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-3 text-[12px] text-muted-foreground">
            {[
              ["Base input", model.inputPrice],
              ["Write", model.cacheWritePrice],
              ["Read", model.cacheReadPrice],
            ].map(([k, v]) => (
              <div key={k} className="flex gap-1.5">
                <dt>{k}</dt>
                <dd className="font-medium text-foreground tabular-nums">${(v as number).toFixed(2)}</dd>
              </div>
            ))}
          </dl>}
          {model && <p className="mt-1 text-[12px] text-muted-foreground">Dollars for each million tokens</p>}
        </div>

        {/* Requests */}
        <div className="min-w-0">
          <div aria-hidden="true" className="flex gap-4 text-[12px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px] bg-foreground" />
              Fresh
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px] bg-[color-mix(in_oklab,var(--foreground)_14%,var(--card))] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_40%,transparent)]" />
              Reused
            </span>
          </div>
          <div aria-hidden="true" className="mt-3 grid gap-3 border-b border-border pb-2 text-[12px] text-muted-foreground" style={columns}>
            <span>Fresh tokens</span>
            {model && <span>Billed</span>}
            {firstToken && <span>Latency</span>}
          </div>
          <ol className="divide-y divide-transparent">
            {reqs.map((r, j) => {
              const res = results[j]!;
              const mode = j > startedJ ? "future" : j === startedJ && beat.k === "process" ? "process" : "done";
              const settled = j < settledCount;
              return (
                <li key={j} className="pt-3">
                  <span className="sr-only">
                    {settled
                      ? `Request ${j + 1} at ${clock(times[j]!)}${r.message ? `: ${r.message}${/[.!?]$/.test(r.message) ? "" : "."}` : "."} ${KIND[res.kind].label}. ${res.cachedTokens} tokens read from the cache, ${res.processedTokens} processed${costAndWait(res)}.`
                      : `Request ${j + 1}: ${j <= startedJ ? "processing" : "not sent yet"}.`}
                  </span>
                  <div aria-hidden="true">
                    <div className="flex min-h-5 items-center justify-between gap-2">
                      <span className={cn("text-[13px]", j <= startedJ ? "font-medium" : "text-muted-foreground")}>
                        Request {j + 1} <span className="ml-1 font-normal text-muted-foreground tabular-nums">{clock(times[j]!)}</span>
                      </span>
                      {statusFor(j)}
                    </div>
                    <div className="mt-1.5">{promptBar(j, mode)}</div>
                    <div className="mt-1.5 grid gap-3 text-[13px] tabular-nums" style={columns}>
                      <span className="inline-flex">{metric(j, (x) => x.processedTokens, tokensLabel)}</span>
                      {model && <span className="inline-flex">{metric(j, (x) => x.cost, money)}</span>}
                      {firstToken && <span className="inline-flex">{metric(j, (x) => x.firstToken, (n) => `${n.toFixed(2)}s`)}</span>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 min-h-10 text-[13px] leading-5 text-muted-foreground" aria-hidden="true">
            <SwapText value={caption}>{caption}</SwapText>
          </p>
        </div>
      </div>

      {/* Totals */}
      {(model || firstToken) && <dl className="mt-4 grid gap-4 border-t border-border pt-4 @min-[480px]:grid-cols-2">
        {model && <div>
          <dt className="sr-only">Input cost saved</dt>
          <dd>
            <span aria-hidden="true" className="inline-flex text-[22px] font-semibold tabular-nums">
              {summary.hits ? <Odometer value={Math.round(summary.saved * 100)} format={(n) => `${n}%`} /> : "–"}
            </span>
            <span className="sr-only">{summary.hits ? `${Math.round(summary.saved * 100)} percent` : "none yet"}</span>
            <span className="block text-[13px]">{summary.saved < 0 && summary.hits ? "extra on input" : "saved on input"}</span>
            <span className="block text-[12px] text-muted-foreground tabular-nums">{done.length ? `${money(summary.cost)} paid, ${money(summary.uncached)} without the cache` : "Shown after the first reuse"}</span>
          </dd>
        </div>}
        {firstToken && <div>
          <dt className="sr-only">First token speedup on cache hits</dt>
          <dd>
            <span aria-hidden="true" className="inline-flex text-[22px] font-semibold tabular-nums">
              {summary.hits ? <Odometer value={Math.round(summary.speedup * 10)} format={(n) => `${(n / 10).toFixed(1)}×`} /> : "–"}
            </span>
            <span className="sr-only">{summary.hits ? `${summary.speedup.toFixed(1)} times` : "none yet"}</span>
            <span className="block text-[13px]">quicker to start replying</span>
            <span className="block text-[12px] text-muted-foreground tabular-nums">{summary.hits ? `${summary.firstToken.toFixed(2)}s cached, ${summary.uncachedFirstToken.toFixed(2)}s cold` : "Shown after the first reuse"}</span>
          </dd>
        </div>}
      </dl>}

      {changeIndex >= 0 && (
        <Button variant="secondary" size="md" className={cn("mt-4 w-full aria-disabled:cursor-not-allowed aria-disabled:opacity-50", armed && "shadow-[0_0_0_1.5px_color-mix(in_oklab,var(--foreground)_55%,transparent)]")} aria-pressed={armed} icon={<PenLine />} onClick={toggleEdit} aria-disabled={!canEdit || undefined}>
          Edit the {segments[changeIndex]!.label.toLowerCase()}
          {armed && <span aria-hidden="true" className="font-normal text-muted-foreground">· request {nextJ + 1}</span>}
        </Button>
      )}

      <div ref={ghost} aria-hidden="true" className="pointer-events-none absolute z-10 hidden origin-top-left rounded-[3px] bg-[color-mix(in_oklab,var(--foreground)_30%,var(--card))] shadow-[0_2px_8px_color-mix(in_oklab,black_12%,transparent)]" />
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
