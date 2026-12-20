"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */
/**
 * Turntable Viewer. A product card built around a frame sequence: N renders of one revolution, drawn on a canvas.
 * The angle is a float in frames; the canvas shows frame floor(angle) with the following frame on top at an alpha
 * equal to the fraction, which hides the steps between 40 renders. Pointer, touch and keys write the angle; a release
 * keeps its speed and decays, then a spring rounds it. Finishes are parallel sequences, so a swap keeps the angle.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, prefersReducedMotion, releaseVelocity, type SpringHandle } from "@/lib/some-uiux/motion";
import { Button } from "../button";

export interface TurntableFinish {
  id: string;
  /** Shown beside the swatches and in the button's confirmation. */
  name: string;
  /** Describes the product in this finish, on the first frame's image. */
  alt: string;
  /** One full turn, frame 0 first, every finish with the same count, start angle and direction (clockwise from above). */
  frames: string[];
  /** CSS background for the round swatch, e.g. a colour or a radial-gradient that hints at the glaze. */
  swatch: string;
}

export interface TurntableView {
  /** Angle in degrees where this view is centred (0 = frame 0). */
  at: number;
  label: string;
}

export interface TurntableProduct {
  name: string;
  price: string;
  /** One or two sentences under the name. */
  blurb?: string;
  /** A short line above the name, e.g. the material and size. */
  eyebrow?: string;
  /** Up to four short facts in a row. */
  facts?: { label: string; value: string }[];
}

export interface TurntableViewerProps {
  product: TurntableProduct;
  finishes: TurntableFinish[];
  /** Chosen finish, controlled. */
  finish?: string;
  /** Finish at first render, uncontrolled. Default the first. */
  defaultFinish?: string;
  onFinishChange?: (id: string) => void;
  /** Names for the sides, read out with the angle. Default Front, Right, Back, Left. */
  views?: TurntableView[];
  /** One slow turn the first time the card is on screen with its frames loaded. Never plays under reduced motion, nor after the first touch, key or drag. Default true. */
  spin?: boolean;
  /** Called by the main button with the chosen finish. */
  onAdd?: (finishId: string) => void;
  /** Text on the main button. Default "Add to order". */
  addLabel?: string;
  className?: string;
}

const DEFAULT_VIEWS: TurntableView[] = [
  { at: 0, label: "Front" },
  { at: 90, label: "Right" },
  { at: 180, label: "Back" },
  { at: 270, label: "Left" },
];

const mod = (n: number, m: number) => ((n % m) + m) % m;

// Module-level cache keyed by URL: decode() once, then any viewer can draw the image synchronously.
const cache = new Map<string, Promise<HTMLImageElement | null>>();
const ready = new Map<string, HTMLImageElement>();
function load(url: string) {
  let p = cache.get(url);
  if (!p) {
    const img = new Image();
    img.src = url;
    p = img.decode().then(
      () => (ready.set(url, img), img),
      () => null,
    );
    cache.set(url, p);
  }
  return p;
}
/** URLs by index from `from`, alternating: from, from+1, from-1, from+2, from-2 … (wrapped, no repeats). */
function loadOrder(frames: string[], from: number) {
  const n = frames.length;
  const out: string[] = [];
  for (let k = 0; k <= n / 2; k++) {
    for (const i of k === 0 ? [from] : [from + k, from - k]) {
      const url = frames[mod(i, n)];
      if (url && !out.includes(url)) out.push(url);
    }
  }
  return out;
}

/** Turns per stage width of drag. */
const TURN_PER_WIDTH = 0.6;
/** Coasting friction: speed falls by e every this many ms. */
const COAST_MS = 320;
const SPIN_MS = 2600;
const EDGE_FADE = "[mask-image:linear-gradient(to_right,transparent,#000_7%,#000_93%,transparent)]";

