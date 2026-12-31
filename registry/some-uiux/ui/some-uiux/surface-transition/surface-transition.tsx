"use client";
/**
 * SurfaceTransition: a card swaps what it shows through a material. The old view burns away from the place that was
 * pressed, or an electronic-paper refresh runs over it, and the new view is already there behind the edge; or a picture tube
 * squeezes the one into a line and opens the other out of it.
 *
 * Both views are live DOM, cut along the same moving edge with clip-path; nothing is copied to a picture. The material is
 * one WebGL2 canvas over them (ShaderMount), there only while something burns or refreshes. One clock drives the cut, the
 * canvas and the box's height.
 *
 * A change in the middle does not wait or jump: going back to the view that is leaving turns the edge round, and a third
 * view starts its own edge over the one still running. Reduced motion, or no WebGL2: a short crossfade.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MOTION } from "@/lib/some-uiux/motion-utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { ShaderMount } from "../shader-canvas/shader-mount";
import { cuts, edgePoints, frontUniforms, makeFront, squeeze, type Front, type FrontEdge } from "./surface-front";
import { MATERIALS, SPARKS, type SurfaceVariant } from "./surface-shaders";

export type { SurfaceVariant } from "./surface-shaders";
export type SurfaceOrigin = "press" | "center" | FrontEdge | { x: number; y: number };

export interface SurfaceTransitionProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** The key of the view on show. A new key plays the change; the same key never plays. */
  transitionKey: string | number;
  /** The current view. */
  children: ReactNode;
  /** "dither": an electronic-paper refresh. "ember": the old view burns away. "signal": a picture tube switches over. Default "dither". */
  variant?: SurfaceVariant;
  /**
   * Where the edge starts: "press" (the last press anywhere, brought to the nearest point of the card), "center", an edge
   * of the card, or a point in the card's px. Default "top" for dither, "press" for ember. A tube always works from its middle.
   */
  origin?: SurfaceOrigin;
  /** Ms for the whole change. Default 900 for dither, 1500 for ember, 1000 for signal. */
  duration?: number;
  /** The ink, the fire or the beam: a theme token such as "primary" or any CSS colour. Default "foreground", "#ff7a1f", "#a9c8ff". */
  color?: string;
  /** The paper between two views (dither only). Default "card". */
  ground?: string;
  /** Size of a cell in px (dither only). Default 3. */
  grain?: number;
  /** Swap at once, with no transition. */
  disabled?: boolean;
  /** Said by screen readers once the new view is in place. Left out, nothing is announced. */
  announce?: string;
  /** Called with the key of the view that is now alone on show. */
  onDone?: (key: string | number) => void;
}

interface Layer {
  id: number;
  key: string | number;
  /** What it showed when it stopped being current. */
  node?: ReactNode;
  /** The edge between this layer and the one before it. */
  front: number;
}
interface Stack {
  key: string | number;
  /** Oldest first. At most three: two edges can cross at once. */
  layers: Layer[];
  current: number;
  /** The last id given out. */
  n: number;
}
interface Run {
  /** Null while it crossfades, and for a tube, which has no edge. */
  front: Front | null;
  tube: boolean;
  t: number;
}
interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
}

/** A spark `dt` seconds later: it rises faster and faster and sways. */
function drift(k: Spark, dt: number): Spark {
  const age = k.age + dt;
  const vy = k.vy - 60 * dt;
  const vx = k.vx + Math.sin(age * 7 + k.size * 40) * 70 * dt;
  return { ...k, age, vx, vy, x: k.x + vx * dt, y: k.y + vy * dt };
}

/** The stack after the key changed: a new layer on top, or the leaving one again. */
function change(s: Stack, key: string | number, shown: ReactNode, disabled: boolean): Stack {
  const n = s.n + 1;
  if (disabled) return { key, layers: [{ id: n, key, front: n }], current: n, n };
  const layers = s.layers.map((l) => (l.id === s.current ? { ...l, node: shown } : l));
  const top = layers.at(-1)!;
  const under = layers.at(-2);
  // The view under the newest edge, or over it: the same edge turns round.
  if (s.current === top.id && under?.key === key) return { ...s, key, layers, current: under.id };
  if (s.current !== top.id && top.key === key) return { ...s, key, layers, current: top.id };
  // Two edges are on their way already: the newest one brings this view instead.
  if (layers.length > 2) return { key, layers: [...layers.slice(0, -1), { id: n, key, front: top.front }], current: n, n };
  return { key, layers: [...layers, { id: n, key, front: n }], current: n, n };
}

