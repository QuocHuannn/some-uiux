"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */
/** @registry name="color-brush" type="ui" title="Colour Brush" description="A photo printed in black and white with its colours waiting underneath: move the brush over it and they come back in ragged, dry-brush strokes that stay where you painted. Paint with the mouse, a finger or the arrow keys; past a share you choose the rest washes in by itself." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/colour-window at dae24ee. */

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { createBrush, type Brush } from "./color-brush-engine";

export interface ColorBrushProps {
  /** The colour photo. The black and white print is made from it. */
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Radius of the brush as a share of the shorter side, 0.04 to 0.4. Default 0.13. */
  brush?: number;
  /** `move` (default): the mouse paints as it passes over. `press`: only while a button is held. A finger always paints by dragging. */
  paintOn?: "move" | "press";
  /** Once this share is painted the rest washes in, 0 to 1. Default 0.8; 1 leaves it to the hand. */
  finishAt?: number;
  /** The painted share, 0 to 1, as it grows. */
  onProgress?: (share: number) => void;
  /** All the colour is back. */
  onComplete?: () => void;
  /** The line under the photo with the share painted, Show all and Start over. Default true. */
  controls?: boolean;
  /** Classes for the photo's frame, e.g. "aspect-[4/5]". Default: the photo's own shape. */
  frameClassName?: string;
  className?: string;
}

/** A button with nothing to do looks disabled but stays focusable: it is often the one that was just pressed. */
const OFF = "aria-disabled:pointer-events-none aria-disabled:opacity-50";

/**
 * ColorBrush: the page shows a grey print; a canvas over it holds the colour photo cut to the strokes painted so far.
 * The buttons are the same thing without a gesture, so nobody has to paint to see the photo.
 */
