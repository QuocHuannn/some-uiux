"use client";
/** @registry name="icon-cloud" type="ui" title="Icon Cloud" description="Icons on a sphere that turns in 3D: it drifts towards the pointer, drags with inertia, and eases the icon you click or focus to the front. Every icon is a real button in a toolbar (one tab stop, arrow keys), so the cloud is also the list. Pauses offscreen and in hidden tabs; still with reduced motion." */

// Adapted from magicuidesign/magicui (MIT, © Magic UI) apps/www/registry/magicui/icon-cloud.tsx @56da040.

/**
 * IconCloud places its items on a Fibonacci sphere and turns the sphere with a requestAnimationFrame loop. Unlike
 * upstream (a canvas with icons rasterised through react-dom/server), every icon here is a DOM button, so it is
 * focusable, named and clickable without hit-testing, and any React node works as an icon. Each frame writes only
 * transform, opacity and z-index on the buttons; positions are in container units (cqw), so the first server render
 * is already the sphere and nothing jumps on hydration. The loop runs only while something moves and the cloud is
 * on screen in a visible tab.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface IconCloudItem {
  id: string;
  /** The button's accessible name, e.g. "Calendar". */
  label: string;
  /** An icon (an svg, an img with alt=""); it is hidden from screen readers. */
  icon: ReactNode;
}

export interface IconCloudProps {
  items: IconCloudItem[];
  /** The pressed item (controlled). */
  selected?: string | null;
  defaultSelected?: string | null;
  /** Called when an icon is clicked or pressed with Enter or Space (it is also brought to the front). */
  onSelect?: (id: string) => void;
  /** Drift in degrees per second while nothing else moves it. Default 12; 0 for none. */
  speed?: number;
  /** Accessible name of the toolbar. Default "Icons". */
  label?: string;
  /** Stop drifting (dragging, clicking and keys still turn it). */
  paused?: boolean;
  className?: string;
}

const DEG = Math.PI / 180;
/** Inertia half-life after a drag, in ms. */
const GLIDE_MS = 320;

export interface SpherePoint {
  x: number;
  y: number;
  z: number;
}

/** `n` evenly spread points on the unit sphere (golden-angle spiral). */
export function fibonacciSphere(n: number): SpherePoint[] {
  const out: SpherePoint[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = n === 1 ? 0 : 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    out.push({ x: Math.cos(i * golden) * r, y, z: Math.sin(i * golden) * r });
  }
  return out;
}

/** A point turned by yaw `ry` then pitch `rx`; z is towards the viewer. */
export function turn(p: SpherePoint, rx: number, ry: number): SpherePoint {
  const x1 = p.x * Math.cos(ry) - p.z * Math.sin(ry);
  const z1 = p.x * Math.sin(ry) + p.z * Math.cos(ry);
  return { x: x1, y: p.y * Math.cos(rx) - z1 * Math.sin(rx), z: p.y * Math.sin(rx) + z1 * Math.cos(rx) };
}

/** The yaw and pitch that bring `p` to the front (the centre, facing the viewer). */
export function frontOf(p: SpherePoint): { rx: number; ry: number } {
  const ry = Math.atan2(p.x, p.z);
  return { ry, rx: Math.atan2(p.y, Math.hypot(p.x, p.z)) };
}

/** The inline transform, opacity and stacking of one icon: radius in container units, so the server can render it. */
function place(p: SpherePoint): { transform: string; opacity: string; zIndex: string } {
  const depth = (p.z + 1) / 2;
  return {
    transform: `translate3d(calc(${p.x.toFixed(4)} * var(--su-ic-r)), calc(${p.y.toFixed(4)} * var(--su-ic-r)), 0) scale(${(0.6 + 0.4 * depth).toFixed(3)})`,
    opacity: (0.32 + 0.68 * depth).toFixed(3),
    zIndex: String(Math.round(depth * 100)),
  };
}