/** The stack once an edge has crossed (or gone back): what it hid is dropped. */
function settle(s: Stack, front: number, forward: boolean): Stack {
  const at = s.layers.findIndex((l) => l.front === front);
  if (at < 1) return s;
  return { ...s, layers: forward ? s.layers.slice(at) : s.layers.slice(0, at) };
}

const MS: Record<SurfaceVariant, number> = { dither: 900, ember: 1500, signal: 1000 };
const COLOR: Record<SurfaceVariant, string> = { dither: "foreground", ember: "#ff7a1f", signal: "#a9c8ff" };
const GL_WAIT = 320;
const FADE = MOTION.base;
/** Room above the card for sparks. Only above: anything past the other sides could give the page a scrollbar. */
const RISE = 72;
/** Room under the box for the shadow of a view, while no view is taller than the box. */
const SHADOW = 64;
/** The canvas goes this long after the last change, so an idle card holds no GPU context. */
const KEEP = 5000;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const easeOut = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3;

export function SurfaceTransition({
  transitionKey,
  children,
  variant = "dither",
  origin,
  duration,
  color,
  ground = "card",
  grain = 3,
  disabled = false,
  announce,
  onDone,
  className,
  onPointerEnter,
  onFocus,
  onBlur,
  ...rest
}: SurfaceTransitionProps) {
  const [stack, setStack] = useState<Stack>({ key: transitionKey, layers: [{ id: 0, key: transitionKey, front: 0 }], current: 0, n: 0 });
  const [said, setSaid] = useState("");
  const shown = useRef<ReactNode>(children);
  if (stack.key !== transitionKey) {
    setStack((s) => (s.key === transitionKey ? s : change(s, transitionKey, shown.current, disabled)));
    // A change that is not played is over at once.
    const now = disabled ? (announce ?? "") : "";
    if (said !== now) setSaid(now);
  }
  useLayoutEffect(() => {
    shown.current = children;
  });

  const box = useRef<HTMLDivElement>(null);
  const clip = useRef<HTMLDivElement>(null);
  const glHost = useRef<HTMLDivElement>(null);
  const live = useRef(stack);
  const cfg = useRef({ variant, origin, duration, color, ground, grain, onDone, announce });
  useLayoutEffect(() => {
    cfg.current = { variant, origin, duration, color, ground, grain, onDone, announce };
  });

  // Everything a run needs between frames. Nothing here is drawn by React.
  const eng = useRef({
    raf: 0,
    last: 0,
    waited: 0,
    clock: 0,
    fade: false,
    runs: new Map<number, Run>(),
    sparks: [] as Spark[],
    owed: 0,
    mount: null as ShaderMount | null,
    variant: null as SurfaceVariant | null,
    /** The material of the change under way: another variant counts from the next change. */
    look: "dither" as SurfaceVariant,
    timer: 0,
    /** The box's height before the change, and the ease from there to the new view's. */
    height: 0,
    grow: null as { from: number; to: number; t: number; wait: number } | null,
    /** The tallest view of the change. */
    tall: 0,
    inView: true,
    press: null as { x: number; y: number; at: number } | null,
    focusInside: false,
    /** What had focus in a view when it left, for when it comes back. */
    focus: new Map<number, HTMLElement>(),
    radius: 0,
  });

  /** Cuts every layer along the edges. */
  const cut = useCallback(() => {
    const e = eng.current;
    const s = live.current;
    const host = clip.current;
    if (!host) return;
    // A view taller than the box is cut at the box's edge; a shadow that fits is left whole, and comes and goes with that.
    const over = Math.max(0, e.tall - host.offsetHeight);
    host.style.clipPath = s.layers.length > 1 || e.grow ? `inset(-400px -400px ${(-SHADOW * Math.max(0, 1 - over / 24)).toFixed(1)}px)` : "";
    s.layers.forEach((l, i) => {
      const outer = host.querySelector<HTMLElement>(`:scope > [data-su-layer="${l.id}"]`);
      const inner = outer?.firstElementChild as HTMLElement | null;
      if (!outer || !inner) return;
      let a = "";
      let b = "";
      let opacity = "";
      let tall = 1;
      const own = i > 0 ? e.runs.get(l.front) : undefined;
      const next = s.layers.slice(i + 1).map((x) => e.runs.get(x.front));
      if (e.fade) {
        const top = e.runs.get(s.layers.at(-1)!.front);
        const k = s.layers.length < 2 || !top ? 1 : i === s.layers.length - 1 ? top.t : i === s.layers.length - 2 ? 1 - top.t : 0;
        opacity = k < 1 ? k.toFixed(3) : "";
      } else {
        // A layer shows behind its own edge and ahead of every later one.
        const parts = [own?.front && cuts(own.front, own.t).behind, ...next.map((r) => r?.front && cuts(r.front, r.t).ahead)].filter(Boolean) as string[];
        a = parts[0] ?? "";
        b = parts[1] ?? "";
        if (own?.tube) tall *= squeeze(own.t).behind;
        for (const r of next) if (r?.tube) tall *= squeeze(r.t).ahead;
      }
      outer.style.clipPath = a;
      inner.style.clipPath = b;
      outer.style.opacity = opacity;
      outer.style.transform = tall === 1 ? "" : `scaleY(${tall.toFixed(4)})`;
      outer.style.transformOrigin = tall === 1 ? "" : `50% ${host.offsetHeight / 2}px`;
    });
  }, []);

  const release = useCallback(() => {
    const e = eng.current;
    window.clearTimeout(e.timer);
    e.mount?.dispose();
    e.mount = null;
    e.variant = null;
  }, []);
  /** Lets the canvas go unless a change comes before long. */
  const letGo = useCallback(() => {
    const e = eng.current;
    window.clearTimeout(e.timer);
    e.timer = window.setTimeout(release, KEEP);
  }, [release]);

  /** The canvas for the current variant, made on the first change (or a little before, on hover or focus). */
  const ready = useCallback(() => {
    const e = eng.current;
    const host = glHost.current;
    const c = cfg.current;
    if (!host) return null;
    const look = e.runs.size ? e.look : c.variant;
    window.clearTimeout(e.timer);
    if (e.mount && e.variant === look && e.mount.status !== "lost") return e.mount;
    e.mount?.dispose();
    e.variant = look;
    e.mount = new ShaderMount(host, {
      fragment: MATERIALS[look],
      speed: 0,
      // Cells are whole device pixels, so dither is drawn at the screen's own ratio; fire is soft and can be drawn lighter.
      maxDpr: look === "dither" ? 3 : 1.5,
      maxPixelCount: look === "dither" ? 4_000_000 : 1_400_000,
      uniforms: { u_color: c.color ?? COLOR[look], u_ground: c.ground },
    });
    return e.mount;
  }, []);

  /** One frame of the material. */
  const draw = useCallback((drawing: boolean) => {
    const e = eng.current;
    const host = glHost.current;
    const m = e.mount;
    if (!host) return;
    host.style.visibility = drawing ? "visible" : "hidden";
    if (!m || !drawing) return;
    const c = cfg.current;
    const pr = m.canvas.width / Math.max(1, host.clientWidth);
    const fronts = live.current.layers.slice(1).map((l) => e.runs.get(l.front));
    const u = [0, 1].map((i) => frontUniforms(fronts[i]?.front ?? null, fronts[i]?.t ?? 0));
    const w = host.clientWidth;
    const h = clip.current?.offsetHeight ?? 0;
    const small = Math.min(w, h);
    // A tube tells the shader how tall the picture stands instead of how far an edge has come.
    u.forEach((x, i) => {
      const r = fronts[i];
      if (!r?.tube) return;
      const k = squeeze(r.t);
      x.front = [r.t, 0, (Math.max(k.ahead, k.behind) * h) / 2, 1];
      x.kind = [5, (live.current.layers[i + 1]?.front ?? 0) % 97];
    });
    const rise = e.look === "ember" ? RISE : 0;
    m.setUniforms({
      u_box: [0, rise, w, h],
      u_radius: Math.min(e.radius, small / 2),
      u_clock: e.clock,
      u_front: u.map((x) => x.front),
      u_kind: u.map((x) => x.kind),
      u_jagA: u[0]!.jag,
      u_jagB: u[1]!.jag,
      u_color: c.color ?? COLOR[e.look],
      ...(e.look === "signal"
        ? {}
        : e.look === "dither"
        ? { u_ground: c.ground, u_cell: Math.max(1, Math.round(clamp(c.grain, 1, 12) * pr)), u_band: bandOf(w, h) }
        : {
            u_size: sizeOf(w, h),
            u_spark: Array.from({ length: SPARKS }, (_, i) => {
              const k = e.sparks[i];
              return k ? [k.x, k.y + rise, k.size, Math.max(0, 1 - k.age / k.life)] : [0, 0, 1, 0];
            }),
          }),
    });
  }, []);

  /** Moves the sparks and lets the fire throw new ones. */
  const fly = useCallback((dt: number) => {
    const e = eng.current;
    e.sparks = e.sparks.map((k) => drift(k, dt)).filter((k) => k.age < k.life);
    const h = clip.current?.offsetHeight ?? 0;
    for (const r of e.runs.values()) {
      if (!r.front || r.t <= 0.08 || r.t >= 0.96) continue;
      const pts = edgePoints(r.front, r.t).filter(([x, y]) => x > 4 && y > 4 && x < r.front!.w - 4 && y < h);
      if (!pts.length) continue;
      e.owed += dt * 34;
      while (e.owed >= 1) {
        e.owed -= 1;
        if (e.sparks.length >= SPARKS) break;
        const [x, y] = pts[Math.floor(Math.random() * pts.length)]!;
        e.sparks.push({ x, y, vx: (Math.random() - 0.5) * 60, vy: -20 - Math.random() * 70, age: 0, life: 0.45 + Math.random() * 0.75, size: 0.9 + Math.random() * 1.3 });
      }
    }
  }, []);

  const loop = useCallback(() => {
    const e = eng.current;
    if (e.raf) return;
    e.last = 0;
    const frame = (now: number) => {
      e.raf = 0;
      const dt = Math.min(48, e.last ? now - e.last : 0);
      e.last = now;
      const c = cfg.current;
      let s = live.current;
      const m = e.mount;
      if (!e.fade && e.inView && s.layers.length > 1) {
        // The first frame of the shader can take a moment to compile; the old view simply stays till then.
        if (m?.status === "unsupported" || m?.status === "error" || m?.status === "lost" || (m?.status !== "ready" && (e.waited += dt) > GL_WAIT)) {
          e.fade = true;
          for (const r of e.runs.values()) r.t = 0;
          if (e.grow) e.grow.wait = 0;
        } else if (m?.status !== "ready") {
          m?.render();
          e.raf = requestAnimationFrame(frame);
          return;
        }
      }
      const ms = e.fade ? FADE : Math.max(120, c.duration ?? MS[e.look]);
      e.clock += dt / 1000;

      const topId = s.layers.at(-1)!.id;
      const done: [number, boolean][] = [];
      s.layers.forEach((l, i) => {
        const r = i > 0 ? e.runs.get(l.front) : undefined;
        if (!r) return;
        // The newest edge goes back when its view is the one that is no longer wanted, a little quicker than it came.
        const back = l.id === topId && s.current !== topId;
        r.t = clamp(r.t + ((back ? -1.5 : 1) * dt) / ms, 0, 1);
        if (!e.inView) r.t = back ? 0 : 1;
        if (back ? r.t <= 0 : r.t >= 1) done.push([l.front, !back]);
      });

      const host = box.current;
      if (e.grow && host) {
        const g = e.grow;
        if ((g.wait -= dt) <= 0) g.t = Math.min(1, g.t + dt / MOTION.travel);
        if (g.t >= 1 || !e.inView) {
          e.grow = null;
          host.style.height = "";
        } else host.style.height = `${(g.from + (g.to - g.from) * easeOut(g.t)).toFixed(1)}px`;
      }

      if (done.length) {
        for (const [f, forward] of done) s = settle(s, f, forward);
        live.current = s;
        const kept = new Set(s.layers.slice(1).map((l) => l.front));
        for (const f of [...e.runs.keys()]) if (!kept.has(f)) e.runs.delete(f);
        for (const id of [...e.focus.keys()]) if (!s.layers.some((l) => l.id === id)) e.focus.delete(id);
        const next = s;
        setStack((prev) => done.reduce((q, [f, forward]) => settle(q, f, forward), prev));
        if (next.layers.length === 1) {
          if (c.announce) setSaid(c.announce);
          c.onDone?.(next.key);
        }
      }
      const burning = s.layers.length > 1;
      const fire = e.look === "ember" && !e.fade;
      if (fire && e.inView) fly(dt / 1000);
      else e.sparks = [];
      cut();
      const drawing = !e.fade && (burning || e.sparks.length > 0);
      draw(drawing);
      if (burning || drawing || e.grow) e.raf = requestAnimationFrame(frame);
      else {
        e.fade = false;
        e.waited = 0;
        letGo();
      }
    };
    e.raf = requestAnimationFrame(frame);
  }, [cut, draw, fly, letGo]);

  // A change: give the new edge its shape, move focus, and start (or keep) the loop.
  useLayoutEffect(() => {
    const e = eng.current;
    const host = box.current;
    const inner = clip.current;
    const before = live.current;
    live.current = stack;
    if (!host || !inner || before === stack) return;
    const now = stack.layers.find((l) => l.id === stack.current)!;
    const swapped = before.current !== stack.current;
    const view = inner.querySelector<HTMLElement>(`:scope > [data-su-layer="${now.id}"] > [data-su-view]`);

    if (swapped) {
      // Focus that was in the leaving view goes to the new one: back to where it was there, else to what asks for it, else
      // to the view itself.
      const active = document.activeElement as HTMLElement | null;
      const old = active?.closest<HTMLElement>("[data-su-layer]");
      const leaving = old && inner.contains(old) && old.dataset.suLayer !== String(now.id);
      if (view && (leaving || (e.focusInside && !view.contains(active)))) {
        if (leaving && active) e.focus.set(before.current, active);
        const back = e.focus.get(now.id);
        const to = back?.isConnected && view.contains(back) ? back : (view.querySelector<HTMLElement>("[data-autofocus], [autofocus]") ?? view);
        to.focus({ preventScroll: true });
      }
    }

    if (stack.layers.length === 1) {
      // Disabled, or the last edge has crossed. The loop still has sparks and the height to finish.
      e.runs.clear();
      if (before.layers.at(-1)!.front !== now.front && swapped) {
        e.grow = null;
        host.style.height = "";
        if (e.raf) cancelAnimationFrame(e.raf);
        e.raf = 0;
        e.sparks = [];
        draw(false);
        cut();
        cfg.current.onDone?.(stack.key);
        return;
      }
      cut();
      return;
    }
    if (!swapped) return cut();

    const c = cfg.current;
    const look = (e.look = c.variant);
    const from = host.style.height ? host.offsetHeight : e.height || host.offsetHeight;
    host.style.height = "";
    const to = host.offsetHeight;
    const w = inner.clientWidth;
    const heights = [...inner.children].map((el) => (el as HTMLElement).offsetHeight);
    const h = Math.max(...heights, from, to, 1);
    e.tall = Math.max(...heights);
    const ms = c.duration ?? MS[look];
    e.grow = null;
    if (from > 0 && Math.abs(from - to) > 1 && !prefersReducedMotion()) {
      // Room for a taller view at once; a shorter one lets the box close as the edge gets there.
      e.grow = { from, to, t: 0, wait: to < from ? ms * 0.45 : 0 };
      host.style.height = `${from}px`;
    }

    const css = getComputedStyle(host);
    e.radius = Math.max(0, parseFloat(css.borderTopLeftRadius) - parseFloat(css.borderTopWidth) || 0);
    if (!e.radius && view?.firstElementChild) e.radius = parseFloat(getComputedStyle(view.firstElementChild).borderTopLeftRadius) || 0;

    const alone = !e.runs.size;
    if (alone) {
      const r = host.getBoundingClientRect();
      e.fade = prefersReducedMotion();
      e.waited = 0;
      e.inView = r.bottom > 0 && r.top < window.innerHeight && document.visibilityState !== "hidden";
    }
    const mount = e.fade ? null : ready();
    const rise = look === "ember" ? RISE : 0;
    if (glHost.current) Object.assign(glHost.current.style, { top: `${-rise}px`, height: `${h + rise}px` });

    for (const l of stack.layers.slice(1)) {
      if (e.runs.has(l.front)) continue;
      e.runs.set(l.front, { front: e.fade || look === "signal" ? null : shape(host, w, h, look, c.origin, e.press, l.front), tube: look === "signal", t: 0 });
    }
    mount?.render();
    cut();
    loop();
  }, [stack, cut, draw, loop, ready]);

  useEffect(() => {
    const e = eng.current;
    const host = box.current;
    if (!host) return;
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => (e.height = host.offsetHeight));
    ro?.observe(host);
    const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver((list) => (e.inView = list.at(-1)!.isIntersecting));
    io?.observe(host);
    // The change is often started from outside the card, so the press is watched on the page.
    const down = (ev: PointerEvent) => (e.press = { x: ev.clientX, y: ev.clientY, at: performance.now() });
    const key = (ev: KeyboardEvent) => {
      if (ev.key !== "Enter" && ev.key !== " ") return;
      const r = (ev.target as Element | null)?.getBoundingClientRect?.();
      if (r) e.press = { x: r.left + r.width / 2, y: r.top + r.height / 2, at: performance.now() };
    };
    document.addEventListener("pointerdown", down, { capture: true, passive: true });
    document.addEventListener("keydown", key, true);
    // A router can hide the page in the middle of a change and show it again later: by then the change is over.
    if (live.current.layers.length > 1 && !e.raf) {
      e.inView = false;
      loop();
    }
    return () => {
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("keydown", key, true);
      cancelAnimationFrame(e.raf);
      e.raf = 0;
      release();
    };
  }, [loop, release]);

  // A pointer or focus on the card: have the shader compiled before the press.
  const warm = () => {
    if (disabled || prefersReducedMotion()) return;
    ready()?.render();
    if (!eng.current.raf) letGo();
  };

  const busy = stack.layers.length > 1;
  return (
    <div
      ref={box}
      data-su-surface={variant}
      data-state={busy ? "changing" : "still"}
      className={cn("relative isolate", className)}
      onPointerEnter={(ev) => {
        warm();
        onPointerEnter?.(ev);
      }}
      onFocus={(ev) => {
        eng.current.focusInside = true;
        warm();
        onFocus?.(ev);
      }}
      onBlur={(ev) => {
        if (!ev.currentTarget.contains(ev.relatedTarget as Node | null)) eng.current.focusInside = false;
        onBlur?.(ev);
      }}
      {...rest}
    >
      <div ref={clip} className="relative h-full rounded-[inherit]">
        {stack.layers.map((l) => {
          const on = l.id === stack.current;
          return (
            <div key={l.id} data-su-layer={l.id} inert={!on} aria-hidden={on ? undefined : true} className={cn("rounded-[inherit]", on ? "relative h-full" : "pointer-events-none absolute inset-x-0 top-0")}>
              <div data-su-view="" tabIndex={-1} className="h-full rounded-[inherit] outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
                {on ? children : l.node}
              </div>
            </div>
          );
        })}
      </div>
      <div ref={glHost} aria-hidden="true" className="pointer-events-none invisible absolute inset-x-0 z-20" />
      {announce !== undefined && (
        <p role="status" className="sr-only">
          {said}
        </p>
      )}
    </div>
  );
}

