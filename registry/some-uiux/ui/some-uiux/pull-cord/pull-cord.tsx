"use client";
/* Adapted from cipriantitire/tactile-ui-free (MIT, © 2026 Ciprian Titire) pull-cord/pull-cord.mjs and
   pull-cord/pull-cord.css @0774661. */

/**
 * PullCord: a pendant lamp that is an on/off switch. Pull the acorn at the end of its cord: the switch resists, then
 * snaps, the lamp toggles and the filament warms from dull red to warm white (or cools to an ember); let go and the cord
 * springs back and swings, and the lamp sways with it.
 *
 * It is one role="switch" with aria-checked. Space or Enter makes the same physical pull, animated, and so does a
 * click or tap anywhere on the lamp. Drag the acorn (or, with a mouse, any point of the cord) to pull it by hand: the
 * lamp only toggles when the latch trips, as on the real thing. On touch only the acorn's 44 px grip takes the drag, so
 * the page still scrolls over the rest of the lamp.
 *
 * The physics live in pull-cord-physics.ts. The frame loop runs only while something moves or the filament changes,
 * and sleeps off screen and in hidden tabs. Reduced motion: the switch still works, nothing swings, and the glow steps.
 *
 * Changes from the source: React and SVG instead of baked canvas sprites, the dome lamp only, a shorter cord, theme
 * tokens for the shade and cord (the bulb and the light keep their blackbody colour), controlled `checked`, and no
 * built-in page theme switching or sound (wire onCheckedChange to your theme if you want that).
 */

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useInView, usePageVisible, useReducedMotion } from "../illustrations/use-in-view";
import { ACORN, BULB, CANOPY, DOME, FILAMENT, PULL_DEPTH, blackbody, clamp, freezeRig, glowOf, makeRig, rigSettled, stepFilament, stepRig, type Hand, type Rig } from "./pull-cord-physics";

