"use client";
/** @registry name="hero-globe" type="ui" title="Hero Globe" description="A WebGL2 dotted globe for a marketing hero: thousands of land dots on a lit sphere with a rim glow, markers that pulse, labels that follow them, drag (with inertia) or arrow keys to spin, and colours from the theme. Pauses offscreen and in hidden tabs, rests at a set longitude with reduced motion, and falls back to a CSS sphere without WebGL2." */

// Adapted from shuding/cobe (MIT, © 2021 Shu Ding) src/index.js @6ae5cfb; the flat style (shading, dotFade) from @53b0ba6.

/**
 * HeroGlobe mounts the ported cobe renderer (hero-globe-gl.ts) and drives it: a requestAnimationFrame loop spins the
 * globe at `speed` degrees per second, eases keyboard turns, carries a drag's speed on release and decays it, and
 * pulses the marker rings. The loop only runs while something moves and the globe is on screen in a visible tab; any
 * other change (a prop, the theme, a resize) draws one frame. Labels are DOM chips placed with the same projection as
 * the marker discs, written straight to their style each frame, and hidden on the far side. Colours are CSS colours
 * (tokens by default) resolved to sRGB and re-read when the theme changes. The canvas is decorative; the accessible
 * part is a round slider over the sphere: arrows turn and tilt, Home goes back, and its description lists the markers.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing, onPaper } from "@/lib/some-uiux/utils";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { fitCanvas, resolveRgba, watchTheme } from "@/components/ui/some-uiux/blocks/backgrounds/bg-canvas";
import { createGlobeRenderer, longitudeForPhi, phiForLongitude, projectLocation, wrapAngle, type GlobeRenderer, type Rgba } from "./hero-globe-gl";
import { GLOBE_LAND_MAP } from "./hero-globe-texture";

export interface HeroGlobeMarker {
  id: string;
  /** [latitude, longitude] in degrees (north and east positive). */
  location: [number, number];
  /** Shown in a chip next to the marker (with `labels`) and listed for screen readers. */
  label?: string;
  /** Disc diameter in sphere radii. Default 0.06. */
  size?: number;
}

export interface HeroGlobeProps {
  markers?: HeroGlobeMarker[];
  /** Longitude (degrees) facing the viewer at first and after Home. Default 10. */
  longitude?: number;
  /** Tilt in degrees; positive shows more of the north. Default 18. */
  tilt?: number;
  /** Auto-spin in degrees per second; 0 for none. Default 8. Reduced motion never spins. */
  speed?: number;
  /** Lattice dots on the whole sphere (land shows about a third). Default 14000. */
  dots?: number;
  /** Marker labels as chips that follow the globe. Default true. */
  labels?: boolean;
  /** A ring that pulses out of each marker. Default true; off with reduced motion. */
  pulse?: boolean;
  /** Size of the sphere in its square: 1 fills 80% of the height. Default 1. */
  scale?: number;
  /** Land dot colour (any CSS colour). Default the foreground token at 78%. */
  dotColor?: string;
  /** Sphere body colour; transparent shows only dots. Default a 5% wash of the foreground. */
  surfaceColor?: string;
  /** Rim and halo colour. Default the accent (--su-accent, else --primary) at 35%. */
  glowColor?: string;
  /** Marker colour. Default the accent (--su-accent, else --primary). */
  markerColor?: string;
  /** Accessible name of the globe control. Default "Globe". */
  label?: string;
  /** Stop spinning and pulsing (drag and keys still turn it). */
  paused?: boolean;
  /** 1 (default) lights the sphere; 0 draws it flat: one body colour, even dots, no rim glow or halo. In between mixes the two. */
  shading?: number;
  /** Thins the land dots towards the rim over this share of the radius (0..1). Default 0; pairs well with a flat globe. */
  dotFade?: number;
  className?: string;
}

const DEG = Math.PI / 180;
const TILT_LIMIT = 50 * DEG;
const PULSE_MS = 2400;
/** Inertia half-life after a drag, in ms. */
const GLIDE_MS = 380;

interface Ease {
  fromPhi: number;
  toPhi: number;
  fromTheta: number;
  toTheta: number;
  start: number;
  ms: number;
}

