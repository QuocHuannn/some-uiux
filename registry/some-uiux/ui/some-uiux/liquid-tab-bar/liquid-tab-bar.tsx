"use client";

/**
 * Liquid Tab Bar: an icon bar for switching between the few top-level areas of an app. A dark pill (the lens) springs
 * to the chosen tab and takes its width; inside it the tabs are drawn again in inverted colours with filled icons, so
 * whatever passes under it fills in. The chosen tab's label opens as the lens arrives, and the lens can be grabbed
 * and thrown along the bar.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, createSpring, releaseVelocity, rubberBand, type SpringHandle } from "@/lib/some-uiux/motion";

export interface LiquidTab {
  value: string;
  label: string;
  /** Outline icon for the tab. */
  icon: ReactNode;
  /** Shown in place of `icon` while under the lens. Without it the outline icon gets a solid fill (suits closed shapes). */
  activeIcon?: ReactNode;
  /** A count that rolls on change and hides at 0. */
  badge?: number;
  /** What a screen reader hears with the count. Default "<n> new". */
  badgeLabel?: string;
}

export interface LiquidTabBarProps {
  tabs: LiquidTab[];
  value: string;
  onValueChange: (value: string) => void;
  /** Which tabs show their label: the chosen one, every tab, or none. Default "active". */
  labels?: "active" | "always" | "none";
  /** Accessible name of the tab list. Default "Sections". */
  label?: string;
  /** Base id for the tab and panel ids (see liquidTabId / liquidPanelId). Defaults to a generated id. */
  id?: string;
  className?: string;
}

/** The id of a tab, for a panel's aria-labelledby. */
export const liquidTabId = (id: string, value: string) => `${id}-tab-${value}`;
/** The id of the panel a tab controls (its aria-controls). */
export const liquidPanelId = (id: string, value: string) => `${id}-panel-${value}`;

/** Layout constants shared by the measuring code and the classes below. */
const PAD = 4;
const GAP = 4;
const SLOT = 44;
/** How far the release speed (px/ms) carries the lens, in ms. */
const CARRY = 140;

const showsLabel = (labels: LiquidTabBarProps["labels"], selected: boolean) => labels === "always" || (labels === "active" && selected);

function Count({ n }: { n: number }) {
  const [last, setLast] = useState(n);
  if (n > 0 && n !== last) setLast(n);
  const shown = n > 0 ? n : last;
  return (
    <span
      aria-hidden="true"
      data-on={n > 0 ? "" : undefined}
      className="pointer-events-none absolute -top-1.5 -right-2 flex h-4 min-w-4 scale-50 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-none font-semibold text-background tabular-nums opacity-0 transition-[scale,opacity] duration-(--su-dur-slow) ease-(--su-ease-pop) data-[on]:scale-100 data-[on]:opacity-100 motion-reduce:transition-opacity"
    >
      <Odometer value={Math.min(shown, 99)} format={(v) => (shown > 99 ? "99+" : String(Math.round(v)))} />
    </span>
  );
}

