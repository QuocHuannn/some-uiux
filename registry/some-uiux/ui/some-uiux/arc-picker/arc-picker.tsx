"use client";
/* Adapted from starc007/ui-components (MIT, © 2026 Saurabh Chauhan) components/motion/arc-picker.tsx @3dab42e. */

/**
 * ArcPicker: one choice from a list whose words lie on a curve, like the edge of a dial seen from the side. The chosen
 * word sits at the apex between two brackets; the others lean away along the arc and fade toward its ends. The arc
 * can bow to the right (default), left, top or bottom; top and bottom roll sideways.
 *
 * Drag along the arc (a flick coasts a few words on), scroll it, click a word, or use the arrow keys, Home, End, Page
 * Up and Page Down (Shift + arrow jumps five). The choice changes live as each word passes the apex, so the app can
 * preview it while the hand is still moving. Disabled options are skipped. At either end the wheel goes back to the
 * page.
 *
 * A native radio group: each word is a radio button with one Tab stop, focus follows the choice, and `name` submits it
 * in a form. A controlled value the app refuses rolls back. Positions are written straight to the words' transforms
 * from one spring; React renders only when the choice changes. Reduced motion: no glide, the arc steps word by word.
 *
 * Changes from the source: the kit spring instead of a motion library, kit tokens, a mouse released outside the window
 * ends the drag, keyboard presses are never swallowed after a drag, pointer-capture loss settles back, and our copy.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SPRING, createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";

export interface ArcPickerOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export type ArcPickerSide = "top" | "bottom" | "left" | "right";

export interface ArcPickerProps {
  options: readonly ArcPickerOption[];
  value?: string;
  defaultValue?: string;
  /** Called for each enabled option that reaches the apex: on a click or key, and while dragging, scrolling and coasting. */
  onValueChange?: (value: string) => void;
  /** The side the arc bows toward. Top and bottom roll sideways. Default "right". */
  side?: ArcPickerSide;
  /** Radius of the arc in px; larger is gentler. Default 280. */
  radius?: number;
  /** Spacing along the arc in px. Sideways arcs also make room for the widest label. Default 48. */
  itemHeight?: number;
  /** Words in view along the arc. Default 7. */
  visibleCount?: number;
  disabled?: boolean;
  /** Submits the choice in a form. */
  name?: string;
  /** Names the group. Default "Choose an option". */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  className?: string;
}