export function ColorBrush({ src, alt, width, height, brush = 0.13, paintOn = "move", finishAt = 0.8, onProgress, onComplete, controls = true, frameClassName, className }: ColorBrushProps) {
  const photo = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const engine = useRef<Brush | null>(null);
  const finger = useRef<{ id: number; x: number; y: number; painting: boolean } | null>(null);
  const spot = useRef({ x: 0.5, y: 0.5 });
  const [share, setShare] = useState(0);
  const helpId = useId();
  const cbs = useRef({ onProgress, onComplete, finishAt });
  useEffect(() => {
    cbs.current = { onProgress, onComplete, finishAt };
  });

  useEffect(() => {
    if (!photo.current || !canvas.current) return;
    const b = createBrush(photo.current, canvas.current, {
      radius: Math.min(0.4, Math.max(0.04, brush)),
      onShare: (s) => {
        setShare(s);
        cbs.current.onProgress?.(s);
        if (s >= 1) cbs.current.onComplete?.();
        else if (s >= cbs.current.finishAt) b.fill(prefersReducedMotion());
      },
    });
    engine.current = b;
    return () => {
      b.destroy();
      engine.current = null;
      // Another photo or brush starts from the bare print.
      setShare(0);
    };
  }, [brush, src]);

  const at = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  const moveRing = (p: { x: number; y: number }) => {
    spot.current = p;
    if (!ring.current) return;
    ring.current.style.left = `${p.x * 100}%`;
    ring.current.style.top = `${p.y * 100}%`;
  };
  const showRing = (on: boolean) => ring.current?.toggleAttribute("data-on", on);
  // Whether the mouse was already over the photo: if not, its next move puts the brush down afresh.
  const over = useRef(false);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY, painting: e.pointerType !== "touch" };
    if (e.pointerType === "touch") return;
    // A stroke may run over the edge and come back.
    e.currentTarget.setPointerCapture(e.pointerId);
    over.current = true;
    moveRing(at(e));
    engine.current?.stroke(at(e), true);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const f = finger.current;
    if (e.pointerType === "touch") {
      if (f?.id !== e.pointerId) return;
      // An upright swipe scrolls the page (the browser takes it); a sideways one starts the stroke, which may then go anywhere.
      const start = !f.painting;
      if (start && (Math.abs(e.clientX - f.x) < 5 || Math.abs(e.clientX - f.x) < Math.abs(e.clientY - f.y))) return;
      f.painting = true;
      showRing(true);
      moveRing(at(e));
      engine.current?.stroke(at(e), start);
      return;
    }
    const start = !over.current;
    over.current = true;
    showRing(true);
    moveRing(at(e));
    if (paintOn === "move" || f) engine.current?.stroke(at(e), start);
  };
  const lift = (e: PointerEvent<HTMLDivElement>) => {
    const f = finger.current;
    finger.current = null;
    // A tap dabs once.
    if (e.type === "pointerup" && e.pointerType === "touch" && f && !f.painting) engine.current?.stroke(at(e), true);
    if (e.pointerType === "touch" || e.type === "pointerleave") {
      over.current = false;
      showRing(false);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d && e.key !== " ") return;
    e.preventDefault();
    over.current = false;
    showRing(true);
    const r = e.currentTarget.getBoundingClientRect();
    const step = Math.min(r.width, r.height) * brush * 0.7;
    const from = spot.current;
    const to = d ? { x: Math.min(1, Math.max(0, from.x + (d[0]! * step) / r.width)), y: Math.min(1, Math.max(0, from.y + (d[1]! * step) / r.height)) } : from;
    moveRing(to);
    // Shift lifts the brush.
    if (e.shiftKey) return;
    engine.current?.stroke(from, true);
    engine.current?.stroke(to, false);
  };

  const pct = Math.round(share * 100);
  const all = share >= 1;

  return (
    <div className={cn("grid w-full gap-2.5", className)}>
      <div
        role="group"
        tabIndex={0}
        aria-label={`Painting: ${alt}`}
        aria-describedby={helpId}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={lift}
        onPointerCancel={lift}
        onPointerLeave={lift}
        onKeyDown={onKeyDown}
        onFocus={(e) => {
          if (!e.currentTarget.matches(":focus-visible")) return;
          moveRing(spot.current);
          showRing(true);
        }}
        onBlur={() => showRing(false)}
        style={{ aspectRatio: `${width} / ${height}` }}
        className={cn("relative isolate w-full touch-pan-y overflow-hidden rounded-xl bg-muted select-none [-webkit-touch-callout:none]", all ? "cursor-default" : "cursor-none", focusRing, frameClassName)}
      >
        <img ref={photo} src={src} alt={alt} width={width} height={height} draggable={false} className="absolute inset-0 size-full object-cover [filter:grayscale(1)_contrast(0.94)_brightness(1.02)]" />
        <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full transition-opacity duration-(--su-dur-slow) ease-(--su-ease-out) data-clearing:opacity-0 motion-reduce:transition-none" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent)]" />
        {/* The brush. White with a dark rim: it lies on a photo, not on the theme. */}
        <div
          ref={ring}
          aria-hidden="true"
          className={cn("pointer-events-none absolute top-1/2 left-1/2 size-7 -translate-1/2 rounded-full border-2 border-white opacity-0 shadow-[0_0_0_1px_rgb(0_0_0/0.35),inset_0_0_0_1px_rgb(0_0_0/0.25)] transition-opacity duration-(--su-dur-fast) motion-reduce:transition-none", !all && "data-on:opacity-100")}
        />
      </div>
      <p id={helpId} className="sr-only">
        Arrow keys paint the colour back, Shift with an arrow moves the brush without painting, Space dabs.
        {controls ? " Show all does it in one press." : ""}
      </p>
      {controls ? (
        <div className="flex min-h-8 items-center justify-between gap-3">
          <p className="text-[13px] leading-5 text-muted-foreground tabular-nums"><bdi>{all ? "All the colour is back" : pct ? `${pct}% in colour` : paintOn === "press" ? "Hold and brush" : "Brush over the photo"}</bdi></p>
          <div className="flex gap-1.5">
            <Button variant="ghost" size="sm" aria-disabled={share === 0} className={OFF} onClick={() => share > 0 && engine.current?.clear(prefersReducedMotion())}>
              Start over
            </Button>
            <Button variant="secondary" size="sm" aria-disabled={all} className={OFF} onClick={() => engine.current?.fill(prefersReducedMotion())}>
              Show all
            </Button>
          </div>
        </div>
      ) : null}
      {/* Said at each quarter, not at every stroke. */}
      <p role="status" className="sr-only">
        {all ? "All the colour is back" : pct >= 25 ? `${Math.floor(pct / 25) * 25}% in colour` : ""}
      </p>
    </div>
  );
}

export default ColorBrush;
