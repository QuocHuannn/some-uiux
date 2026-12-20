"use client";
/* Adapted from goosen-x/gooseui (MIT, © 2024 GooseUI) registry/gooseui/ui/rotary-dial.tsx @2898c0d. */

/**
 * RotaryDial: a ring of labels that turns under a fixed pointer, like a camera's mode dial or a decoder wheel. Drag it
 * round with a finger or the mouse and it clicks to the nearest label with a small overshoot; tap a label to turn it
 * to the pointer; use the arrow keys, Page Up/Down, Home and End; or the wheel once the dial has focus. It always takes
 * the short way round. A fixed outer ring (`outerItems`) can be read against the turning one, for conversions and
 * ciphers. The hub shows the current label or anything you render there.
 *
 * Changes from the source: kit spring and tokens, a tap-to-turn on the ring, the wheel only while focused (it never
 * traps the page's scroll), drags that end when the mouse is released outside or capture is lost, a container-fitted
 * size and a short, still settle for reduced motion.
 */

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SPRING, springEasing } from "@/lib/some-uiux/motion-utils";

export interface RotaryDialProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue" | "children"> {
  /** Labels on the turning ring, clockwise. Short ones read best (1-6 characters). */
  items: readonly string[];
  /** Index under the pointer (controlled). */
  value?: number;
  /** Starting index when uncontrolled. */
  defaultValue?: number;
  /** Called with the new index as the dial passes each label. */
  onValueChange?: (index: number) => void;
  /** A fixed outer ring read against the turning one (same count reads one to one). */
  outerItems?: readonly string[];
  /** Diameter in px; never wider than the container. */
  size?: number;
  /** Hub content. Default: the current label. */
  renderCenter?: (item: string, index: number) => ReactNode;
  /** Labels moved by Page Up / Page Down. */
  pageStep?: number;
  disabled?: boolean;
  /** Spoken value. Default: the label. */
  valueText?: (item: string, index: number) => string;
}

const VIEW = 200;
const C = VIEW / 2;
const WHEEL_STEP = 40;
const SNAP = springEasing(SPRING.pop);

const CSS = `
[data-su-dial] [data-dial-ring]{transition:transform ${SNAP.ms}ms ${SNAP.css}}
[data-su-dial][data-dragging] [data-dial-ring]{transition:none}
[data-su-dial] [data-dial-label]{transition:fill 160ms ease-out}
@media (prefers-reduced-motion:reduce){[data-su-dial] [data-dial-ring]{transition-duration:120ms;transition-timing-function:ease-out}}
`;

const round = (n: number) => Math.round(n * 1000) / 1000;
const mod = (n: number, m: number) => ((n % m) + m) % m;

function polar(radius: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: round(C + radius * Math.cos(rad)), y: round(C + radius * Math.sin(rad)) };
}

/** Font size (viewBox units) that fits `count` labels of `chars` characters on a circle of `radius`. */
function fitFont(radius: number, count: number, chars: number) {
  const slot = (2 * Math.PI * radius) / Math.max(count, 1);
  return round(Math.max(5, Math.min(15, (slot * 0.75) / Math.max(1, chars * 0.62))));
}

function Ring({ items, radius, active }: { items: readonly string[]; radius: number; active: number }) {
  const step = 360 / Math.max(items.length, 1);
  const font = fitFont(radius, items.length, items.reduce((m, s) => Math.max(m, s.length), 1));
  return (
    <>
      {items.map((item, i) => {
        const angle = round(i * step);
        const { x, y } = polar(radius, angle);
        return (
          <text
            key={i}
            data-dial-label=""
            x={x}
            y={y}
            transform={`rotate(${angle} ${x} ${y})`}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={font}
            className={cn("select-none font-mono", i === active ? "fill-foreground font-semibold" : "fill-muted-foreground")}
          >
            {item}
          </text>
        );
      })}
    </>
  );
}