/** How far a flick coasts: release speed (options per second) times this, before the spring settles it. */
const COAST = 0.18;
const WHEEL_SETTLE = 120;
/** Room for the brackets beside the chosen word, their gap, and how far they open while moving. */
const BRACKET = 24;
const BRACKET_GAP = 4;
const BRACKET_OPEN = 6;
const EXPAND = { stiffness: 220, damping: 24 };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function ArcPicker({
  options,
  value,
  defaultValue,
  onValueChange,
  side = "right",
  radius = 280,
  itemHeight = 48,
  visibleCount = 7,
  disabled = false,
  name,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  className,
}: ArcPickerProps) {
  const horizontal = side === "top" || side === "bottom";
  const hintId = useId();
  const root = useRef<HTMLDivElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const frame = useRef<{ lead: HTMLSpanElement | null; trail: HTMLSpanElement | null }>({ lead: null, trail: null });
  const first = options.find((o) => !o.disabled)?.value;
  const [own, setOwn] = useState(defaultValue ?? first);
  const controlled = value !== undefined;
  const candidate = controlled ? value : own;
  const selectedValue = options.some((o) => o.value === candidate && !o.disabled) ? candidate : first;
  // A removed or disabled choice falls back in the same render, so it cannot come back later on its own.
  if (!controlled && own !== selectedValue) setOwn(selectedValue);
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === selectedValue),
  );

  const R = Math.max(120, Number.isFinite(radius) ? radius : 280);
  const row = Math.max(32, Number.isFinite(itemHeight) ? itemHeight : 48);
  const count = Math.max(3, Number.isFinite(visibleCount) ? Math.floor(visibleCount) : 7);
  const [size, setSize] = useState({ width: 0, label: 0 });
  const spacing = horizontal ? Math.max(row, size.label + BRACKET * 2) : row;
  const inset = Math.max(BRACKET, Math.min(size.width * 0.42, size.width - size.label - BRACKET));
  const anchor: number | string = size.width ? (side === "left" ? size.width - inset : inset) : side === "left" ? "58%" : "42%";
  const curve = horizontal ? Math.max(R, spacing * 2) : R;
  const shown = horizontal ? Math.min(count, Math.max(1, (size.width || count * spacing) / spacing)) : count;
  const sideHeight = Math.ceil(Math.max(row * 2, curve * (1 - Math.cos(Math.min(1.35, (shown * spacing) / (2 * curve)))) + row + 24));
  const lineTop: number | string = horizontal ? (side === "top" ? 36 : "calc(100% - 36px)") : "50%";

  // Motion state lives in refs: the position along the list (in options), the bracket width and how far they open.
  const pos = useRef(selectedIndex);
  const fw = useRef(0);
  const ex = useRef(0);
  const posSpring = useRef<SpringHandle | null>(null);
  const fwSpring = useRef<SpringHandle | null>(null);
  const exSpring = useRef<SpringHandle | null>(null);
  const tracking = useRef(false);
  const request = useRef(selectedValue);
  const instant = useRef(false);
  const measured = useRef(false);
  const wheelTimer = useRef(0);
  const wheelTarget = useRef<number | null>(null);
  const reconcile = useRef(0);
  const focusWithin = useRef(false);
  const suppressClick = useRef(false);
  const drag = useRef<{ id: number; start: number; from: number; last: number; t: number; v: number; moved: boolean } | null>(null);
  const L = useRef({ options, selectedIndex, selectedValue, controlled, disabled, spacing, horizontal, side, curve, shown, onValueChange });
  useLayoutEffect(() => {
    L.current = { options, selectedIndex, selectedValue, controlled, disabled, spacing, horizontal, side, curve, shown, onValueChange };
  });

  /** Poses every word for position `at`. */
  const place = useCallback((at: number) => {
    const { options: opts, spacing: sp, horizontal: hz, side: sd, curve: r, shown: n, disabled: off } = L.current;
    opts.forEach((o, i) => {
      const el = buttons.current.get(o.value);
      if (!el) return;
      const angle = clamp(((i - at) * sp) / r, -1.5, 1.5);
      const bend = r * (1 - Math.cos(angle));
      const along = r * Math.sin(angle);
      const x = hz ? along : sd === "left" ? bend : -bend;
      const y = hz ? (sd === "top" ? bend : -bend) : along;
      const turn = (((sd === "left" || sd === "bottom" ? -angle : angle) * 180) / Math.PI).toFixed(2);
      const shift = hz ? "-50%" : sd === "left" ? "-100%" : "0%";
      const d = Math.abs(i - at);
      el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) translate(${shift},-50%) rotate(${turn}deg)`;
      // Words in view keep full contrast (the edge mask fades them visually); a word only fades out as it leaves.
      const alpha = clamp((n / 2 + 0.5 - d) * 4, 0, 1);
      el.style.opacity = String(alpha * (off || o.disabled ? 0.35 : 1));
      el.style.visibility = alpha > 0 ? "visible" : "hidden";
      el.style.pointerEvents = d < n / 2 ? "auto" : "none";
    });
  }, []);

  /** Moves the brackets to the chosen word's edges, opened by the current expansion. */
  const placeFrame = useCallback(() => {
    const { horizontal: hz, side: sd } = L.current;
    const { lead, trail } = frame.current;
    if (!lead || !trail) return;
    const w = fw.current;
    const open = clamp(ex.current, 0, 1);
    const gap = BRACKET_GAP + open * BRACKET_OPEN;
    const squash = 1 - open * 0.08;
    const left = hz ? w / 2 : sd === "left" ? w : 0;
    const right = hz ? w / 2 : sd === "right" ? w : 0;
    lead.style.transform = `translate3d(${-left - gap}px,-50%,0) scaleY(${squash})`;
    trail.style.transform = `translate3d(${right + gap}px,-50%,0) scaleY(${squash})`;
    lead.style.opacity = trail.style.opacity = w > 0 ? "0.85" : "0";
  }, []);

  const nearestEnabled = useCallback((at: number) => {
    let best = -1;
    let dist = Infinity;
    L.current.options.forEach((o, i) => {
      if (!o.disabled && Math.abs(i - at) < dist) {
        best = i;
        dist = Math.abs(i - at);
      }
    });
    return best;
  }, []);

  const setActivity = useCallback((on: boolean) => exSpring.current?.set(on && !prefersReducedMotion() ? 1 : 0), []);

  const settle = useCallback(
    (index: number, now = false) => {
      const sp = posSpring.current;
      if (!sp) return;
      if (now || prefersReducedMotion()) {
        sp.jump(index);
        tracking.current = false;
        wheelTarget.current = null;
        setActivity(false);
      } else {
        if (!sp.running) sp.jump(pos.current);
        sp.set(index);
      }
    },
    [setActivity],
  );

  const stopAll = useCallback(() => {
    posSpring.current?.stop();
    window.clearTimeout(wheelTimer.current);
    wheelTimer.current = 0;
    wheelTarget.current = null;
    cancelAnimationFrame(reconcile.current);
    tracking.current = false;
    setActivity(false);
    const d = drag.current;
    drag.current = null;
    if (d && root.current?.hasPointerCapture(d.id)) root.current.releasePointerCapture(d.id);
  }, [setActivity]);

  /** Reports option `index` as the choice; in controlled mode, rolls back if the app has not taken it two frames later. */
  const publish = useCallback(
    (index: number, keyboard = false) => {
      const c = L.current;
      const o = c.options[index];
      if (!o || o.disabled || c.disabled || o.value === request.current) return;
      request.current = o.value;
      if (!c.controlled) setOwn(o.value);
      c.onValueChange?.(o.value);
      if (!c.controlled) return;
      cancelAnimationFrame(reconcile.current);
      reconcile.current = requestAnimationFrame(() => {
        reconcile.current = requestAnimationFrame(() => {
          if (request.current !== o.value || L.current.selectedValue === o.value) return;
          stopAll();
          request.current = L.current.selectedValue;
          settle(L.current.selectedIndex, keyboard);
          if ((keyboard || focusWithin.current) && L.current.selectedValue !== undefined) buttons.current.get(L.current.selectedValue)?.focus({ preventScroll: true });
        });
      });
    },
    [settle, stopAll],
  );

  /** While the hand or the wheel moves the arc, every enabled word passing the apex becomes the choice, in order. */
  const track = useCallback(
    (at: number) => {
      if (!tracking.current || L.current.disabled) return;
      const next = nearestEnabled(at);
      if (next < 0) return;
      const prev = L.current.options.findIndex((o) => o.value === request.current);
      if (prev < 0 || prev === next) return publish(next);
      const dir = next > prev ? 1 : -1;
      for (let i = prev + dir; dir > 0 ? i <= next : i >= next; i += dir) publish(i);
    },
    [nearestEnabled, publish],
  );

  const setPos = (at: number) => {
    pos.current = at;
    place(at);
    track(at);
  };

  // The springs: the position along the list, the bracket width and how far the brackets open. Made before the
  // layout effects below use them.
  useLayoutEffect(() => {
    posSpring.current = createSpring(pos.current, {
      config: SPRING.glide,
      onUpdate: (v) => {
        pos.current = v;
        place(v);
        track(v);
      },
      onRest: () => {
        tracking.current = false;
        wheelTarget.current = null;
        setActivity(false);
      },
    });
    fwSpring.current = createSpring(fw.current, { config: SPRING.glide, onUpdate: (v) => ((fw.current = v), placeFrame()) });
    exSpring.current = createSpring(0, { config: EXPAND, onUpdate: (v) => ((ex.current = v), placeFrame()) });
    return () => {
      posSpring.current?.stop();
      fwSpring.current?.stop();
      exSpring.current?.stop();
    };
  }, [place, track, placeFrame, setActivity]);

  const measureFrame = useCallback(() => {
    const w = buttons.current.get(L.current.selectedValue ?? "")?.offsetWidth ?? 0;
    // The first measure and keyboard moves are instant; pointer moves retarget the brackets with their speed kept.
    if (!measured.current || instant.current || prefersReducedMotion()) fwSpring.current?.jump(w);
    else fwSpring.current?.set(w);
    measured.current = true;
  }, []);

  // Measure the untransformed sizes: the box width and the widest label (fonts loading or text changing re-measure).
  const labelsKey = options.map((o) => o.label).join("\u0000");
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      const width = el.clientWidth;
      const label = Math.max(0, ...Array.from(buttons.current.values(), (b) => b.offsetWidth));
      setSize((p) => (p.width === width && p.label === label ? p : { width, label }));
      measureFrame();
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const b of buttons.current.values()) ro.observe(b);
    measure();
    return () => ro.disconnect();
  }, [labelsKey, measureFrame]);

  useLayoutEffect(() => {
    measureFrame();
  }, [selectedValue, measureFrame]);

  // A new value from outside, or new options or geometry, takes over at once; a choice made by the hand mid-gesture
  // does not cancel the gesture.
  const optionsKey = options.map((o) => `${o.value}:${o.disabled ? 1 : 0}`).join("|");
  const config = `${optionsKey}#${side}#${spacing}#${curve}#${shown}#${disabled}`;
  const prevConfig = useRef(config);
  useLayoutEffect(() => {
    const changed = prevConfig.current !== config;
    prevConfig.current = config;
    if (changed || !tracking.current || selectedValue !== request.current) {
      stopAll();
      request.current = selectedValue;
      settle(selectedIndex, instant.current || disabled);
    }
    if (changed) suppressClick.current = false;
    place(pos.current);
    instant.current = false;
    if (focusWithin.current && selectedValue !== undefined && !disabled) buttons.current.get(selectedValue)?.focus({ preventScroll: true });
  }, [selectedValue, selectedIndex, config, disabled, settle, stopAll, place]);

  /** A click or key: choose option `index` and roll it to the apex. */
  const select = (index: number, keyboard = false) => {
    const o = L.current.options[index];
    if (!o || o.disabled || L.current.disabled) return;
    stopAll();
    instant.current = keyboard;
    if (keyboard) {
      exSpring.current?.jump(0);
      fwSpring.current?.jump(fwSpring.current.target);
    }
    publish(index, keyboard);
    settle(index, keyboard);
    if (keyboard) buttons.current.get(o.value)?.focus({ preventScroll: true });
  };

  // The wheel: it follows the deltas directly (they already carry trackpad momentum) and settles once they stop. At
  // either end it lets the page scroll.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const c = L.current;
      if (c.disabled || e.ctrlKey || drag.current?.moved || !c.options.some((o) => !o.disabled)) return;
      const useX = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!c.horizontal && useX) return;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? (c.horizontal ? el.clientWidth : el.clientHeight) : 1;
      const delta = (c.horizontal && useX ? e.deltaX : e.deltaY) * unit;
      if (!delta) return;
      const enabled = c.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.disabled);
      const lo = enabled[0]?.i ?? 0;
      const hi = enabled[enabled.length - 1]?.i ?? lo;
      const from = wheelTarget.current ?? pos.current;
      if ((from <= lo && delta < 0) || (from >= hi && delta > 0)) return;
      e.preventDefault();
      window.clearTimeout(wheelTimer.current);
      if (prefersReducedMotion()) {
        const at = enabled.findIndex(({ o }) => o.value === request.current);
        const next = enabled[clamp(at + Math.sign(delta), 0, enabled.length - 1)];
        if (next) select(next.i, true);
        return;
      }
      if (wheelTarget.current === null) posSpring.current?.stop();
      instant.current = false;
      tracking.current = true;
      setActivity(true);
      const next = clamp(from + delta / c.spacing, lo, hi);
      wheelTarget.current = next;
      setPos(next);
      wheelTimer.current = window.setTimeout(() => {
        wheelTimer.current = 0;
        wheelTarget.current = null;
        settle(nearestEnabled(next));
      }, WHEEL_SETTLE);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      stopAll();
      fwSpring.current?.stop();
      exSpring.current?.stop();
    };
    // select and setPos only read refs and stable callbacks.
  }, [nearestEnabled, settle, stopAll]); // eslint-disable-line react-hooks/exhaustive-deps

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const enabled = options.map((o, i) => ({ o, i })).filter(({ o }) => !o.disabled);
    if (!enabled.length) return;
    const at = Math.max(
      0,
      enabled.findIndex(({ o }) => o.value === request.current),
    );
    const jumps: Record<string, number> = {
      ArrowDown: at + (e.shiftKey ? 5 : 1),
      ArrowRight: at + (e.shiftKey ? 5 : 1),
      ArrowUp: at - (e.shiftKey ? 5 : 1),
      ArrowLeft: at - (e.shiftKey ? 5 : 1),
      Home: 0,
      End: enabled.length - 1,
      PageDown: at + 5,
      PageUp: at - 5,
    };
    const next = jumps[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const pick = enabled[clamp(next, 0, enabled.length - 1)];
    if (pick) select(pick.i, true);
  };

  const release = (e: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (root.current?.hasPointerCapture(e.pointerId)) root.current.releasePointerCapture(e.pointerId);
    if (!d.moved) return;
    suppressClick.current = true;
    if (cancelled) {
      tracking.current = false;
      setActivity(false);
      settle(L.current.selectedIndex);
      return;
    }
    const v = performance.now() - d.t > 100 ? 0 : d.v;
    const target = nearestEnabled(pos.current + (prefersReducedMotion() ? 0 : v * COAST));
    const sp = posSpring.current!;
    if (prefersReducedMotion()) return settle(target);
    if (!sp.running) sp.jump(pos.current);
    sp.set(target, { velocity: v });
  };

  return (
    <div
      ref={root}
      role="radiogroup"
      aria-label={labelledBy ? undefined : (ariaLabel ?? "Choose an option")}
      aria-labelledby={labelledBy}
      aria-describedby={hintId}
      aria-disabled={disabled || undefined}
      aria-orientation={horizontal ? "horizontal" : "vertical"}
      data-su-arc-picker=""
      data-side={side}
      className={cn("relative w-full min-w-0 cursor-grab overflow-hidden select-none active:cursor-grabbing", disabled && "cursor-default opacity-50 active:cursor-default", className)}
      style={{
        touchAction: horizontal ? "pan-y pinch-zoom" : "pan-x pinch-zoom",
        height: horizontal ? sideHeight : count * row,
        maskImage: `linear-gradient(to ${horizontal ? "right" : "bottom"}, transparent, #000 16%, #000 84%, transparent)`,
      }}
      onKeyDown={onKeyDown}
      onFocusCapture={() => {
        focusWithin.current = true;
      }}
      onBlurCapture={(e) => {
        if (!root.current?.contains(e.relatedTarget as Node | null)) focusWithin.current = false;
      }}
      onPointerDown={(e) => {
        if (disabled || selectedValue === undefined || e.button !== 0 || !e.isPrimary) return;
        stopAll();
        suppressClick.current = false;
        const c = horizontal ? e.clientX : e.clientY;
        drag.current = { id: e.pointerId, start: c, from: pos.current, last: c, t: performance.now(), v: 0, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        // A mouse back over the arc with no button held was released outside the window: that drag is over.
        if (e.pointerType === "mouse" && e.buttons === 0) return release(e, !d.moved);
        const c = horizontal ? e.clientX : e.clientY;
        const delta = c - d.start;
        if (!d.moved && Math.abs(delta) < 6) return;
        if (!d.moved) {
          d.moved = true;
          root.current?.setPointerCapture(e.pointerId);
        }
        tracking.current = true;
        instant.current = false;
        setActivity(true);
        const now = performance.now();
        const dt = Math.max(8, now - d.t);
        d.v = d.v * 0.35 + ((d.last - c) / spacing / dt) * 1000 * 0.65;
        d.last = c;
        d.t = now;
        const next = clamp(d.from - delta / spacing, 0, Math.max(0, options.length - 1));
        setPos(prefersReducedMotion() ? Math.round(next) : next);
      }}
      onPointerUp={(e) => release(e, false)}
      onPointerCancel={(e) => release(e, true)}
      onLostPointerCapture={(e) => {
        if (e.target === e.currentTarget) release(e, true);
      }}
      onClickCapture={(e) => {
        // Only the click that ends a drag is dropped; keyboard Enter/Space (detail 0) always goes through.
        if (suppressClick.current && e.detail > 0) {
          e.preventDefault();
          e.stopPropagation();
        }
        suppressClick.current = false;
      }}
    >
      <span id={hintId} className="sr-only">
        {horizontal ? "Drag sideways or scroll to choose. Arrow keys move, Home and End jump." : "Drag up and down or scroll to choose. Arrow keys move, Home and End jump."}
      </span>
      {name && <input type="hidden" name={name} value={selectedValue ?? ""} disabled={disabled} />}
      {options.map((o) => {
        const on = o.value === selectedValue;
        const off = disabled || !!o.disabled;
        return (
          <button
            key={o.value}
            ref={(el) => {
              if (el) buttons.current.set(o.value, el);
              else buttons.current.delete(o.value);
            }}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={off}
            tabIndex={on && !off ? 0 : -1}
            data-value={o.value}
            onClick={(e) => {
              if (!e.defaultPrevented) select(options.indexOf(o));
            }}
            className={cn(
              "absolute rounded-full px-3 py-1 text-2xl font-light whitespace-nowrap transition-colors duration-(--su-dur-fast) outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid disabled:cursor-not-allowed",
              horizontal ? "text-center" : side === "left" ? "text-right" : "text-left",
              on ? "text-foreground" : "text-muted-foreground",
            )}
            style={{
              top: lineTop,
              left: horizontal ? "50%" : anchor,
              transformOrigin: horizontal ? "center" : side === "left" ? "right center" : "left center",
              maxWidth: horizontal ? "calc(100% - 4rem)" : "calc(100% - 3rem)",
            }}
          >
            <span className="block overflow-hidden text-ellipsis">{o.label}</span>
          </button>
        );
      })}
      <div aria-hidden="true" className="pointer-events-none absolute h-0 w-0 text-2xl font-light text-foreground" style={{ top: lineTop, left: horizontal ? "50%" : anchor, visibility: selectedValue === undefined ? "hidden" : undefined }}>
        <span
          ref={(el) => {
            frame.current.lead = el;
          }}
          className="absolute right-0 opacity-0"
        >
          [
        </span>
        <span
          ref={(el) => {
            frame.current.trail = el;
          }}
          className="absolute left-0 opacity-0"
        >
          ]
        </span>
      </div>
      {!options.length && <span className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">No options</span>}
    </div>
  );
}

export default ArcPicker;
