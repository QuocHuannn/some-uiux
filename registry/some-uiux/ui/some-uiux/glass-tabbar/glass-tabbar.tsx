"use client";

/**
 * Glass Tab Bar: a floating glass bar for the top-level sections of a phone app, with an optional round action bubble
 * beside it (compose, find). The chosen tab sits under a lens that glides on a critically damped spring; while it
 * travels it lifts, stretches along its path and turns clear, magnifying the icons it passes, then settles back into a
 * soft fill. Press the chosen tab and drag to slide the lens; let go and it lands on the nearest tab. The bar shrinks
 * to a compact pill on scroll down and grows back on scroll up.
 *
 * Motion is written to styles on animation frames (transform, opacity, a colour variable); React renders only on a
 * tab, compact or size change. The compact morph is one transform on the bar. The glass is GlassSurface.
 */

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { createSpring, prefersReducedMotion, releaseVelocity, rubberBand, stretchFor, type SpringHandle } from "@/lib/some-uiux/motion";
import { GlassSurface } from "@/components/ui/some-uiux/glass-surface/glass-surface";

export interface GlassTabBarItem {
  value: string;
  /** Text under the icon, and the tab's name for assistive tech. On the action it is never drawn, only announced. */
  label: string;
  /** Drawn at 22px; svg icons are sized automatically. */
  icon: ReactNode;
  /** A count on the icon; 0 or empty hides it. */
  badge?: number | string;
  /** What a screen reader hears with the badge. Default "<badge> new". */
  badgeLabel?: string;
}

export interface GlassTabBarProps {
  items: GlassTabBarItem[];
  value?: string;
  /** Initial tab when uncontrolled. Defaults to the first item. */
  defaultValue?: string;
  /** Fires with the new value whenever the selection changes, whether by tap, lens drag or arrow keys. */
  onValueChange?: (value: string) => void;
  /** An extra circular tab to the right of the bar (compose, find). Selectable, and last in the arrow-key order. */
  action?: GlassTabBarItem;
  compact?: boolean;
  defaultCompact?: boolean;
  onCompactChange?: (compact: boolean) => void;
  /** Element whose scrolling drives the compact state; omitted, the page scroll is used. */
  scrollRef?: RefObject<HTMLElement | null>;
  /** Compact the bar while the reader scrolls toward the end, restore it when they scroll back. Default true. */
  collapseOnScroll?: boolean;
  /** Name announced for the nav landmark and the tablist inside it. Default "Tabs". */
  label?: string;
  /** On the nav. Pin it with this (e.g. `fixed inset-x-0 bottom-4`); the bar centres itself inside. */
  className?: string;
  style?: CSSProperties;
}

/** Critically damped: the lens glides without overshoot. */
const LENS = { stiffness: 320, damping: 36, rest: 0.05 };
/** Bar padding, px (p-1). */
const PAD = 4;
/** How far the release speed (px/ms) carries the lens, in ms. */
const CARRY = 140;
/** Scroll distance (px) in one direction before the bar changes size. */
const SCROLL_STEP = 10;

const hasBadge = (b: GlassTabBarItem["badge"]) => b !== undefined && b !== 0 && b !== "";

function Badge({ item }: { item: GlassTabBarItem }) {
  if (!hasBadge(item.badge)) return null;
  return (
    <span aria-hidden="true" className="absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none font-semibold text-primary-foreground tabular-nums ring-2 ring-[color-mix(in_oklab,var(--background)_70%,transparent)]">
      {typeof item.badge === "number" && item.badge > 99 ? "99+" : item.badge}
    </span>
  );
}

