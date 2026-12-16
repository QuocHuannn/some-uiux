"use client";

/**
 * HoloCard: one collectible object on the page. The card leans toward the pointer in 3D, a band of foil colours,
 * a glare and a sparkle patch follow the angle, a shadow on the floor slides the other way, and a press or
 * Enter turns it over to its back. Everything per frame is written straight to transforms and opacity from a
 * single rAF loop that only runs while a spring is moving (time step capped at 64 ms); React renders only when
 * the card turns over. Reduced motion: no lean, no spin, no sparkle; the faces cross-fade.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { isSettled, stepSpring, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion-utils";
import { useInView, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface HoloCardProps {
  /** The face. Fill all of it: corners are rounded off by the card and the foil lies on top. */
  front: ReactNode;
  /** The reverse side. Without it the card only leans and is not a button. */
  back?: ReactNode;
  /** Which side shows, when you own the state. */
  flipped?: boolean;
  /** The side showing on first render when uncontrolled. Default false. */
  defaultFlipped?: boolean;
  /** Reports every turn, from a press, a key or a tap. */
  onFlippedChange?: (flipped: boolean) => void;
  /** The steepest lean, in degrees. Default 12. */
  maxTilt?: number;
  /** Strength of foil, sparkle and glare, 0 to 1. Default 1. */
  intensity?: number;
  /** On touch screens, follow the device's tilt where the browser allows it (iOS asks on the first tap). Default true. */
  gyroscope?: boolean;
  /** Accessible name; without it, screen readers read the visible side's text. */
  label?: string;
  /** Classes on the root: set the width here (default up to 288px); the height follows the 63:88 shape of a playing card. */
  className?: string;
  style?: CSSProperties;
}

/** Lean: a slightly bouncy spring. Light: slower, so foil and glare lag a beat. Turn: a small overshoot. */
const TILT: SpringConfig = { stiffness: 240, damping: 21, rest: 0.02 };
const LIGHT: SpringConfig = { stiffness: 90, damping: 15, rest: 0.002 };
const TURN: SpringConfig = { stiffness: 150, damping: 17, rest: 0.05 };
const HOVER: SpringConfig = { stiffness: 260, damping: 30, rest: 0.002 };
const TAP_SLOP = 10;

/** A 64px tile of tiny stars and dots, white on transparent. */
const SPARKLE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' fill='white'%3E%3Ccircle cx='6' cy='9' r='0.9'/%3E%3Ccircle cx='38' cy='4' r='0.6'/%3E%3Ccircle cx='52' cy='27' r='1'/%3E%3Ccircle cx='19' cy='41' r='0.7'/%3E%3Ccircle cx='44' cy='55' r='0.8'/%3E%3Ccircle cx='9' cy='58' r='0.5'/%3E%3Ccircle cx='29' cy='22' r='0.5'/%3E%3Cpath d='M58 46l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z'/%3E%3Cpath d='M25 6l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z'/%3E%3C/svg%3E\")";

const FOIL =
  "linear-gradient(112deg, transparent 4%, color-mix(in oklab, var(--chart-1) 85%, white) 14%, color-mix(in oklab, var(--chart-2) 85%, white) 24%, transparent 32%, color-mix(in oklab, var(--chart-4) 85%, white) 42%, color-mix(in oklab, var(--chart-5) 85%, white) 52%, transparent 60%, color-mix(in oklab, var(--chart-3) 85%, white) 70%, color-mix(in oklab, var(--chart-1) 85%, white) 80%, transparent 90%)";

const CSS = `
[data-su-holo-card] .su-holo-card-foil { mix-blend-mode: color-dodge; }
[data-su-holo-card] .su-holo-card-glare { mix-blend-mode: soft-light; }
[data-su-holo-card] .su-holo-card-sparkle { mix-blend-mode: plus-lighter; }
@media (prefers-reduced-transparency: reduce) { [data-su-holo-card] .su-holo-card-foil, [data-su-holo-card] .su-holo-card-sparkle { display: none; } }
@media (prefers-reduced-motion: reduce) { [data-su-holo-card] .su-holo-card-sparkle { display: none; } }
@media (forced-colors: active) { [data-su-holo-card] .su-holo-card-layer { display: none; } }
`;

/** iOS gates device orientation behind a permission prompt; elsewhere there is nothing to ask. */
function orientationPermission(): (() => Promise<unknown>) | undefined {
  const D = typeof window === "undefined" ? undefined : window.DeviceOrientationEvent;
  if (!D || !("requestPermission" in D) || typeof D.requestPermission !== "function") return undefined;
  const ask = D.requestPermission;
  return () => Promise.resolve(ask.call(D));
}

type Spring = SpringState & { to: number; cfg: SpringConfig };
const spring = (x: number, cfg: SpringConfig): Spring => ({ x, v: 0, to: x, cfg });

