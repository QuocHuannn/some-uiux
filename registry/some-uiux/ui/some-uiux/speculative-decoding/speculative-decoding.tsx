"use client";
/** @registry name="speculative-decoding" type="ui" title="Speculative Decoding" description="Explains how a small model speeds up a large one: the small one writes a handful of guesses, the large one checks them in a single sweep, correct guesses glide into the sentence, the first wrong one is crossed out and replaced, and a comparison line plus three figures show the speedup." */

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Check, Pause, Play, Plus, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, SPRING, SwapText, springEasing } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { MOTION_GATE, useInView, useLive, usePageVisible } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { decodeStats, replayRounds, simulateRounds, type DecodeRound, type DecodeStats, type DecodeToken, type PlannedRound } from "./speculative-decoding-plan";

export type { DecodeRound, DecodeStats, DecodeToken } from "./speculative-decoding-plan";

export interface SpeculativeDecodingProps {
  /** What the target writes, split into tokens that keep their leading space (" deploy"). A seeded draft guesses them. */
  tokens?: DecodeToken[];
  /** A recorded run to replay instead; hides the draft length slider. */
  rounds?: DecodeRound[];
  /** Controlled guess count per round, 2–8; changing it rebuilds the run and replays it. */
  draftLength?: number;
  /** Default 4. */
  defaultDraftLength?: number;
  onDraftLengthChange?: (length: number) => void;
  /** Show a second line with no draft model, advancing a token per target pass on the same clock, controlled. */
  compare?: boolean;
  defaultCompare?: boolean;
  onCompareChange?: (compare: boolean) => void;
  /** Starts a single run once half the card is visible; never by itself under reduced motion. Default true. */
  autoplay?: boolean;
  /** Seed for the simulated guesses. Default 280. */
  seed?: number;
  /** Price of drafting one token, relative to one target pass. Default 0.1. */
  draftCost?: number;
  /** On-screen length of one large-model sweep, in ms. Default 640. */
  passDuration?: number;
  title?: string;
  draftLabel?: string;
  draftDetail?: string;
  targetLabel?: string;
  targetDetail?: string;
  /** "loading" dims the lanes and pulses the status; "error" swaps the lanes for an alert and optional Retry. Both disable the controls. */
  status?: "ready" | "loading" | "error";
  error?: string;
  onRetry?: () => void;
  /** Each time the speculative line finishes. */
  onComplete?: (stats: DecodeStats) => void;
  className?: string;
  style?: CSSProperties;
}

const SAMPLE_TOKENS: DecodeToken[] = [
  { text: "Your" },
  { text: " train" },
  { text: " to" },
  { text: " Porto", ease: 0.4, miss: " Braga" },
  { text: " leaves" },
  { text: " at" },
  { text: " 9", ease: 0.3, miss: " 10" },
  { text: ":40", ease: 0.5, miss: ":30" },
  { text: " from" },
  { text: " platform" },
  { text: " 6", ease: 0.35, miss: " 4" },
  { text: "," },
  { text: " and" },
  { text: " the" },
  { text: " 12", ease: 0.3, miss: " 11" },
  { text: ":15", ease: 0.5, miss: ":45" },
  { text: " return" },
  { text: " is" },
  { text: " still" },
  { text: " on" },
  { text: " time" },
  { text: "." },
];

const LAND_MS = 560;
// Restart is only unavailable for a moment, so it uses aria-disabled and keeps keyboard focus.
const RESTART_OFF = " aria-disabled:cursor-not-allowed aria-disabled:opacity-50";
const GLIDE = springEasing(SPRING.glide);

type Beat = { k: "draft"; r: number; ms: number } | { k: "sweep"; r: number; ms: number } | { k: "land"; r: number; ms: number } | { k: "done"; ms: number };

const shown = (t: string) => (t.trim() === "" ? "␣" : t.trim());
const words = (toks: string[]) => toks.join("").trim();

export function SpeculativeDecoding(props: SpeculativeDecodingProps) {
  // Data that comes after the sample starts afresh.
  return <SpeculativeDecodingView key={props.tokens ? "data" : "sample"} {...props} />;
}

