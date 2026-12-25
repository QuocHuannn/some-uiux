"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */

/**
 * CoverFlow: a short collection of pictures on a depth rail. The front card faces you; the others turn toward it and
 * fall back to either side, each standing on a soft shadow over a faint reflection. Drag or throw the rail, scroll it
 * sideways on a trackpad, click a side card or use the arrow keys; the rail rides one spring, so every way of moving it
 * lands the same. Poses are written straight to the cards' styles from the spring (in units of the card width, so the
 * rail scales with its container); React renders only when the front card changes.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { projectThrow, releaseVelocity, rubberBand } from "@/lib/some-uiux/motion-utils";
import { createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface CoverFlowItem {
  id: string;
  title: string;
  /** Second caption line. */
  subtitle?: string;
  /** A short tag beside the caption, such as a size or a date. */
  meta?: string;
  image: string;
  /** object-position for the picture inside its card. Default "center". */
  imagePosition?: string;
  /** What the picture shows. Default the title. */
  alt?: string;
}

export interface CoverFlowProps<T extends CoverFlowItem = CoverFlowItem> {
  items: readonly T[];
  /** Names the carousel, e.g. "Prints in the spring show". */
  label: string;
  /** Controlled front card. Pair with onIndexChange. */
  index?: number;
  /** First front card when uncontrolled. Default 0. */
  defaultIndex?: number;
  /** Fires with the new centre card: once the rail comes to rest, and mid-drag each time the centre changes. */
  onIndexChange?: (index: number) => void;
  /** Your own caption content, rendered for whichever card is in front. */
  renderCaption?: (item: T, index: number) => ReactNode;
  /** A faint mirror image under each card. Default true. */
  reflection?: boolean;
  className?: string;
}

/** Spacing in card widths: the first neighbour sits this far from the centre, every further one this much more. */
const NEAR = 0.62;
const FAR = 0.3;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Where card `d` places from the front sits, as a CSS transform in card widths. */
function pose(d: number, reduced: boolean) {
  const a = Math.abs(d);
  const s = Math.sign(d);
  const x = s * (a <= 1 ? a * NEAR : NEAR + (a - 1) * FAR);
  const turn = reduced ? 0 : -clamp(d, -1, 1) * 38;
  const depth = reduced ? 0 : -Math.min(a, 4) * 0.28;
  const scale = 1 - Math.min(a, 3) * (reduced ? 0.07 : 0.05);
  return {
    transform: `translate3d(calc(var(--su-cf-w) * ${x.toFixed(4)}), 0, calc(var(--su-cf-w) * ${depth.toFixed(4)})) rotateY(${turn.toFixed(2)}deg) scale(${scale.toFixed(4)})`,
    zIndex: String(100 - Math.round(a * 10)),
    visibility: a > 4.5 ? "hidden" : "visible",
    dim: (Math.min(a, 3) * 0.12).toFixed(3),
    drift: reduced ? "0%" : `${(-clamp(d, -1.5, 1.5) * 5).toFixed(2)}%`,
  } as const;
}

const ARROW = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "size-4" } as const;

const NAV = cn(
  "inline-flex size-9 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-xs",
  "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none",
  focusRing,
);