interface FaceLayers {
  foil: HTMLElement | null;
  glare: HTMLElement | null;
  sparkle: HTMLElement | null;
  sparkleTile: HTMLElement | null;
}
const layersOf = (face: Element | null | undefined): FaceLayers => ({
  foil: face?.querySelector<HTMLElement>("[data-layer=foil]") ?? null,
  glare: face?.querySelector<HTMLElement>("[data-layer=glare]") ?? null,
  sparkle: face?.querySelector<HTMLElement>("[data-layer=sparkle]") ?? null,
  sparkleTile: face?.querySelector<HTMLElement>("[data-layer=sparkle-tile]") ?? null,
});

function Face({ id, side, hidden, reduced, children }: { id: string; side: "front" | "back"; hidden: boolean; reduced: boolean; children: ReactNode }) {
  return (
    <div
      id={id}
      data-side={side}
      aria-hidden={hidden || undefined}
      inert={hidden}
      className="absolute inset-0 isolate overflow-hidden rounded-[inherit] [backface-visibility:hidden]"
      style={{
        transform: side === "back" && !reduced ? "rotateY(180deg)" : undefined,
        opacity: reduced && hidden ? 0 : 1,
        transition: reduced ? "opacity 220ms var(--su-ease-out, ease-out)" : undefined,
      }}
    >
      {children}
      <span aria-hidden="true" className="su-holo-card-layer pointer-events-none absolute inset-0 overflow-hidden">
        <span data-layer="foil" className="su-holo-card-foil absolute inset-y-0 -left-[60%] w-[220%] opacity-0 will-change-transform" style={{ background: FOIL }} />
        <span
          data-layer="sparkle"
          className="su-holo-card-sparkle absolute top-0 left-0 size-[70%] overflow-hidden rounded-full opacity-0 will-change-transform [mask-image:radial-gradient(closest-side,black,transparent)]"
        >
          <span data-layer="sparkle-tile" className="absolute -inset-full will-change-transform" style={{ backgroundImage: SPARKLE }} />
        </span>
        <span
          data-layer="glare"
          className="su-holo-card-glare absolute top-0 left-0 size-[90%] rounded-full opacity-0 will-change-transform"
          style={{ background: "radial-gradient(closest-side, white, color-mix(in oklab, white 40%, transparent) 45%, transparent)" }}
        />
      </span>
    </div>
  );
}

