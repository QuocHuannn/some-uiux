"use client";
/**
 * Logo Field: customer marks on a wall that reacts to the hand. Every mark sits on its own soft spring; the cursor (or
 * the logo holding keyboard focus) shoves the nearby ones aside, more on a fast swipe, and once it moves on they settle
 * back with a slight wobble. A mark that has a story is a button: pressing it carries the mark across into a panel
 * above the faded wall (result, quote, person), where Previous and Next step through the rest.
 *
 * A single rAF loop offsets the inner layer of each cell while the cell itself never moves, so pointer targets stay
 * fixed; the loop exists only while some mark is still moving and writes transforms directly. Reduced motion: no
 * shoving and no carried mark.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, SPRING, isSettled, springEasing, stepSpring, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion";
import { useInView, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Avatar } from "../avatar";
import { SAMPLE_BRANDS, type LogoFieldBrand } from "./logo-field-data";

export type { LogoFieldBrand, LogoFieldStory } from "./logo-field-data";
export { SAMPLE_BRANDS } from "./logo-field-data";

export interface LogoFieldProps {
  brands?: LogoFieldBrand[];
  /** How many customers. The digits turn to this value once the section is first visible. */
  count?: number;
  /** Section heading; write `{count}` where the number goes. */
  title?: string;
  /** One line under the heading. Empty string hides it. */
  description?: string;
  /** Runs as a story is chosen. Returning false keeps the panel shut, e.g. when you navigate to a story page instead. */
  onOpenStory?: (brand: LogoFieldBrand) => boolean | void;
  className?: string;
}

/** The field spring: a soft body with a small overshoot (damping ratio about 0.55). */
const FIELD: SpringConfig = { stiffness: 220, damping: 16, rest: 0.05 };
const FLIGHT = springEasing(SPRING.glide);
const PUSH = 22;

interface Turn {
  n: number;
  dir: 1 | -1;
  /** True after Previous / Next: the panel content slides in that direction. */
  walked: boolean;
}

interface Body {
  x: SpringState;
  y: SpringState;
  cx: number;
  cy: number;
}

const fmt = (n: number) => n.toLocaleString("en-US");

