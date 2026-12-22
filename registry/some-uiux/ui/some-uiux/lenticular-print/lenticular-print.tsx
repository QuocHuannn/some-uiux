"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */
/** @registry name="lenticular-print" type="ui" title="Lenticular Print" description="Two or more photos printed behind one ribbed lens, like a postcard that changes as you tilt it: drag across the print, or use the arrow keys, and each rib turns from one photo to the next, sweeping from side to side. A name under each photo turns the print to it in one press." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/lenticular-print at dae24ee. */

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";
import { clamp, lensMask, turnText } from "./lenticular-print-utils";

export { lensCover, lensMask, turnText } from "./lenticular-print-utils";

export interface LenticularFrame {
  src: string;
  alt: string;
  /** A short name, such as "Dawn": its button under the print, and what a screen reader hears as the print turns. */
  label: string;
}

export interface LenticularPrintProps {
  /** Two or more photos, in the order the print turns through them. The same crop works best. */
  frames: readonly LenticularFrame[];
  /** Names the print for screen readers. */
  label: string;
  /** How far the print is turned, 0 (first photo) to 100 (last). */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Ribs across the print, 8 to 80. Default 36. */
  lenses?: number;
  /** `drag` (default): press or drag. `hover`: the print turns with the mouse; touch still drags. */
  interaction?: "drag" | "hover";
  /** The names under the print. Default true. */
  labels?: boolean;
  /** Classes for the print: its shape and corner size, e.g. "aspect-[2/3] rounded-lg". */
  printClassName?: string;
  className?: string;
}

/** How far the print leans at either end, in degrees. */
const LEAN = 7;
/** In a right-to-left page the first photo is on the right, and the print turns the other way. */
const isRtl = (el: Element | null) => !!el && getComputedStyle(el).direction === "rtl";

/**
 * LenticularPrint: photos interlaced behind a sheet of narrow lenses. The turn is a spring that follows the pointer, so
 * the print has a little weight; its paint writes masks and one transform straight to the DOM.
 */