export function RotaryDial({
  items,
  value,
  defaultValue = 0,
  onValueChange,
  outerItems,
  size = 260,
  renderCenter,
  pageStep = 5,
  disabled = false,
  valueText,
  className,
  style,
  onKeyDown,
  onPointerDown,
  "aria-label": ariaLabel = "Dial",
  ...rest
}: RotaryDialProps) {
  const count = items.length;
  const step = 360 / Math.max(count, 1);
  const [own, setOwn] = useState(defaultValue);
  const current = count > 0 ? mod(Math.round(value ?? own), count) : 0;
  const clipId = useId();

  // The ring's continuous angle; the label at angle 0 sits under the pointer. It never wraps, so the CSS transition
  // always turns the short way.
  const rootRef = useRef<HTMLDivElement>(null);
  const rotation = useRef(-current * step);
  const [rot, setRot] = useState(-current * step);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ id: number; last: number; moved: number; x: number; y: number } | null>(null);
  const wheelAcc = useRef(0);
  const latest = useRef({ current, count, value, onValueChange, disabled, step });
  useEffect(() => {
    latest.current = { current, count, value, onValueChange, disabled, step };
  });

  const paint = useCallback((deg: number) => {
    rotation.current = deg;
    setRot(deg);
  }, []);

  const commit = useCallback((next: number) => {
    const { current: now, count: n, value: controlled, onValueChange: cb } = latest.current;
    if (n === 0) return;
    const index = mod(next, n);
    if (index === now) return;
    latest.current.current = index;
    if (controlled === undefined) setOwn(index);
    cb?.(index);
  }, []);

  // Follow the value (keys, wheel, a controlled change, or a controlled value that refused a drag) the short way round.
  useEffect(() => {
    if (drag.current) return;
    const target = -current * step;
    paint(target + Math.round((rotation.current - target) / 360) * 360);
  }, [current, step, paint, dragging]);

  // The wheel turns the dial only while it has focus, so scrolling past it never gets stuck on it.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (latest.current.disabled || latest.current.count === 0 || document.activeElement !== el) return;
      e.preventDefault();
      wheelAcc.current += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      const steps = Math.trunc(wheelAcc.current / WHEEL_STEP);
      if (steps !== 0) {
        wheelAcc.current -= steps * WHEEL_STEP;
        commit(latest.current.current + steps);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [commit]);

  const angleAt = (x: number, y: number) => {
    const r = rootRef.current!.getBoundingClientRect();
    return (Math.atan2(y - (r.top + r.height / 2), x - (r.left + r.width / 2)) * 180) / Math.PI;
  };

  const hasOuter = !!outerItems?.length;
  const innerEdge = hasOuter ? 74 : 97;
  const innerText = hasOuter ? 62 : 82;
  const hub = hasOuter ? 46 : 62;

  const end = useCallback(
    (tap: { x: number; y: number } | null) => {
      const el = rootRef.current;
      drag.current = null;
      setDragging(false);
      const { step: s, current: now } = latest.current;
      if (tap && el) {
        // A tap on the turning ring brings the tapped label to the pointer; the hub and the fixed outer ring ignore it.
        const r = el.getBoundingClientRect();
        const dx = tap.x - (r.left + r.width / 2);
        const dy = tap.y - (r.top + r.height / 2);
        const dist = (Math.hypot(dx, dy) * (VIEW + 16)) / r.width;
        if (dist > hub && dist <= innerEdge) {
          const fromPointer = ((Math.atan2(dy, dx) * 180) / Math.PI + 90 + 360) % 360;
          commit(now + Math.round((fromPointer > 180 ? fromPointer - 360 : fromPointer) / s));
        }
        return;
      }
      const snapped = Math.round(-rotation.current / s);
      paint(-snapped * s);
      commit(snapped);
    },
    [commit, paint, hub, innerEdge],
  );

  // Mouse released outside the window, or capture lost: the drag still ends and settles.
  useEffect(() => {
    const up = (e: globalThis.PointerEvent) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      end(d.moved < 4 && e.type === "pointerup" ? { x: e.clientX, y: e.clientY } : null);
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [end]);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(e);
    if (e.defaultPrevented || disabled || count === 0 || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { id: e.pointerId, last: angleAt(e.clientX, e.clientY), moved: 0, x: e.clientX, y: e.clientY };
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    d.moved = Math.max(d.moved, Math.hypot(e.clientX - d.x, e.clientY - d.y));
    if (d.moved < 4) return;
    if (!dragging) setDragging(true);
    // atan2 jumps at ±180°, so add up the small steps instead of reading absolute angles.
    const a = angleAt(e.clientX, e.clientY);
    let delta = a - d.last;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    d.last = a;
    paint(rotation.current + delta);
    commit(Math.round(-rotation.current / step));
  };

  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || disabled || count === 0) return;
    const moves: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: pageStep, PageDown: -pageStep };
    let next: number | null = null;
    if (e.key in moves) next = current + moves[e.key]!;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = count - 1;
    if (next === null) return;
    e.preventDefault();
    commit(next);
  };

  const item = items[current] ?? "";
  const hubPct = `${((hub * 2 * 0.74) / (VIEW + 16)) * 100}%`;

  return (
    <div
      ref={rootRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={Math.max(count - 1, 0)}
      aria-valuenow={current}
      aria-valuetext={valueText?.(item, current) ?? item}
      aria-disabled={disabled || undefined}
      data-su-dial=""
      data-dragging={dragging || undefined}
      onPointerDown={down}
      onPointerMove={move}
      onLostPointerCapture={(e) => drag.current?.id === e.pointerId && end(null)}
      onKeyDown={key}
      className={cn(
        "relative aspect-square max-w-full shrink-0 touch-none select-none rounded-full outline-none",
        "focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        disabled ? "cursor-not-allowed opacity-50" : "cursor-grab data-[dragging]:cursor-grabbing",
        className,
      )}
      style={{ width: size, ...style } as CSSProperties}
      {...rest}
    >
      <style href="su-rotary-dial" precedence="default">
        {CSS}
      </style>
      <svg viewBox={`-8 -8 ${VIEW + 16} ${VIEW + 16}`} className="size-full overflow-visible" aria-hidden="true">
        <defs>
          <clipPath id={clipId}>
            <circle cx={C} cy={C} r={innerEdge} />
          </clipPath>
        </defs>
        {hasOuter && (
          <>
            <circle cx={C} cy={C} r={98} className="fill-muted stroke-border" strokeWidth={1} />
            <Ring items={outerItems!} radius={87} active={0} />
          </>
        )}
        <circle cx={C} cy={C} r={innerEdge} className="fill-card stroke-border" strokeWidth={1} />
        {/* Fine ticks between labels, turning with the ring. */}
        <g data-dial-ring="" clipPath={`url(#${clipId})`} style={{ transform: `rotate(${round(rot)}deg)`, transformOrigin: `${C}px ${C}px` }}>
          {items.map((_, i) => {
            const a = polar(innerEdge - 1, i * step + step / 2);
            const b = polar(innerEdge - 5, i * step + step / 2);
            return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="stroke-border" strokeWidth={1} />;
          })}
          <Ring items={items} radius={innerText} active={current} />
        </g>
        <circle cx={C} cy={C} r={hub} className="fill-background stroke-border" strokeWidth={1} />
        {/* The pointer guide runs from under the current label to the hub, never through the label. */}
        <line x1={C} y1={C - innerText + 9} x2={C} y2={C - hub} className="stroke-primary/40" strokeWidth={1} strokeDasharray="2 3" />
        <path d={`M ${C} ${C - (hasOuter ? 98 : innerEdge) + 2} l -6 -9 h 12 Z`} className="fill-primary" />
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <div className="flex min-w-0 flex-col items-center justify-center overflow-hidden text-center" style={{ width: hubPct, height: hubPct }}>
          {renderCenter ? renderCenter(item, current) : <span className="truncate font-mono text-2xl font-semibold tabular-nums">{item}</span>}
        </div>
      </div>
    </div>
  );
}

export default RotaryDial;