export function GlassTabBar({
  items,
  value: valueProp,
  defaultValue,
  onValueChange,
  action,
  compact: compactProp,
  defaultCompact = false,
  onCompactChange,
  scrollRef,
  collapseOnScroll = true,
  label = "Tabs",
  className,
  style,
}: GlassTabBarProps) {
  const [ownValue, setOwnValue] = useState(defaultValue ?? items[0]?.value);
  const value = valueProp ?? ownValue;
  const [ownCompact, setOwnCompact] = useState(defaultCompact);
  const compact = compactProp ?? ownCompact;
  const all = action ? [...items, action] : items;
  const index = items.findIndex((t) => t.value === value);
  const focusIndex = Math.max(0, all.findIndex((t) => t.value === value));

  const bar = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLSpanElement>(null);
  const lensFill = useRef<HTMLSpanElement>(null);
  const lensClear = useRef<HTMLSpanElement>(null);
  const copy = useRef<HTMLSpanElement>(null);
  const tabEls = useRef(new Map<string, HTMLButtonElement>());
  const slots = useRef<{ x: number; w: number }[]>([]);
  const spring = useRef<SpringHandle | null>(null);
  const lift = useRef(0);
  const drag = useRef<{ id: number; x0: number; lens0: number; moved: boolean; samples: { x: number; t: number }[] } | null>(null);
  const swallow = useRef(false);
  const placed = useRef(false);

  const setCompact = (next: boolean) => {
    if (next === compact) return;
    if (compactProp === undefined) setOwnCompact(next);
    onCompactChange?.(next);
  };
  const setCompactRef = useRef(setCompact);
  useLayoutEffect(() => {
    setCompactRef.current = setCompact;
  });

  /** Paint the lens at the spring's position: speed lifts, stretches and clears it; tabs near it take the tint. */
  const paint = () => {
    const s = spring.current;
    const l = lens.current;
    const slot = slots.current[0];
    if (!s || !l || !slot) return;
    const x = s.value;
    const speed = Math.abs(s.velocity);
    const moving = prefersReducedMotion() ? 0 : Math.min(1, speed / 900);
    const k = Math.max(moving, lift.current);
    // stretchFor gives extra px for a speed in px/s; as a scale it is a share of the lens width.
    const stretch = prefersReducedMotion() ? 0 : stretchFor(speed, slot.w, 0.18) / slot.w;
    l.style.transform = `translate3d(${x}px, 0, 0) scale(${1 + 0.1 * k + stretch}, ${1 + 0.1 * k - stretch * 0.4})`;
    if (lensFill.current) lensFill.current.style.opacity = String(1 - k);
    if (lensClear.current) lensClear.current.style.opacity = String(k);
    if (copy.current) {
      copy.current.style.opacity = String(k);
      const cx = x + slot.w / 2;
      // Magnify about the lens centre: the copy's rows sit 4px down and are 56px tall, so their middle is at 32px.
      copy.current.style.transform = `translate3d(${-x}px, 0, 0) translate(${cx}px, 32px) scale(${1 + 0.18 * k}) translate(${-cx}px, -32px)`;
    }
    const centre = x + slot.w / 2;
    items.forEach((t, i) => {
      const el = tabEls.current.get(t.value);
      const box = slots.current[i];
      if (!el || !box) return;
      const near = Math.max(0, 1 - Math.abs(box.x + box.w / 2 - centre) / box.w);
      el.style.setProperty("--su-tab-near", String(index < 0 ? 0 : near));
    });
  };
  const paintRef = useRef(paint);
  useLayoutEffect(() => {
    paintRef.current = paint;
  });
  // A layout effect declared before the measuring one, so the spring exists when the lens is first placed.
  useLayoutEffect(() => {
    const s = createSpring(0, { config: LENS, onUpdate: () => paintRef.current(), onRest: () => paintRef.current() });
    spring.current = s;
    return () => s.stop();
  }, []);

  // Measure the slots after layout and on resize; send the lens to the chosen tab (at once the first time).
  const itemKey = items.map((t) => t.value).join("\u0001");
  useLayoutEffect(() => {
    const el = bar.current;
    if (!el) return;
    const measure = (instant: boolean) => {
      slots.current = items.map((t) => {
        const b = tabEls.current.get(t.value);
        return b ? { x: b.offsetLeft, w: b.offsetWidth } : { x: 0, w: 0 };
      });
      const s = spring.current;
      const box = slots.current[index];
      // With the action chosen the lens is hidden and stays put; coming back, it appears on its tab without a glide.
      if (!box) placed.current = false;
      if (!s || !box || drag.current?.moved) return paintRef.current();
      if (instant || !placed.current) s.jump(box.x);
      else s.set(box.x);
      placed.current = true;
      paintRef.current();
    };
    measure(false);
    if (typeof ResizeObserver === "undefined") return;
    let size = el.offsetWidth;
    const ro = new ResizeObserver(() => {
      if (el.offsetWidth === size) return;
      size = el.offsetWidth;
      measure(true);
    });
    ro.observe(el);
    return () => ro.disconnect();
    // items are read fresh each run; the key and the index cover what moves the slots.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, itemKey]);

  // Shrink on scroll down, grow on scroll up (after SCROLL_STEP px in one direction), checked once per frame.
  useEffect(() => {
    if (!collapseOnScroll) return;
    const target: HTMLElement | Window = scrollRef?.current ?? window;
    const read = () => (target instanceof Window ? window.scrollY : target.scrollTop);
    let last = read();
    let run = 0;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = read();
        const dy = y - last;
        last = y;
        run = Math.sign(dy) === Math.sign(run) ? run + dy : dy;
        if (y <= 8) setCompactRef.current(false);
        else if (run > SCROLL_STEP) setCompactRef.current(true);
        else if (run < -SCROLL_STEP) setCompactRef.current(false);
      });
    };
    target.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      target.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [collapseOnScroll, scrollRef]);

  const choose = (i: number, focus: boolean) => {
    const t = all[(i + all.length) % all.length];
    if (!t) return;
    if (focus) tabEls.current.get(t.value)?.focus();
    setCompact(false);
    if (t.value === value) return;
    if (valueProp === undefined) setOwnValue(t.value);
    onValueChange?.(t.value);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      choose(focusIndex + ((e.key === "ArrowRight") !== rtl ? 1 : -1), true);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      choose(e.key === "Home" ? 0 : all.length - 1, true);
    }
  };

  /* ── Press and drag the lens ── */
  const setLift = (v: number) => {
    lift.current = v;
    paintRef.current();
  };
  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>, i: number) => {
    swallow.current = false;
    if (i !== index || e.button !== 0 || !spring.current) return;
    drag.current = { id: e.pointerId, x0: e.clientX, lens0: spring.current.value, moved: false, samples: [{ x: e.clientX, t: e.timeStamp }] };
    if (!prefersReducedMotion()) setLift(1);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    const s = spring.current;
    if (!d || !s || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x0;
    if (!d.moved) {
      if (Math.abs(dx) < 6) return;
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 12) d.samples.shift();
    const first = slots.current[0];
    const last = slots.current.at(-1);
    if (!first || !last) return;
    // The bar may be scaled down (compact): move in its own pixels.
    const scale = bar.current ? bar.current.getBoundingClientRect().width / bar.current.offsetWidth || 1 : 1;
    const raw = d.lens0 + dx / scale;
    s.jump(raw < first.x ? first.x + rubberBand(raw - first.x, 18) : raw > last.x ? last.x + rubberBand(raw - last.x, 18) : raw);
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLButtonElement>, cancel: boolean) => {
    const d = drag.current;
    const s = spring.current;
    if (!d || !s || d.id !== e.pointerId) return;
    drag.current = null;
    setLift(0);
    if (!d.moved) return;
    swallow.current = true;
    const v = cancel ? 0 : releaseVelocity(d.samples, e.timeStamp);
    const slot = slots.current[0];
    const centre = s.value + (slot?.w ?? 0) / 2 + v * CARRY;
    let to = Math.max(0, index);
    slots.current.forEach((b, i) => {
      const best = slots.current[to];
      if (!best || Math.abs(b.x + b.w / 2 - centre) < Math.abs(best.x + best.w / 2 - centre)) to = i;
    });
    const box = slots.current[to];
    if (box) s.set(box.x, { velocity: v * 1000 });
    if (to !== index) choose(to, false);
  };

  const iconBox = "relative inline-flex size-[22px] flex-none items-center justify-center [&>svg]:size-full";
  const n = items.length;
  // Tabs share the nav's width (a size container), minus the bar padding, the gap, the action and a margin each side:
  // 50px to 76px each.
  const slotWidth = `clamp(50px, calc((100cqw - ${action ? 124 : 48}px) / ${Math.max(1, n)}), 76px)`;

  const tabBody = (t: GlassTabBarItem, decorative: boolean) => (
    <>
      <span aria-hidden="true" className={cn(iconBox, "transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", compact && "translate-y-[7px]")}>
        {t.icon}
        {!decorative && <Badge item={t} />}
      </span>
      <span
        aria-hidden={decorative || undefined}
        className={cn(
          "max-w-full truncate px-0.5 text-[11px] leading-[14px] font-medium transition-opacity duration-(--su-dur-base) motion-reduce:transition-none",
          compact && "opacity-0",
        )}
      >
        {t.label}
      </span>
    </>
  );

  const actionOn = !!action && value === action.value;

  return (
    <nav aria-label={label} data-slot="glass-tabbar" style={style} className={cn("pointer-events-none flex justify-center [container-type:inline-size]", className)}>
      <div
        role="tablist"
        aria-label={`${label} sections`}
        aria-orientation="horizontal"
        onKeyDown={onKeyDown}
        data-su-compact={compact ? "" : undefined}
        className="flex max-w-full origin-bottom items-center gap-2.5 transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) data-[su-compact]:scale-[0.8] motion-reduce:transition-none"
      >
        <div ref={bar} className="pointer-events-auto relative isolate flex h-16 min-w-0 items-center rounded-full p-1 touch-pan-y select-none">
          <GlassSurface aria-hidden="true" material="regular" elevation="lg" className="pointer-events-none absolute inset-0 -z-10 rounded-full" />
          {/* The lens: a soft fill at rest; while moving it lifts and shows the row magnified through it. */}
          <span
            ref={lens}
            aria-hidden="true"
            style={{ width: slotWidth, left: 0, opacity: index < 0 ? 0 : 1, top: PAD, transition: index < 0 ? undefined : "none" }}
            className="pointer-events-none absolute z-[1] h-14 overflow-hidden rounded-full transition-opacity duration-(--su-dur-fast) will-change-transform"
          >
            <span ref={lensFill} className="absolute inset-0 rounded-full bg-[color-mix(in_oklab,var(--foreground)_9%,transparent)] dark:bg-[color-mix(in_oklab,var(--foreground)_14%,transparent)] contrast-more:bg-[color-mix(in_oklab,var(--foreground)_18%,transparent)]" />
            <span className="absolute inset-0 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_oklab,white_55%,transparent),0_6px_18px_-6px_color-mix(in_oklab,black_30%,transparent)] dark:shadow-[inset_0_0_0_1px_color-mix(in_oklab,white_16%,transparent),0_6px_18px_-6px_color-mix(in_oklab,black_60%,transparent)]" />
            {/* While moving the lens turns clear: this backing hides the tabs under it so only the magnified copy shows. */}
            <span ref={lensClear} className="absolute inset-0 rounded-full bg-[color-mix(in_oklab,var(--background)_80%,transparent)] opacity-0 backdrop-blur-[2px]" />
            <span ref={copy} className="absolute top-[-4px] left-0 flex w-max origin-top-left p-1 text-foreground opacity-0">
              {items.map((t) => (
                <span key={t.value} style={{ width: slotWidth }} className="flex h-14 flex-none flex-col items-center justify-center gap-0.5">
                  {tabBody(t, true)}
                </span>
              ))}
            </span>
          </span>
          {items.map((t, i) => {
            const on = i === index;
            return (
              <button
                key={t.value}
                ref={(el) => {
                  if (el) tabEls.current.set(t.value, el);
                  else tabEls.current.delete(t.value);
                }}
                type="button"
                role="tab"
                aria-selected={on}
                tabIndex={i === focusIndex ? 0 : -1}
                style={{ width: slotWidth }}
                onClick={() => {
                  if (swallow.current) {
                    swallow.current = false;
                    return;
                  }
                  choose(i, false);
                }}
                onPointerDown={(e) => onPointerDown(e, i)}
                onPointerMove={onPointerMove}
                onPointerUp={(e) => onPointerUp(e, false)}
                onPointerCancel={(e) => onPointerUp(e, true)}
                className={cn(
                  "relative z-[2] flex h-14 flex-none cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full outline-none",
                  "text-[color-mix(in_oklab,var(--primary)_calc(var(--su-tab-near,0)*100%),color-mix(in_oklab,var(--foreground)_78%,transparent))]",
                  "contrast-more:text-foreground",
                  "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  on && "cursor-grab active:cursor-grabbing",
                )}
              >
                {tabBody(t, false)}
                {hasBadge(t.badge) && <span className="sr-only">, {t.badgeLabel ?? `${t.badge} new`}</span>}
              </button>
            );
          })}
        </div>
        {action && (
          <button
            ref={(el) => {
              if (el) tabEls.current.set(action.value, el);
              else tabEls.current.delete(action.value);
            }}
            type="button"
            role="tab"
            aria-selected={actionOn}
            aria-label={hasBadge(action.badge) ? `${action.label}, ${action.badgeLabel ?? `${action.badge} new`}` : action.label}
            tabIndex={focusIndex === all.length - 1 ? 0 : -1}
            onClick={() => choose(all.length - 1, false)}
            className={cn(
              "pointer-events-auto relative isolate grid size-16 flex-none cursor-pointer place-items-center rounded-full outline-none",
              "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              actionOn ? "text-primary" : "text-[color-mix(in_oklab,var(--foreground)_78%,transparent)] contrast-more:text-foreground",
            )}
          >
            <GlassSurface aria-hidden="true" material="regular" elevation="lg" className="pointer-events-none absolute inset-0 -z-10 rounded-full" />
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-1 rounded-full bg-[color-mix(in_oklab,var(--foreground)_9%,transparent)] opacity-0 transition-opacity duration-(--su-dur-base) dark:bg-[color-mix(in_oklab,var(--foreground)_14%,transparent)]",
                actionOn && "opacity-100",
              )}
            />
            <span aria-hidden="true" className={iconBox}>
              {action.icon}
              <Badge item={action} />
            </span>
          </button>
        )}
      </div>
    </nav>
  );
}

export default GlassTabBar;
