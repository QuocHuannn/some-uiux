"use client";
/** @registry name="prize-wheel" type="ui" title="Prize Wheel" description="A spinning prize wheel for loyalty perks and giveaways. Flick the face or press the hub: the wheel keeps the speed of the throw, slows on friction, and a springy pointer clicks over every peg before it settles on a weighted, seeded result. The prize then opens in a card with its code, and the chance of every prize stays listed." */

/*
 * Prize Wheel. One rAF loop owns three numbers: the wheel angle, the pointer bend and the bend speed. It writes
 * them straight to the DOM (a composited rotate on the face, an SVG rotate on the pointer) and stops as soon as the
 * wheel rests and the pointer spring settles. State changes twice per spin: at the throw and at the landing.
 *
 * The prize is drawn when the spin starts (by odds, from a seeded generator, or from drawIndex), and the travel is
 * the landing spot of that prize nearest to the distance the throw would carry, so a flick leaves the hand at its own
 * speed. The angle follows 1 - (1 - t)^3, so the speed decays without a seam and the last pegs crawl past.
 *
 * The pointer hangs on the right edge. A peg moving under its tip pushes it (a hard constraint), it bends up to 28°,
 * the peg slips past and a hard spring with little damping flicks it home, overshooting a few times. Each frame is
 * cut into small slices of wheel travel for the collision, so even the fastest throw cannot tunnel a peg through it.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion, releaseVelocity } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";

export interface PrizeWheelSegment {
  /** Stable id; defaults to the name. */
  id?: string;
  /** Printed on the face. About 12 characters fit. */
  name: string;
  /** Short line under the prize in the result card. */
  note?: string;
  /** Redeem code, shown with a copy button. */
  code?: string;
  /** Relative odds against the other slices. Default 1. */
  odds?: number;
  /** Tints the slice and its dot in the list: the rare one worth pointing at. */
  highlight?: boolean;
}

export interface PrizeWheelLabels {
  spin?: string;
  spinning?: string;
  claimed?: string;
  again?: string;
  won?: string;
  chances?: string;
  hint?: string;
  weak?: string;
  copy?: string;
  copied?: string;
}