/** "Facing 31° E, tilted 18° north", for the slider's value text. */
export function facingText(phi: number, theta: number): string {
  const lon = Math.round(longitudeForPhi(phi));
  const t = Math.round(theta / DEG);
  const ew = lon === 0 || Math.abs(lon) === 180 ? "" : lon > 0 ? " E" : " W";
  const tilt = t === 0 ? "level" : `tilted ${Math.abs(t)}° ${t > 0 ? "north" : "south"}`;
  return `Facing ${Math.abs(lon)}°${ew}, ${tilt}`;
}

const clampTilt = (t: number) => Math.max(-TILT_LIMIT, Math.min(TILT_LIMIT, t));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const toUnit = (c: [number, number, number, number]): Rgba => [c[0] / 255, c[1] / 255, c[2] / 255, c[3] / 255];

/**
 * A dotted globe for a hero or a "where we run" section. Size it with the className (it is a square that fills its
 * width up to 560px). Markers sit on the land map; labels follow them and hide on the far side.
 */
export function HeroGlobe({
  markers = [],
  longitude = 10,
  tilt = 18,
  speed = 8,
  dots = 14000,
  labels = true,
  pulse = true,
  scale = 1,
  dotColor = "color-mix(in oklab, var(--foreground) 78%, transparent)",
  surfaceColor = "color-mix(in oklab, var(--foreground) 5%, transparent)",
  glowColor = "color-mix(in oklab, var(--su-accent, var(--primary)) 35%, transparent)",
  markerColor = "var(--su-accent, var(--primary))",
  label = "Globe",
  paused,
  shading = 1,
  dotFade = 0,
  className,
}: HeroGlobeProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const chips = useRef(new Map<string, HTMLSpanElement>());
  const descId = useId();
  const { live, reduced } = useLive(root, paused);
  const [fallback, setFallback] = useState(false);
  // The slider's value, updated when a key or a drag settles (never per frame, so nothing chatters).
  const [valueText, setValueText] = useState(() => facingText(phiForLongitude(longitude), tilt * DEG));
  const [valueNow, setValueNow] = useState(() => Math.round(longitudeForPhi(phiForLongitude(longitude))));

  // Everything the frame loop reads, kept current without restarting it.
  const look = { shading: Math.min(1, Math.max(0, shading)), dotFade: Math.min(1, Math.max(0, dotFade)) };
  const props = useRef({ markers, speed, dots, labels, pulse, scale, live, reduced, ...look });
  const view = useRef({ phi: phiForLongitude(longitude), theta: tilt * DEG, vel: 0, ease: null as Ease | null, dragging: false, focused: false });
  const colors = useRef<{ surface: Rgba; dot: Rgba; glow: Rgba; marker: Rgba } | null>(null);
  const kick = useRef<() => void>(() => {});
  const recolor = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    props.current = { markers, speed, dots, labels, pulse, scale, live, reduced, ...look };
    kick.current();
  });

  // Renderer, sizing, theme and the frame loop. Mounted once; reads everything else through refs.
  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    let renderer: GlobeRenderer | null = null;
    let raf = 0;
    let last = 0;
    let markerKey = "";

    // Colour props live on data attributes, so a theme change re-resolves the current ones.
    recolor.current = () => {
      colors.current = {
        surface: toUnit(resolveRgba(el, el.dataset.surface ?? "")),
        dot: toUnit(resolveRgba(el, el.dataset.dot ?? "")),
        glow: toUnit(resolveRgba(el, el.dataset.glow ?? "")),
        marker: toUnit(resolveRgba(el, el.dataset.marker ?? "")),
      };
    };

    const placeChips = (phi: number, theta: number, w: number, h: number) => {
      const p = props.current;
      for (const m of p.markers) {
        const chip = chips.current.get(m.id);
        if (!chip) continue;
        const at = projectLocation(m.location, phi, theta, w / h, p.scale);
        const shown = p.labels && at.facing > 0.22;
        chip.style.transform = `translate3d(${(at.x * w).toFixed(1)}px, ${(at.y * h).toFixed(1)}px, 0) translate(-50%, calc(-100% - 10px))`;
        if (chip.dataset.shown !== String(shown)) chip.dataset.shown = String(shown);
      }
    };

    const frame = (now: number) => {
      raf = 0;
      const v = view.current;
      const p = props.current;
      const dt = last ? Math.min(now - last, 50) : 16;
      last = now;
      const animate = p.live && !p.reduced;
      if (v.ease) {
        const t = p.reduced ? 1 : Math.min(1, (now - v.ease.start) / v.ease.ms);
        const k = easeOut(t);
        v.phi = v.ease.fromPhi + (v.ease.toPhi - v.ease.fromPhi) * k;
        v.theta = v.ease.fromTheta + (v.ease.toTheta - v.ease.fromTheta) * k;
        if (t >= 1) v.ease = null;
      } else if (!v.dragging && animate) {
        if (v.vel) {
          v.phi += v.vel * dt;
          v.vel *= Math.pow(0.5, dt / GLIDE_MS);
          if (Math.abs(v.vel) < 2e-6) v.vel = 0;
        }
        if (p.speed && !v.focused) v.phi += p.speed * DEG * (dt / 1000);
      }
      // A key turn runs in unwrapped angles (it may go more than once round); fold only when it is over.
      if (!v.ease) v.phi = wrapAngle(v.phi);

      const w = el.clientWidth;
      const h = el.clientHeight;
      if (renderer && colors.current) {
        const key = p.markers.map((m) => `${m.location}:${m.size ?? ""}`).join("|");
        if (key !== markerKey) {
          renderer.setMarkers(p.markers.map((m) => ({ location: m.location, size: m.size ?? 0.06 })));
          markerKey = key;
        }
        renderer.draw({
          phi: v.phi,
          theta: v.theta,
          dots: p.dots,
          scale: p.scale,
          ...colors.current,
          brightness: 6,
          diffuse: 1.15,
          ocean: 0,
          pulse: p.pulse && animate ? (now % PULSE_MS) / PULSE_MS : -1,
          shading: p.shading,
          dotFade: p.dotFade,
        });
      }
      placeChips(v.phi, v.theta, w, h);

      const moving = !!v.ease || (animate && (!!v.vel || (!!p.speed && !v.focused) || p.pulse));
      if (moving) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    kick.current = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const start = () => {
      renderer = createGlobeRenderer(cv, GLOBE_LAND_MAP, () => kick.current());
      setFallback(!renderer);
      markerKey = "";
    };
    // A new size empties the canvas, so it is drawn again before the browser paints: no blank frame while a window is resized.
    const resize = () => {
      fitCanvas(cv, el, 2);
      cancelAnimationFrame(raf);
      frame(performance.now());
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      renderer = null;
    };
    const onRestored = () => {
      start();
      kick.current();
    };

    fitCanvas(cv, el, 2);
    start();
    kick.current();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    const offPaper = onPaper(resize, () => (renderer ? cv : null));
    const unwatch = watchTheme(() => {
      recolor.current();
      kick.current();
    });
    cv.addEventListener("webglcontextlost", onLost);
    cv.addEventListener("webglcontextrestored", onRestored);
    return () => {
      cancelAnimationFrame(raf);
      kick.current = () => {};
      ro.disconnect();
      offPaper();
      unwatch();
      cv.removeEventListener("webglcontextlost", onLost);
      cv.removeEventListener("webglcontextrestored", onRestored);
      renderer?.destroy();
    };
  }, []);

  useEffect(() => {
    recolor.current();
    kick.current();
  }, [surfaceColor, dotColor, glowColor, markerColor]);

  const settle = () => {
    const v = view.current;
    setValueText(facingText(v.phi, v.theta));
    setValueNow(Math.round(longitudeForPhi(v.phi)));
  };

  /** Eases to `phi` (unwrapped: the turn goes exactly that far) and `theta`. */
  const turnTo = (phi: number, theta: number) => {
    const v = view.current;
    const t = clampTilt(theta);
    v.vel = 0;
    v.ease = { fromPhi: v.phi, toPhi: phi, fromTheta: v.theta, toTheta: t, start: performance.now(), ms: 520 };
    setValueText(facingText(phi, t));
    setValueNow(Math.round(longitudeForPhi(phi)));
    kick.current();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const v = view.current;
    // Presses during a turn add to where it is going, so quick presses all count.
    const phi = v.ease ? v.ease.toPhi : v.phi;
    const theta = v.ease ? v.ease.toTheta : v.theta;
    const step = (e.shiftKey ? 45 : 15) * DEG;
    // Right turns the view east (the longitude in the middle grows), like any slider's Right.
    if (e.key === "ArrowRight") turnTo(phi - step, theta);
    else if (e.key === "ArrowLeft") turnTo(phi + step, theta);
    else if (e.key === "PageUp") turnTo(phi - 45 * DEG, theta);
    else if (e.key === "PageDown") turnTo(phi + 45 * DEG, theta);
    else if (e.key === "ArrowUp") turnTo(phi, theta + 10 * DEG);
    else if (e.key === "ArrowDown") turnTo(phi, theta - 10 * DEG);
    else if (e.key === "Home") {
      // Back the short way round.
      const home = phiForLongitude(longitude);
      const d = wrapAngle(home - v.phi + Math.PI) - Math.PI;
      turnTo(v.phi + d, tilt * DEG);
    } else return;
    e.preventDefault();
  };

  const drag = useRef<{ id: number; x: number; y: number; t: number } | null>(null);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
    Object.assign(view.current, { dragging: true, vel: 0, ease: null });
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const v = view.current;
    // A drag across the sphere's width turns it half a turn; vertical drags tilt (mouse and pen; touch scrolls).
    const k = Math.PI / Math.max(120, e.currentTarget.clientWidth);
    const dx = e.clientX - d.x;
    const dt = Math.max(1, e.timeStamp - d.t);
    v.phi += dx * k;
    if (e.pointerType !== "touch") v.theta = clampTilt(v.theta + (e.clientY - d.y) * k * 0.6);
    v.vel = v.vel * 0.6 + ((dx * k) / dt) * 0.4;
    drag.current = { id: d.id, x: e.clientX, y: e.clientY, t: e.timeStamp };
    kick.current();
  };
  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const v = view.current;
    v.dragging = false;
    // A drag that stopped before letting go has no glide; reduced motion never glides.
    if (reduced || e.timeStamp - d.t > 80) v.vel = 0;
    settle();
    kick.current();
  };

  const named = markers.filter((m) => m.label);

  return (
    <div
      ref={root}
      data-su-globe=""
      data-surface={surfaceColor}
      data-dot={dotColor}
      data-glow={glowColor}
      data-marker={markerColor}
      className={cn("relative mx-auto aspect-square w-full max-w-[560px] select-none", className)}
    >
      <style href="su-hero-globe" precedence="default">{`
[data-su-globe-chip] { visibility: hidden; transform-origin: 50% 100%; }
[data-su-globe-chip][data-shown="true"] { visibility: visible; }
[data-su-globe-chip] > span { display: block; transform: scale(.86); transition: transform 180ms cubic-bezier(.22,1,.36,1); }
[data-su-globe-chip][data-shown="true"] > span { transform: none; }
@media (prefers-reduced-motion: reduce) { [data-su-globe-chip] > span { transition: none; } }
`}</style>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
      {fallback && (
        <div
          aria-hidden="true"
          className="absolute inset-[10%] rounded-full"
          style={
            look.shading < 0.5
              ? { background: "color-mix(in oklab, var(--foreground) 7%, transparent)" }
              : {
                  background:
                    "radial-gradient(circle at 38% 32%, color-mix(in oklab, var(--foreground) 10%, transparent), color-mix(in oklab, var(--foreground) 3%, transparent) 62%, color-mix(in oklab, var(--primary) 22%, transparent) 100%)",
                  boxShadow: "0 0 60px color-mix(in oklab, var(--primary) 18%, transparent)",
                }
          }
        />
      )}
      {labels &&
        named.map((m) => (
          <span
            key={m.id}
            ref={(node) => {
              if (node) chips.current.set(m.id, node);
              else chips.current.delete(m.id);
            }}
            data-su-globe-chip=""
            data-shown="false"
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 will-change-transform"
          >
            <span className="rounded-full border border-border bg-background/90 px-2 py-0.5 text-[11px] leading-4 font-medium whitespace-nowrap text-foreground shadow-sm">
              {m.label}
            </span>
          </span>
        ))}
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={-180}
        aria-valuemax={180}
        aria-valuenow={valueNow}
        aria-valuetext={valueText}
        aria-describedby={named.length ? descId : undefined}
        aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Home"
        onKeyDown={onKeyDown}
        onFocus={() => {
          // Auto-spin stops here, so the value read out is where the globe now faces.
          view.current.focused = true;
          settle();
        }}
        onBlur={() => {
          view.current.focused = false;
          kick.current();
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        className={cn("absolute rounded-full cursor-grab touch-pan-y active:cursor-grabbing", focusRing)}
        style={{ inset: `${50 - 40 * scale}%` }}
      />
      {named.length > 0 && (
        <p id={descId} className="sr-only">
          {`${named.length} ${named.length === 1 ? "location" : "locations"}: ${named.map((m) => m.label).join(", ")}. Arrow keys turn and tilt the globe, Home turns it back.`}
        </p>
      )}
    </div>
  );
}

export default HeroGlobe;
