"use client";

/**
 * Cards riding an ellipse: one rotation value sets every card's position, size and stacking. One rAF loop writes
 * transforms straight to the cards and only runs while something moves. Steps one card and holds, drags with a
 * snap, turns with the arrow keys and shrinks to fit any width. Autoplay stops on hover, focus, off screen, in a
 * hidden tab and with the Pause button; reduced motion leaves a still ring. shape="belt" drives the same rotation along
 * a curved conveyor that passes behind an object: cards smallest at the centre, swinging toward you at the sides.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

export interface RingReelItem {
  id: string;
  /** What a screen reader hears. */
  label: string;
  /** An image or live content; it fills the card. */
  content: ReactNode;
  /** Shows under the face on the front card only. */
  caption?: ReactNode;
}

export interface RingReelProps {
  items: RingReelItem[];
  /** Opacity of a card at the back of the ring (0 to 1). */
  backOpacity?: number;
  /** Words in the middle of the ring; hidden on a narrow ring. */
  centerLabel?: ReactNode;
  cardWidth?: number;
  cardHeight?: number;
  /** Scale of a card at the back of the ring (0.3 to 1). */
  minScale?: number;
  /** The ellipse's vertical radius as a share of the horizontal one. */
  radiusRatio?: number;
  /** How far the ring reaches across the stage (0.5 to 1). */
  spread?: number;
  /** Moves the ring's centre down (positive) or up, as a share of the card height. */
  centerOffset?: number;
  /** Fewest cards on the ring; items repeat whole until there are this many. */
  fill?: number;
  autoplay?: boolean;
  /** Time in ms a card stays at the front. */
  hold?: number;
  /** Cards per step. */
  stepBy?: number;
  drag?: boolean;
  keyboard?: boolean;
  paused?: boolean;
  /** The name of the carousel region. */
  label?: string;
  /** A ring (an ellipse, front card low and large) or a belt that passes behind `behind`, its far half hidden. Default "ring". */
  shape?: "ring" | "belt";
  /** Belt only: the object at the centre the cards pass behind. */
  behind?: ReactNode;
  /** Belt only: how far side cards turn to face the middle, in degrees. Default 34. */
  tilt?: number;
  className?: string;
}

const STEP_MS = 560;
const SNAP_MS = 280;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const inOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const outQ = (t: number) => 1 - (1 - t) * (1 - t);