export function LogoField(props: LogoFieldProps) {
  // The sample customers show when neither brands nor a count is given.
  const data = orSample(props, { brands: SAMPLE_BRANDS, count: 3412 });
  return <LogoFieldView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function LogoFieldView({ data, sample }: { data: LogoFieldProps; sample: boolean }) {
  const {
    brands = NONE,
    count,
    title = sample ? "{count} workshops plan their week with us" : data.count === undefined ? "Our customers" : "{count} customers",
    description = data.brands && !data.brands.some((b) => b.story) ? "" : "Pick a mark to see what changed for them.",
    onOpenStory,
    className,
  } = data;
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const grid = useRef<HTMLUListElement>(null);
  const inner = useRef<(HTMLSpanElement | null)[]>([]);
  const marks = useRef<(HTMLSpanElement | null)[]>([]);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const reduced = useReducedMotion();
  const inView = useInView(root, "0px");

  const storied = useMemo(() => brands.flatMap((b, i) => (b.story ? [i] : [])), [brands]);
  const [active, setActive] = useState(0);
  const roving = storied.includes(active) ? active : (storied[0] ?? -1);
  const [hot, setHot] = useState(-1);
  const [open, setOpen] = useState(-1);
  const [closing, setClosing] = useState(false);
  const [turn, setTurn] = useState<Turn>({ n: 0, dir: 1, walked: false });
  /** Counts openings: each one mounts a fresh panel, so focus moves into it even when reopened mid-close. */
  const [session, setSession] = useState(0);
  const shownCount = useCountOnView(count ?? 0, inView);

  /* ── Field physics ── */
  const bodies = useRef<Body[]>([]);
  const pointer = useRef({ x: 0, y: 0, on: false, speed: 0, t: 0, focus: -1 });
  const raf = useRef(0);
  const last = useRef(0);
  const radius = useRef(200);

  const measure = useCallback(() => {
    const g = grid.current;
    if (!g) return;
    const box = g.getBoundingClientRect();
    radius.current = Math.min(230, Math.max(130, box.width * 0.3));
    inner.current.forEach((el, i) => {
      const cell = el?.parentElement;
      if (!cell) return;
      const r = cell.getBoundingClientRect();
      const b = (bodies.current[i] ??= {
        x: { x: 0, v: 0 },
        y: { x: 0, v: 0 },
        cx: 0,
        cy: 0,
      });
      b.cx = r.left - box.left + r.width / 2;
      b.cy = r.top - box.top + r.height / 2;
    });
    bodies.current.length = brands.length;
  }, [brands.length]);

  const tick = useRef<FrameRequestCallback>(() => {});
  useEffect(() => {
    tick.current = (now) => {
      const dt = Math.min(64, now - last.current);
      last.current = now;
      const p = pointer.current;
      p.speed *= 0.9;
      const boost = 1 + Math.min(1, p.speed / 1.2);
      const R = radius.current;
      let moving = false;
      bodies.current.forEach((b, i) => {
        let tx = 0;
        let ty = 0;
        if (p.on && i !== p.focus) {
          const dx = b.cx - p.x;
          const dy = b.cy - p.y;
          const d = Math.hypot(dx, dy);
          if (d > 1 && d < R) {
            const f = 1 - d / R;
            const push = PUSH * f * f * boost * (p.focus >= 0 ? 0.7 : 1);
            tx = (dx / d) * push;
            ty = (dy / d) * push;
          }
        }
        b.x = stepSpring(b.x, tx, dt, FIELD);
        b.y = stepSpring(b.y, ty, dt, FIELD);
        if (isSettled(b.x, tx, FIELD) && isSettled(b.y, ty, FIELD)) {
          b.x = { x: tx, v: 0 };
          b.y = { x: ty, v: 0 };
        } else moving = true;
        const el = inner.current[i];
        if (el) el.style.transform = b.x.x || b.y.x ? `translate3d(${b.x.x.toFixed(2)}px, ${b.y.x.toFixed(2)}px, 0)` : "";
      });
      raf.current = moving || p.speed > 0.02 ? requestAnimationFrame(tick.current) : 0;
    };
  }, []);

  const kick = useCallback(() => {
    if (reduced || raf.current) return;
    last.current = performance.now();
    raf.current = requestAnimationFrame(tick.current);
  }, [reduced]);

  useEffect(() => {
    measure();
    const g = grid.current;
    if (!g || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(g);
    return () => ro.disconnect();
  }, [measure]);

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    },
    [],
  );

  // Reduced motion switched on mid-way: drop every offset at once.
  useEffect(() => {
    if (!reduced) return;
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    bodies.current.forEach((b, i) => {
      b.x = { x: 0, v: 0 };
      b.y = { x: 0, v: 0 };
      const el = inner.current[i];
      if (el) el.style.transform = "";
    });
  }, [reduced]);

  const onPointerMove = (e: ReactPointerEvent) => {
    const g = grid.current;
    if (!g || reduced || open >= 0) return;
    const box = g.getBoundingClientRect();
    const p = pointer.current;
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    const t = e.timeStamp;
    if (p.on && p.focus < 0 && t > p.t) {
      const inst = Math.hypot(x - p.x, y - p.y) / Math.max(8, t - p.t);
      p.speed = p.speed * 0.6 + inst * 0.4;
    }
    Object.assign(p, { x, y, t, on: true, focus: -1 });
    kick();
  };
  const onPointerLeave = () => {
    pointer.current.on = false;
    setHot(-1);
    kick();
  };

  /* ── Keyboard ── */
  const focusIndex = (i: number) => {
    setActive(i);
    buttons.current[i]?.focus();
  };
  const onGridKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const from = active;
    const cols = grid.current ? getComputedStyle(grid.current).gridTemplateColumns.split(" ").length : 6;
    const step = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: cols,
      ArrowUp: -cols,
    }[e.key];
    if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      const to = e.key === "Home" ? storied[0] : storied[storied.length - 1];
      if (to !== undefined) focusIndex(to);
      return;
    }
    if (!step) return;
    e.preventDefault();
    for (let i = from + step; i >= 0 && i < brands.length; i += step) {
      if (brands[i].story) return focusIndex(i);
    }
  };
  const onLogoFocus = (i: number, el: HTMLElement) => {
    setActive(i);
    if (!el.matches(":focus-visible")) return;
    setHot(i);
    const b = bodies.current[i];
    if (!b) return;
    Object.assign(pointer.current, {
      x: b.cx,
      y: b.cy,
      on: true,
      focus: i,
      speed: 0,
    });
    kick();
  };
  const onLogoBlur = (i: number) => {
    if (pointer.current.focus !== i) return;
    pointer.current.on = false;
    pointer.current.focus = -1;
    setHot((h) => (h === i ? -1 : h));
    kick();
  };

  /* ── Story panel ── */
  const closeTimer = useRef(0);
  const focusFrame = useRef(0);
  useEffect(
    () => () => {
      window.clearTimeout(closeTimer.current);
      cancelAnimationFrame(focusFrame.current);
    },
    [],
  );
  const openStory = (i: number) => {
    const brand = brands[i];
    if (!brand?.story) return;
    if (onOpenStory?.(brand) === false) return;
    window.clearTimeout(closeTimer.current);
    cancelAnimationFrame(focusFrame.current);
    pointer.current.on = false;
    pointer.current.focus = -1;
    kick();
    setClosing(false);
    setActive(i);
    setOpen(i);
    setSession((s) => s + 1);
    setTurn((t) => ({ n: t.n + 1, dir: 1, walked: false }));
  };
  const close = useCallback(() => {
    if (open < 0 || closing) return;
    const back = open;
    setActive(back);
    // Field first, so the logo is focusable again (no longer inert) before focus moves to it.
    setClosing(true);
    focusFrame.current = requestAnimationFrame(() => buttons.current[back]?.focus({ preventScroll: false }));
    if (reduced) {
      setOpen(-1);
      setClosing(false);
      return;
    }
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      setOpen(-1);
      setClosing(false);
    }, 160);
  }, [open, closing, reduced]);
  const walk = (dir: 1 | -1) => {
    const at = storied.indexOf(open);
    if (at < 0) return;
    const next = storied[(at + dir + storied.length) % storied.length];
    setActive(next);
    setOpen(next);
    setTurn((t) => ({ n: t.n + 1, dir, walked: true }));
  };

  // Without a number its place in the title closes up.
  const parts = count === undefined ? [title.replace(/\s*\{count\}/g, "").trim()] : title.split("{count}");
  const headingText = parts.join(fmt(count ?? 0));
  const shown = open >= 0 ? brands[open] : undefined;
  const fieldHidden = open >= 0 && !closing;

  return (
    <section ref={root} aria-labelledby={`${uid}-h`} className={cn("@container relative w-full py-12", className)}>
      <MotionStyle />
      <div inert={fieldHidden} className={cn("transition-[opacity,scale] duration-(--su-dur-base) ease-(--su-ease-out) motion-reduce:transition-opacity", fieldHidden && "scale-[0.985] opacity-35")}>
        <header className="mx-auto max-w-xl px-4 text-center">
          <h2 id={`${uid}-h`} className="text-2xl font-semibold tracking-tight text-balance @lg:text-3xl">
            <span className="sr-only">{headingText}</span>
            <span aria-hidden="true">
              {parts.map((part, i) => (
                <span key={i}>
                  {part}
                  {i < parts.length - 1 && <Odometer value={shownCount} format={fmt} className="text-primary" />}
                </span>
              ))}
            </span>
          </h2>
          {description ? <p className="mt-2 text-sm text-pretty text-muted-foreground @lg:text-base">{description}</p> : null}
        </header>

        <ul
          ref={grid}
          aria-label="Customers"
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          onPointerCancel={onPointerLeave}
          onKeyDown={onGridKey}
          className="mx-auto mt-10 grid max-w-5xl touch-pan-y grid-cols-3 gap-x-2 gap-y-3 px-2 @lg:grid-cols-4 @3xl:grid-cols-6"
        >
          {brands.map((b, i) => {
            const isHot = hot === i && !!b.story;
            const body = (
              <span
                ref={(el) => {
                  inner.current[i] = el;
                }}
                className="pointer-events-none flex flex-col items-center gap-2.5 will-change-transform"
              >
                <span
                  ref={(el) => {
                    marks.current[i] = el;
                  }}
                  style={b.color ? { color: b.color } : undefined}
                  className={cn(
                    "block size-8 transition-[scale,opacity] duration-(--su-dur-glide) ease-(--su-ease-glide) @3xl:size-9",
                    !b.color && "text-foreground",
                    isHot && "scale-[1.18] motion-reduce:scale-100",
                    open === i && !closing && "opacity-0",
                  )}
                >
                  {b.mark}
                </span>
                <span className="relative grid h-5 w-full overflow-hidden text-center text-xs leading-5">
                  <span
                    className={cn(
                      "col-start-1 row-start-1 truncate px-1 text-muted-foreground transition-[translate,opacity] duration-(--su-dur-base) ease-(--su-ease-out)",
                      isHot && "-translate-y-full opacity-0 motion-reduce:translate-y-0",
                    )}
                  >
                    {b.name}
                  </span>
                  {b.story ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "col-start-1 row-start-1 inline-flex translate-y-full items-center justify-center gap-1 font-medium text-foreground opacity-0 transition-[translate,opacity] duration-(--su-dur-base) ease-(--su-ease-out) motion-reduce:translate-y-0",
                        isHot && "translate-y-0 opacity-100",
                      )}
                    >
                      Open story
                      <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 8h10M9 4l4 4-4 4" />
                      </svg>
                    </span>
                  ) : null}
                </span>
              </span>
            );
            return (
              <li key={b.id} className="flex">
                {b.story ? (
                  <button
                    ref={(el) => {
                      buttons.current[i] = el;
                    }}
                    type="button"
                    tabIndex={i === roving ? 0 : -1}
                    aria-haspopup="dialog"
                    aria-label={`${b.name}: open story`}
                    onClick={() => openStory(i)}
                    onPointerEnter={(e) => e.pointerType !== "touch" && setHot(i)}
                    onPointerLeave={() => setHot((h) => (h === i ? -1 : h))}
                    onFocus={(e) => onLogoFocus(i, e.currentTarget)}
                    onBlur={() => onLogoBlur(i)}
                    className={cn("flex min-h-24 w-full cursor-pointer items-center justify-center rounded-xl outline-none", focusRing)}
                  >
                    {body}
                  </button>
                ) : (
                  <div className="flex min-h-24 w-full items-center justify-center">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {shown?.story ? (
        <StoryPanel
          key={session}
          brand={shown}
          index={storied.indexOf(open)}
          total={storied.length}
          turn={turn}
          closing={closing}
          reduced={reduced}
          getSource={() => marks.current[open] ?? null}
          getRoot={() => root.current}
          uid={uid}
          onClose={close}
          onWalk={walk}
        />
      ) : null}
    </section>
  );
}

/** Rolls the count up from its leading digit's round number the first time the section is in view. */
function useCountOnView(count: number, inView: boolean): number {
  const [seen, setSeen] = useState(false);
  if (inView && !seen) setSeen(true);
  const unit = Math.pow(10, Math.max(0, String(Math.round(Math.abs(count))).length - 1));
  return seen ? count : Math.floor(count / unit) * unit;
}

function StoryPanel({
  brand,
  index,
  total,
  turn,
  closing,
  reduced,
  getSource,
  getRoot,
  uid,
  onClose,
  onWalk,
}: {
  brand: LogoFieldBrand;
  index: number;
  total: number;
  turn: Turn;
  closing: boolean;
  reduced: boolean;
  getSource: () => HTMLElement | null;
  getRoot: () => HTMLElement | null;
  uid: string;
  onClose: () => void;
  onWalk: (dir: 1 | -1) => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const story = brand.story!;
  const first = useRef(true);
  const want = useRef<number | null>(null);

  // Place the panel beside the logo's row, inside the section, then fly the mark in from the logo.
  useLayoutEffect(() => {
    const p = panel.current;
    const m = mark.current;
    const rootEl = getRoot();
    if (!p || !rootEl) return;
    const rb = rootEl.getBoundingClientRect();
    const src = getSource()?.getBoundingClientRect();
    const h = p.offsetHeight;
    // The row the panel opened beside; walking to another story keeps that spot and only refits the height.
    want.current ??= src ? src.top - rb.top + src.height / 2 - h / 2 : (rb.height - h) / 2;
    p.style.top = `${Math.max(8, Math.min(rb.height - h - 8, want.current))}px`;
    p.style.visibility = "visible";
    if (!first.current) return;
    first.current = false;
    closeBtn.current?.focus({ preventScroll: true });
    p.scrollIntoView?.({ block: "nearest" });
    if (reduced || typeof p.animate !== "function") return;
    p.animate(
      [
        { opacity: 0, transform: "scale(0.96)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 200, easing: "cubic-bezier(0.2, 0, 0, 1)" },
    );
    if (!m || !src) return;
    const dst = m.getBoundingClientRect();
    const s = src.width / dst.width;
    const dx = src.left + src.width / 2 - (dst.left + dst.width / 2);
    const dy = src.top + src.height / 2 - (dst.top + dst.height / 2);
    m.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transform: "none" }], { duration: FLIGHT.ms, easing: FLIGHT.css });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refit per story; the flight and focus run once
  }, [brand.id]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab" || !panel.current) return;
    const items = [...panel.current.querySelectorAll<HTMLElement>("button, a[href]")];
    const head = items[0];
    const tail = items[items.length - 1];
    if (e.shiftKey && document.activeElement === head) {
      e.preventDefault();
      tail?.focus();
    } else if (!e.shiftKey && document.activeElement === tail) {
      e.preventDefault();
      head?.focus();
    }
  };

  return (
    <>
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-st`}
        onKeyDown={onKey}
        style={{ visibility: "hidden" }}
        className={cn(
          "absolute inset-x-3 mx-auto max-w-md rounded-2xl border bg-popover p-5 text-popover-foreground shadow-xl transition-opacity duration-(--su-dur-fast) @md:p-6",
          closing && "opacity-0",
        )}
      >
        <div className="flex items-start gap-3">
          <span ref={mark} aria-hidden="true" style={brand.color ? { color: brand.color } : undefined} className={cn("block size-9 flex-none", !brand.color && "text-foreground")}>
            {brand.mark}
          </span>
          <div
            key={`h${turn.n}`}
            className="min-w-0 flex-1"
            style={
              reduced || !turn.walked
                ? undefined
                : {
                    animation: `su-logo-field-${turn.dir > 0 ? "next" : "prev"} 240ms cubic-bezier(0.2, 0, 0, 1)`,
                  }
            }
          >
            <h3 id={`${uid}-st`} className="truncate text-base leading-6 font-semibold">
              {brand.name}
            </h3>
            {brand.sector ? <p className="truncate text-xs text-muted-foreground">{brand.sector}</p> : null}
          </div>
          <button
            ref={closeBtn}
            type="button"
            aria-label="Close story"
            onClick={onClose}
            className={cn(
              "-mt-1 -mr-1 grid size-8 flex-none cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground pointer-coarse:size-10",
              focusRing,
            )}
          >
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
              <path d="m4 4 8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>

        <div
          key={`b${turn.n}`}
          style={
            reduced || !turn.walked
              ? undefined
              : {
                  animation: `su-logo-field-${turn.dir > 0 ? "next" : "prev"} 240ms cubic-bezier(0.2, 0, 0, 1)`,
                }
          }
        >
          <p className="mt-5 text-4xl font-semibold tracking-tight tabular-nums">{story.metric}</p>
          <p className="mt-1 text-sm text-muted-foreground">{story.metricLabel}</p>
          <blockquote className="mt-4 border-l-2 border-border pl-3 text-sm leading-relaxed text-pretty">{story.quote}</blockquote>
          <div className="mt-4 flex items-center gap-2.5">
            <Avatar label={story.person.name} src={story.person.avatar} size="sm" shape="circle" decorative />
            <p className="min-w-0 text-xs leading-4">
              <span className="block truncate font-medium">{story.person.name}</span>
              <span className="block truncate text-muted-foreground">
                {story.person.role}, {brand.name}
              </span>
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-1 border-t pt-3">
          <button type="button" aria-label="Previous story" onClick={() => onWalk(-1)} className={cn(navBtn, focusRing)}>
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10 3 5 8l5 5" />
            </svg>
          </button>
          <span className="min-w-12 text-center text-xs text-muted-foreground tabular-nums" aria-live="polite">
            {index + 1} of {total}
          </span>
          <button type="button" aria-label="Next story" onClick={() => onWalk(1)} className={cn(navBtn, focusRing)}>
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m6 3 5 5-5 5" />
            </svg>
          </button>
          {story.href ? (
            <a href={story.href} className={cn("ml-auto inline-flex h-8 items-center gap-1 rounded-lg px-2 text-sm font-medium text-primary hover:underline pointer-coarse:h-10", focusRing)}>
              Full story
              <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </a>
          ) : null}
        </div>
      </div>
    </>
  );
}

const navBtn = "grid size-8 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground pointer-coarse:size-10";

export default LogoField;
