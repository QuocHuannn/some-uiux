"use client";
/** @registry name="lasso-search" type="ui" title="Lasso Search" description="Turn a surface into something you can point at: switch lasso mode on, draw a glowing loop around one or more things, and a result sheet rises from the bottom for what the loop caught. Arrow keys walk the same targets for keyboard users." */
/* Adapted from kyh/uicapsule (MIT, © 2023 Kaiyu Hsu) content/circle-to-search/circle-to-search.tsx @bbef4bc. */

import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

type Point = { x: number; y: number };
type Box = { value: string; x: number; y: number; w: number; h: number };
type Target = { el: HTMLElement; label: string };

const Ctx = createContext<{ register: (value: string, target: Target | null) => void } | null>(null);

export interface LassoTargetProps {
  /** Unique within the surface; returned by `onSelect` and passed to `renderResult`. */
  value: string;
  /** Read out when the arrow keys land on it. */
  label: string;
  children: ReactNode;
  className?: string;
}

/** Something a lasso can catch. Any element works inside it; it is measured where it is drawn. */
export function LassoTarget({ value, label, children, className }: LassoTargetProps) {
  const ctx = useContext(Ctx);
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!ctx || !el) return;
    ctx.register(value, { el, label });
    return () => ctx.register(value, null);
  }, [ctx, value, label]);
  return (
    <div ref={ref} data-su-lasso-target={value} className={className}>
      {children}
    </div>
  );
}

export interface LassoSearchProps {
  /** The surface: anything, with `LassoTarget`s inside. */
  children: ReactNode;
  /** The values a finished lasso (or Enter) caught, in reading order. */
  onSelect?: (values: string[]) => void;
  /** The sheet's content for a catch. `done` closes the sheet and leaves lasso mode on. Without it the loop fades after `onSelect`. */
  renderResult?: (values: string[], done: () => void) => ReactNode;
  /** Catch every target inside the loop instead of only the one nearest its middle. */
  multiple?: boolean;
  active?: boolean;
  defaultActive?: boolean;
  onActiveChange?: (active: boolean) => void;
  /** The pill shown while lasso mode waits for a loop. */
  hint?: string;
  /** Shown and spoken when a loop catches nothing. */
  emptyText?: string;
  /** The built-in on/off button's label. */
  triggerLabel?: string;
  /** Names the drawing layer for screen readers. */
  label?: string;
  /** Hide the built-in button and drive `active` yourself. */
  showTrigger?: boolean;
  /** Speak highlights and catches. Turn off when many surfaces share a page. */
  announce?: boolean;
  className?: string;
}

/** A loop shorter than this (px of path) is a tap: it catches the target under it. */
const TAP_PATH = 24;
/** Points closer than this (px) to the last one are dropped, so a slow hand does not grow a huge path. */
const MIN_GAP = 2.5;

function inside(p: Point, poly: Point[]) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!;
    const b = poly[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}

const toPath = (pts: Point[], closed: boolean) => (pts.length ? `M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}${closed ? "Z" : ""}` : "");

/**
 * Lasso mode for any surface. The button (or `active`) dims the surface, breathes a glow around its edge and turns it into
 * a drawing layer: a loop drawn with a mouse, pen or finger catches the targets whose middles it encloses (or, with
 * `multiple` off, the one nearest the loop's middle); a tap catches the target under it. The caught targets get a ring and
 * a sheet springs up with `renderResult`. Keyboard: the drawing layer is one Tab stop; arrows walk the targets, Space adds
 * one to the catch when `multiple`, Enter searches, Escape closes the sheet, then leaves lasso mode.
 */