const START = { rx: -0.35, ry: 0.4 };
const nearAngle = (from: number, to: number) => from + (((to - from + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;

interface Ease {
  rx0: number;
  ry0: number;
  rx: number;
  ry: number;
  start: number;
  ms: number;
}

/** The turn that starts now and brings `p` to the front the short way round; farther takes longer. */
function turnToFront(p: SpherePoint, rx0: number, ry0: number): Ease {
  const f = frontOf(p);
  const rx = nearAngle(rx0, f.rx);
  const ry = nearAngle(ry0, f.ry);
  return { rx0, ry0, rx, ry, start: performance.now(), ms: Math.min(1100, Math.max(420, Math.hypot(rx - rx0, ry - ry0) * 520)) };
}

/**
 * A sphere of icons for an integrations or "works with" section. It fills its width (a square) up to its max width;
 * set that with the className (default 360px).
 */
export function IconCloud({ items, selected, defaultSelected = null, onSelect, speed = 12, label = "Icons", paused, className }: IconCloudProps) {
  const root = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const { live, reduced } = useLive(root, paused);
  const [own, setOwn] = useState<string | null>(defaultSelected);
  const current = selected === undefined ? own : selected;
  const [active, setActive] = useState(0);
  const points = useMemo(() => fibonacciSphere(items.length), [items.length]);

  const state = useRef({
    rx: START.rx,
    ry: START.ry,
    vx: 0,
    vy: 0,
    ease: null as null | Ease,
    pointer: null as null | { x: number; y: number },
    drag: null as null | { id: number; x: number; y: number; t: number; moved: boolean },
    focused: false,
  });
  const opts = useRef({ speed, live, reduced, points });
  const kick = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    opts.current = { speed, live, reduced, points };
    kick.current();
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      raf = 0;
      const s = state.current;
      const o = opts.current;
      const dt = last ? Math.min(now - last, 50) : 16;
      last = now;
      const animate = o.live && !o.reduced;
      if (s.ease) {
        const t = o.reduced ? 1 : Math.min(1, (now - s.ease.start) / s.ease.ms);
        const k = 1 - (1 - t) ** 3;
        s.rx = s.ease.rx0 + (s.ease.rx - s.ease.rx0) * k;
        s.ry = s.ease.ry0 + (s.ease.ry - s.ease.ry0) * k;
        if (t >= 1) s.ease = null;
      } else if (!s.drag?.moved && animate) {
        if (s.vx || s.vy) {
          s.rx += s.vx * dt;
          s.ry += s.vy * dt;
          const decay = Math.pow(0.5, dt / GLIDE_MS);
          s.vx *= decay;
          s.vy *= decay;
          if (Math.abs(s.vx) + Math.abs(s.vy) < 2e-6) s.vx = s.vy = 0;
        }
        if (o.speed && !s.focused) {
          // Drift towards the pointer while it is over the cloud: farther from the centre is faster.
          const base = o.speed * DEG * (dt / 1000);
          s.ry += s.pointer ? base * 2.4 * s.pointer.x : base;
          s.rx -= s.pointer ? base * 2.4 * s.pointer.y : 0;
        }
      }
      const pts = o.points;
      for (let i = 0; i < pts.length; i++) {
        const b = buttons.current[i];
        if (!b) continue;
        const at = place(turn(pts[i], s.rx, s.ry));
        b.style.transform = at.transform;
        b.style.opacity = at.opacity;
        b.style.zIndex = at.zIndex;
      }
      // A press that has not moved yet needs no frames; a real drag holds pointer capture, so it always ends.
      const moving = !!s.ease || (o.live && !!s.drag?.moved) || (animate && (!!s.vx || !!s.vy || (!!o.speed && !s.focused)));
      if (moving) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    kick.current = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    kick.current();
    return () => {
      cancelAnimationFrame(raf);
      kick.current = () => {};
    };
  }, []);

  const bringToFront = (i: number) => {
    const p = points[i];
    if (!p) return;
    const s = state.current;
    s.vx = s.vy = 0;
    s.ease = turnToFront(p, s.rx, s.ry);
    kick.current();
  };

  const choose = (i: number) => {
    const item = items[i];
    if (!item) return;
    setActive(i);
    bringToFront(i);
    if (selected === undefined) setOwn(item.id);
    onSelect?.(item.id);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = items.length;
    if (!n) return;
    const next = { ArrowRight: active + 1, ArrowDown: active + 1, ArrowLeft: active - 1, ArrowUp: active - 1, Home: 0, End: n - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const i = (next + n) % n;
    setActive(i);
    buttons.current[i]?.focus();
  };

  // Drag anywhere on the cloud to turn it; a press that does not move is a click on the icon under it.
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    state.current.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, moved: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = state.current;
    const box = e.currentTarget.getBoundingClientRect();
    if (e.pointerType === "mouse") s.pointer = { x: (e.clientX - box.left) / box.width - 0.5, y: (e.clientY - box.top) / box.height - 0.5 };
    const d = s.drag;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 5) return;
    if (!d.moved) {
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      s.ease = null;
    }
    // A drag across the cloud turns it about half a turn; dragging up tilts the top away.
    const k = Math.PI / Math.max(160, box.width);
    const dt = Math.max(1, e.timeStamp - d.t);
    s.ry += dx * k;
    s.rx -= dy * k;
    s.vy = s.vy * 0.6 + ((dx * k) / dt) * 0.4;
    s.vx = s.vx * 0.6 + ((-dy * k) / dt) * 0.4;
    s.drag = { ...d, x: e.clientX, y: e.clientY, t: e.timeStamp };
    kick.current();
  };
  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const s = state.current;
    const d = s.drag;
    if (!d || d.id !== e.pointerId) return;
    s.drag = null;
    if (!d.moved) return;
    // Swallow the click that ends a drag, so letting go over an icon does not select it.
    const swallow = (c: MouseEvent) => c.stopPropagation();
    window.addEventListener("click", swallow, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", swallow, true), 0);
    if (reduced || e.timeStamp - d.t > 80) s.vx = s.vy = 0;
    kick.current();
  };

  const first = useMemo(() => points.map((p) => place(turn(p, START.rx, START.ry))), [points]);

  return (
    <div
      ref={root}
      className={cn("relative mx-auto aspect-square w-full max-w-[360px] touch-pan-y select-none [container-type:inline-size]", className)}
      style={{ ["--su-ic-r" as string]: "calc(50cqw - 26px)" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onPointerLeave={(e) => {
        const s = state.current;
        if (e.pointerType === "mouse") s.pointer = null;
        // A press that leaves before it moved is not a drag (its pointerup may land outside, unseen).
        if (s.drag && !s.drag.moved && s.drag.id === e.pointerId) s.drag = null;
      }}
    >
      <div
        role="toolbar"
        aria-label={label}
        className="absolute inset-0"
        onKeyDown={onKeyDown}
        onFocus={(e) => {
          // Keyboard focus holds the cloud still so the focused icon stays in front; a mouse press does not.
          state.current.focused = e.target.matches(":focus-visible");
        }}
        onBlur={(e) => {
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
          state.current.focused = false;
          kick.current();
        }}
      >
        {items.map((item, i) => (
          <button
            key={item.id}
            ref={(node) => {
              buttons.current[i] = node;
            }}
            type="button"
            tabIndex={i === active ? 0 : -1}
            aria-label={item.label}
            aria-pressed={current === item.id}
            title={item.label}
            onFocus={(e) => {
              setActive(i);
              if (e.currentTarget.matches(":focus-visible")) bringToFront(i);
            }}
            onClick={() => choose(i)}
            className={cn(
              "absolute top-1/2 left-1/2 -mt-5 -ml-5 grid size-10 cursor-pointer place-items-center rounded-xl border border-border bg-card text-foreground shadow-sm will-change-transform dark:bg-secondary [&_img]:size-5 [&_svg]:size-5",
              "aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground",
              focusRing,
            )}
            style={first[i]}
          >
            <span aria-hidden="true" className="contents">
              {item.icon}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default IconCloud;