export function RingReel({
  items,
  backOpacity = 0.15,
  centerLabel,
  cardWidth = 280,
  cardHeight = 360,
  minScale = 0.55,
  radiusRatio = 0.3,
  spread = 1,
  centerOffset = 0,
  fill,
  autoplay = true,
  hold = 2400,
  stepBy = 1,
  drag = true,
  keyboard = true,
  paused = false,
  label = "Gallery",
  shape = "ring",
  behind,
  tilt = 34,
  className,
}: RingReelProps) {
  const belt = shape === "belt";
  const fillTo = fill ?? (belt ? 14 : 8);
  const stageRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [width, setWidth] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [visible, setVisible] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [dragging, setDragging] = useState(false);
  // Null until the first paint has found the front card, so the live region starts empty.
  const [front, setFront] = useState<number | null>(null);

  const cards = useMemo(() => {
    const out: { item: RingReelItem; real: boolean; key: string }[] = [];
    const reps = Math.max(1, Math.ceil(fillTo / Math.max(1, items.length)));
    for (let k = 0; k < reps; k++) items.forEach((item) => out.push({ item, real: k === 0, key: `${item.id}-${k}` }));
    return out;
  }, [items, fillTo]);
  const N = cards.length;

  /* layout numbers */
  // A belt shows only its near half, so its cards may take more of the width.
  const fit = width > 0 ? Math.min(1, width / (belt ? 3.6 : 2.4) / cardWidth) : 1;
  const frontW = cardWidth * fit;
  const frontH = cardHeight * fit;
  const Rx = Math.max(0, (width / 2) * spread - frontW / 2);
  const Ry = Rx * radiusRatio;
  const mid = Ry + frontH / 2;
  const stageH = belt ? Math.round(frontH * 1.25 + Ry + Math.abs(centerOffset * cardHeight * fit)) : Math.round(2 * mid + centerOffset * cardHeight * fit);
  const shift = centerOffset * cardHeight * fit;
  const narrow = fit * 1 < 0.6 * 1 && width > 0 && fit < 0.6;

  const rot = useRef(0);
  const anim = useRef<{ from: number; to: number; t0: number; dur: number; ease: (t: number) => number } | null>(null);
  const raf = useRef(0);
  const geo = useRef({ Rx, Ry, mid, shift, fit, N, minScale, backOpacity, belt, tilt });
  useEffect(() => {
    geo.current = { Rx, Ry, mid, shift, fit, N, minScale, backOpacity, belt, tilt };
  });

  const paint = useCallback(() => {
    const g = geo.current;
    const r = rot.current;
    let nearest = 0;
    let best = 9;
    cardRefs.current.forEach((el, i) => {
      if (!el) return;
      let d = (((i - r) % g.N) + g.N) % g.N;
      if (d > g.N / 2) d -= g.N;
      const th = (2 * Math.PI * d) / g.N;
      const c = Math.cos(th);
      if (g.belt) {
        // The near half of the loop: the centre is farthest (behind the object), the sides come toward you.
        const sn = Math.sin(th);
        const near = 1 - Math.max(0, c);
        const s = (g.minScale + (1 - g.minScale) * Math.min(1, Math.abs(sn) * 1.08)) * g.fit;
        const op = c < 0 ? 0 : clamp((Math.PI / 2 - Math.abs(th)) / 0.32, 0, 1);
        el.style.transform = `translate3d(${(sn * g.Rx).toFixed(2)}px, ${(g.shift - c * g.Ry * 0.35).toFixed(2)}px, 0) translate(-50%, -50%) perspective(${(1400 * g.fit).toFixed(0)}px) rotateY(${(-sn * g.tilt).toFixed(2)}deg) scale(${s.toFixed(4)})`;
        el.style.zIndex = String(Math.round(400 * near));
        el.style.opacity = op.toFixed(3);
        el.style.visibility = op <= 0.001 ? "hidden" : "";
        if (Math.abs(d) < best) {
          best = Math.abs(d);
          nearest = i;
        }
        el.removeAttribute("data-front");
        return;
      }
      el.style.visibility = "";
      const t = (1 + c) / 2;
      const s = (g.minScale + (1 - g.minScale) * t) * g.fit;
      const op = g.backOpacity + (1 - g.backOpacity) * clamp(0.5 + 1.5 * c, 0, 1);
      el.style.transform = `translate3d(${(Math.sin(th) * g.Rx).toFixed(2)}px, ${(g.mid + g.shift + c * g.Ry).toFixed(2)}px, 0) translate(-50%, -50%) scale(${s.toFixed(4)})`;
      el.style.zIndex = String(Math.round(500 * (1 + c)));
      el.style.opacity = op.toFixed(3);
      if (Math.abs(d) < best) {
        best = Math.abs(d);
        nearest = i;
      }
      el.toggleAttribute("data-front", Math.abs(d) < 0.5);
    });
    if (labelRef.current) labelRef.current.style.top = `${g.mid + g.shift - 0.6 * g.Ry}px`;
    setFront((f) => (f === nearest ? f : nearest));
  }, []);

  /** Paints every frame until the animation ends. */
  const run = useCallback(() => {
    const tick = (now: number) => {
      raf.current = 0;
      const a = anim.current;
      if (a) {
        const t = clamp((now - a.t0) / a.dur, 0, 1);
        rot.current = a.from + (a.to - a.from) * a.ease(t);
        if (t >= 1) anim.current = null;
      }
      paint();
      if (anim.current) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [paint]);

  const goTo = useCallback(
    (to: number, dur: number, ease: (t: number) => number) => {
      if (reduced || dur === 0) {
        anim.current = null;
        rot.current = to;
        paint();
        return;
      }
      anim.current = { from: rot.current, to, t0: performance.now(), dur, ease };
      if (!raf.current) run();
    },
    [paint, reduced, run],
  );

  const stepTo = useCallback(
    (delta: number) => {
      const base = anim.current ? anim.current.to : Math.round(rot.current);
      goTo(base + delta, STEP_MS, inOut);
    },
    [goTo],
  );

  /* paint on layout change */
  useEffect(() => {
    paint();
  }, [paint, width, N, Rx, Ry, mid, shift, fit, minScale, backOpacity, belt, tilt]);

  /* observers */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    const vis = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => {
      ro.disconnect();
      io.disconnect();
      mq.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", vis);
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, []);

  /* autoplay */
  const playing = autoplay && !paused && !userPaused && !reduced;
  const holding = hover || focus || dragging || !visible || !tabVisible;
  useEffect(() => {
    if (!playing || holding) return;
    const id = window.setInterval(() => stepTo(stepBy), hold + STEP_MS);
    return () => window.clearInterval(id);
  }, [playing, holding, hold, stepBy, stepTo]);

  /* the live region names the front card */
  const announce = front === null ? "" : (cards[((front % N) + N) % N]?.item.label ?? "");

  /* drag */
  const dragState = useRef<{ x: number; r: number; moved: boolean } | null>(null);
  const perCard = Math.max(40, (2 * Math.PI * Math.max(Rx, 60)) / N);
  const onDown = (e: React.PointerEvent) => {
    if (!drag || e.button !== 0) return;
    anim.current = null;
    dragState.current = { x: e.clientX, r: rot.current, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = dragState.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 3) d.moved = true;
    rot.current = d.r - dx / perCard;
    paint();
  };
  const onUp = () => {
    if (!dragState.current) return;
    dragState.current = null;
    setDragging(false);
    goTo(Math.round(rot.current), SNAP_MS, outQ);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (!keyboard) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      stepTo(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepTo(-1);
    }
  };

  const showPause = autoplay && !paused && !reduced;

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label} data-su-ring-reel className={cn("relative w-full", className)}>
      <div
        ref={stageRef}
        tabIndex={0}
        aria-label={`${label}. Use the left and right arrow keys to turn it.`}
        onKeyDown={onKey}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className={cn("relative select-none overflow-hidden rounded-2xl touch-pan-y focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", drag && "cursor-grab active:cursor-grabbing")}
      >
        <div className="relative w-full" style={belt && behind ? { minHeight: stageH } : { height: stageH }}>
          {belt && behind && (
            <div data-su-ring-behind className="pointer-events-none relative z-[1000] grid place-items-center py-5" style={{ minHeight: stageH, transform: shift ? `translateY(${shift}px)` : undefined }}>
              {behind}
            </div>
          )}
          {centerLabel && !narrow && !belt && (
            <div ref={labelRef} data-su-ring-label className="pointer-events-none absolute inset-x-0 z-[500] flex -translate-y-1/2 items-center justify-center px-6 text-center">
              <span className="max-w-[16ch] text-balance text-xl font-semibold tracking-tight [text-shadow:0_0_18px_var(--background),0_0_6px_var(--background)] sm:text-4xl">{centerLabel}</span>
            </div>
          )}
          {cards.map((c, i) => {
            const idx = items.indexOf(c.item) + 1;
            return (
              <div
                key={c.key}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                role={c.real ? "group" : undefined}
                aria-roledescription={c.real ? "slide" : undefined}
                aria-label={c.real ? `${idx} of ${items.length}: ${c.item.label}` : undefined}
                aria-hidden={c.real ? undefined : true}
                inert={c.real ? undefined : true}
                className={cn("group/card absolute left-1/2 flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-lg will-change-transform", belt ? "top-1/2" : "top-0")}
                style={{ width: cardWidth, height: cardHeight }}
              >
                <div className="min-h-0 flex-1 overflow-hidden">{c.item.content}</div>
                {c.item.caption && (
                  <div className="flex-none border-t border-border bg-card px-3 py-2.5 text-[13px] font-semibold opacity-0 transition-opacity duration-200 group-data-[front]/card:opacity-100 motion-reduce:transition-none">
                    {c.item.caption}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {announce}
      </span>
      {showPause && (
        <div className="mt-2.5 flex justify-center">
          <button
            type="button"
            aria-pressed={userPaused}
            onClick={() => setUserPaused((v) => !v)}
            className="inline-flex h-[34px] items-center gap-[7px] rounded-full border border-border bg-card px-[11.5px] text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className="size-3.5">
              {userPaused ? <path d="M5 3.5v9l7.5-4.5z" /> : <path d="M4.5 3h2.5v10H4.5zM9 3h2.5v10H9z" />}
            </svg>
            {userPaused ? "Play" : "Pause"}
          </button>
        </div>
      )}
    </div>
  );
}