export interface PrizeWheelProps {
  /** Prizes clockwise from the top, 2 to 12. */
  segments: PrizeWheelSegment[];
  /** Heading next to the wheel. */
  title?: string;
  /** One line under the heading. */
  description?: string;
  /** Seed for the built-in weighted draw. The same seed gives the same sequence of prizes. Default 1. */
  seed?: number;
  /** Gives the prize index for a new spin, e.g. one your server drew. Overrides the built-in draw. */
  drawIndex?: (spin: number, segments: PrizeWheelSegment[]) => number;
  /** Called when the wheel comes to rest, one call per spin. */
  onLand?: (index: number, segment: PrizeWheelSegment) => void;
  /** One spin only: the hub reads Claimed afterwards and Spin again is hidden. */
  singleSpin?: boolean;
  /** Hides the list of chances. */
  hideChances?: boolean;
  /** Visible words, for localisation. */
  labels?: PrizeWheelLabels;
  /** Accessible name of the wheel. Default "Prize wheel". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

const WORDS: Required<PrizeWheelLabels> = {
  spin: "Spin",
  spinning: "Spinning",
  claimed: "Claimed",
  again: "Spin again",
  won: "You got",
  chances: "Chances",
  hint: "Throw the wheel, or press Spin.",
  weak: "Too gentle. Give it a harder throw.",
  copy: "Copy code",
  copied: "Copied",
};

/* Geometry, in the -100…100 viewBox. Angles are degrees clockwise from the top. */
const FACE_R = 88;
const PEG_R = 85;
const LABEL_R = 57;
const POINTER_AT = 90; // the pointer sits at 3 o'clock
/* Pointer collision, in wheel degrees: the tip covers ±TIP around its rest line, and one degree of bend moves it by
   TIP_GAIN wheel degrees, so a peg slips past at MAX_BEND. */
const TIP = 3.5;
const MAX_BEND = 28;
const TIP_GAIN = (2 * TIP) / MAX_BEND;
const STIFF = 1100;
const DAMP = 16;
/* Throws, in degrees per ms. */
const WEAK = 0.3;
const MAX_SPEED = 3;
const BUTTON_SPEED = 1.25;
const MIN_TRAVEL = 720;

const rad = (deg: number) => (deg * Math.PI) / 180;
/** Rounded: browsers work out sin and cos with different last digits, and the server's drawing must match theirs. */
const round = (n: number) => Math.round(n * 1000) / 1000;
const polar = (r: number, deg: number) => [round(r * Math.sin(rad(deg))), round(-r * Math.cos(rad(deg)))] as const;
const mod = (n: number, m: number) => ((n % m) + m) % m;
const wrap180 = (deg: number) => mod(deg + 180, 360) - 180;

/** mulberry32: a tiny seeded generator, so the same seed draws the same prizes. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Weighted pick from a uniform number in [0, 1). */
export function drawWeighted(weights: number[], u: number): number {
  const total = weights.reduce((s, w) => s + w, 0);
  let x = u * total;
  for (let i = 0; i < weights.length; i++) {
    x -= weights[i];
    if (x < 0) return i;
  }
  return weights.length - 1;
}

/** Chance as shown in the list: whole percent, one decimal under 10%, "<0.1%" below that. */
export function formatChance(p: number): string {
  if (p <= 0) return "0%";
  if (p < 0.001) return "<0.1%";
  if (p < 0.1) return `${(p * 100).toFixed(1).replace(/\.0$/, "")}%`;
  return `${Math.round(p * 100)}%`;
}

const slicePath = (a0: number, a1: number) => {
  const [x0, y0] = polar(FACE_R, a0);
  const [x1, y1] = polar(FACE_R, a1);
  return `M0 0L${x0.toFixed(2)} ${y0.toFixed(2)}A${FACE_R} ${FACE_R} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}Z`;
};

interface Spin {
  from: number;
  travel: number; // signed
  duration: number;
  start: number;
  winner: number;
  wind: number; // ms of wind-up before a button spin
}

type Phase = "ready" | "spinning" | "won";

export function PrizeWheel({ segments, title, description, seed = 1, drawIndex, onLand, singleSpin = false, hideChances = false, labels, label = "Prize wheel", className, style }: PrizeWheelProps) {
  const words = { ...WORDS, ...labels };
  const n = segments.length;
  const span = 360 / n;
  const weights = segments.map((s) => Math.max(0, s.odds ?? 1));
  const total = weights.reduce((s, w) => s + w, 0) || 1;
  const chances = weights.map((w) => w / total);

  const [phase, setPhase] = useState<Phase>("ready");
  const [winner, setWinner] = useState<number | null>(null);
  const [weak, setWeak] = useState(false);
  const [announce, setAnnounce] = useState("");
  const headingId = useId();

  const faceRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<SVGGElement>(null);
  const hubRef = useRef<HTMLButtonElement>(null);

  // Live physics, never rendered: angle (deg), bend (deg) and its speed (deg/s), the current spin, the drag.
  // With two slices a label would sit under the pointer at rest; start with the pointer on a peg instead.
  const rest = n === 1 || n === 2 ? POINTER_AT : 0;
  const angle = useRef(rest);
  const seen = useRef(rest); // the angle the pointer collision last saw
  const bend = useRef(0);
  const bendV = useRef(0);
  const spin = useRef<Spin | null>(null);
  const drag = useRef<{ id: number; last: number; samples: { x: number; t: number }[] } | null>(null);
  const raf = useRef(0);
  // The frame callback goes through a ref, so tick can schedule itself.
  const loop = useRef<(now: number) => void>(() => {});
  const lastT = useRef(0);
  const spins = useRef(0);
  const visible = useRef(true);
  const latest = useRef({ segments, drawIndex, onLand, seed, words, weights });
  useEffect(() => {
    latest.current = { segments, drawIndex, onLand, seed, words, weights };
  });

  const paint = useCallback(() => {
    if (faceRef.current) faceRef.current.style.transform = `rotate(${angle.current.toFixed(3)}deg)`;
    // Bent by a clockwise wheel, the tip is pushed down: a negative SVG rotation about the pivot.
    pointerRef.current?.setAttribute("transform", `rotate(${(-bend.current).toFixed(2)} 99 0)`);
  }, []);
  // The slices can come after mount: a wheel nobody touched yet rests where they need it.
  useLayoutEffect(() => {
    if (spins.current || spin.current || drag.current) return;
    angle.current = seen.current = rest;
    paint();
  }, [rest, paint]);

  const finish = useCallback((s: Spin) => {
    spin.current = null;
    angle.current = s.from + s.travel;
    const { segments: segs, onLand: cb, words: w } = latest.current;
    const seg = segs[s.winner];
    // The slices changed under a running wheel and this one is gone: nobody won, spin again.
    if (!seg) return setPhase("ready");
    setPhase("won");
    setWinner(s.winner);
    setAnnounce(`${w.won} ${seg.name}.${seg.note ? ` ${seg.note}.` : ""}${seg.code ? ` Code ${seg.code.split("").join(" ")}.` : ""}`);
    cb?.(s.winner, seg);
  }, []);

  /** Moves the wheel from `prev` to `next` in substeps, letting pegs push the pointer, and integrates its spring. */
  const stepPointer = useCallback(
    (prev: number, next: number, dt: number) => {
      const delta = next - prev;
      const steps = Math.min(32, Math.max(2, Math.ceil(Math.abs(delta) / 1.5)));
      const h = dt / steps;
      const dir = Math.sign(delta);
      for (let i = 1; i <= steps; i++) {
        const a = prev + (delta * i) / steps;
        let b = bend.current;
        let v = bendV.current;
        v += (-STIFF * b - DAMP * v) * h;
        b += v * h;
        if (dir !== 0) {
          // Pegs sit on the slice borders. δ is the peg's place relative to the pointer line, in its direction of travel.
          let need = 0;
          for (let k = 0; k < n; k++) {
            const d = wrap180(k * span + a - POINTER_AT) * dir;
            if (d > -TIP && d < TIP) need = Math.max(need, (d + TIP) / TIP_GAIN);
          }
          const signed = need * dir;
          if (need > 0 && (dir > 0 ? b < signed : b > signed)) {
            v = h > 0 ? (signed - b) / h : 0;
            v = Math.max(-2400, Math.min(2400, v));
            b = signed;
          }
        }
        bend.current = Math.max(-MAX_BEND, Math.min(MAX_BEND, b));
        bendV.current = v;
      }
    },
    [n, span],
  );

  const tick = useCallback(
    (now: number) => {
      raf.current = 0;
      const dt = Math.min(0.05, Math.max(0, (now - (lastT.current || now)) / 1000));
      lastT.current = now;
      const prev = seen.current;
      const s = spin.current;
      if (s) {
        if (!visible.current) {
          finish(s);
        } else {
          const t = now - s.start;
          if (t < s.wind) {
            // Wind-up of a pressed spin: a short ease back against the direction of travel.
            const u = t / s.wind;
            angle.current = s.from - Math.sign(s.travel) * 9 * (0.5 - 0.5 * Math.cos(Math.PI * u));
          } else {
            const u = Math.min(1, (t - s.wind) / s.duration);
            const back = s.wind ? Math.sign(s.travel) * 9 : 0;
            // From the wound-back angle, decay on 1 - (1 - t)^3.
            const eased = 1 - Math.pow(1 - u, 3);
            angle.current = s.from - back + (s.travel + back) * eased;
            if (u >= 1) finish(s);
          }
        }
      }
      stepPointer(prev, angle.current, dt);
      seen.current = angle.current;
      if (prefersReducedMotion()) {
        bend.current = 0;
        bendV.current = 0;
      }
      paint();
      const resting = Math.abs(bend.current) < 0.05 && Math.abs(bendV.current) < 0.5;
      if (spin.current || drag.current || !resting) {
        raf.current = requestAnimationFrame((t) => loop.current(t));
      } else {
        bend.current = 0;
        bendV.current = 0;
        lastT.current = 0;
        paint();
      }
    },
    [finish, paint, stepPointer],
  );

  useEffect(() => {
    loop.current = tick;
  }, [tick]);
  const wake = useCallback(() => {
    if (!raf.current) raf.current = requestAnimationFrame((t) => loop.current(t));
  }, []);

  useEffect(() => {
    paint();
    return () => cancelAnimationFrame(raf.current);
  }, [paint]);

  // Off screen a running spin jumps to its end, so no loop works for nobody. Hidden tabs pause rAF on their own.
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => {
      visible.current = e.isIntersecting;
      if (!e.isIntersecting && spin.current) wake();
    });
    io.observe(el);
    return () => io.disconnect();
  }, [wake]);

  const locked = singleSpin && phase === "won";
  const busy = phase === "spinning";

  /** Starts a spin at `speed` deg/ms (signed). `pressed` spins wind up first. */
  const start = (speed: number, pressed: boolean) => {
    if (spin.current || locked || n < 2) return;
    const { segments: segs, drawIndex: pick, seed: sd, weights: ws } = latest.current;
    const index = spins.current++;
    const rand = seeded(sd * 7919 + index * 104729);
    const drawn = pick ? pick(index, segs) : drawWeighted(ws, rand());
    const win = Math.min(segs.length - 1, Math.max(0, Math.round(drawn)));
    // Land somewhere inside the slice, never on a peg.
    const local = win * span + span * (0.22 + 0.56 * rand());
    const dir = speed < 0 ? -1 : 1;
    const v = Math.min(MAX_SPEED, Math.abs(speed));
    const from = angle.current;
    const target = POINTER_AT - local;
    if (prefersReducedMotion()) {
      const s: Spin = { from, travel: mod(target - from, 360), duration: 0, start: 0, winner: win, wind: 0 };
      setWeak(false);
      finish(s);
      seen.current = angle.current;
      paint();
      return;
    }
    // Distance the throw would carry with this easing: v0 = 3D / T. T grows with the speed of the throw.
    const T0 = Math.min(6400, Math.max(3200, 2600 + v * 1500));
    const natural = Math.max(MIN_TRAVEL, (v * T0) / 3);
    const first = dir > 0 ? mod(target - from, 360) : mod(from - target, 360);
    const turns = Math.max(0, Math.round((natural - first) / 360));
    let travel = first + turns * 360;
    if (travel < MIN_TRAVEL) travel += Math.ceil((MIN_TRAVEL - travel) / 360) * 360;
    const duration = Math.min(7200, Math.max(2600, (3 * travel) / v));
    spin.current = { from, travel: travel * dir, duration, start: performance.now(), winner: win, wind: pressed ? 200 : 0 };
    lastT.current = 0;
    setWeak(false);
    setPhase("spinning");
    setWinner(null);
    setAnnounce(latest.current.words.spinning);
    wake();
  };

  const onHub = () => {
    if (busy || locked) return;
    start(BUTTON_SPEED, true);
  };

  const pointerAngle = (e: ReactPointerEvent) => {
    const r = stageRef.current!.getBoundingClientRect();
    return (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180) / Math.PI;
  };

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (spin.current || locked || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const a = pointerAngle(e);
    drag.current = { id: e.pointerId, last: a, samples: [{ x: angle.current, t: e.timeStamp }] };
    setWeak(false);
    wake();
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const a = pointerAngle(e);
    angle.current += wrap180(a - d.last);
    d.last = a;
    d.samples.push({ x: angle.current, t: e.timeStamp });
    if (d.samples.length > 24) d.samples.shift();
    wake();
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const v = releaseVelocity(d.samples, e.timeStamp, 100);
    if (e.type === "pointerup" && Math.abs(v) >= WEAK) start(v, false);
    else if (e.type === "pointerup" && d.samples.length > 2) {
      setWeak(true);
      setAnnounce(latest.current.words.weak);
    }
    wake();
  };

  const won = winner !== null ? segments[winner] : null;
  const wheelLabel = `${label}: ${segments.map((s, i) => `${s.name} ${formatChance(chances[i])}`).join(", ")}`;
  const hubText = locked ? words.claimed : busy ? words.spinning : words.spin;

  return (
    <section
      data-slot="prize-wheel"
      aria-labelledby={title ? headingId : undefined}
      aria-label={title ? undefined : label}
      className={cn("@container w-full min-w-0 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-6", className)}
      style={style}
    >
      <div className="flex flex-col items-center gap-6 @[600px]:flex-row @[600px]:items-start">
        <div ref={stageRef} className="relative aspect-square w-full max-w-[300px] flex-none select-none">
          {/* The face rotates as one composited layer; the pointer and hub stay put above it. */}
          <div
            role="img"
            aria-label={wheelLabel}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onLostPointerCapture={onUp}
            // Clipped to its circle: the corners of the turning square would otherwise widen the page mid-spin.
            className={cn("absolute inset-0 touch-none overflow-hidden rounded-full", locked || busy ? "cursor-default" : "cursor-grab active:cursor-grabbing")}
          >
            <div ref={faceRef} className="absolute inset-0 will-change-transform">
              <svg viewBox="-100 -100 200 200" className="size-full overflow-visible" aria-hidden>
                <circle r={97} className="fill-muted stroke-border" strokeWidth={1} />
                <circle r={FACE_R + 1.5} className="fill-border" />
                {segments.map((s, i) => {
                  const a0 = i * span;
                  const isWon = winner === i && phase === "won";
                  return (
                    <path
                      key={s.id ?? `${s.name}-${i}`}
                      d={slicePath(a0, a0 + span)}
                      className={cn("stroke-border transition-[fill] duration-300 motion-reduce:transition-none", isWon ? "fill-primary" : s.highlight ? "fill-primary/15" : i % 2 ? "fill-muted" : "fill-background")}
                      strokeWidth={0.75}
                    />
                  );
                })}
                {segments.map((s, i) => {
                  const mid = i * span + span / 2;
                  const [x, y] = polar(LABEL_R, mid);
                  const isWon = winner === i && phase === "won";
                  // Text runs along the radius; slices on the left half are flipped so no label reads upside down.
                  const rot = mid <= 180 ? mid - 90 : mid + 90;
                  return (
                    <text
                      key={`${s.id ?? s.name}-${i}-t`}
                      x={x}
                      y={y}
                      transform={`rotate(${rot.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)})`}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={n > 10 ? 7 : 8.5}
                      className={cn("font-medium", isWon ? "fill-primary-foreground" : "fill-foreground")}
                    >
                      {s.name}
                    </text>
                  );
                })}
                {segments.map((_, i) => {
                  const [x, y] = polar(PEG_R, i * span);
                  return <circle key={`peg-${i}`} cx={x} cy={y} r={2.1} className="fill-background stroke-muted-foreground/60" strokeWidth={0.8} />;
                })}
              </svg>
            </div>
          </div>
          {/* Pointer: pivots just outside the rim at 3 o'clock, tip reaching over the pegs. */}
          <svg viewBox="-100 -100 200 200" className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden>
            <g ref={pointerRef}>
              <path d="M78.5 0 L97 -5.5 Q103 -5.5 103 0 Q103 5.5 97 5.5 Z" className="fill-foreground" />
              <circle cx={99} cy={0} r={2} className="fill-background" />
            </g>
          </svg>
          <button
            ref={hubRef}
            type="button"
            onClick={onHub}
            aria-disabled={busy || locked || undefined}
            className={cn(
              "absolute top-1/2 left-1/2 grid size-[27%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-border bg-background text-sm font-semibold text-foreground shadow-md",
              "transition-[scale,background-color] duration-150 not-aria-disabled:hover:bg-muted not-aria-disabled:active:scale-95 aria-disabled:cursor-default motion-reduce:transition-none",
              focusRing,
            )}
          >
            <span className="px-1 text-center leading-tight">{hubText}</span>
          </button>
        </div>

        <div className="flex w-full min-w-0 flex-col gap-4">
          {won ? (
            <div key={`won-${winner}`} className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4 [animation:su-prize-wheel-card_420ms_cubic-bezier(.22,1,.36,1)_both] motion-reduce:animate-none">
              <div className="flex flex-col gap-1">
                <p className="text-xs font-medium text-muted-foreground">{words.won}</p>
                <p className="text-xl font-semibold tracking-tight text-pretty">{won.name}</p>
                {won.note ? <p className="text-sm text-muted-foreground text-pretty">{won.note}</p> : null}
              </div>
              {won.code ? (
                <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-dashed border-border px-3 py-2">
                  <code className="min-w-0 truncate font-mono text-sm tracking-wider">{won.code}</code>
                  <CopyButton value={won.code} label={words.copy} copiedLabel={words.copied} size="sm" />
                </div>
              ) : null}
              {!singleSpin ? (
                <Button
                  variant="secondary"
                  size="sm"
                  className="self-start"
                  onClick={() => {
                    // The card leaves while the wheel spins: keep focus on the hub instead of losing it to the page.
                    hubRef.current?.focus();
                    start(BUTTON_SPEED, true);
                  }}
                >
                  {words.again}
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {title ? (
                <h3 id={headingId} className="text-lg font-semibold tracking-tight text-pretty">
                  {title}
                </h3>
              ) : null}
              {description ? <p className="text-sm text-muted-foreground text-pretty">{description}</p> : null}
              <p className={cn("mt-1 text-sm text-pretty", weak ? "text-foreground" : "text-muted-foreground")}>{weak ? words.weak : words.hint}</p>
            </div>
          )}

          {!hideChances ? (
            <div className="flex flex-col gap-1.5">
              <p className="text-xs font-medium text-muted-foreground">{words.chances}</p>
              <ul className="grid grid-cols-1 gap-x-6 @[420px]:grid-cols-2">
                {segments.map((s, i) => {
                  const isWon = winner === i && phase === "won";
                  return (
                    <li key={s.id ?? `${s.name}-${i}`} className={cn("flex items-center justify-between gap-3 border-b border-border py-1.5 text-sm", isWon ? "font-medium text-foreground" : "text-muted-foreground")}>
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span aria-hidden className={cn("size-2 flex-none rounded-full", isWon ? "bg-primary" : s.highlight ? "bg-primary/40" : "bg-border")} />
                        <span className="truncate">{s.name}</span>
                        {isWon ? <span className="sr-only">, won</span> : null}
                      </span>
                      <span className="flex-none tabular-nums">{formatChance(chances[i])}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}

export default PrizeWheel;