export function CoverFlow<T extends CoverFlowItem>({ items, label, index, defaultIndex = 0, onIndexChange, renderCaption, reflection = true, className }: CoverFlowProps<T>) {
  const n = items.length;
  const last = Math.max(0, n - 1);
  const [start] = useState(() => clamp(index ?? defaultIndex, 0, last));
  const [front, setFront] = useState(start);
  const [dir, setDir] = useState<1 | -1>(1);
  const [said, setSaid] = useState("");
  const reduced = useReducedMotion();
  const uid = useId();

  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const springRef = useRef<SpringHandle | null>(null);
  const frontRef = useRef(start);
  const widthRef = useRef(200);
  const reducedRef = useRef(reduced);
  const itemsRef = useRef(items);
  const onIndexRef = useRef(onIndexChange);
  const userMoved = useRef(false);
  const dealt = useRef(n > 0);
  const drag = useRef<{ id: number; x0: number; p0: number; moved: boolean; samples: { x: number; t: number }[]; card: number | null } | null>(null);
  const wheelTimer = useRef(0);

  useLayoutEffect(() => {
    itemsRef.current = items;
    onIndexRef.current = onIndexChange;
    reducedRef.current = reduced;
  });

  const apply = useCallback((p: number) => {
    const count = itemsRef.current.length;
    cardRefs.current.forEach((el, i) => {
      if (!el || i >= count) return;
      const q = pose(i - p, reducedRef.current);
      el.style.transform = q.transform;
      el.style.zIndex = q.zIndex;
      el.style.visibility = q.visibility;
      el.style.setProperty("--su-cf-dim", q.dim);
      el.style.setProperty("--su-cf-drift", q.drift);
    });
    const r = clamp(Math.round(p), 0, Math.max(0, count - 1));
    if (r !== frontRef.current) {
      setDir(r > frontRef.current ? 1 : -1);
      frontRef.current = r;
      setFront(r);
      onIndexRef.current?.(r);
    }
  }, []);

  const announce = useCallback((p: number) => {
    if (!userMoved.current) return;
    const list = itemsRef.current;
    const r = clamp(Math.round(p), 0, Math.max(0, list.length - 1));
    const it = list[r];
    if (it) setSaid(`${r + 1} of ${list.length}: ${it.title}`);
  }, []);

  useEffect(() => {
    const spring = createSpring(start, { config: { stiffness: 260, damping: 30 }, onUpdate: apply, onRest: announce });
    springRef.current = spring;
    return () => spring.stop();
  }, [start, apply, announce]);

  // Re-pose when motion preference or the number of cards changes; clamp a front card the new list no longer has.
  useEffect(() => {
    const spring = springRef.current;
    if (!spring) return;
    if (!n) dealt.current = false;
    else if (!dealt.current) {
      // The first cards can come after mount: they open on the one they would have.
      dealt.current = true;
      const at = clamp(index ?? defaultIndex, 0, last);
      frontRef.current = at;
      setFront(at);
      spring.jump(at);
      apply(at);
    } else if (spring.target > last) spring.jump(last);
    else apply(spring.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the index matters only for the first cards; the effect below follows it
  }, [reduced, n, last, apply]);

  // Controlled index from outside (ignored mid-drag: the hand wins). An index equal to the card now in front is the
  // parent echoing onIndexChange while the rail passes through it, so it must not stop a longer move short.
  useEffect(() => {
    const spring = springRef.current;
    if (index === undefined || !spring || drag.current?.moved) return;
    const to = clamp(index, 0, last);
    if (to !== frontRef.current && to !== Math.round(spring.target)) spring.set(to);
  }, [index, last]);

  // Card width for turning pixels into rail positions.
  useEffect(() => {
    const el = cardRefs.current[0];
    if (!el) return;
    const ro = new ResizeObserver(() => {
      widthRef.current = el.offsetWidth || 200;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [n]);

  const go = useCallback(
    (to: number) => {
      const spring = springRef.current;
      if (!spring) return;
      userMoved.current = true;
      spring.set(clamp(to, 0, last));
    },
    [last],
  );

  // Horizontal trackpad scrolling drives the rail as-is; when it stops, the rail lands on the nearest card ahead.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let acc = 0;
    let stepped = false;
    let lastDx = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || drag.current) return;
      e.preventDefault();
      const spring = springRef.current;
      if (!spring) return;
      userMoved.current = true;
      window.clearTimeout(wheelTimer.current);
      const step = widthRef.current * NEAR;
      if (prefersReducedMotion()) {
        // One card per swipe: the gesture is over once the wheel has been quiet for a moment.
        acc += e.deltaX;
        if (!stepped && Math.abs(acc) > 40) {
          stepped = true;
          spring.set(clamp(Math.round(spring.target) + Math.sign(acc), 0, last));
        }
        wheelTimer.current = window.setTimeout(() => {
          acc = 0;
          stepped = false;
        }, 160);
        return;
      }
      const lo = -0.4;
      const hi = last + 0.4;
      spring.jump(clamp(spring.value + e.deltaX / step, lo, hi));
      lastDx = e.deltaX;
      wheelTimer.current = window.setTimeout(() => {
        const ahead = clamp(lastDx / step, -0.5, 0.5);
        spring.set(clamp(Math.round(spring.value + ahead), 0, last));
      }, 90);
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      stage.removeEventListener("wheel", onWheel);
      window.clearTimeout(wheelTimer.current);
    };
  }, [last]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const spring = springRef.current;
    if (!spring || drag.current) return;
    const cardEl = (e.target as Element).closest<HTMLElement>("[data-su-cf-card]");
    const card = cardEl ? Number(cardEl.dataset.suCfCard) : null;
    spring.stop();
    drag.current = { id: e.pointerId, x0: e.clientX, p0: spring.value, moved: false, samples: [{ x: e.clientX, t: e.timeStamp }], card };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const spring = springRef.current;
    if (!d || d.id !== e.pointerId || !spring) return;
    const dx = e.clientX - d.x0;
    if (!d.moved && Math.abs(dx) < 5) return;
    d.moved = true;
    userMoved.current = true;
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 12) d.samples.shift();
    if (reducedRef.current) return;
    const step = widthRef.current * NEAR;
    let p = d.p0 - dx / step;
    if (p < 0) p = -rubberBand(-p * step, step * 0.45) / step;
    else if (p > last) p = last + rubberBand((p - last) * step, step * 0.45) / step;
    spring.jump(p);
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = drag.current;
    const spring = springRef.current;
    if (!d || d.id !== e.pointerId || !spring) return;
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    const from = Math.round(d.p0);
    if (!d.moved) {
      if (!cancelled && d.card !== null && d.card !== from) go(d.card);
      else spring.set(clamp(Math.round(spring.value), 0, last));
      return;
    }
    const dx = e.clientX - d.x0;
    if (reducedRef.current) {
      spring.set(clamp(from + (Math.abs(dx) > 40 && !cancelled ? -Math.sign(dx) : 0), 0, last));
      return;
    }
    const step = widthRef.current * NEAR;
    const v = cancelled ? 0 : releaseVelocity(d.samples, e.timeStamp); // px per ms, + is rightward
    const reach = clamp(projectThrow(v) / step, -4, 4);
    let to = clamp(Math.round(spring.value - reach), 0, last);
    // Even a short, fast throw advances by one.
    if (to === from && Math.abs(v) > 0.35) to = clamp(from - Math.sign(v), 0, last);
    spring.set(to, { velocity: (-v * 1000) / step });
  };

  // From where the rail is heading, so quick presses add up; the button that reaches an end hands focus to the rail.
  const step = (by: 1 | -1) => {
    const at = Math.round(springRef.current?.target ?? front);
    const to = clamp(at + by, 0, last);
    go(to);
    if (to === 0 || to === last) stageRef.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const spring = springRef.current;
    if (!spring) return;
    const at = Math.round(spring.target);
    const to = e.key === "ArrowRight" ? at + 1 : e.key === "ArrowLeft" ? at - 1 : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (to === null) return;
    e.preventDefault();
    go(to);
  };

  const item = items[clamp(front, 0, last)];
  const atStart = front <= 0;
  const atEnd = front >= last;

  return (
    <section
      data-slot="cover-flow"
      aria-roledescription="carousel"
      aria-label={label}
      className={cn("@container w-full overflow-x-clip [--su-cf-w:clamp(136px,38cqw,256px)]", className)}
    >
      <div
        ref={stageRef}
        id={`${uid}-stage`}
        tabIndex={n > 0 ? 0 : -1}
        aria-label={`${label}, ${n} ${n === 1 ? "picture" : "pictures"}. Left and Right arrows change the picture in front.`}
        role="group"
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endDrag(e, false)}
        onPointerCancel={(e) => endDrag(e, true)}
        onLostPointerCapture={(e) => endDrag(e, true)}
        className={cn(
          "relative mx-auto h-[calc(var(--su-cf-w)*1.25+var(--su-cf-w)*0.44)] w-full cursor-grab touch-pan-y select-none rounded-2xl [perspective:calc(var(--su-cf-w)*4.5)] active:cursor-grabbing",
          focusRing,
        )}
      >
        {items.map((it, i) => {
          const q = pose(i - start, false);
          const away = i !== front;
          return (
            <div
              key={it.id}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              data-su-cf-card={i}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${n}: ${it.title}`}
              aria-hidden={away || undefined}
              style={{ transform: q.transform, zIndex: q.zIndex, visibility: q.visibility, ["--su-cf-dim" as string]: q.dim, ["--su-cf-drift" as string]: q.drift }}
              className={cn("absolute top-[calc(var(--su-cf-w)*0.08)] left-1/2 -ml-[calc(var(--su-cf-w)/2)] w-(--su-cf-w) [transform-style:preserve-3d] will-change-transform", away && "cursor-pointer")}
            >
              {/* Grounded shadow: a soft ellipse where the card meets the floor. */}
              <div aria-hidden className="pointer-events-none absolute inset-x-[6%] top-[calc(var(--su-cf-w)*1.25-10px)] h-6 rounded-[50%] bg-foreground/25 blur-md dark:bg-black/70" />
              <div className="relative aspect-[4/5] overflow-hidden rounded-xl border border-border/60 bg-muted shadow-[0_18px_40px_-24px_rgb(0_0_0/0.45)]">
                <img
                  src={it.image}
                  alt={it.alt ?? it.title}
                  draggable={false}
                  decoding="async"
                  className="absolute inset-y-0 -left-[9%] h-full w-[118%] max-w-none translate-x-(--su-cf-drift) object-cover"
                  style={{ objectPosition: it.imagePosition ?? "center" }}
                />
                <div aria-hidden className="absolute inset-0 bg-background opacity-(--su-cf-dim)" />
              </div>
              {reflection && (
                <div aria-hidden className="pointer-events-none relative mt-1 h-[calc(var(--su-cf-w)*0.34)] overflow-hidden rounded-t-xl opacity-25 [mask-image:linear-gradient(to_bottom,black,transparent)] dark:opacity-20">
                  <div className="relative aspect-[4/5] -scale-y-100 overflow-hidden rounded-xl">
                    <img src={it.image} alt="" draggable={false} decoding="async" className="absolute inset-y-0 -left-[9%] h-full w-[118%] max-w-none translate-x-(--su-cf-drift) object-cover" style={{ objectPosition: it.imagePosition ?? "center" }} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mx-auto mt-2 flex max-w-md flex-col items-center px-4 text-center">
        <div key={front} data-dir={dir > 0 ? "fwd" : "back"} className="min-h-14 animate-[su-cover-flow-rise_var(--su-dur-slow,280ms)_var(--su-ease-out,ease-out)_both] data-[dir=back]:animate-[su-cover-flow-rise-back_var(--su-dur-slow,280ms)_var(--su-ease-out,ease-out)_both] motion-reduce:animate-none">
          {item &&
            (renderCaption ? (
              renderCaption(item, front)
            ) : (
              <>
                <p className="text-base font-semibold text-foreground">{item.title}</p>
                {(item.subtitle || item.meta) && (
                  <p className="mt-0.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                    {item.subtitle && <span>{item.subtitle}</span>}
                    {item.meta && <span className="rounded-full border border-border px-2 py-px text-xs tabular-nums">{item.meta}</span>}
                  </p>
                )}
              </>
            ))}
        </div>
        {n > 1 && (
          <div className="mt-3 flex items-center gap-3">
            <button type="button" className={NAV} aria-label="Previous picture" aria-controls={`${uid}-stage`} disabled={atStart} onClick={() => step(-1)}>
              <svg {...ARROW}>
                <path d="M10 3.5 5.5 8l4.5 4.5" />
              </svg>
            </button>
            <span className="min-w-14 text-center text-xs text-muted-foreground tabular-nums" aria-hidden>
              {front + 1} / {n}
            </span>
            <button type="button" className={NAV} aria-label="Next picture" aria-controls={`${uid}-stage`} disabled={atEnd} onClick={() => step(1)}>
              <svg {...ARROW}>
                <path d="M6 3.5 10.5 8 6 12.5" />
              </svg>
            </button>
          </div>
        )}
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {said}
      </p>
    </section>
  );
}