export function TurntableViewer({ product, finishes, finish, defaultFinish, onFinishChange, views = DEFAULT_VIEWS, spin = true, onAdd, addLabel = "Add to order", className }: TurntableViewerProps) {
  const [inner, setInner] = useState(defaultFinish ?? finishes[0]?.id ?? "");
  const chosenId = finish ?? inner;
  const chosen = finishes.find((f) => f.id === chosenId) ?? finishes[0];
  const frames = chosen?.frames ?? [];
  const n = Math.max(1, frames.length);

  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const snapshot = useRef<HTMLCanvasElement>(null);
  // The angle in frames (unbounded float). Every draw, key, drag and spin writes it.
  const turn = useRef(0);
  const settle = useRef<SpringHandle | null>(null);
  const raf = useRef(0);
  const touched = useRef(false);
  const [shownFrame, setShownFrame] = useState(0);
  const [moved, setMoved] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  // Frames start loading only when the card comes within a screen of the viewport.
  const [near, setNear] = useState(false);
  const hintId = useId();
  const framesRef = useRef(frames);
  useLayoutEffect(() => {
    framesRef.current = frames;
  });

  /** Draws frame floor(t), then frame floor(t)+1 over it at globalAlpha = t - floor(t). */
  const draw = () => {
    const c = canvas.current;
    const list = framesRef.current;
    const count = list.length;
    if (!c || !count) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const t = mod(turn.current, count);
    const a = Math.floor(t);
    const frac = t - a;
    const first = ready.get(list[a] ?? "");
    const second = ready.get(list[(a + 1) % count] ?? "");
    if (!first) return;
    const box = c.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(box.width * dpr);
    const h = Math.round(box.height * dpr);
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    ctx.drawImage(first, 0, 0, w, h);
    if (second && frac > 0.001) {
      ctx.globalAlpha = frac;
      ctx.drawImage(second, 0, 0, w, h);
      ctx.globalAlpha = 1;
    }
    const whole = mod(Math.round(t), count);
    setShownFrame(whole);
    setDrawn(true);
  };
  const drawRef = useRef(draw);
  useLayoutEffect(() => {
    drawRef.current = draw;
  });

  const stopLoops = () => {
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    settle.current?.stop();
  };

  useEffect(() => {
    const el = stage.current;
    if (!el || near) return;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "100% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  /** The other finishes, so a pick draws at once: on idle after the chosen one, or as soon as the swatches are approached. */
  const warmOthers = () => {
    for (const f of finishes) if (f.id !== chosen?.id) for (const u of f.frames) void load(u);
  };
  const warmRef = useRef(warmOthers);
  useLayoutEffect(() => {
    warmRef.current = warmOthers;
  });

  // Chosen finish: the frame at the current angle, then the rest in loadOrder.
  useEffect(() => {
    if (!near) return;
    let alive = true;
    let idle = 0;
    const [firstUrl, ...rest] = loadOrder(frames, Math.round(mod(turn.current, n)));
    const one = (u: string) =>
      load(u).then(() => {
        if (alive) drawRef.current();
      });
    void (firstUrl ? one(firstUrl) : Promise.resolve())
      .then(() => Promise.all(rest.map(one)))
      .then(() => {
        if (!alive) return;
        const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 300));
        idle = ric(() => warmRef.current());
      });
    return () => {
      alive = false;
      (window.cancelIdleCallback ?? window.clearTimeout)(idle);
    };
  }, [chosen?.id, near]); // eslint-disable-line react-hooks/exhaustive-deps

  // Redraw on resize.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => drawRef.current());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    settle.current = createSpring(0, {
      config: { stiffness: 260, damping: 30, rest: 0.002 },
      onUpdate: (v) => {
        turn.current = v;
        drawRef.current();
      },
    });
    return () => {
      settle.current?.stop();
      cancelAnimationFrame(raf.current);
    };
  }, []);

  const markTouched = () => {
    if (!touched.current) {
      touched.current = true;
      setMoved(true);
    }
  };

  /** Lands on frame `target` (a whole number): at once from the keyboard or with reduced motion, else on a soft spring. */
  const landOn = (target: number, instant: boolean) => {
    stopLoops();
    if (instant || prefersReducedMotion()) {
      settle.current?.jump(target);
      return;
    }
    settle.current?.jump(turn.current);
    settle.current?.set(target);
  };

  // One slow turn the first time the card is on screen with frames ready.
  useEffect(() => {
    if (!spin || !drawn || touched.current || prefersReducedMotion()) return;
    const el = stage.current;
    if (!el) return;
    let started = false;
    const io = new IntersectionObserver((entries) => {
      if (started || touched.current || !entries.some((e) => e.isIntersecting)) return;
      started = true;
      io.disconnect();
      const from = turn.current;
      let elapsed = 0;
      let last = performance.now();
      const frame = (now: number) => {
        if (touched.current) return;
        elapsed += Math.min(64, now - last);
        last = now;
        const t = Math.min(1, elapsed / SPIN_MS);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        turn.current = from + eased * framesRef.current.length;
        drawRef.current();
        if (t < 1) raf.current = requestAnimationFrame(frame);
        else {
          raf.current = 0;
          turn.current = Math.round(turn.current);
          settle.current?.jump(turn.current);
        }
      };
      raf.current = requestAnimationFrame(frame);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, [spin, drawn]);

  /* Drag, swipe and coast. */
  const drag = useRef<{ id: number; x: number; from: number; samples: { x: number; t: number }[]; live: boolean } | null>(null);
  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    drag.current = { id: e.pointerId, x: e.clientX, from: turn.current, samples: [{ x: e.clientX, t: e.timeStamp }], live: false };
  };
  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.live) {
      if (Math.abs(dx) < 4) return;
      d.live = true;
      d.from = turn.current;
      d.x = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
      stopLoops();
      markTouched();
      setDragging(true);
    }
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 8) d.samples.shift();
    const width = e.currentTarget.clientWidth || 1;
    // Frames count up as the front of the object moves right, so it turns the way the hand moves.
    turn.current = d.from + ((e.clientX - d.x) / width) * TURN_PER_WIDTH * framesRef.current.length;
    settle.current?.jump(turn.current);
    drawRef.current();
  };
  const onPointerUp = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.live) return;
    setDragging(false);
    const width = e.currentTarget.clientWidth || 1;
    const count = framesRef.current.length;
    // v in frames per ms. Each frame multiplies it by exp(-dt / COAST_MS); below a small speed a spring takes over and
    // rounds the angle, starting from the same velocity.
    let v = (releaseVelocity(d.samples, e.timeStamp) / width) * TURN_PER_WIDTH * count;
    if (prefersReducedMotion() || Math.abs(v) < 0.004) return landOn(Math.round(turn.current), false);
    let last = performance.now();
    const coast = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      turn.current += v * dt;
      v *= Math.exp(-dt / COAST_MS);
      drawRef.current();
      if (Math.abs(v) < 0.006) {
        raf.current = 0;
        const target = Math.round(turn.current + v * COAST_MS);
        settle.current?.jump(turn.current);
        settle.current?.set(target, { velocity: v * 1000 });
        return;
      }
      raf.current = requestAnimationFrame(coast);
    };
    raf.current = requestAnimationFrame(coast);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const count = framesRef.current.length;
    const at = Math.round(settle.current?.running ? settle.current.target : turn.current);
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") next = at + 1;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = at - 1;
    else if (e.key === "PageUp") next = at + Math.round(count / 4);
    else if (e.key === "PageDown") next = at - Math.round(count / 4);
    else if (e.key === "Home") next = at - mod(at, count);
    else if (e.key === "End") next = at - mod(at, count) + Math.round(count / 2);
    if (next === null) return;
    e.preventDefault();
    markTouched();
    landOn(next, true);
  };

  const pickFinish = (id: string, fromKeyboard: boolean) => {
    if (id === chosenId) return;
    // Freeze what is on screen in the snapshot canvas and fade it out; the new finish draws underneath at this angle.
    const g = snapshot.current;
    const c = canvas.current;
    if (g && c && drawn && !prefersReducedMotion()) {
      g.width = c.width;
      g.height = c.height;
      g.getContext("2d")?.drawImage(c, 0, 0);
      g.getAnimations().forEach((a) => a.cancel());
      g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fromKeyboard ? 160 : 260, easing: "cubic-bezier(.22,1,.36,1)", fill: "forwards" });
    }
    if (finish === undefined) setInner(id);
    onFinishChange?.(id);
    setAdded(null);
  };
  // A new finish draws as soon as its frame for this angle is ready.
  useLayoutEffect(() => {
    drawRef.current();
  }, [chosenId]);

  const degrees = Math.round((shownFrame / n) * 360) % 360;
  const view = views.reduce<TurntableView | null>((best, v) => {
    const dist = Math.abs(mod(degrees - v.at + 180, 360) - 180);
    return !best || dist < Math.abs(mod(degrees - best.at + 180, 360) - 180) ? v : best;
  }, null);
  const valueText = view ? `${degrees} degrees, ${view.label}` : `${degrees} degrees`;

  // Finishes: one radio group with roving focus.
  const radios = useRef<(HTMLButtonElement | null)[]>([]);
  const onRadioKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = finishes[mod(i + dir, finishes.length)];
    if (!next) return;
    pickFinish(next.id, true);
    radios.current[mod(i + dir, finishes.length)]?.focus();
  };

  const addedFinish = added ? finishes.find((f) => f.id === added) : null;
  useEffect(() => {
    if (!added) return;
    const t = window.setTimeout(() => setAdded(null), 2400);
    return () => window.clearTimeout(t);
  }, [added]);

  return (
    <div className={cn("@container w-full", className)}>
      <article className="mx-auto grid max-w-[780px] overflow-hidden rounded-2xl border bg-card shadow-xs @[580px]:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="relative border-b bg-[color-mix(in_srgb,var(--muted)_55%,var(--card))] @[580px]:border-r @[580px]:border-b-0">
          <div
            ref={stage}
            role="slider"
            tabIndex={0}
            aria-label={`Turn the ${product.name}`}
            aria-valuemin={0}
            aria-valuemax={359}
            aria-valuenow={degrees}
            aria-valuetext={valueText}
            aria-describedby={hintId}
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className={cn(
              "relative aspect-square w-full touch-pan-y outline-none select-none",
              dragging ? "cursor-grabbing" : "cursor-grab",
              // Negative offset: the card's overflow-hidden corners would clip an outline drawn outside the stage.
              "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring",
            )}
          >
            {/* Frame 0 stays in the page as an <img> carrying the alt text, and is what shows until the canvas has drawn.
                Every layer fades out at the side edges, so a long shadow in a render never ends on a hard line. */}
            {chosen && <img src={chosen.frames[0]} alt={chosen.alt} loading="lazy" decoding="async" draggable={false} className={cn("absolute inset-0 size-full object-contain", EDGE_FADE, drawn && "opacity-0")} />}
            <canvas ref={canvas} aria-hidden="true" className={cn("absolute inset-0 size-full", EDGE_FADE)} />
            <canvas ref={snapshot} aria-hidden="true" className={cn("pointer-events-none absolute inset-0 size-full opacity-0", EDGE_FADE)} />
          </div>
          <p aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-3 grid justify-items-center text-[12px] text-muted-foreground">
            <span className={cn("col-start-1 row-start-1 inline-flex items-center gap-1.5 transition-opacity duration-(--su-dur) ease-(--su-ease-out)", moved && "opacity-0")}>
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2.5 8c1.5-1.6 3.4-2.4 5.5-2.4S12 6.4 13.5 8M11.75 6.25 13.5 8l-1.75 1.75M4.25 6.25 2.5 8l1.75 1.75" />
              </svg>
              Drag to look around
            </span>
            <span className={cn("col-start-1 row-start-1 tabular-nums transition-opacity duration-(--su-dur) ease-(--su-ease-out)", !moved && "opacity-0")}>
              {view?.label} · {degrees}°
            </span>
          </p>
          <span id={hintId} className="sr-only">
            Spin it by dragging sideways or with the arrow keys.
          </span>
        </div>

        <div className="grid content-start gap-4 p-5 @[580px]:p-6">
          <div className="grid gap-1">
            {product.eyebrow && <p className="text-[12px] tracking-[0.02em] text-muted-foreground">{product.eyebrow}</p>}
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-[18px] font-semibold tracking-[-0.015em]">{product.name}</h3>
              <span className="text-[15px] font-medium tabular-nums">{product.price}</span>
            </div>
            {product.blurb && <p className="text-[13.5px] leading-relaxed text-muted-foreground">{product.blurb}</p>}
          </div>

          <div className="grid gap-2">
            <p className="text-[12.5px]">
              <span className="text-muted-foreground">Finish · </span>
              <span className="font-medium">{chosen?.name}</span>
            </p>
            <div role="radiogroup" aria-label="Finish" onPointerEnter={warmOthers} onFocus={warmOthers} className="flex flex-wrap gap-2.5">
              {finishes.map((f, i) => {
                const on = f.id === chosen?.id;
                return (
                  <button
                    key={f.id}
                    ref={(el) => {
                      radios.current[i] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={f.name}
                    tabIndex={on ? 0 : -1}
                    onClick={() => pickFinish(f.id, false)}
                    onKeyDown={(e) => onRadioKey(e, i)}
                    className={cn(
                      "grid size-9 cursor-pointer place-items-center rounded-full transition-shadow duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:size-11",
                      on ? "shadow-[0_0_0_1.5px_var(--foreground)]" : "shadow-[0_0_0_1px_var(--border)] hover:shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_40%,transparent)]",
                      focusRing,
                    )}
                  >
                    <span aria-hidden="true" className="size-7 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] pointer-coarse:size-9" style={{ background: f.swatch }} />
                  </button>
                );
              })}
            </div>
          </div>

          {product.facts && product.facts.length > 0 && (
            <dl className="grid grid-cols-[repeat(auto-fit,minmax(84px,1fr))] gap-x-3 gap-y-2 border-y py-3">
              {product.facts.slice(0, 4).map((f) => (
                <div key={f.label} className="grid gap-0.5">
                  <dt className="text-[11.5px] text-muted-foreground">{f.label}</dt>
                  <dd className="text-[13px] font-medium tabular-nums">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="grid gap-2">
            <Button
              size="lg"
              className="w-full"
              onClick={() => {
                if (!chosen) return;
                onAdd?.(chosen.id);
                setAdded(chosen.id);
              }}
            >
              <span className="grid">
                <span className={cn("col-start-1 row-start-1 transition-opacity duration-(--su-dur) ease-(--su-ease-out)", addedFinish && "opacity-0")}>{addLabel}</span>
                <span aria-hidden="true" className={cn("col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 transition-opacity duration-(--su-dur) ease-(--su-ease-out)", !addedFinish && "opacity-0")}>
                  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m3.5 8.5 3 3 6-7" />
                  </svg>
                  Added in {addedFinish?.name ?? chosen?.name}
                </span>
              </span>
            </Button>
            <p role="status" aria-live="polite" className="sr-only">
              {addedFinish ? `${product.name} in ${addedFinish.name} added.` : ""}
            </p>
          </div>
        </div>
      </article>
    </div>
  );
}

export default TurntableViewer;