export function LiquidTabBar({ tabs, value, onValueChange, labels = "active", label = "Sections", id: idProp, className }: LiquidTabBarProps) {
  const auto = useId();
  const id = idProp ?? auto.replace(/:/g, "");
  const list = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLSpanElement>(null);
  const copy = useRef<HTMLSpanElement>(null);
  const tabEls = useRef(new Map<string, HTMLButtonElement>());
  const labelEls = useRef(new Map<string, HTMLSpanElement>());
  const springs = useRef<{ x: SpringHandle; w: SpringHandle } | null>(null);
  const drag = useRef<{ pointerId: number; x0: number; lens0: number; moved: boolean; samples: { x: number; t: number }[] } | null>(null);
  const swallowClick = useRef(false);
  /** The tab under the mouse, which the lens leans toward (null: none, or touch). */
  const hovered = useRef<number | null>(null);
  const placed = useRef(false);
  /** Natural width of each label (with its leading gap); null until measured after mount. */
  const [widths, setWidths] = useState<Record<string, number> | null>(null);

  const index = Math.max(0, tabs.findIndex((t) => t.value === value));

  /**
   * Where each tab ends up once every label has settled, from the measured label widths, in the bar's own left-to-right
   * coordinates. In a right-to-left page the row is mirrored, so each box is measured back from the bar's final width.
   */
  const finalBoxes = () => {
    let x = PAD;
    const ltr = tabs.map((t) => {
      const w = SLOT + (showsLabel(labels, t.value === value) ? (widths?.[t.value] ?? 0) : 0);
      const box = { x, w };
      x += w + GAP;
      return box;
    });
    const rtl = !!list.current && getComputedStyle(list.current).direction === "rtl";
    if (!rtl) return ltr;
    const total = x - GAP + PAD;
    return ltr.map((b) => ({ x: total - b.x - b.w, w: b.w }));
  };
  /** Which way the lens leans toward tab `i`: by where the tabs sit on screen, so it is right in both directions. */
  const leanFor = (i: number | null, boxes: { x: number; w: number }[]) => {
    const from = boxes[index];
    const to = i === null ? undefined : boxes[i];
    return !from || !to || i === index ? 0 : Math.sign(to.x - from.x) * 3;
  };

  const paint = () => {
    const s = springs.current;
    if (!s || !lens.current || !copy.current) return;
    lens.current.style.transform = `translate3d(${s.x.value}px, ${PAD}px, 0)`;
    lens.current.style.width = `${Math.max(0, s.w.value)}px`;
    copy.current.style.transform = `translate3d(${-s.x.value}px, ${-PAD}px, 0)`;
  };
  const paintRef = useRef(paint);
  useLayoutEffect(() => {
    paintRef.current = paint;
  });
  useEffect(() => {
    const draw = () => paintRef.current();
    springs.current = { x: createSpring(0, { onUpdate: draw }), w: createSpring(0, { onUpdate: draw }) };
    const s = springs.current;
    return () => {
      s.x.stop();
      s.w.stop();
    };
  }, []);

  // Measure the labels' natural widths: a ResizeObserver reports them after the first layout (before paint), and again
  // whenever a label changes size (new text, a late web font).
  const labelKey = tabs.map((t) => `${t.value}\u0000${t.label}`).join("\u0001");
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const next: Record<string, number> = {};
      labelEls.current.forEach((el, v) => (next[v] = Math.ceil(el.getBoundingClientRect().width)));
      setWidths((prev) => (prev && Object.keys(next).length === Object.keys(prev).length && Object.keys(next).every((k) => prev[k] === next[k]) ? prev : next));
    };
    const ro = new ResizeObserver(measure);
    labelEls.current.forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [labelKey]);

  // Send the lens to the chosen tab: at once the first time, on the spring after that.
  useLayoutEffect(() => {
    const s = springs.current;
    if (!s || !widths || drag.current?.moved) return;
    const box = finalBoxes()[index];
    if (!box) return;
    if (!placed.current) {
      s.x.jump(box.x);
      s.w.jump(box.w);
      placed.current = true;
    } else {
      s.x.set(box.x + leanFor(hovered.current, finalBoxes()));
      s.w.set(box.w);
    }
  });

  // aria-controls only for panels that exist on the page (a dangling reference is invalid ARIA). Panels usually render
  // one at a time for the chosen tab, so check again after every change.
  useEffect(() => {
    tabEls.current.forEach((el, v) => {
      const panel = liquidPanelId(id, v);
      if (document.getElementById(panel)) el.setAttribute("aria-controls", panel);
      else el.removeAttribute("aria-controls");
    });
  });

  const select = (i: number, focus: boolean) => {
    const t = tabs[(i + tabs.length) % tabs.length];
    if (!t) return;
    if (t.value !== value) onValueChange(t.value);
    if (focus) tabEls.current.get(t.value)?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const map: Record<string, number> = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 };
    if (e.key in map) {
      e.preventDefault();
      select(index + map[e.key]!, true);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      select(e.key === "Home" ? 0 : tabs.length - 1, true);
    }
  };

  /* ── Hover lean (mouse only) ── */
  const leanToward = (i: number | null) => {
    const s = springs.current;
    const boxes = finalBoxes();
    const box = boxes[index];
    if (!s || !box || drag.current?.moved) return;
    hovered.current = i;
    s.x.set(box.x + leanFor(i, boxes));
  };

  /* ── Grab and throw the lens ── */
  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>, i: number) => {
    // A throw that ended without a click (touch) must not eat the next press.
    swallowClick.current = false;
    if (i !== index || e.button !== 0 || !springs.current) return;
    drag.current = { pointerId: e.pointerId, x0: e.clientX, lens0: springs.current.x.value, moved: false, samples: [{ x: e.clientX, t: e.timeStamp }] };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    const s = springs.current;
    if (!d || !s || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.x0;
    if (!d.moved) {
      if (Math.abs(dx) < 6) return;
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 12) d.samples.shift();
    const boxes = finalBoxes();
    const min = Math.min(...boxes.map((b) => b.x));
    const max = Math.max(...boxes.map((b) => b.x + b.w)) - s.w.value;
    const raw = d.lens0 + dx;
    s.x.jump(raw < min ? min + rubberBand(raw - min, 24) : raw > max ? max + rubberBand(raw - max, 24) : raw);
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLButtonElement>, cancel: boolean) => {
    const d = drag.current;
    const s = springs.current;
    if (!d || !s || d.pointerId !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    swallowClick.current = true;
    const v = cancel ? 0 : releaseVelocity(d.samples, e.timeStamp);
    // Where the lens's centre would coast to, then the tab whose centre is nearest (as laid out right now).
    const centre = s.x.value + s.w.value / 2 + v * CARRY;
    const rects = tabs.map((t) => {
      const el = tabEls.current.get(t.value);
      return el ? el.offsetLeft + el.offsetWidth / 2 : 0;
    });
    let to = index;
    rects.forEach((c, i) => {
      if (Math.abs(c - centre) < Math.abs((rects[to] ?? 0) - centre)) to = i;
    });
    // A fast release that would land back home still steps one tab in the direction of the throw (by screen position,
    // so it is right in both reading directions).
    if (to === index && Math.abs(v) > 0.45) {
      const home = rects[index] ?? 0;
      let best = Infinity;
      rects.forEach((c, i) => {
        const ahead = (c - home) * Math.sign(v);
        if (ahead > 0 && ahead < best) {
          best = ahead;
          to = i;
        }
      });
    }
    if (to === index) {
      const box = finalBoxes()[index];
      if (box) s.x.set(box.x, { velocity: v * 1000 });
    } else {
      s.x.set(s.x.value, { velocity: v * 1000 });
      select(to, false);
    }
  };

  const row = (inverted: boolean) =>
    tabs.map((t, i) => {
      const selected = i === index;
      const open = showsLabel(labels, selected);
      const w = widths?.[t.value];
      const labelStyle = { width: open ? (w === undefined ? "auto" : `${w}px`) : "0px" };
      const labelBox = (
        <span
          aria-hidden={inverted || undefined}
          style={labelStyle}
          data-open={open ? "" : undefined}
          data-measured={widths ? "" : undefined}
          className={cn(
            "flex overflow-hidden opacity-0 data-[open]:opacity-100",
            // The label being left fades at once; the new one fades in as the lens arrives. Widths glide on the same spring as the lens.
            "data-[measured]:transition-[width,opacity] data-[measured]:duration-[var(--su-dur-glide),var(--su-dur-fast)] data-[measured]:ease-[var(--su-ease-glide),var(--su-ease-out)]",
            labels === "active" && "data-[open]:data-[measured]:duration-[var(--su-dur-glide),var(--su-dur-slow)] data-[open]:data-[measured]:delay-[0ms,160ms]",
            "motion-reduce:data-[measured]:transition-none",
          )}
        >
          <span
            ref={
              inverted
                ? undefined
                : (n) => {
                    if (n) labelEls.current.set(t.value, n);
                    else labelEls.current.delete(t.value);
                  }
            }
            className="inline-block max-w-[7.5rem] flex-none truncate ps-2 pe-1 text-[13.5px] leading-5 font-medium whitespace-nowrap"
          >
            {t.label}
          </span>
        </span>
      );
      const icon = (
        <span aria-hidden="true" className={cn("relative inline-flex size-5 flex-none [&>svg]:size-full", inverted && !t.activeIcon && "[&_svg]:fill-current")}>
          {inverted ? (t.activeIcon ?? t.icon) : t.icon}
          {t.badge !== undefined && <Count n={t.badge} />}
        </span>
      );
      const inner = "flex h-10 flex-none items-center justify-center rounded-full px-3";
      if (inverted)
        return (
          <span key={t.value} className={inner}>
            {icon}
            {labelBox}
          </span>
        );
      const badgeText = t.badge ? (t.badgeLabel ?? `${t.badge} new`) : "";
      return (
        <button
          key={t.value}
          ref={(n) => {
            if (n) tabEls.current.set(t.value, n);
            else tabEls.current.delete(t.value);
          }}
          type="button"
          role="tab"
          id={liquidTabId(id, t.value)}
          aria-selected={selected}
          tabIndex={selected ? 0 : -1}
          onClick={() => {
            if (swallowClick.current) {
              swallowClick.current = false;
              return;
            }
            select(i, false);
          }}
          onPointerEnter={(e) => e.pointerType === "mouse" && leanToward(i)}
          onPointerDown={(e) => onPointerDown(e, i)}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => onPointerUp(e, false)}
          onPointerCancel={(e) => onPointerUp(e, true)}
          className={cn(
            inner,
            "cursor-pointer text-muted-foreground outline-none select-none touch-pan-y",
            "transition-colors duration-(--su-dur-fast) [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
            "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            selected && "cursor-grab active:cursor-grabbing",
          )}
        >
          {icon}
          {labelBox}
          {badgeText && <span className="sr-only">, {badgeText}</span>}
        </button>
      );
    });

  return (
    <div
      ref={list}
      role="tablist"
      aria-label={label}
      aria-orientation="horizontal"
      onKeyDown={onKeyDown}
      onPointerLeave={(e) => e.pointerType === "mouse" && leanToward(null)}
      className={cn(
        "relative isolate inline-flex max-w-full items-center gap-1 overflow-hidden rounded-full p-1",
        "bg-[color-mix(in_srgb,var(--foreground)_4.5%,var(--background))] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_6%,transparent)] dark:bg-[color-mix(in_srgb,var(--foreground)_7%,var(--background))]",
        className,
      )}
    >
      <MotionStyle />
      {row(false)}
      {/* The lens: the same row again in inverted colours, seen through a pill that moves over the bar. */}
      <span
        ref={lens}
        aria-hidden="true"
        data-ready={widths ? "" : undefined}
        className="pointer-events-none absolute top-0 left-0 z-[2] h-10 overflow-hidden rounded-full bg-foreground text-background opacity-0 shadow-[0_1px_2px_rgb(0_0_0/0.18),0_4px_12px_-4px_rgb(0_0_0/0.3)] data-[ready]:opacity-100"
      >
        <span ref={copy} className="absolute top-0 left-0 flex w-max items-center gap-1 p-1">
          {row(true)}
        </span>
      </span>
    </div>
  );
}

export default LiquidTabBar;