export function HoloCard({ front, back, flipped, defaultFlipped = false, onFlippedChange, maxTilt = 12, intensity = 1, gyroscope = true, label, className, style }: HoloCardProps) {
  const root = useRef<HTMLDivElement>(null);
  const tiltEl = useRef<HTMLDivElement>(null);
  const turnEl = useRef<HTMLDivElement>(null);
  const shadowEl = useRef<HTMLSpanElement>(null);
  const faces = useRef<{ front: FaceLayers; back: FaceLayers }>({ front: layersOf(null), back: layersOf(null) });
  const reduced = useReducedMotion();
  const inView = useInView(root);
  const hintId = useId();

  const [inner, setInner] = useState(defaultFlipped);
  const isFlipped = back ? (flipped ?? inner) : false;
  const flippable = back != null;

  const s = useRef({
    rx: spring(0, TILT),
    ry: spring(0, TILT),
    lx: spring(0.5, LIGHT),
    ly: spring(0.5, LIGHT),
    hover: spring(0, HOVER),
    turn: spring((flipped ?? defaultFlipped) && back ? 180 : 0, TURN),
  });
  // The first frame's turn, before the loop owns the transform; never changes, so React never rewrites it.
  const [firstTurn] = useState(() => ((flipped ?? defaultFlipped) && back ? "rotateY(180deg)" : undefined));
  const k = Math.min(1, Math.max(0, intensity));
  const opts = useRef({ k, maxTilt, reduced });
  useLayoutEffect(() => {
    opts.current = { k, maxTilt, reduced };
  });

  const paint = useCallback(() => {
    const st = s.current;
    const { k: kk, reduced: red } = opts.current;
    const el = root.current;
    if (!el) return;
    const w = el.offsetWidth || 1;
    const h = el.offsetHeight || 1;
    const rx = red ? 0 : st.rx.x;
    const ry = red ? 0 : st.ry.x;
    const hv = red ? 0 : st.hover.x;
    if (tiltEl.current) tiltEl.current.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(0) scale(${(1 + 0.035 * hv).toFixed(4)})`;
    if (turnEl.current) turnEl.current.style.transform = red ? "" : `rotateY(${st.turn.x.toFixed(2)}deg)`;
    if (shadowEl.current) shadowEl.current.style.transform = `translate3d(${(-ry * 1.1).toFixed(1)}px, ${(10 + rx * 0.8 + hv * 6).toFixed(1)}px, 0) scale(${(1 - 0.06 * hv).toFixed(3)})`;
    // How far through a half turn the card is (0 at rest, 1 edge-on): the foil sweeps across mid spin.
    const phase = red ? 0 : Math.abs(Math.sin((st.turn.x * Math.PI) / 180));
    const glow = Math.min(1, hv + phase);
    for (const side of ["front", "back"] as const) {
      const f = faces.current[side];
      // The back is mirrored, so the light lands on the opposite x there.
      const lx = side === "front" ? st.lx.x : 1 - st.lx.x;
      const ly = st.ly.x;
      if (f.foil) {
        const shift = (lx - 0.5) * 0.9 + (ly - 0.5) * 0.35 + phase * 0.6;
        f.foil.style.transform = `translate3d(${(-shift * w).toFixed(1)}px, 0, 0)`;
        f.foil.style.opacity = ((0.1 + 0.24 * glow) * kk).toFixed(3);
      }
      if (f.glare) {
        f.glare.style.transform = `translate3d(${(lx * w - w * 0.45).toFixed(1)}px, ${(ly * h - w * 0.45).toFixed(1)}px, 0)`;
        f.glare.style.opacity = (0.75 * glow * kk).toFixed(3);
      }
      if (f.sparkle && f.sparkleTile) {
        const bx = lx * w - w * 0.35;
        const by = ly * h - w * 0.35;
        f.sparkle.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)`;
        // The tile stays nearly fixed to the card while drifting a little against the lean.
        f.sparkleTile.style.transform = `translate3d(${(-bx + ry * 0.6).toFixed(1)}px, ${(-by - rx * 0.6).toFixed(1)}px, 0)`;
        f.sparkle.style.opacity = red ? "0" : (0.9 * glow * kk).toFixed(3);
      }
    }
  }, []);

  // One loop per card, alive only while a spring moves. kick() wakes it; reduced motion jumps to the targets.
  const kickRef = useRef<() => void>(() => {});
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      let moving = false;
      for (const sp of Object.values(s.current)) {
        const next = stepSpring(sp, sp.to, dt, sp.cfg);
        sp.x = next.x;
        sp.v = next.v;
        if (isSettled(sp, sp.to, sp.cfg)) {
          sp.x = sp.to;
          sp.v = 0;
        } else moving = true;
      }
      paint();
      raf = moving ? requestAnimationFrame(frame) : 0;
    };
    kickRef.current = () => {
      if (opts.current.reduced) {
        for (const sp of Object.values(s.current)) {
          sp.x = sp.to;
          sp.v = 0;
        }
        paint();
        return;
      }
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    return () => {
      cancelAnimationFrame(raf);
      kickRef.current = () => {};
    };
  }, [paint]);
  const kick = useCallback(() => kickRef.current(), []);

  // Find the light layers after each render (the back can come and go) and paint the resting state, so settings
  // and the motion preference take effect without waiting for a pointer.
  useLayoutEffect(() => {
    const el = root.current;
    faces.current = { front: layersOf(el?.querySelector("[data-side=front]")), back: layersOf(el?.querySelector("[data-side=back]")) };
    paint();
  });

  // Keep the turn in step with the flipped state: every change spins 180° more, in the direction of the last press.
  const dir = useRef<1 | -1>(1);
  useEffect(() => {
    const t = s.current.turn;
    const showsBack = Math.abs(Math.round(t.to / 180)) % 2 === 1;
    if (showsBack !== isFlipped) {
      t.to += 180 * dir.current;
      kick();
    }
  }, [isFlipped, kick]);

  const aim = useCallback(
    (clientX: number, clientY: number) => {
      const el = root.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (clientX - r.left) / (r.width || 1)));
      const py = Math.min(1, Math.max(0, (clientY - r.top) / (r.height || 1)));
      const m = opts.current.maxTilt;
      const st = s.current;
      st.ry.to = (px - 0.5) * 2 * m;
      st.rx.to = -(py - 0.5) * 2 * m;
      st.lx.to = px;
      st.ly.to = py;
      st.hover.to = 1;
      kick();
    },
    [kick],
  );
  const rest = useCallback(() => {
    const st = s.current;
    st.rx.to = 0;
    st.ry.to = 0;
    st.lx.to = 0.5;
    st.ly.to = 0.5;
    st.hover.to = 0;
    kick();
  }, [kick]);

  // Device tilt on touch screens, only while the card is on screen.
  const gyroOn = useRef(false);
  const [gyroAsked, setGyroAsked] = useState(false);
  useEffect(() => {
    if (!gyroscope || reduced || !inView || typeof window === "undefined" || !("DeviceOrientationEvent" in window)) return;
    if (!matchMedia("(pointer: coarse)").matches) return;
    if (orientationPermission() && !gyroAsked) return;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      gyroOn.current = true;
      const m = opts.current.maxTilt;
      const st = s.current;
      const gx = Math.max(-1, Math.min(1, e.gamma / 30));
      const gy = Math.max(-1, Math.min(1, (e.beta - 40) / 30));
      st.ry.to = gx * m;
      st.rx.to = -gy * m;
      st.lx.to = 0.5 + gx * 0.5;
      st.ly.to = 0.5 + gy * 0.5;
      st.hover.to = 0.6;
      kick();
    };
    window.addEventListener("deviceorientation", onTilt);
    return () => {
      window.removeEventListener("deviceorientation", onTilt);
      gyroOn.current = false;
      rest();
    };
  }, [gyroscope, reduced, inView, gyroAsked, kick, rest]);

  const press = useRef<{ x: number; y: number; moved: boolean; touch: boolean } | null>(null);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    press.current = { x: e.clientX, y: e.clientY, moved: false, touch: e.pointerType === "touch" };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > TAP_SLOP) p.moved = true;
    if (gyroOn.current) return;
    // Mouse and pen lean on hover; a finger leans the card only while it drags across it.
    if (e.pointerType !== "touch" || p) aim(e.clientX, e.clientY);
  };
  const endTouch = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" && !gyroOn.current) rest();
  };

  const turn = (nextDir: 1 | -1) => {
    if (!flippable) return;
    dir.current = nextDir;
    const next = !isFlipped;
    if (flipped === undefined) setInner(next);
    onFlippedChange?.(next);
  };

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const p = press.current;
    press.current = null;
    if (p?.moved) return;
    const ask = gyroscope && !gyroAsked && !opts.current.reduced ? orientationPermission() : undefined;
    if (ask) {
      void ask()
        .then((r) => r === "granted" && setGyroAsked(true))
        .catch(() => {});
    }
    const r = root.current?.getBoundingClientRect();
    // detail 0 is a keyboard-made click; it turns the way Enter does.
    turn(r && e.detail > 0 && e.clientX < r.left + r.width / 2 ? -1 : 1);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!flippable || e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!e.repeat) turn(1);
    }
  };

  const vars = { "--su-holo-card-r": "22px" } as CSSProperties;
  return (
    <div
      ref={root}
      data-slot="holo-card"
      data-su-holo-card=""
      data-flipped={isFlipped}
      role={flippable ? "button" : label ? "group" : undefined}
      tabIndex={flippable ? 0 : undefined}
      aria-roledescription={flippable ? "flip card" : undefined}
      aria-pressed={flippable ? isFlipped : undefined}
      aria-label={label}
      /* A role=button hides its contents from assistive tech, so with a label the showing side is read as the description. */
      aria-describedby={flippable ? (label ? `${hintId}-${isFlipped ? "back" : "front"} ${hintId}` : hintId) : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerLeave={(e) => e.pointerType !== "touch" && !gyroOn.current && rest()}
      onPointerUp={endTouch}
      onPointerCancel={(e) => {
        press.current = null;
        endTouch(e);
      }}
      onClick={flippable ? onClick : undefined}
      onKeyDown={onKeyDown}
      className={cn(
        "relative isolate aspect-[63/88] w-full max-w-[288px] touch-pan-y rounded-[var(--su-holo-card-r)] select-none [perspective:1100px] [-webkit-tap-highlight-color:transparent]",
        flippable && "cursor-pointer",
        focusRing,
        className,
      )}
      style={{ ...vars, ...style }}
    >
      <style href="su-holo-card" precedence="default">
        {CSS}
      </style>
      <span
        ref={shadowEl}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[10%] bottom-0 -z-10 h-[16%] rounded-[50%] bg-[rgb(0_0_0/0.32)] blur-2xl will-change-transform dark:bg-[rgb(0_0_0/0.7)]"
        style={{ transform: "translate3d(0, 10px, 0)" }}
      />
      <div ref={tiltEl} className="absolute inset-0 rounded-[inherit] [transform-style:preserve-3d] will-change-transform">
        <div ref={turnEl} className="absolute inset-0 rounded-[inherit] [transform-style:preserve-3d] will-change-transform" style={{ transform: firstTurn }}>
          <Face id={`${hintId}-front`} side="front" hidden={isFlipped} reduced={reduced}>
            {front}
          </Face>
          {back != null && (
            <Face id={`${hintId}-back`} side="back" hidden={!isFlipped} reduced={reduced}>
              {back}
            </Face>
          )}
        </div>
      </div>
      {flippable && (
        <span id={hintId} className="sr-only">
          Press to turn it over.
        </span>
      )}
    </div>
  );
}

export default HoloCard;
