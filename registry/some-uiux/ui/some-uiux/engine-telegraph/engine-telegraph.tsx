"use client";
/* Adapted from hiteshbandhu/bevel (MIT, © 2026 the Bevel authors) packages/ui/src/components/engine-telegraph.tsx and
   packages/ui/src/styles/engine-telegraph.css @dc3ffb7. */

/**
 * EngineTelegraph: a ship's order dial for a few ordered states, where somebody else has to answer. You set an order
 * with the long handle; the other side (a cluster, a worker, a teammate) answers by moving the short red pointer to
 * match. Until the two agree the order is pending, and that shows at a glance on the dial and in words underneath.
 *
 * The plates under the dial are the control: a radiogroup, one Tab stop, the arrow keys move and select, Home and End
 * jump to the ends. With a pointer you can also swing the handle itself: it follows the hand, sticks a little at each
 * order like a detent, and settles on the nearest order when you let go; a tap on an order printed on the face picks it.
 * On touch only the handle grabs the finger, so the page still scrolls over the rest of the dial.
 *
 * Changes from the source: one flat component with an `orders` array, a draggable handle with detents and taps on the
 * face, a peer name in the status line, orders marked as risky (`tone: "danger"`), a small jolt of the dial on each
 * change, the confirmed order marked on its plate too, and theme tokens around the fixed brass and signal red.
 */

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { useReducedMotion } from "../illustrations/use-in-view";

export interface TelegraphOrder {
  value: string;
  /** Printed on the face and the plate. One or two short words. */
  label: string;
  /** "danger" prints the order in red and tints its sector: an order that undoes or stops something. */
  tone?: "default" | "danger";
  disabled?: boolean;
}

export interface EngineTelegraphProps {
  /** The orders from left to right, 2 to 7. */
  orders: TelegraphOrder[];
  /** The order you have set (controlled). */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The order the other side has acknowledged. While it differs from the value, the order is pending. Leave it out when nobody answers. */
  confirmed?: string;
  /** Who answers, as used in the status line. Default "the other side". */
  peer?: string;
  /** Your own status line. */
  status?: (s: { ordered: TelegraphOrder | undefined; confirmed: TelegraphOrder | undefined; pending: boolean }) => string;
  /** Accessible name of the radiogroup. */
  label: string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

/* Dial units: 200 × 112, the pivot near the bottom edge. */
const PIVOT = { x: 100, y: 104 };
const R_FACE = 90;
const R_LABEL = 67;
const BRASS = "linear-gradient(160deg, oklch(0.86 0.09 85), oklch(0.7 0.11 75) 45%, oklch(0.56 0.09 65) 70%, oklch(0.8 0.1 85))";

const spreadOf = (n: number) => (n <= 2 ? 80 : n === 3 ? 120 : 150);
/** The angle of order i of n, degrees clockwise from straight up. */
export function telegraphAngle(i: number, n: number): number {
  if (n < 2 || i < 0) return 0;
  const spread = spreadOf(n);
  return -spread / 2 + (spread * i) / (n - 1);
}

const polar = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: PIVOT.x + r * Math.sin(a), y: PIVOT.y - r * Math.cos(a) };
};