export interface PullCordProps {
  /** On (lit), controlled. */
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Accessible name of the switch, e.g. "Reading light". */
  label: string;
  /** Colour temperature of the lit filament in kelvin, 1900 (candle) to 3200 (halogen). Default 2700. */
  warmth?: number;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

/* Drawing units: 220 × 290, 520 units a metre, the ceiling pivot at the top middle. */
const S = 520;
const VBW = 220;
const VBH = 290;
const AX = VBW / 2;
const PY = CANOPY.h * S;
const LS = 0.08;
const px = (x: number, y: number): [number, number] => [AX + x * S, PY + y * S];
const f = (n: number) => n.toFixed(2);

function cordPoints(r: Rig) {
  let out = "";
  for (let i = 0; i <= r.N; i++) {
    const [x, y] = px(r.x[i], r.y[i]);
    out += `${f(x)},${f(y)} `;
  }
  return out;
}
function acornTransform(r: Rig) {
  const [x, y] = px(r.x[r.N], r.y[r.N]);
  const [x1, y1] = px(r.x[r.N - 1], r.y[r.N - 1]);
  const deg = (Math.atan2(x - x1, y - y1) * 180) / Math.PI;
  return `translate(${f(x)} ${f(y)}) rotate(${f(-deg)})`;
}
const lampTransform = (theta: number) => `translate(${AX} ${PY}) rotate(${f((-theta * 180) / Math.PI)}) translate(0 ${f(LS * S)})`;

/* The dome shade in its own frame, in drawing units. */
const RIM = DOME.rim * S;
const RX = DOME.R * S;
const RY = RX * 0.18;
const SHADE = `M ${-0.022 * S} ${0.012 * S} C ${-0.07 * S} ${0.022 * S} ${-0.132 * S} ${0.075 * S} ${-RX} ${RIM} L ${RX} ${RIM} C ${0.132 * S} ${0.075 * S} ${0.07 * S} ${0.022 * S} ${0.022 * S} ${0.012 * S} Z`;
const BULB_Y = (DOME.bulb + BULB.centre) * S;
const BULB_R = BULB.R * S;

export function PullCord({ checked, defaultChecked = false, onCheckedChange, label, warmth = 2700, disabled = false, className, style }: PullCordProps) {
  const [own, setOwn] = useState(defaultChecked);
  const on = checked ?? own;
  const warm = clamp(warmth, 1900, 3200);
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root);
  const visible = usePageVisible();
  const [held, setHeld] = useState(false);
  const ids = `su-pc-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  // Everything the loop owns. The first frame is drawn from it at render; after that only the loop paints.
  const [first] = useState(() => {
    const r = makeRig(LS);
    for (let i = 0; i < 30; i++) stepRig(r, 1 / 60);
    freezeRig(r);
    const T = defaultChecked || checked ? warm : FILAMENT.room;
    return { r, T, cord: cordPoints(r), acorn: acornTransform(r), glow: glowOf(T, warm), colour: blackbody(Math.max(1000, T)) };
  });
  const sim = useRef({ r: first.r, T: first.T, rest: { x: first.r.x[first.r.N], y: first.r.y[first.r.N] }, raf: 0, last: 0, hand: null as Hand | null, pull: null as null | { t0: number; x: number; y: number }, drag: null as null | { id: number; node: number; dx: number; dy: number; x0: number; y0: number }, down: null as null | { x: number; y: number; t: number; moved: boolean }, suppress: false });
  const latest = useRef({ on, warm, reduced, live: inView && visible, disabled, toggle: () => {} });

  const lamp = useRef<SVGGElement>(null);
  const cord = useRef<SVGPolylineElement>(null);
  const acorn = useRef<SVGGElement>(null);
  const grip = useRef<HTMLSpanElement>(null);
  const svg = useRef<SVGSVGElement>(null);

  const toggle = () => {
    const next = !latest.current.on;
    // Controlled: the lamp follows `checked` once the app accepts it (the next render), so a refused change never lights it.
    if (checked === undefined) {
      setOwn(next);
      latest.current.on = next;
    }
    onCheckedChange?.(next);
  };
  useEffect(() => {
    latest.current = { on, warm, reduced, live: inView && visible, disabled, toggle };
  });

  const paint = () => {
    const s = sim.current;
    const r = s.r;
    lamp.current?.setAttribute("transform", lampTransform(r.theta));
    cord.current?.setAttribute("points", cordPoints(r));
    acorn.current?.setAttribute("transform", acornTransform(r));
    const g = glowOf(s.T, latest.current.warm);
    const colour = blackbody(Math.max(1000, s.T));
    // The parts that glow, and the gradient stops and fills that take the filament's colour.
    svg.current?.querySelectorAll<SVGElement>("[data-su-glow]").forEach((el) => el.style.setProperty("opacity", g.toFixed(3)));
    svg.current?.querySelectorAll<SVGElement>("[data-su-colour]").forEach((el) => el.setAttribute(el.tagName === "stop" ? "stop-color" : "fill", colour));
    // The touch grip follows the acorn.
    const box = root.current;
    if (grip.current && box) {
      const k = box.clientWidth / VBW;
      const [x, y] = px(r.x[r.N], r.y[r.N] + ACORN.len * 0.45);
      grip.current.style.transform = `translate(${f(x * k - 22)}px, ${f(y * k - 22)}px)`;
    }
  };

  const frame = (now: number) => {
    const s = sim.current;
    s.raf = 0;
    const o = latest.current;
    const dt = s.last ? Math.min(64, now - s.last) / 1000 : 1 / 60;
    s.last = now;
    const r = s.r;
    let hand = s.hand;
    if (s.pull) {
      // A programmed pull: down past the stop in 170 ms with a smooth start and finish, then let go.
      if (s.pull.t0 < 0) s.pull.t0 = now;
      const el = (now - s.pull.t0) / 1000;
      const k = clamp(el / 0.17, 0, 1);
      hand = { node: r.N, x: s.pull.x, y: s.pull.y + PULL_DEPTH * k * k * (3 - 2 * k) };
      if (el > 0.26) {
        s.pull = null;
        hand = null;
      }
    }
    for (const ev of stepRig(r, dt, hand)) if (ev === "click") o.toggle();
    const want = latest.current.on ? o.warm : FILAMENT.room;
    s.T = stepFilament(s.T, latest.current.on, dt, o.warm);
    const cool = latest.current.on ? Math.abs(s.T - want) < 3 : s.T < FILAMENT.draper;
    if (cool) s.T = want;
    const still = !hand && !s.pull && !s.drag && rigSettled(r, (0.04 * 60) / S);
    if (still) freezeRig(r);
    paint();
    if ((still && cool) || (!o.live && !s.pull && !s.drag)) {
      s.last = 0;
      return;
    }
    s.raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    const s = sim.current;
    if (s.raf) return;
    s.last = 0;
    s.raf = requestAnimationFrame(frame);
  };

  // A change of state from outside (or a toggle) warms or cools the filament; reduced motion steps it.
  useEffect(() => {
    const s = sim.current;
    if (reduced) {
      s.T = on ? warm : FILAMENT.room;
      paint();
      return;
    }
    if (inView && visible) wake();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, warm, reduced, inView, visible]);

  // Place the touch grip now and whenever the lamp is resized.
  useEffect(() => {
    paint();
    const el = root.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => paint());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const s = sim.current;
    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.last = 0;
    };
  }, []);

  const pull = () => {
    if (disabled) return;
    const s = sim.current;
    if (reduced) {
      toggle();
      return;
    }
    if (s.pull || s.drag) return;
    // Measured from where the acorn hangs at rest, not where it is mid-swing, so a quick second pull still trips the latch.
    s.pull = { t0: -1, x: s.rest.x, y: s.rest.y };
    wake();
  };

  /* ── Pointer ── */
  const local = (e: PointerEvent) => {
    const b = root.current!.getBoundingClientRect();
    const k = b.width / VBW;
    return { x: (e.clientX - b.left) / k, y: (e.clientY - b.top) / k, k };
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0) return;
    const s = sim.current;
    const p = local(e);
    // A new gesture: the click a previous drag meant to swallow may never have reached the lamp.
    s.suppress = false;
    s.down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
    if (reduced || s.pull) return;
    const r = s.r;
    // The acorn first (a 44 px reach), then, for a mouse or pen, any node of the cord.
    const [ax, ay] = px(r.x[r.N], r.y[r.N] + ACORN.len * 0.45);
    let node = Math.hypot(p.x - ax, p.y - ay) * p.k <= 22 ? r.N : 0;
    if (!node && e.pointerType !== "touch") {
      let best = 10 / p.k;
      for (let i = 2; i < r.N; i++) {
        const [x, y] = px(r.x[i], r.y[i]);
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < best) {
          best = d;
          node = i;
        }
      }
    }
    if (!node) return;
    const wx = (p.x - AX) / S;
    const wy = (p.y - PY) / S;
    s.drag = { id: e.pointerId, node, dx: r.x[node] - wx, dy: r.y[node] - wy, x0: r.x[node], y0: r.y[node] };
    s.hand = { node, x: r.x[node], y: r.y[node] };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic pointers cannot be captured.
    }
    setHeld(true);
    wake();
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = sim.current;
    if (s.down && !s.down.moved && Math.hypot(e.clientX - s.down.x, e.clientY - s.down.y) > 3) s.down.moved = true;
    const d = s.drag;
    if (!d || d.id !== e.pointerId || !s.hand) return;
    const p = local(e);
    const lp = DOME.cord;
    // A hand cannot pull the cord through the ceiling or out of the room.
    s.hand.x = clamp((p.x - AX) / S + d.dx, d.x0 - 0.55 * lp, d.x0 + 0.55 * lp);
    s.hand.y = clamp((p.y - PY) / S + d.dy, d.y0 - 0.6 * lp, d.y0 + PULL_DEPTH + 0.03);
    wake();
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const s = sim.current;
    if (s.drag && s.drag.id === e.pointerId) {
      s.drag = null;
      s.hand = null;
      setHeld(false);
      // A tug is not a click: a hand that moved the cord or held it has already done what it meant to.
      if (s.down?.moved || performance.now() - (s.down?.t ?? 0) > 350) s.suppress = true;
      wake();
    }
  };
  const onClick = () => {
    const s = sim.current;
    if (s.suppress) {
      s.suppress = false;
      return;
    }
    pull();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (!e.repeat) pull();
  };

  const coneTop = RIM + RY * 0.6;
  // The cone is drawn in the lamp's frame (it hangs LS below the pivot), so it ends at the drawing's floor and fades out inside it.
  const coneBottom = VBH - PY - LS * S;
  const cone = `M ${-RX * 0.92} ${coneTop} L ${RX * 0.92} ${coneTop} L ${RX * 1.75} ${coneBottom} L ${-RX * 1.75} ${coneBottom} Z`;

  return (
    <div
      ref={root}
      role="switch"
      aria-checked={on}
      aria-label={label}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : 0}
      data-su-pull-cord=""
      data-state={on ? "on" : "off"}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      // Capture taken away mid-pull (a dialog, the browser): the hand lets go, so the loop can settle and stop.
      onLostPointerCapture={(e) => e.target === e.currentTarget && onPointerUp(e)}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={cn(
        "relative inline-block w-full max-w-[220px] rounded-xl select-none [touch-action:manipulation]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid",
        disabled ? "cursor-not-allowed opacity-60" : held ? "cursor-grabbing" : "cursor-pointer",
        className,
      )}
      style={style}
    >
      <svg ref={svg} viewBox={`0 0 ${VBW} ${VBH}`} aria-hidden="true" className="block h-auto w-full overflow-hidden">
        <defs>
          <radialGradient id={`${ids}-bulb`}>
            <stop data-su-colour="" offset="0" stopColor={first.colour} stopOpacity="1" />
            <stop data-su-colour="" offset="0.35" stopColor={first.colour} stopOpacity="0.55" />
            <stop offset="1" stopColor={first.colour} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${ids}-cone`} x1="0" y1="0" x2="0" y2="1">
            <stop data-su-colour="" offset="0" stopColor={first.colour} stopOpacity="0.36" />
            <stop data-su-colour="" offset="0.35" stopColor={first.colour} stopOpacity="0.12" />
            <stop data-su-colour="" offset="0.7" stopColor={first.colour} stopOpacity="0.025" />
            <stop data-su-colour="" offset="1" stopColor={first.colour} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${ids}-shade`} x1="0" y1="0" x2="1" y2="0.3">
            <stop offset="0" stopColor="white" stopOpacity="0.35" />
            <stop offset="0.45" stopColor="white" stopOpacity="0.05" />
            <stop offset="1" stopColor="black" stopOpacity="0.25" />
          </linearGradient>
        </defs>
        {/* Ceiling cup. */}
        <path d={`M ${AX - CANOPY.r * S} 0 L ${AX + CANOPY.r * S} 0 L ${AX + CANOPY.r * S * 0.55} ${PY} L ${AX - CANOPY.r * S * 0.55} ${PY} Z`} className="fill-[color-mix(in_oklab,var(--foreground)_70%,var(--background))]" />
        <g ref={lamp} transform={lampTransform(first.r.theta)}>
          {/* The light it throws, then the lamp. */}
          <path data-su-glow="" d={cone} fill={`url(#${ids}-cone)`} style={{ opacity: first.glow }} className="mix-blend-multiply dark:mix-blend-screen" />
          <line x1="0" y1={-LS * S} x2="0" y2="2" strokeWidth="1.6" className="stroke-[color-mix(in_oklab,var(--foreground)_70%,var(--background))]" />
          <rect x={-0.022 * S} y="0" width={0.044 * S} height={0.014 * S} rx="2" className="fill-[color-mix(in_oklab,var(--foreground)_65%,var(--background))]" />
          {/* Inside of the shade, seen from below: lit by the bulb. Then the bulb, whose top the shade hides. */}
          <ellipse cx="0" cy={RIM} rx={RX} ry={RY} className="fill-[color-mix(in_oklab,var(--foreground)_30%,var(--background))]" />
          <ellipse data-su-glow="" data-su-colour="" cx="0" cy={RIM} rx={RX} ry={RY} fill={first.colour} style={{ opacity: first.glow }} />
          <circle cx="0" cy={BULB_Y} r={BULB_R} fill="oklch(0.94 0.01 90)" stroke="rgb(0 0 0 / 0.25)" strokeWidth="0.6" />
          <path d={SHADE} className="fill-[color-mix(in_oklab,var(--foreground)_82%,var(--background))]" />
          <path d={SHADE} fill={`url(#${ids}-shade)`} />
          {/* The glow over everything as it warms: the glass goes from pale to the filament's colour. */}
          <circle data-su-glow="" cx="0" cy={BULB_Y} r={BULB_R * 3.2} fill={`url(#${ids}-bulb)`} style={{ opacity: first.glow }} />
          <path d={`M ${-RX} ${RIM} A ${RX} ${RY} 0 0 0 ${RX} ${RIM}`} fill="none" strokeWidth="1.4" className="stroke-[color-mix(in_oklab,var(--foreground)_90%,var(--background))]" />
        </g>
        {/* The cord and its acorn, in room coordinates. */}
        <polyline ref={cord} points={first.cord} fill="none" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" className="stroke-[color-mix(in_oklab,var(--foreground)_55%,var(--background))]" />
        <g ref={acorn} transform={first.acorn}>
          <path d={`M ${-ACORN.r * S * 0.45} 0 L ${ACORN.r * S * 0.45} 0 C ${ACORN.r * S * 1.25} ${ACORN.len * S * 0.3} ${ACORN.r * S * 1.05} ${ACORN.len * S * 0.9} 0 ${ACORN.len * S} C ${-ACORN.r * S * 1.05} ${ACORN.len * S * 0.9} ${-ACORN.r * S * 1.25} ${ACORN.len * S * 0.3} ${-ACORN.r * S * 0.45} 0 Z`} fill="oklch(0.58 0.09 60)" stroke="oklch(0.38 0.06 55)" strokeWidth="0.8" />
          <path d={`M ${-ACORN.r * S * 0.35} ${ACORN.len * S * 0.2} C ${-ACORN.r * S * 0.7} ${ACORN.len * S * 0.45} ${-ACORN.r * S * 0.5} ${ACORN.len * S * 0.7} ${-ACORN.r * S * 0.15} ${ACORN.len * S * 0.82}`} fill="none" stroke="rgb(255 255 255 / 0.45)" strokeWidth="1" strokeLinecap="round" />
        </g>
      </svg>
      {/* The acorn's grip: the only part that takes a touch drag, so the page scrolls elsewhere. */}
      <span ref={grip} aria-hidden className={cn("absolute top-0 left-0 size-11 rounded-full", !disabled && "[touch-action:none]")} />
    </div>
  );
}