export function LenticularPrint({ frames, label, value, defaultValue = 0, onValueChange, lenses: lensesProp = 36, interaction = "drag", labels = true, printClassName, className }: LenticularPrintProps) {
  const [own, setOwn] = useState(() => clamp(defaultValue, 0, 100));
  const v = value !== undefined ? clamp(value, 0, 100) : own;
  const lenses = Math.round(clamp(lensesProp, 8, 80));
  const n = frames.length;
  // The first paint, for the server and before any effect; every later one is written to the DOM.
  const [first] = useState(v);

  const print = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const sheen = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLImageElement | null)[]>([]);
  const spring = useRef<SpringHandle | null>(null);
  const press = useRef<{ id: number; x: number; touch: boolean; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);

  const shape = useRef({ lenses, n });
  useLayoutEffect(() => {
    const paint = (at: number) => {
      const { lenses, n } = shape.current;
      for (let i = 1; i < n; i++) {
        const el = layers.current[i];
        if (!el) continue;
        const mask = lensMask(at, lenses, n, i);
        el.style.visibility = mask === null ? "hidden" : "";
        el.style.maskImage = mask ?? "";
      }
      const side = isRtl(card.current) ? -1 : 1;
      const lean = prefersReducedMotion() ? 0 : (0.5 - at / 100) * 2 * LEAN * side;
      if (card.current) card.current.style.transform = `rotateY(${lean.toFixed(3)}deg)`;
      if (sheen.current) sheen.current.style.transform = `translateX(${((at - 50) * side).toFixed(2)}%)`;
    };
    const reshaped = shape.current.lenses !== lenses || shape.current.n !== n;
    shape.current = { lenses, n };
    if (!spring.current) {
      spring.current = createSpring(v, { onUpdate: paint });
      paint(v);
    } else if (reshaped) paint(spring.current.value);
    if (spring.current.target !== v) spring.current.set(v);
  }, [v, lenses, n]);
  useEffect(
    () => () => {
      spring.current?.stop();
      spring.current = null;
    },
    [],
  );

  const turn = (next: number) => {
    const to = clamp(next, 0, 100);
    if (to === v) return;
    if (value === undefined) setOwn(to);
    onValueChange?.(to);
  };
  const turnAt = (clientX: number) => {
    const r = print.current?.getBoundingClientRect();
    if (!r?.width) return;
    // The outer 6% on each side already reads as the end, so a finger does not have to reach the very edge.
    const across = (clientX - r.left) / r.width;
    turn(Math.round(((isRtl(print.current) ? 1 - across : across) - 0.06) * (1000 / 0.88)) / 10);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const touch = e.pointerType === "touch";
    press.current = { id: e.pointerId, x: e.clientX, touch, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    // A finger may be starting a page scroll: the print waits for a sideways move or a tap.
    if (!touch) {
      setDragging(true);
      turnAt(e.clientX);
    }
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (p?.id === e.pointerId) {
      if (!p.moved && Math.abs(e.clientX - p.x) < 4) return;
      p.moved = true;
      setDragging(true);
      turnAt(e.clientX);
    } else if (!p && interaction === "hover" && e.pointerType === "mouse") turnAt(e.clientX);
  };
  const release = (e: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const p = press.current;
    if (p?.id !== e.pointerId) return;
    press.current = null;
    setDragging(false);
    if (!cancelled && p.touch && !p.moved) turnAt(e.clientX);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const step = e.shiftKey ? 20 : 5;
    const side = isRtl(e.currentTarget) ? -step : step;
    const to = { ArrowRight: v + side, ArrowUp: v + step, ArrowLeft: v - side, ArrowDown: v - step, PageUp: v + 20, PageDown: v - 20, Home: 0, End: 100 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    turn(to);
  };

  return (
    <div className={cn("grid w-full gap-2.5", className)}>
      <div ref={print} className={cn("relative aspect-[3/2] w-full rounded-xl [perspective:900px]", printClassName)}>
        <div ref={card} data-dragging={dragging || undefined} className="relative isolate size-full overflow-hidden rounded-[inherit] bg-muted shadow-[0_1px_2px_rgb(0_0_0/0.12),0_14px_32px_-16px_rgb(0_0_0/0.45)]">
          {frames.map((f, i) => {
            const mask = i ? lensMask(first, lenses, n, i) : "none";
            return (
              <img
                key={f.src}
                ref={(el) => {
                  layers.current[i] = el;
                }}
                src={f.src}
                alt={f.alt}
                draggable={false}
                className="absolute inset-0 size-full object-cover select-none"
                style={i ? { maskImage: mask ?? undefined, visibility: mask === null ? "hidden" : undefined } : undefined}
              />
            );
          })}
          {/* The ribs: a bright and a dark edge on every lens, and one broad glare that crosses as the print turns. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ backgroundImage: "linear-gradient(90deg, rgb(255 255 255 / 0.2), rgb(255 255 255 / 0.03) 30%, rgb(0 0 0 / 0.02) 65%, rgb(0 0 0 / 0.24))", backgroundSize: `${100 / lenses}% 100%` }}
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div ref={sheen} className="absolute inset-0 bg-[linear-gradient(100deg,transparent_34%,rgb(255_255_255/0.2)_50%,transparent_66%)]" style={{ transform: `translateX(${first - 50}%)` }} />
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent)]" />
        </div>
        {/* The control lies over the print and stays flat, so its focus ring does not lean. */}
        <div
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(v)}
          aria-valuetext={turnText(v, frames.map((f) => f.label))}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => release(e, false)}
          onPointerCancel={(e) => release(e, true)}
          onKeyDown={onKeyDown}
          className={cn("absolute inset-0 touch-pan-y rounded-[inherit]", dragging ? "cursor-grabbing" : interaction === "hover" ? "cursor-ew-resize" : "cursor-grab", focusRing)}
        />
      </div>
      {labels && n > 1 ? (
        <div className="flex justify-between gap-2" role="group" aria-label={`${label}: turn to`}>
          {frames.map((f, i) => {
            const at = (i / (n - 1)) * 100;
            const on = Math.abs(v - at) < 50 / (n - 1);
            return (
              <button
                key={f.src}
                type="button"
                aria-pressed={Math.abs(v - at) < 0.05}
                onClick={() => turn(at)}
                className={cn(
                  "min-w-0 truncate rounded-md px-1.5 py-1 text-[13px] leading-5 transition-colors duration-(--su-dur) hover:text-foreground motion-reduce:transition-none pointer-coarse:py-2.5",
                  i === 0 && "-ms-1.5",
                  i === n - 1 && "-me-1.5",
                  on ? "font-medium text-foreground" : "text-muted-foreground",
                  focusRing,
                )}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export default LenticularPrint;