export function LassoSearch({
  children,
  onSelect,
  renderResult,
  multiple = false,
  active: activeProp,
  defaultActive = false,
  onActiveChange,
  hint = "Draw a loop around something",
  emptyText = "Nothing inside that loop. Try a wider one.",
  triggerLabel = "Lasso search",
  label = "Lasso area",
  showTrigger = true,
  announce = true,
  className,
}: LassoSearchProps) {
  const gradId = useId();
  const [own, setOwn] = useState(defaultActive);
  const active = activeProp ?? own;
  const setActive = (next: boolean) => {
    if (activeProp === undefined) setOwn(next);
    onActiveChange?.(next);
  };

  const root = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const stroke = useRef<SVGPathElement>(null);
  const glow = useRef<SVGPathElement>(null);
  const targets = useRef(new Map<string, Target>());
  const draw = useRef<{ id: number; pts: Point[]; len: number } | null>(null);

  const [caught, setCaught] = useState<string[] | null>(null);
  const [closing, setClosing] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [empty, setEmpty] = useState(false);
  const [message, setMessage] = useState("");
  const { live, reduced } = useLive(root, !active);

  const register = useCallback((value: string, target: Target | null) => {
    if (target) targets.current.set(value, target);
    else targets.current.delete(value);
  }, []);
  const [ctx] = useState(() => ({ register }));

  // The same sentence twice (two misses in a row) would not change the live region; a trailing space makes it new.
  const say = (text: string) => {
    if (announce) setMessage((prev) => (text && prev === text ? `${text}\u00a0` : text));
  };

  /** Targets in reading order (top to bottom, then start to end), with boxes relative to the surface. */
  const ordered = useCallback((): Box[] => {
    const r = root.current?.getBoundingClientRect();
    if (!r) return [];
    const rtl = root.current ? getComputedStyle(root.current).direction === "rtl" : false;
    const list = [...targets.current].map(([value, t]) => {
      const b = t.el.getBoundingClientRect();
      return { value, x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height };
    });
    return list.sort((a, b) => (Math.abs(a.y - b.y) > Math.min(a.h, b.h) / 2 ? a.y - b.y : rtl ? b.x - a.x : a.x - b.x));
  }, []);

  const shownValues = caught ?? (cursor ? [...new Set([...picked, cursor])] : picked);
  const shownKey = shownValues.join("\u0000");
  // Rings follow their targets through resizes and late layout.
  useLayoutEffect(() => {
    if (!active) return;
    const measure = () => {
      const keep = new Set(shownKey ? shownKey.split("\u0000") : []);
      setBoxes(ordered().filter((b) => keep.has(b.value)));
    };
    measure();
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [active, shownKey, ordered]);

  const clearStroke = (fade: boolean) => {
    const paths = [stroke.current, glow.current];
    const wipe = () => paths.forEach((p) => p?.setAttribute("d", ""));
    if (!fade || prefersReducedMotion() || !stroke.current?.getAttribute("d")) return wipe();
    const g = stroke.current.parentElement;
    const anim = g?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MOTION.slow, easing: EASE.out });
    if (anim) anim.onfinish = () => {
      wipe();
      anim.cancel();
    };
    else wipe();
  };

  const finish = (values: string[], fromKeys: boolean) => {
    setPicked([]);
    setCursor(fromKeys ? (values[0] ?? null) : null);
    if (!values.length) {
      setEmpty(true);
      clearStroke(true);
      say(emptyText);
      return;
    }
    setEmpty(false);
    const labels = values.map((v) => targets.current.get(v)?.label ?? v);
    say(`Caught ${labels.join(", ")}.`);
    onSelect?.(values);
    // No sheet to show: the loop fades and the layer is ready for the next one.
    if (!renderResult) return clearStroke(true);
    setCaught(values);
  };

  // Lasso mode off: drop everything; if focus was inside the layer or the sheet, it goes to the button (or the surface).
  const wasActive = useRef(active);
  useEffect(() => {
    if (wasActive.current && !active) {
      draw.current = null;
      setCaught(null);
      setClosing(false);
      setPicked([]);
      setCursor(null);
      setEmpty(false);
      clearStroke(false);
      const a = document.activeElement;
      if (a && (layer.current?.contains(a) || sheet.current?.contains(a) || a === document.body)) (trigger.current ?? root.current)?.focus();
    }
    wasActive.current = active;
  }, [active]);

  // The sheet rises on open; it takes focus so its actions are next for keyboard and screen reader users.
  const open = caught !== null;
  useLayoutEffect(() => {
    const el = sheet.current;
    if (!open || !el) return;
    el.focus({ preventScroll: true });
    if (prefersReducedMotion()) return;
    const anim = el.animate([{ transform: "translateY(calc(100% + 16px))" }, { transform: "none" }], { duration: MOTION.glide, easing: EASE.glide });
    return () => anim.cancel();
  }, [open]);

  const closeSheet = () => {
    if (!caught || closing) return;
    const done = () => {
      setClosing(false);
      setCaught(null);
      clearStroke(false);
      layer.current?.focus({ preventScroll: true });
    };
    const el = sheet.current;
    if (!el || prefersReducedMotion()) return done();
    setClosing(true);
    const anim = el.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(40%)", opacity: 0 }], { duration: MOTION.base, easing: EASE.out, fill: "forwards" });
    anim.onfinish = done;
  };

  // A stable `done` for renderResult that always runs the latest close.
  const closeRef = useRef(closeSheet);
  useLayoutEffect(() => {
    closeRef.current = closeSheet;
  });
  const [done] = useState(() => () => closeRef.current());

  const local = (e: { clientX: number; clientY: number }): Point => {
    const r = root.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (draw.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    // A press on the dimmed surface around the sheet puts the sheet away; the next press draws.
    if (caught) return closeSheet();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = local(e);
    draw.current = { id: e.pointerId, pts: [p], len: 0 };
    stroke.current?.parentElement?.getAnimations().forEach((a) => a.cancel());
    stroke.current?.setAttribute("d", toPath([p], false));
    glow.current?.setAttribute("d", toPath([p], false));
    setEmpty(false);
    setCursor(null);
    setPicked([]);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = draw.current;
    if (!d || d.id !== e.pointerId) return;
    // Coalesced events keep a fast loop round on touch screens that batch moves.
    const events = typeof e.nativeEvent.getCoalescedEvents === "function" ? e.nativeEvent.getCoalescedEvents() : [];
    for (const ev of events.length ? events : [e.nativeEvent]) {
      const p = local(ev);
      const last = d.pts[d.pts.length - 1]!;
      const gap = Math.hypot(p.x - last.x, p.y - last.y);
      if (gap < MIN_GAP) continue;
      d.pts.push(p);
      d.len += gap;
    }
    const path = toPath(d.pts, false);
    stroke.current?.setAttribute("d", path);
    glow.current?.setAttribute("d", path);
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = draw.current;
    if (!d || d.id !== e.pointerId) return;
    draw.current = null;
    const list = ordered();
    if (d.len < TAP_PATH) {
      const p = d.pts[0]!;
      const hit = list.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
      clearStroke(false);
      if (hit) finish([hit.value], false);
      return;
    }
    const closed = toPath(d.pts, true);
    stroke.current?.setAttribute("d", closed);
    glow.current?.setAttribute("d", closed);
    const n = d.pts.length;
    const mid = { x: d.pts.reduce((s, p) => s + p.x, 0) / n, y: d.pts.reduce((s, p) => s + p.y, 0) / n };
    const centre = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
    let hits = list.filter((b) => inside(centre(b), d.pts));
    if (!hits.length) hits = list.filter((b) => mid.x >= b.x && mid.x <= b.x + b.w && mid.y >= b.y && mid.y <= b.y + b.h);
    if (!multiple && hits.length > 1) {
      const dist = (b: Box) => Math.hypot(centre(b).x - mid.x, centre(b).y - mid.y);
      hits = [hits.reduce((best, b) => (dist(b) < dist(best) ? b : best))];
    }
    finish(
      hits.map((b) => b.value),
      false,
    );
  };

  // A lost capture (the window lost focus, a gesture took over) drops the loop instead of leaving it half drawn.
  const onPointerCancel = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (draw.current?.id !== e.pointerId) return;
    draw.current = null;
    clearStroke(true);
  };

  // Escape from anywhere inside (the layer, the sheet, the Exit button): closes the sheet, then leaves lasso mode.
  const onRootKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Escape" || !active || e.defaultPrevented) return;
    e.preventDefault();
    e.stopPropagation();
    if (caught) closeSheet();
    else setActive(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== layer.current || caught) return;
    const list = ordered();
    if (!list.length) return;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const at = cursor ? list.findIndex((b) => b.value === cursor) : -1;
    const fwd = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    let next = -1;
    if (e.key === fwd || e.key === "ArrowDown") next = at < 0 ? 0 : (at + 1) % list.length;
    else if (e.key === back || e.key === "ArrowUp") next = at < 0 ? list.length - 1 : (at - 1 + list.length) % list.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = list.length - 1;
    if (next >= 0) {
      e.preventDefault();
      const v = list[next]!.value;
      setCursor(v);
      setEmpty(false);
      const name = targets.current.get(v)?.label ?? v;
      say(`${name}, ${next + 1} of ${list.length}${multiple && picked.includes(v) ? ", added" : ""}.`);
      return;
    }
    if (e.key === " " && multiple) {
      e.preventDefault();
      if (!cursor) return;
      const has = picked.includes(cursor);
      setPicked(has ? picked.filter((v) => v !== cursor) : [...picked, cursor]);
      say(`${targets.current.get(cursor)?.label ?? cursor} ${has ? "removed" : "added"}.`);
      return;
    }
    if (e.key === "Enter" || (e.key === " " && !multiple)) {
      e.preventDefault();
      const set = multiple && picked.length ? picked : cursor ? [cursor] : [];
      if (!set.length) return say("Use the arrow keys to choose something first.");
      const order = list.map((b) => b.value);
      finish(
        order.filter((v) => set.includes(v)),
        true,
      );
    }
  };

  const pending = !caught && picked.length > 0;
  return (
    <Ctx.Provider value={ctx}>
      <div ref={root} tabIndex={-1} onKeyDown={onRootKeyDown} className={cn("relative isolate overflow-hidden rounded-xl border border-border bg-background outline-none", className)}>
        <div inert={active} className="contents">
          {children}
        </div>

        {active && (
          <>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 bg-background/45 motion-safe:animate-[su-lasso-fade_180ms_ease-out_both] dark:bg-background/55" />
            <div
              aria-hidden="true"
              data-live={live ? "true" : "false"}
              className="su-lasso-edge pointer-events-none absolute inset-0 z-10 rounded-[inherit] opacity-80 forced-colors:outline forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]"
              style={{
                boxShadow: "inset 0 0 0 2px color-mix(in oklab, var(--chart-1) 70%, transparent), inset 0 0 32px color-mix(in oklab, var(--chart-1) 40%, transparent)",
                animation: reduced ? undefined : "su-lasso-breathe 2.4s ease-in-out infinite",
                animationPlayState: live ? "running" : "paused",
              }}
            />
            {/* Caught or added targets: each ring pops in once. */}
            {(active ? boxes : [])
              .filter((b) => caught?.includes(b.value) || picked.includes(b.value))
              .map((b) => (
                <div
                  key={b.value}
                  aria-hidden="true"
                  className="pointer-events-none absolute z-20 rounded-xl border-2 border-chart-1 shadow-[0_0_0_4px_color-mix(in_oklab,var(--chart-1)_30%,transparent),0_0_24px_color-mix(in_oklab,var(--chart-1)_50%,transparent)] motion-safe:animate-[su-lasso-ring_280ms_cubic-bezier(0.22,1,0.36,1)_both] forced-colors:border-[Highlight]"
                  style={{ left: b.x - 6, top: b.y - 6, width: b.w + 12, height: b.h + 12 }}
                />
              ))}
            {/* The keyboard cursor: one dashed ring that glides from target to target. */}
            {active &&
              !caught &&
              boxes
                .filter((b) => b.value === cursor)
                .map((b) => (
                  <div
                    key="cursor"
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-0 z-20 rounded-2xl border-2 border-dashed border-foreground/70 transition-transform duration-200 ease-out motion-reduce:transition-none forced-colors:border-[Highlight]"
                    style={{ width: b.w + 20, height: b.h + 20, transform: `translate(${b.x - 10}px, ${b.y - 10}px)` }}
                  />
                ))}
            <div
              ref={layer}
              role="application"
              aria-roledescription="lasso area"
              aria-label={`${label}. ${multiple ? "Arrow keys choose, Space adds, Enter searches" : "Arrow keys choose, Enter searches"}, Escape leaves.`}
              tabIndex={0}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerCancel}
              onLostPointerCapture={onPointerCancel}
              onKeyDown={onKeyDown}
              className={cn("absolute inset-0 z-20 cursor-crosshair touch-none rounded-[inherit] outline-none select-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring", caught && "cursor-default")}
            >
              <svg aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
                <defs>
                  <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="var(--chart-1)" />
                    <stop offset="0.5" stopColor="var(--chart-3)" />
                    <stop offset="1" stopColor="var(--chart-4)" />
                  </linearGradient>
                </defs>
                <g>
                  <path ref={glow} data-su-lasso-stroke="" className="forced-colors:[stroke:Highlight]" fill="none" stroke={`url(#${gradId})`} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" opacity={0.35} style={{ filter: "blur(6px)" }} />
                  <path ref={stroke} data-su-lasso-stroke="" className="forced-colors:[stroke:Highlight]" fill="color-mix(in oklab, var(--chart-1) 8%, transparent)" stroke={`url(#${gradId})`} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
                </g>
              </svg>
            </div>
            {!caught && (
              <p aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-3 z-30 mx-auto w-fit max-w-[calc(100%-24px)] rounded-full border border-border bg-popover px-3 py-1 text-center text-[12.5px] font-medium text-popover-foreground shadow-sm">
                {empty ? emptyText : pending ? `${picked.length} added. Enter searches.` : hint}
              </p>
            )}
            {caught && (
              <div
                ref={sheet}
                role="region"
                aria-label="Lasso result"
                tabIndex={-1}
                className="absolute inset-x-3 bottom-3 z-40 max-h-[calc(100%-24px)] overflow-auto rounded-2xl border border-border bg-popover p-4 text-popover-foreground shadow-xl outline-none"
              >
                {renderResult?.(caught, done)}
              </div>
            )}
          </>
        )}

        {showTrigger && (
          <button
            ref={trigger}
            type="button"
            onClick={() => {
              const next = !active;
              setActive(next);
              if (next) {
                say(`${label} on. ${hint}, or use the arrow keys.`);
                requestAnimationFrame(() => layer.current?.focus({ preventScroll: true }));
              } else say("");
            }}
            className={cn(
              "absolute bottom-3 z-30 inline-flex h-9 items-center gap-2 rounded-full border px-4 text-[13px] font-medium shadow-md transition-[background-color,color,transform] duration-150 ease-out start-1/2 -translate-x-1/2 rtl:translate-x-1/2 active:scale-[0.96] motion-reduce:active:scale-100",
              active ? "border-border bg-popover text-popover-foreground hover:bg-muted" : "border-transparent bg-primary text-primary-foreground hover:bg-primary/90",
              caught && "hidden",
              focusRing,
            )}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
                  {active ? <path d="m4 4 8 8M12 4l-8 8" /> : <path d="M8 2.75c3.2 0 5.75 1.7 5.75 3.85S11.2 10.45 8 10.45 2.25 8.75 2.25 6.6 4.8 2.75 8 2.75ZM4.4 9.3c-.9.8-.9 2.1.1 2.6.9.5 1.5 1.2 1.2 2.35" />}
            </svg>
            {active ? "Exit lasso" : triggerLabel}
          </button>
        )}

        <span role="status" aria-live="polite" className="sr-only">
          {message}
        </span>
      </div>
    </Ctx.Provider>
  );
}

export default LassoSearch;
