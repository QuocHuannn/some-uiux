"use client";
/** @registry name="dot-ripple" type="block" title="Dot Ripple" description="A dot grid stirred by two slow ripples that cross and interfere, each dot sized and lit by the summed wave. The pointer can add a third ripple. Canvas, capped at 30 frames a second." */

import { useEffect, useRef } from "react";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { BackgroundFrame } from "./background-frame";
import { resolveRgba } from "./bg-canvas";
import { densityScale, intensityScale, speedScale, tokenColor, type BackgroundProps } from "./bg-utils";
import { useFieldCanvas } from "./field-canvas";
import { approach, capPitch, driftSource, rippleSum, type RippleSource } from "./field-utils";

export interface DotRippleProps extends BackgroundProps {
  /** Dot pitch in CSS px. Density makes it finer. Default 18. */
  cell?: number;
  /** Largest dot as a share of the pitch, 0.2 to 0.8. Default 0.5. */
  dot?: number;
  /** Distance between two crests in CSS px. Default 120. */
  wavelength?: number;
  /** The pointer adds a ripple where it is. Default true. */
  pointer?: boolean;
  /** A click or tap sends one ring out from where it landed. Default false. */
  pulse?: boolean;
}

/** Alpha steps: dots are drawn in this many batches, one path and one fill each. */
const STEPS = 8;
const MAX_DOTS = 9_000;
const TAU = Math.PI * 2;
/** Click rings: how many at once, how fast they spread (px a second) and how long they last (seconds). */
const MAX_RINGS = 4;
const RING_SPEED = 380;
const RING_LIFE = 2.2;

/**
 * A quiet dot grid with two ripple sources drifting slowly near opposite corners. Each dot takes the sum of the waves at
 * its centre: a crest makes it larger and brighter, a trough small and faint, so the crossing rings read as a moiré in
 * the grid. With `pointer`, a third source follows the pointer and fades in and out as it enters and leaves. Sibling of
 * Dot Spotlight. Pauses offscreen and in hidden tabs; reduced motion, speed 0 and paused draw one still frame and the
 * pointer does nothing.
 */
export function DotRipple({
  density,
  speed,
  color,
  mask = "radial",
  focus,
  intensity,
  paused,
  cell = 18,
  dot = 0.5,
  wavelength = 120,
  pointer = true,
  pulse = false,
  className,
  style,
  children,
}: DotRippleProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { live } = useLive(root, paused);
  const s = speedScale(speed);
  const k = intensityScale(intensity);
  const pitch = Math.max(6, cell / Math.sqrt(densityScale(density)));
  const size = Math.min(0.8, Math.max(0.2, dot));
  const css = tokenColor(color);
  const wave = Math.max(24, wavelength);
  const hand = useRef({ x: 0, y: 0, on: false, amp: 0 });
  const rings = useRef<{ x: number; y: number; age: number }[]>([]);

  useEffect(() => {
    const el = root.current;
    if (!el || !pointer || !live) return;
    const h = hand.current;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      const z = el.offsetWidth ? r.width / el.offsetWidth : 1;
      h.x = (e.clientX - r.left) / z;
      h.y = (e.clientY - r.top) / z;
      h.on = true;
    };
    const leave = () => void (h.on = false);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      h.on = false;
    };
  }, [pointer, live]);

  // A click or tap (not a keyboard press, which has no point) starts a ring. Listening to click, not pointerdown, so a
  // swipe that scrolls the page starts nothing; the listener is passive and never stops the click.
  useEffect(() => {
    const el = root.current;
    if (!el || !pulse || !live) return;
    const list = rings.current;
    const click = (e: MouseEvent) => {
      if (e.detail === 0) return;
      const r = el.getBoundingClientRect();
      const z = el.offsetWidth ? r.width / el.offsetWidth : 1;
      if (list.length >= MAX_RINGS) list.shift();
      list.push({ x: (e.clientX - r.left) / z, y: (e.clientY - r.top) / z, age: 0 });
    };
    el.addEventListener("click", click, { passive: true });
    return () => {
      el.removeEventListener("click", click);
      list.length = 0;
    };
  }, [pulse, live]);

  useFieldCanvas(
    root,
    canvas,
    (el, ctx, cv) => {
      let w = 1;
      let h = 1;
      let dpr = 1;
      let p = pitch;
      let ink = "128 128 128";
      const paths: Path2D[] = [];
      return {
        fit(cw, ch, r) {
          w = cw;
          h = ch;
          dpr = r;
          p = capPitch(w, h, pitch, MAX_DOTS);
        },
        recolor() {
          const [r, g, b] = resolveRgba(el, css);
          ink = `${r} ${g} ${b}`;
        },
        draw(t, dt) {
          const hd = hand.current;
          hd.amp = approach(hd.amp, hd.on ? 0.9 : 0, dt, 4);
          const [ax, ay] = driftSource([0.22, 0.3], w, h, t, 1);
          const [bx, by] = driftSource([0.78, 0.7], w, h, t, 4);
          const sources: RippleSource[] = [
            { x: ax, y: ay, amp: 1 },
            { x: bx, y: by, amp: 0.85, phase: 1.3 },
            { x: hd.x, y: hd.y, amp: hd.amp },
          ];
          const kk = TAU / wave;
          const phase = t * 2.1;
          const ring = rings.current;
          for (const g of ring) g.age += dt;
          while (ring.length && ring[0]!.age > RING_LIFE) ring.shift();
          const band = wave * 0.35;
          for (let i = 0; i < STEPS; i++) paths[i] = new Path2D();
          const cols = Math.ceil(w / p);
          const rows = Math.ceil(h / p);
          const ox = (w - (cols - 1) * p) / 2;
          const oy = (h - (rows - 1) * p) / 2;
          const r0 = 0.9;
          const r1 = Math.max(r0 + 0.5, (p * size) / 2);
          for (let j = 0; j < rows; j++) {
            const y = oy + j * p;
            for (let i = 0; i < cols; i++) {
              const x = ox + i * p;
              let v = rippleSum(x, y, sources, kk, phase);
              for (const g of ring) {
                const q = (Math.hypot(x - g.x, y - g.y) - g.age * RING_SPEED) / band;
                if (q > -3 && q < 3) v += 1.6 * Math.exp(-q * q) * (1 - g.age / RING_LIFE) ** 2;
              }
              const tone = Math.pow((Math.min(1, v) + 1) / 2, 1.6);
              const b = Math.min(STEPS - 1, Math.floor(tone * STEPS));
              const r = (r0 + (r1 - r0) * tone) * dpr;
              const path = paths[b]!;
              path.moveTo(x * dpr + r, y * dpr);
              path.arc(x * dpr, y * dpr, r, 0, TAU);
            }
          }
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, cv.width, cv.height);
          for (let i = 0; i < STEPS; i++) {
            ctx.fillStyle = `rgb(${ink} / ${((0.1 + (0.5 * (i + 0.5)) / STEPS) * k).toFixed(3)})`;
            ctx.fill(paths[i]!);
          }
        },
      };
    },
    `${css}|${pitch}|${size}|${wave}|${k}`,
    { run: live, speed: s },
  );

  return (
    <BackgroundFrame ref={root} name="dot-ripple" live={live} mask={mask} focus={focus} className={className} style={style} layer={<canvas ref={canvas} className="absolute inset-0" />}>
      {children}
    </BackgroundFrame>
  );
}