function SpeculativeDecodingView({
  tokens = SAMPLE_TOKENS,
  rounds: recorded,
  draftLength: lengthProp,
  defaultDraftLength = 4,
  onDraftLengthChange,
  compare: compareProp,
  defaultCompare = false,
  onCompareChange,
  autoplay = true,
  seed = 280,
  draftCost = 0.1,
  passDuration = 640,
  title = "Speculative decoding",
  draftLabel = "Drafter",
  draftDetail = "Cheap guesses",
  targetLabel = "Verifier",
  targetDetail = "Final say",
  status = "ready",
  error,
  onRetry,
  onComplete,
  className,
  style,
}: SpeculativeDecodingProps) {
  const [innerLength, setInnerLength] = useState(defaultDraftLength);
  const length = Math.max(2, Math.min(8, Math.round(lengthProp ?? innerLength)));
  const [innerCompare, setInnerCompare] = useState(defaultCompare);
  const compare = compareProp ?? innerCompare;
  // The plan memo keys on JSON of the inputs: a caller passing a fresh array literal each render keeps the same run.
  const key = JSON.stringify([tokens, recorded, length, seed]);
  const plan = useMemo(() => {
    if (recorded) {
      const { planned, answer } = replayRounds(recorded);
      return { rounds: planned, answer };
    }
    return { rounds: simulateRounds(tokens, length, seed), answer: tokens.map((t) => t.text) };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const n = plan.answer.length;
  const finalStats = useMemo(() => decodeStats(plan.rounds, n, draftCost), [plan, n, draftCost]);
  const cols = Math.max(length, ...plan.rounds.map((r) => r.draft.length)) + 1;
  const draftStep = draftCost * passDuration;
  const beats = useMemo<Beat[]>(() => {
    const out: Beat[] = [];
    plan.rounds.forEach((r, i) => {
      if (r.draft.length) out.push({ k: "draft", r: i, ms: r.draft.length * draftStep });
      out.push({ k: "sweep", r: i, ms: passDuration }, { k: "land", r: i, ms: LAND_MS });
    });
    out.push({ k: "done", ms: 0 });
    return out;
  }, [plan, draftStep, passDuration]);
  const last = beats.length - 1;
  // Race clock (cost units × passDuration) at the start of each beat: drafting and sweeping count, landing does not.
  const raceAt = useMemo(() => {
    let c = 0;
    return beats.map((b) => {
      const at = c;
      if (b.k === "draft" || b.k === "sweep") c += b.ms;
      return at;
    });
  }, [beats]);

  const root = useRef<HTMLDivElement>(null);
  const lanes = useRef<HTMLDivElement>(null);
  const chips = useRef<(HTMLSpanElement | null)[]>([]);
  const targetCells = useRef<(HTMLSpanElement | null)[]>([]);
  const slots = useRef<(HTMLSpanElement | null)[]>([]);
  const { live, reduced } = useLive(root);
  // The clock runs whenever the card is on screen in a visible tab, reduced motion included (changes then apply in place).
  const inView = useInView(root);
  const tabVisible = usePageVisible();
  const onScreen = inView && tabVisible;
  const disabled = status !== "ready";
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState({ b: 0, chips: 0, verdicts: 0, base: 0, reducedStart: false, jump: 0 });
  if (reduced && !pos.reducedStart) setPos((p) => ({ b: last, chips: 0, verdicts: 0, base: n, reducedStart: true, jump: p.jump + 1 }));
  const b = Math.min(pos.b, last);
  const elapsed = useRef(0);
  const [announce, setAnnounce] = useState("");
  const [seen, setSeen] = useState(false);
  const [autoStarted, setAutoStarted] = useState(false);

  // A new plan starts over (or shows the finished run under reduced motion).
  const [planSeen, setPlanSeen] = useState(plan);
  if (planSeen !== plan) {
    setPlanSeen(plan);
    setPos((p) => ({ ...p, b: reduced ? last : 0, chips: 0, verdicts: 0, base: reduced ? n : 0, jump: p.jump + 1 }));
  }

  const beat = beats[b]!;
  const ended = beat.k === "done";
  const roundIndex = beat.k === "done" ? plan.rounds.length - 1 : beat.r;
  const round: PlannedRound | undefined = plan.rounds[roundIndex];
  const roundsDone = beat.k === "done" ? plan.rounds.length : beat.k === "land" ? beat.r + 1 : beat.r;
  const written = roundsDone === plan.rounds.length ? n : (plan.rounds[roundsDone]?.start ?? n);
  const stats = decodeStats(plan.rounds.slice(0, roundsDone), written, draftCost);
  const chipsShown = beat.k === "draft" ? pos.chips : round ? round.draft.length : 0;
  const verdicts = beat.k === "sweep" ? pos.verdicts : beat.k === "land" || beat.k === "done" ? cols : 0;
  // One token per pass on the same clock: at the end it shows how far the plain target got in the same time.
  const baseCount = Math.min(n, ended ? Math.floor((raceAt[last] ?? 0) / passDuration) : pos.base);
  const basePasses = baseCount;

  useEffect(() => {
    const el = root.current;
    if (!el || seen || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.intersectionRatio >= 0.5)) setSeen(true);
    }, { threshold: [0, 0.5] });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  // It waits for something to decode: the tokens can come after mount.
  if (seen && !autoStarted && !disabled && n > 0) {
    setAutoStarted(true);
    // Only when the reader has not started or moved the run yet.
    if (autoplay && !reduced && !playing && b === 0 && pos.chips === 0) setPlaying(true);
  }

  const statusLine = (() => {
    if (status === "loading") return "Loading the run…";
    if (status === "error") return "";
    if (!round || n === 0) return "Nothing to decode.";
    if (ended) return `Done in ${finalStats.passes} target passes: ${finalStats.speedup.toFixed(1)}× faster than one token per pass.`;
    if (b === 0 && !playing && pos.chips === 0) return `The draft guesses ${length} tokens at a time; the target checks them in one pass.`;
    const k = round.draft.length;
    if (beat.k === "draft") return k ? `${draftLabel} guesses ${k} ${k === 1 ? "token" : "tokens"}` : "Last token: the target writes it";
    if (beat.k === "sweep") return k ? `${targetLabel} checks all ${k} in one pass` : `${targetLabel} writes the last token`;
    if (!k) return `${targetLabel} wrote "${shown(round.target)}"`;
    if (round.accepted === k) return `${targetLabel} keeps all ${k} and adds one of its own`;
    return `${round.accepted} accepted; the target writes "${shown(round.target)}" instead`;
  })();

  const latest = useRef({ beats, raceAt, plan, passDuration, onComplete, finalStats, b, n });
  useLayoutEffect(() => {
    latest.current = { beats, raceAt, plan, passDuration, onComplete, finalStats, b, n };
  });

  const running = playing && onScreen && !disabled && n > 0;

  // The clock: one rAF loop while playing. React state changes only when a chip, a verdict or a landed token changes;
  // the sweep position goes straight into a CSS custom property on every frame.
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let prev = performance.now();
    let bi = Math.min(latest.current.b, latest.current.beats.length - 1);
    let lastKey = "";
    const tick = (now: number) => {
      const L = latest.current;
      const dt = Math.min(64, now - prev);
      prev = now;
      bi = Math.min(bi, L.beats.length - 1);
      let e = elapsed.current + dt;
      while (bi < L.beats.length - 1 && e >= L.beats[bi]!.ms) {
        e -= L.beats[bi]!.ms;
        bi += 1;
      }
      elapsed.current = e;
      const bt = L.beats[bi]!;
      const r = bt.k === "done" ? undefined : L.plan.rounds[bt.r];
      const k = r?.draft.length ?? 0;
      const p = bt.ms ? Math.min(1, e / bt.ms) : 1;
      const chipsNow = bt.k === "draft" ? Math.min(k, Math.floor(p * k) + 1) : 0;
      const cells = k + 1;
      const sweep = bt.k === "sweep" ? p : 0;
      const verdictsNow = bt.k === "sweep" ? Math.floor(sweep * cells + 0.35) : 0;
      const race = (L.raceAt[bi] ?? 0) + (bt.k === "draft" || bt.k === "sweep" ? e : 0);
      const base = Math.min(L.n, Math.floor(race / L.passDuration));
      lanes.current?.style.setProperty("--su-sd-sweep", String(sweep * cells));
      const key = `${bi}|${chipsNow}|${verdictsNow}|${base}`;
      if (key !== lastKey) {
        lastKey = key;
        setPos((s) => ({ ...s, b: bi, chips: chipsNow, verdicts: verdictsNow, base }));
      }
      if (bt.k === "done") {
        setPlaying(false);
        L.onComplete?.(L.finalStats);
        setAnnounce(`Finished: ${L.finalStats.speedup.toFixed(1)} times faster, ${Math.round(L.finalStats.acceptance * 100)} percent of drafts accepted, ${L.finalStats.tokensPerPass.toFixed(1)} tokens per target pass.`);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, beats, pos.jump]);

  // Landing: kept guesses and the target's token glide from the lanes to where they sit in the answer.
  useLayoutEffect(() => {
    if (beat.k !== "land" || !round || reduced) return;
    const anims: Animation[] = [];
    const moving = [...Array.from({ length: round.accepted }, (_, j) => ({ from: chips.current[j], slot: round.start + j })), { from: targetCells.current[round.accepted], slot: round.start + round.accepted }];
    moving.forEach(({ from, slot }, i) => {
      const el = slots.current[slot];
      if (!from || !el || typeof el.animate !== "function") return;
      const a = from.getBoundingClientRect();
      const z = el.getBoundingClientRect();
      const dx = a.left + a.width / 2 - (z.left + z.width / 2);
      const dy = a.top + a.height / 2 - (z.top + z.height / 2);
      const anim = el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }], { duration: GLIDE.ms, delay: i * 20, easing: GLIDE.css, fill: "backwards" });
      anim.finished.catch(() => {});
      anims.push(anim);
    });
    return () => anims.forEach((x) => x.cancel());
  }, [b]); // eslint-disable-line react-hooks/exhaustive-deps

  const restart = (play: boolean) => {
    elapsed.current = 0;
    setPos((p) => ({ ...p, b: 0, chips: 0, verdicts: 0, base: 0, jump: p.jump + 1 }));
    lanes.current?.style.setProperty("--su-sd-sweep", "0");
    setPlaying(play);
  };
  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      setAnnounce("Paused.");
      return;
    }
    if (ended) restart(true);
    else setPlaying(true);
    setAnnounce("Playing.");
  };
  // Retry sits in the alert, which goes away when the parent changes status: keep focus in the card instead of the page.
  const playBtn = useRef<HTMLButtonElement>(null);
  const retryFocus = useRef(false);
  useEffect(() => {
    if (status === "error" || !retryFocus.current) return;
    const lost = document.activeElement === document.body || document.activeElement === root.current;
    if (status === "ready") retryFocus.current = false;
    if (!lost) return;
    if (status === "ready") playBtn.current?.focus();
    else root.current?.focus();
  }, [status]);

  const changeLength = (v: number) => {
    if (lengthProp === undefined) setInnerLength(v);
    onDraftLengthChange?.(v);
    const s = decodeStats(simulateRounds(tokens, v, seed), tokens.length, draftCost);
    setAnnounce(`Guessing ${v} ahead: about ${Math.round(s.acceptance * 100)} percent of drafts accepted, ${s.speedup.toFixed(1)} times faster. Replaying.`);
    elapsed.current = 0;
    if (!reduced) setPlaying(true);
  };
  const changeCompare = (v: boolean) => {
    if (compareProp === undefined) setInnerCompare(v);
    onCompareChange?.(v);
    setAnnounce(v ? "Comparing with the target writing one token per pass." : "Comparison hidden.");
  };

  // Which model wrote each landed answer token: accepted guesses are the draft's, the rest the target's.
  const writer = useMemo(() => {
    const w: ("draft" | "target")[] = [];
    plan.rounds.forEach((r) => {
      for (let j = 0; j < r.accepted; j++) w.push("draft");
      w.push("target");
    });
    return w;
  }, [plan]);

  const k = round?.draft.length ?? 0;
  const roundSettled = beat.k === "land" || ended;
  const spoken = written > 0 ? words(plan.answer.slice(0, written)) : "nothing yet";

  return (
    <div
      ref={root}
      role="group"
      aria-label={title}
      tabIndex={-1}
      data-su-ill="speculative-decoding"
      data-live={live}
      style={{ "--su-sd-draft": "var(--color-violet-500)", "--su-sd-target": "var(--color-sky-500)", ...style } as CSSProperties}
      className={cn("@container w-full max-w-[640px] rounded-[14px] bg-card p-4 outline-none text-card-foreground shadow-[0_0_0_1px_var(--border)] @min-[480px]:p-6", className)}
    >
      <MotionStyle />
      <style href="su-ill-gate" precedence="default">
        {MOTION_GATE}
      </style>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold">{title}</h3>
          <p className={cn("mt-1 min-h-10 text-[13px] leading-5 text-muted-foreground @min-[480px]:min-h-5", status === "loading" && "animate-pulse motion-reduce:animate-none")} aria-hidden="true">
            <SwapText value={statusLine}>{statusLine}</SwapText>
          </p>
        </div>
        <div className="flex flex-none items-center gap-2">
          <Tooltip content={playing ? "Pause" : ended ? "Play again" : "Play"}>
            <Button ref={playBtn} variant="secondary" size="sm" className="[&_svg]:size-3.5" aria-label={playing ? "Pause" : ended ? "Play again" : "Play"} icon={playing ? <Pause /> : <Play />} onClick={togglePlay} disabled={disabled || n === 0} />
          </Tooltip>
          <Tooltip content="Restart">
            <Button variant="secondary" size="sm" className={"[&_svg]:size-3.5" + RESTART_OFF} aria-label="Restart" icon={<RotateCcw />} onClick={() => (b === 0 && pos.chips === 0 ? undefined : restart(playing))} disabled={disabled} aria-disabled={(b === 0 && pos.chips === 0) || undefined} />
          </Tooltip>
        </div>
      </div>

      {status === "error" ? (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[10px] bg-[color-mix(in_oklab,var(--destructive)_8%,var(--card))] px-3 py-2.5 text-[13px] shadow-[0_0_0_1px_color-mix(in_oklab,var(--destructive)_25%,transparent)]">
          <span className="min-w-0">{error ?? "The run could not be loaded."}</span>
          {onRetry && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                retryFocus.current = true;
                onRetry();
              }}
            >
              Retry
            </Button>
          )}
        </div>
      ) : (
        <>
          <div aria-hidden="true" className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-(--su-sd-draft)" />
              <span className="font-medium">{draftLabel}</span>
              <span className="text-muted-foreground">{draftDetail}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-(--su-sd-target)" />
              <span className="font-medium">{targetLabel}</span>
              <span className="text-muted-foreground">{targetDetail}</span>
            </span>
          </div>

          {/* Lanes: one column per draft slot, the draft chip over the target's verdict. */}
          <div ref={lanes} aria-hidden="true" className={cn("mt-3 flex flex-wrap gap-1.5 transition-opacity duration-(--su-dur)", status === "loading" && "opacity-50")}>
            {Array.from({ length: cols }, (_, j) => {
              const has = j < k && j < chipsShown;
              const guess = round?.draft[j];
              const judged = j < verdicts;
              const accepted = judged && round !== undefined && j < round.accepted;
              const rejected = judged && round !== undefined && j === round.accepted && j < k;
              const discarded = judged && round !== undefined && j > round.accepted && j < k;
              const targetHere = judged && round !== undefined && j === round.accepted;
              const bonus = targetHere && j === k && k > 0;
              return (
                <span key={j} className="flex min-w-11 flex-col gap-1.5">
                  <span
                    ref={(el) => void (chips.current[j] = el)}
                    className={cn(
                      "flex h-8 items-center justify-center gap-1 rounded-[8px] border px-2.5 text-[13px] whitespace-pre",
                      has ? "border-[color-mix(in_oklab,var(--su-sd-draft)_32%,transparent)] bg-[color-mix(in_oklab,var(--su-sd-draft)_10%,var(--card))]" : j < cols - 1 ? "border-dashed border-border" : "border-transparent",
                      has && !judged && "animate-[su-sd-chip_var(--su-dur)_var(--su-ease-out)_backwards] motion-reduce:animate-none",
                      discarded && "border-dashed border-border bg-transparent text-muted-foreground",
                      rejected && "text-red-700 dark:text-red-400",
                    )}
                  >
                    {has && guess !== undefined ? <span className={cn(rejected && "line-through decoration-[1.5px]")}>{shown(guess)}</span> : <span className="opacity-0">{"\u00a0"}</span>}
                  </span>
                  <span
                    ref={(el) => void (targetCells.current[j] = el)}
                    className={cn("relative flex h-8 items-center justify-center gap-1 overflow-hidden rounded-[8px] px-2.5 text-[13px] whitespace-pre", j <= k ? "bg-[color-mix(in_oklab,var(--foreground)_4%,transparent)]" : "")}
                  >
                    {j <= k && beat.k === "sweep" && (
                      <span className="absolute inset-0 origin-left bg-[color-mix(in_oklab,var(--su-sd-target)_16%,transparent)]" style={{ transform: `scaleX(clamp(0, calc(var(--su-sd-sweep, 0) - ${j}), 1))` }} />
                    )}
                    {accepted && <Check className="relative size-3.5 animate-[su-sd-fade_var(--su-dur)_var(--su-ease-out)_backwards] text-emerald-700 motion-reduce:animate-none dark:text-emerald-400" />}
                    {targetHere && (
                      <span className="relative flex animate-[su-sd-fade_var(--su-dur)_var(--su-ease-out)_backwards] items-center gap-1 font-medium motion-reduce:animate-none">
                        {bonus ? <Plus className="size-3 text-(--su-sd-target)" /> : k > 0 && <X className="size-3 text-destructive" />}
                        {round && shown(round.target)}
                      </span>
                    )}
                  </span>
                </span>
              );
            })}
          </div>
          <p className="sr-only">
            {round && roundSettled && !ended
              ? `Round ${roundIndex + 1}: the draft proposed ${round.draft.length ? words(round.draft) : "nothing"}; the target accepted ${round.accepted}${round.accepted < round.draft.length ? ` and wrote ${shown(round.target)} instead` : ` and added ${shown(round.target)}`}.`
              : ""}
          </p>

          {/* Output */}
          <div className="mt-4 border-t border-border pt-4">
            <div className="flex items-baseline justify-between gap-2 text-[13px]">
              <span className="font-medium">{compare ? "Speculative" : "Output"}</span>
              <span className="text-[12px] text-muted-foreground tabular-nums">
                {stats.passes} {stats.passes === 1 ? "pass" : "passes"}
              </span>
            </div>
            <p className="mt-1.5 text-[14px] leading-7">
              <span className="sr-only">Output: {spoken}</span>
              {plan.answer.map((t, i) => (
                // The leading space stays outside the word, so a wrapped line never starts with it.
                <Fragment key={i}>
                  {t.startsWith(" ") && <span aria-hidden="true"> </span>}
                  <span ref={(el) => void (slots.current[i] = el)} aria-hidden="true" className={cn("inline-block border-b-2 whitespace-pre transition-opacity duration-(--su-dur-fast)", writer[i] === "draft" ? "border-(--su-sd-draft)" : "border-(--su-sd-target)", i < written ? "opacity-100" : "opacity-0")}>
                    {t.replace(/^ /, "")}
                  </span>
                </Fragment>
              ))}
            </p>
            {compare && (
              <div className="mt-3 animate-[su-sd-fade_var(--su-dur)_var(--su-ease-out)_backwards] motion-reduce:animate-none">
                <div className="flex items-baseline justify-between gap-2 text-[13px]">
                  <span className="font-medium">One token per pass</span>
                  <span className="text-[12px] text-muted-foreground tabular-nums">
                    {basePasses} {basePasses === 1 ? "pass" : "passes"}
                  </span>
                </div>
                <p className="mt-1.5 text-[14px] leading-7">
                  <span className="sr-only">Plain decoding: {baseCount ? words(plan.answer.slice(0, baseCount)) : "nothing yet"}</span>
                  {plan.answer.map((t, i) => (
                    <Fragment key={i}>
                      {t.startsWith(" ") && <span aria-hidden="true"> </span>}
                      <span aria-hidden="true" className={cn("inline-block border-b-2 border-(--su-sd-target) whitespace-pre", i < baseCount ? "opacity-100" : "opacity-0")}>
                        {t.replace(/^ /, "")}
                      </span>
                    </Fragment>
                  ))}
                </p>
              </div>
            )}
          </div>

          {/* Stats */}
          <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-4">
            {[
              { label: "Speed-up", value: Math.round(stats.speedup * 10), format: (v: number) => `${(v / 10).toFixed(1)}×`, spoken: `${stats.speedup.toFixed(1)} times` },
              { label: "Guesses kept", value: Math.round(stats.acceptance * 100), format: (v: number) => `${v}%`, spoken: `${Math.round(stats.acceptance * 100)} percent` },
              { label: "Tokens per check", value: Math.round(stats.tokensPerPass * 10), format: (v: number) => (v / 10).toFixed(1), spoken: stats.tokensPerPass.toFixed(1) },
            ].map((s) => (
              <div key={s.label} className="flex min-w-0 flex-col-reverse">
                <dt className="text-[12px] text-muted-foreground">{s.label}</dt>
                <dd className="text-[18px] font-semibold tabular-nums">
                  <span aria-hidden="true" className="inline-flex">
                    {stats.passes ? <Odometer value={s.value} format={s.format} /> : "–"}
                  </span>
                  <span className="sr-only">{stats.passes ? s.spoken : "none yet"}</span>
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}

      <div className="mt-4 grid gap-4">
        {!recorded && (
          <Slider label="Guess ahead" min={2} max={8} step={1} value={length} onValueChange={(v) => changeLength(v)} formatValue={(v) => `${v} tokens`} disabled={disabled} />
        )}
        <Switch checked={compare} onCheckedChange={changeCompare} label="Show plain decoding alongside" disabled={disabled} />
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