/** Half the width of the refresh band, in px. */
const bandOf = (w: number, h: number) => clamp(Math.min(w, h) * 0.42, 64, 150);
/** How big the grain of the fire is next to a card 340 px across. */
const sizeOf = (w: number, h: number) => clamp(Math.min(w, h) / 340, 0.6, 1.35);

/** The shape of a new edge, from the place it should start at. */
function shape(host: HTMLElement, w: number, h: number, variant: SurfaceVariant, origin: SurfaceOrigin | undefined, press: { x: number; y: number; at: number } | null, seed: number): Front {
  let from = origin ?? (variant === "dither" ? "top" : "press");
  if (from === "press") {
    if (press && performance.now() - press.at < 1500) {
      const r = host.getBoundingClientRect();
      const zoom = r.width > 0 ? host.offsetWidth / r.width : 1;
      from = { x: clamp((press.x - r.left) * zoom, 0, w), y: clamp((press.y - r.top) * zoom, 0, h) };
    } else from = variant === "dither" ? "top" : "bottom";
  }
  if (from === "center") from = { x: w / 2, y: h / 2 };
  const band = bandOf(w, h);
  const size = sizeOf(w, h);
  return makeFront(from, w, h, variant === "dither" ? { lead: band, tail: band * 1.75, ragged: 0, seed } : { lead: 26 * size, tail: 60 * size, ragged: 22 * size, seed });
}

export default SurfaceTransition;