/** A band of the face between two radii, from angle a0 to a1. */
const band = (a0: number, a1: number, r0: number, r1: number) => {
  const [o0, o1, i1, i0] = [polar(a0, r1), polar(a1, r1), polar(a1, r0), polar(a0, r0)].map((p) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`);
  return `M${o0} A${r1} ${r1} 0 0 1 ${o1} L${i1} A${r0} ${r0} 0 0 0 ${i0} Z`;
};

/** One line per word once the label is longer than six letters, so it fits its sector. */
const linesOf = (label: string) => (label.length > 6 && label.includes(" ") ? label.split(/\s+/).slice(0, 2) : [label]);

export function EngineTelegraph({ orders: all, value, defaultValue, onValueChange, confirmed, peer = "the other side", status, label, disabled = false, className, style }: EngineTelegraphProps) {
  const orders = all.slice(0, 7);
  const n = orders.length;
  const [own, setOwn] = useState(defaultValue ?? orders[0]?.value ?? "");
  const current = value ?? own;
  const index = Math.max(0, orders.findIndex((o) => o.value === current));
  const answered = confirmed ?? current;
  const answerIndex = orders.findIndex((o) => o.value === answered);
  const pending = answered !== current;
  const reduced = useReducedMotion();
  const statusId = useId();
  const plates = useRef<(HTMLButtonElement | null)[]>([]);
  const dial = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<null | { id: number; angle: number; handle: boolean; x: number; y: number; moved: boolean }>(null);

  const choose = (i: number) => {
    const o = orders[i];
    if (!o || disabled || o.disabled || o.value === current) return;
    if (value === undefined) setOwn(o.value);
    onValueChange?.(o.value);
  };

  // A little jolt of the whole dial when the order changes, as the handle lands in its notch.
  const lastIndex = useRef(index);
  useEffect(() => {
    if (lastIndex.current === index) return;
    lastIndex.current = index;
    if (reduced || !dial.current?.animate) return;
    dial.current.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(0.7deg)" }, { transform: "rotate(-0.45deg)" }, { transform: "rotate(0.15deg)" }, { transform: "rotate(0deg)" }], { duration: 320, easing: "ease-out" });
  }, [index, reduced]);

  /* ── Keyboard: a radiogroup ── */
  const step = (from: number, dir: 1 | -1) => {
    for (let i = from + dir; i >= 0 && i < n; i += dir) if (!orders[i].disabled) return i;
    return from;
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    // Locked: focus stays on the checked plate, the group's only Tab stop.
    if (disabled) return;
    let to = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") to = step(i, 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") to = step(i, -1);
    else if (e.key === "Home") to = step(-1, 1);
    else if (e.key === "End") to = step(n, -1);
    else return;
    e.preventDefault();
    plates.current[to]?.focus();
    choose(to);
  };

  /* ── Pointer: swing the handle, or tap an order on the face ── */
  const angleAt = (x: number, y: number) => {
    const box = svg.current?.getBoundingClientRect();
    if (!box) return 0;
    const k = box.width / 200;
    const dx = x - (box.left + PIVOT.x * k);
    const dy = y - (box.top + PIVOT.y * k);
    return (Math.atan2(dx, -dy) * 180) / Math.PI;
  };
  const nearest = (angle: number) => {
    let best = index;
    let gap = Infinity;
    orders.forEach((o, i) => {
      const g = Math.abs(telegraphAngle(i, n) - angle);
      if (!o.disabled && g < gap) {
        gap = g;
        best = i;
      }
    });
    return best;
  };
  const onPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (disabled || e.button !== 0) return;
    const handle = (e.target as Element).closest("[data-su-telegraph-grip]") !== null;
    // Touch grabs only the handle, so a swipe over the rest of the dial scrolls the page.
    if (e.pointerType === "touch" && !handle) {
      setDrag({ id: e.pointerId, angle: angleAt(e.clientX, e.clientY), handle: false, x: e.clientX, y: e.clientY, moved: false });
      return;
    }
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic pointers cannot be captured.
    }
    plates.current[index]?.focus({ preventScroll: true });
    setDrag({ id: e.pointerId, angle: angleAt(e.clientX, e.clientY), handle: true, x: e.clientX, y: e.clientY, moved: false });
  };
  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!drag || drag.id !== e.pointerId) return;
    const moved = drag.moved || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6;
    if (!drag.handle) {
      if (moved) setDrag(null);
      return;
    }
    setDrag({ ...drag, angle: angleAt(e.clientX, e.clientY), moved });
  };
  const onPointerUp = (e: PointerEvent<SVGSVGElement>) => {
    if (!drag || drag.id !== e.pointerId) return;
    const to = nearest(angleAt(e.clientX, e.clientY));
    setDrag(null);
    if (drag.handle || !drag.moved) {
      choose(to);
      plates.current[to]?.focus({ preventScroll: true });
    }
  };

  // Where the handle is drawn: on its order, or following the hand with a pull toward the nearest order (the detent).
  const rest = telegraphAngle(index, n);
  let handleAngle = rest;
  if (drag?.handle && drag.moved) {
    const spread = spreadOf(n);
    const raw = Math.max(-spread / 2 - 10, Math.min(spread / 2 + 10, drag.angle));
    const near = telegraphAngle(nearest(raw), n);
    handleAngle = near + (raw - near) * 0.55;
  }
  const answerAngle = answerIndex < 0 ? rest : telegraphAngle(answerIndex, n);
  const following = !!drag?.handle && drag.moved;

  const ordered = orders[index];
  const confirmedOrder = orders[answerIndex];
  const words = status
    ? status({ ordered, confirmed: confirmedOrder, pending })
    : pending
      ? `Ordered ${ordered?.label ?? ""}. Waiting for ${peer}, still at ${confirmedOrder?.label ?? "no order"}.`
      : confirmed === undefined
        ? `Set to ${ordered?.label ?? ""}.`
        : `${peer.charAt(0).toUpperCase()}${peer.slice(1)} confirmed ${ordered?.label ?? ""}.`;

  const half = n < 2 ? 40 : spreadOf(n) / (n - 1) / 2;

  return (
    <div data-su-engine-telegraph="" data-pending={pending ? "" : undefined} className={cn("flex w-full max-w-sm flex-col items-center gap-4", disabled && "opacity-60", className)} style={style}>
      <div ref={dial} className="w-full origin-bottom">
        <div className="rounded-t-full p-[7px] pb-0 shadow-[0_1px_0_rgb(255_255_255/0.5)_inset,0_10px_24px_-14px_rgb(0_0_0/0.55)]" style={{ background: BRASS }}>
          <div className="relative overflow-hidden rounded-t-full bg-card text-foreground shadow-[inset_0_2px_6px_rgb(0_0_0/0.28)]">
            <svg
              ref={svg}
              viewBox="0 0 200 112"
              aria-hidden="true"
              className={cn("block w-full select-none [touch-action:pan-y]", disabled ? "cursor-not-allowed" : following ? "cursor-grabbing" : "cursor-pointer")}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={() => setDrag(null)}
              // Capture taken away mid-swing (a dialog, the browser): the handle goes back to its order.
              onLostPointerCapture={(e) => e.target === e.currentTarget && setDrag(null)}
            >
              {orders.map((o, i) => {
                const a = telegraphAngle(i, n);
                const lines = linesOf(o.label);
                const danger = o.tone === "danger";
                return (
                  <g key={o.value} className={cn(danger && "text-red-700 dark:text-red-400", o.disabled && "opacity-40")}>
                    {danger && <path d={band(a - half, a + half, 44, R_FACE)} className="fill-red-500/8 dark:fill-red-400/12" />}
                    {i > 0 && <line x1={polar(a - half, 76).x} y1={polar(a - half, 76).y} x2={polar(a - half, R_FACE).x} y2={polar(a - half, R_FACE).y} className="stroke-foreground/25" strokeWidth="0.7" />}
                    <g transform={`rotate(${a} ${PIVOT.x} ${PIVOT.y})`}>
                      <line x1={PIVOT.x} y1={PIVOT.y - R_FACE + 2} x2={PIVOT.x} y2={PIVOT.y - R_FACE + 9} stroke="currentColor" strokeWidth="1.2" />
                      <text x={PIVOT.x} y={PIVOT.y - R_LABEL - (lines.length - 1) * 4} textAnchor="middle" fontSize="7.4" fontWeight="700" letterSpacing="0.6" fill="currentColor" className={cn(i === index ? "opacity-100" : "opacity-75")}>
                        {lines.map((l, k) => (
                          <tspan key={k} x={PIVOT.x} dy={k === 0 ? 0 : 8}>
                            {l.toUpperCase()}
                          </tspan>
                        ))}
                      </text>
                    </g>
                  </g>
                );
              })}
              {/* The answer: short and red, moved by the other side. Not drawn when nothing answers. */}
              {confirmed !== undefined && (
                <g style={{ transform: `rotate(${answerAngle}deg)`, transformOrigin: `${PIVOT.x}px ${PIVOT.y}px` }} className="transition-transform duration-(--su-dur-pop) ease-(--su-ease-pop) motion-reduce:transition-none">
                  <path d={`M${PIVOT.x - 2.4} ${PIVOT.y} L${PIVOT.x} ${PIVOT.y - 40} L${PIVOT.x + 2.4} ${PIVOT.y} Z`} className="fill-red-600 dark:fill-red-500" />
                </g>
              )}
              {/* Your handle: long and dark, with a grip at the top; the grip is the touch target. */}
              <g
                style={{ transform: `rotate(${handleAngle}deg)`, transformOrigin: `${PIVOT.x}px ${PIVOT.y}px` }}
                className={cn(!following && "transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none")}
              >
                <path d={`M${PIVOT.x - 1.6} ${PIVOT.y} L${PIVOT.x - 0.8} ${PIVOT.y - 50} L${PIVOT.x + 0.8} ${PIVOT.y - 50} L${PIVOT.x + 1.6} ${PIVOT.y} Z`} className="fill-foreground" />
                <rect x={PIVOT.x - 6.5} y={PIVOT.y - 55} width="13" height="5.5" rx="2" className="fill-foreground" />
                <g data-su-telegraph-grip="" className={cn(!disabled && "[touch-action:none]", !disabled && !following && "cursor-grab")}>
                  <rect x={PIVOT.x - 14} y={PIVOT.y - 66} width="28" height="56" fill="transparent" />
                </g>
              </g>
              <circle cx={PIVOT.x} cy={PIVOT.y} r="6.5" fill="oklch(0.74 0.1 78)" stroke="oklch(0.52 0.08 65)" strokeWidth="0.8" />
              <circle cx={PIVOT.x - 1.6} cy={PIVOT.y - 1.8} r="1.6" fill="oklch(0.92 0.06 90)" />
            </svg>
            {/* Glass over the face: a soft sheen from the upper left. */}
            <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_25%_0%,rgb(255_255_255/0.32),transparent_55%)] dark:bg-[radial-gradient(120%_90%_at_25%_0%,rgb(255_255_255/0.08),transparent_55%)]" />
          </div>
        </div>
        <div className="h-2 rounded-b-sm shadow-[0_6px_12px_-8px_rgb(0_0_0/0.6)]" style={{ background: BRASS }} />
      </div>

      <div
        role="radiogroup"
        aria-label={label}
        aria-describedby={statusId}
        aria-disabled={disabled || undefined}
        className="grid w-full gap-1.5"
        style={{ gridTemplateColumns: `repeat(${Math.max(1, n)}, minmax(0, 1fr))` }}
      >
        {orders.map((o, i) => {
          const checked = i === index;
          const isAnswer = i === answerIndex && confirmed !== undefined;
          return (
            <button
              key={o.value}
              ref={(el) => {
                plates.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-disabled={disabled || o.disabled || undefined}
              tabIndex={checked ? 0 : -1}
              onClick={() => choose(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                "relative flex min-h-10 items-center justify-center rounded-md border px-1 py-1 text-center text-[11px] leading-tight font-bold tracking-[0.06em] text-balance uppercase select-none",
                "transition-[transform,box-shadow,background-color] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                checked
                  ? "translate-y-px border-foreground/25 bg-muted shadow-[inset_0_2px_3px_rgb(0_0_0/0.18)]"
                  : "border-border bg-card shadow-[0_1px_0_rgb(255_255_255/0.6)_inset,0_1px_2px_rgb(0_0_0/0.12),0_2px_0_color-mix(in_oklab,var(--foreground)_10%,transparent)] hover:bg-muted/50",
                o.tone === "danger" && "text-red-700 dark:text-red-400",
                disabled || o.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
                focusRing,
              )}
            >
              {o.label}
              {isAnswer && <span aria-hidden className="absolute -top-1 -right-1 size-2 rounded-full bg-red-600 ring-2 ring-background dark:bg-red-500" />}
            </button>
          );
        })}
      </div>

      <p id={statusId} role="status" className="flex items-center gap-2 text-center text-[13px] text-muted-foreground">
        <span
          aria-hidden
          className={cn("size-2 shrink-0 rounded-full", pending ? "bg-amber-500 shadow-[0_0_8px_var(--color-amber-400)] motion-safe:animate-pulse" : "bg-emerald-500 shadow-[0_0_6px_var(--color-emerald-400)]")}
        />
        <span>{words}</span>
      </p>
    </div>
  );
}
