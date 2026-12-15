"use client";
/** @registry name="icon-morph" type="ui" title="Icon Morph" description="Two-state icons that morph instead of swapping: menu to close, play to pause, plus to check, copy to check, sun to moon, a turning chevron, a bell that rings on and a heart that bursts when liked. One interruptible spring per icon; reduced motion lands on the still end state." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/icon-morph/icon-morph.tsx via https://uiarc.dev/r/icon-morph.json (fetched 2026-12-15).

/**
 * IconMorph: one SVG per name whose shapes travel between two states on a spring (SPRING.glide) instead of
 * crossfading two glyphs. Every animated value (a path's points, a circle's centre, a line's turn, a stroke being
 * drawn) is interpolated from the same progress, so toggling mid-flight reverses from where the icon is. Paths that
 * morph share one command structure, so their numbers interpolate pairwise; the spring writes attributes directly
 * (no React render per frame). Two icons add a one-shot moment on turning on: the bell rings, the heart pops with a
 * ring and sparks. Reduced motion: the end state at once, no ring, no burst. The icon is decorative (aria-hidden):
 * put it in a button that carries the name and aria-pressed / aria-expanded.
 */

import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactElement, type ReactNode, type SVGProps } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, SPRING, createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";

export type IconMorphName = "menu" | "play" | "plus" | "copy" | "theme" | "chevron" | "bell" | "heart";

export const ICON_MORPH_NAMES: readonly IconMorphName[] = ["menu", "play", "plus", "copy", "theme", "chevron", "bell", "heart"];

export interface IconMorphProps extends Omit<SVGProps<SVGSVGElement>, "ref" | "children" | "name"> {
  /** Which icon. */
  name: IconMorphName;
  /**
   * The second state. menu: close; play: pause; plus and copy: check; theme: moon; chevron: turned; bell: on
   * (off shows a slash); heart: liked.
   */
  state?: boolean;
  /** Rendered size in px. Default 24. */
  size?: number;
  /** Stroke width in the 24-unit grid. Default 1.75. */
  strokeWidth?: number;
  /** chevron only: degrees it turns when `state` is true. Default 180 (down to up); 90 turns a right chevron down. */
  turn?: number;
  /** chevron only: where it points at rest. Default "down". */
  pointing?: "down" | "right";
}

/* ── The morph model ── */

/** Animated values of a shape: SVG attributes (`d`, `cx`, `r`…) or the pseudo keys below. */
type Values = Partial<Record<"d" | "cx" | "cy" | "r" | "o" | "fo" | "tx" | "ty" | "rot" | "sx" | "sy" | "draw", number | string>>;

interface Part {
  tag: "path" | "circle" | "rect";
  /** Attributes that never move. */
  attrs?: Record<string, string | number>;
  off: Values;
  on: Values;
  /** The slice of the overall progress this part moves in, so parts can follow one another. Default [0, 1]. */
  span?: readonly [number, number];
  /** Centre of rotation and scale, in the 24 grid. */
  origin?: readonly [number, number];
}

const NUM = /-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const round = (v: number) => Math.round(v * 1000) / 1000;

/** Interpolates two values; paths with the same command structure interpolate number by number. */
function mix(a: number | string, b: number | string, t: number): number | string {
  if (typeof a === "number" && typeof b === "number") return a + (b - a) * t;
  const sa = String(a);
  const nb = String(b).match(NUM) ?? [];
  let i = 0;
  return sa.replace(NUM, (m) => String(round(Number(m) + (Number(nb[i++] ?? m) - Number(m)) * t)));
}

/** The attributes of a part at overall progress `p` (0 = off, 1 = on), as SVG attribute names. */
function attrsAt(part: Part, p: number): Record<string, string> {
  const [a, b] = part.span ?? [0, 1];
  const t = clamp01((p - a) / (b - a));
  const v: Values = {};
  for (const key of Object.keys({ ...part.off, ...part.on }) as (keyof Values)[]) {
    const from = part.off[key] ?? part.on[key]!;
    const to = part.on[key] ?? from;
    v[key] = mix(from, to, t);
  }
  const out: Record<string, string> = {};
  for (const key of ["d", "cx", "cy", "r"] as const) if (v[key] !== undefined) out[key] = String(typeof v[key] === "number" ? round(v[key] as number) : v[key]);
  if (v.o !== undefined) out.opacity = String(round(clamp01(v.o as number)));
  if (v.fo !== undefined) out["fill-opacity"] = String(round(clamp01(v.fo as number)));
  if (v.draw !== undefined) out["stroke-dashoffset"] = String(round(1 - clamp01(v.draw as number)));
  if (v.tx !== undefined || v.ty !== undefined || v.rot !== undefined || v.sx !== undefined || v.sy !== undefined) {
    const [ox, oy] = part.origin ?? [12, 12];
    const tx = round(Number(v.tx ?? 0));
    const ty = round(Number(v.ty ?? 0));
    const rot = round(Number(v.rot ?? 0));
    const sx = round(Number(v.sx ?? 1));
    const sy = round(Number(v.sy ?? v.sx ?? 1));
    out.transform = `translate(${tx} ${ty}) rotate(${rot} ${ox} ${oy}) translate(${ox} ${oy}) scale(${sx} ${sy}) translate(${-ox} ${-oy})`;
  }
  return out;
}

const REACT_NAME: Record<string, string> = { "fill-opacity": "fillOpacity", "stroke-dashoffset": "strokeDashoffset" };
const toReact = (attrs: Record<string, string>) => Object.fromEntries(Object.entries(attrs).map(([k, v]) => [REACT_NAME[k] ?? k, v]));

/** A stroke that is drawn on: dash pattern of the whole length, offset by what is still undrawn. */
const DRAWN = { pathLength: 1, strokeDasharray: 1 } as const;

/* ── The icons ── */

interface Def {
  parts: Part[];
  /** Lays the parts out; `P(i)` is part i, `fx(name)` a ref for a one-shot effect target, `uid` a unique id prefix. */
  render: (P: (i: number) => ReactElement, uid: string, fx: (name: "ring" | "pop") => (el: SVGGElement | null) => void) => ReactNode;
}

const all = (P: (i: number) => ReactElement, n: number) => Array.from({ length: n }, (_, i) => P(i));

const PLAY = ["M7 4.5 L12 7.42 L12 16.58 L7 19.5 Z", "M12 7.42 L19.5 11.8 L19.5 12.2 L12 16.58 Z"];
const PAUSE = ["M6.5 5 L10 5 L10 19 L6.5 19 Z", "M14 5 L17.5 5 L17.5 19 L14 19 Z"];

const RAYS = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4;
  return `M${round(12 + Math.cos(a) * 7.5)} ${round(12 + Math.sin(a) * 7.5)} L${round(12 + Math.cos(a) * 10)} ${round(12 + Math.sin(a) * 10)}`;
}).join(" ");

const BELL = "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9";
const CLAPPER = "M10.3 21a1.94 1.94 0 0 0 3.4 0";
const HEART = "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z";

function defFor(name: IconMorphName, turn: number, pointing: "down" | "right"): Def {
  switch (name) {
    case "menu":
      // The outer lines slide to the middle as they turn into an X; the middle line folds away.
      return {
        parts: [
          { tag: "path", attrs: { d: "M4 6 L20 6" }, origin: [12, 6], off: { ty: 0, rot: 0 }, on: { ty: 6, rot: 45 } },
          { tag: "path", attrs: { d: "M4 12 L20 12" }, span: [0, 0.6], off: { o: 1, sx: 1, sy: 1 }, on: { o: 0, sx: 0.2, sy: 1 } },
          { tag: "path", attrs: { d: "M4 18 L20 18" }, origin: [12, 18], off: { ty: 0, rot: 0 }, on: { ty: -6, rot: -45 } },
        ],
        render: (P) => all(P, 3),
      };
    case "play":
      // The triangle is two quads split down the middle; each straightens into one bar.
      return {
        parts: PLAY.map((d, i) => ({ tag: "path", attrs: { fill: "currentColor", strokeWidth: 1.5 }, off: { d }, on: { d: PAUSE[i]! } })),
        render: (P) => all(P, 2),
      };
    case "plus":
      // Each bar swings its ends to become one leg of the check.
      return {
        parts: [
          { tag: "path", off: { d: "M12 5 L12 19" }, on: { d: "M20 6.5 L9.5 17" } },
          { tag: "path", off: { d: "M5 12 L19 12" }, on: { d: "M4.5 12 L9.5 17" } },
        ],
        render: (P) => all(P, 2),
      };
    case "copy":
      // The back sheet tucks under the front one, the front one settles away, and the check draws in.
      return {
        parts: [
          { tag: "path", attrs: { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" }, span: [0, 0.55], off: { tx: 0, ty: 0, o: 1 }, on: { tx: 4, ty: 4, o: 0 } },
          { tag: "rect", attrs: { x: 8, y: 8, width: 14, height: 14, rx: 2 }, origin: [15, 15], span: [0, 0.55], off: { sx: 1, o: 1 }, on: { sx: 0.7, o: 0 } },
          { tag: "path", attrs: { d: "M5 12.5 L9.5 17 L19 7.5", ...DRAWN }, span: [0.25, 1], off: { draw: 0, o: 0 }, on: { draw: 1, o: 1 } },
        ],
        render: (P) => all(P, 3),
      };
    case "theme":
      // The disc grows while a shadow slides across it from the corner, carving the crescent; the rays turn and fold in.
      // The crescent is an outline: the disc's edge outside the shadow, and the shadow's edge inside the disc.
      return {
        parts: [
          { tag: "circle", attrs: { fill: "black", stroke: "none", r: 6.5 }, off: { cx: 30, cy: -6 }, on: { cx: 18, cy: 6 } },
          { tag: "circle", attrs: { cx: 12, cy: 12 }, off: { r: 4.5 }, on: { r: 8.5 } },
          { tag: "circle", attrs: { cx: 12, cy: 12 }, off: { r: 4.5 }, on: { r: 8.5 } },
          { tag: "circle", attrs: { r: 6.5 }, off: { cx: 30, cy: -6 }, on: { cx: 18, cy: 6 } },
          { tag: "path", attrs: { d: RAYS }, span: [0, 0.7], off: { rot: 0, sx: 1, o: 1 }, on: { rot: 90, sx: 0.4, o: 0 } },
        ],
        render: (P, uid) => (
          <>
            <defs>
              <mask id={`${uid}-bite`} maskUnits="userSpaceOnUse" x="-8" y="-8" width="40" height="40">
                <rect x="-8" y="-8" width="40" height="40" fill="white" stroke="none" />
                {P(0)}
              </mask>
              <clipPath id={`${uid}-disc`}>{P(1)}</clipPath>
            </defs>
            <g mask={`url(#${uid}-bite)`}>{P(2)}</g>
            <g clipPath={`url(#${uid}-disc)`}>{P(3)}</g>
            {P(4)}
          </>
        ),
      };
    case "chevron":
      return {
        parts: [{ tag: "path", attrs: { d: pointing === "down" ? "M6 9 L12 15 L18 9" : "M9 6 L15 12 L9 18" }, off: { rot: 0 }, on: { rot: turn } }],
        render: (P) => P(0),
      };
    case "bell":
      // Off: a slash strikes the bell through (and cuts the bell under it). On: the slash undraws and the bell rings.
      return {
        parts: [
          { tag: "path", attrs: { d: "M3 3 L21 21", stroke: "black", strokeWidth: 5, ...DRAWN }, off: { draw: 1 }, on: { draw: 0 } },
          { tag: "path", attrs: { d: "M3 3 L21 21", ...DRAWN }, off: { draw: 1, o: 1 }, on: { draw: 0, o: 0 } },
        ],
        render: (P, uid, fx) => (
          <>
            <defs>
              <mask id={`${uid}-cut`} maskUnits="userSpaceOnUse" x="-4" y="-4" width="32" height="32">
                <rect x="-4" y="-4" width="32" height="32" fill="white" stroke="none" />
                {P(0)}
              </mask>
            </defs>
            <g mask={`url(#${uid}-cut)`}>
              <g ref={fx("ring")} style={{ transformBox: "view-box", transformOrigin: "12px 2px" }}>
                <path d={BELL} />
                <path d={CLAPPER} />
              </g>
            </g>
            {P(1)}
          </>
        ),
      };
    case "heart":
      return {
        parts: [{ tag: "path", attrs: { d: HEART, fill: "currentColor" }, off: { fo: 0 }, on: { fo: 1 } }],
        render: (P, _uid, fx) => (
          <g ref={fx("pop")} style={{ transformBox: "view-box", transformOrigin: "12px 12px" }}>
            {P(0)}
          </g>
        ),
      };
  }
}

const SPARKS = Array.from({ length: 7 }, (_, i) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / 7;
  return { x: Math.cos(a), y: Math.sin(a), r: i % 2 ? 1 : 1.4 };
});

/** The like burst: a ring that widens and fades and a few sparks flying out, once per like. */
function Burst() {
  const ring = useRef<SVGCircleElement>(null);
  const sparks = useRef<(SVGCircleElement | null)[]>([]);
  useLayoutEffect(() => {
    const anims: Animation[] = [];
    const el = ring.current;
    if (el && typeof el.animate === "function") {
      anims.push(el.animate([{ transform: "scale(0.33)", opacity: 0.5 }, { transform: "scale(1.08)", opacity: 0 }], { duration: 500, easing: EASE.out, fill: "both" }));
      sparks.current.forEach((s, i) => {
        const p = SPARKS[i]!;
        if (s) anims.push(s.animate([{ transform: `translate(${p.x * 7}px, ${p.y * 7}px) scale(1)`, opacity: 1 }, { transform: `translate(${p.x * 14}px, ${p.y * 14}px) scale(0.3)`, opacity: 0 }], { duration: 550, delay: 50, easing: EASE.out, fill: "both" }));
      });
    }
    for (const a of anims) a.finished?.catch(() => {});
    return () => anims.forEach((a) => a.cancel());
  }, []);
  return (
    <g stroke="none" style={{ transformBox: "view-box" }}>
      <circle ref={ring} cx={12} cy={12} r={12} fill="none" stroke="currentColor" strokeWidth={1.25} opacity={0} style={{ transformBox: "view-box", transformOrigin: "12px 12px" }} />
      {SPARKS.map((s, i) => (
        <circle
          key={i}
          ref={(el) => {
            sparks.current[i] = el;
          }}
          cx={12}
          cy={12}
          r={s.r}
          fill="currentColor"
          opacity={0}
          style={{ transformBox: "view-box", transformOrigin: "12px 12px" }}
        />
      ))}
    </g>
  );
}

const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (onChange: () => void) => {
  const m = typeof matchMedia === "function" ? matchMedia(REDUCE) : null;
  m?.addEventListener("change", onChange);
  return () => m?.removeEventListener("change", onChange);
};

/** Counts how many times `state` turned true after mount, so a one-shot moment replays on each turn on. */
function useTurnOns(state: boolean) {
  const [seen, setSeen] = useState({ state, count: 0 });
  if (seen.state !== state) {
    const next = { state, count: seen.count + (state ? 1 : 0) };
    setSeen(next);
    return next.count;
  }
  return seen.count;
}

export function IconMorph({ name, state = false, size = 24, strokeWidth = 1.75, turn = 180, pointing = "down", className, ...rest }: IconMorphProps) {
  const uid = `su-im-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const def = defFor(name, turn, pointing);
  const target = state ? 1 : 0;
  const nodes = useRef<(SVGElement | null)[]>([]);
  const effects = useRef<{ ring: SVGGElement | null; pop: SVGGElement | null }>({ ring: null, pop: null });
  const live = useRef(def);
  const spring = useRef<SpringHandle | null>(null);
  const turnOns = useTurnOns(state);
  const reduced = useSyncExternalStore(subscribeReduced, prefersReducedMotion, () => false);

  // Paints every part at progress p straight onto the DOM, without a render.
  const paint = (p: number) => {
    live.current.parts.forEach((part, i) => {
      const el = nodes.current[i];
      if (!el) return;
      for (const [k, v] of Object.entries(attrsAt(part, p))) el.setAttribute(k, v);
    });
  };

  useLayoutEffect(() => {
    live.current = def;
  });

  useLayoutEffect(() => {
    const s = createSpring(target, { config: SPRING.glide, onUpdate: paint });
    spring.current = s;
    return () => s.stop();
    // The spring is made once per icon; later targets go through set() below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);

  useLayoutEffect(() => {
    const s = spring.current;
    if (!s || s.target === target) return;
    // React has already written the end state; put the shapes back where the spring is before the first frame.
    paint(s.value);
    s.set(target);
  }, [target]);

  // One-shot moments on turning on: the bell rings from its top, the heart pops past its size and settles.
  useLayoutEffect(() => {
    if (!turnOns || !state || prefersReducedMotion()) return;
    const ring = name === "bell" ? effects.current.ring : null;
    const pop = name === "heart" ? effects.current.pop : null;
    const a = ring?.animate?.([{ rotate: "0deg" }, { rotate: "16deg" }, { rotate: "-13deg" }, { rotate: "9deg" }, { rotate: "-6deg" }, { rotate: "3deg" }, { rotate: "0deg" }], { duration: 900, easing: "ease-out" })
      ?? pop?.animate?.([{ transform: "scale(0.72)" }, { transform: "scale(1.14)", offset: 0.55 }, { transform: "scale(1)" }], { duration: 450, easing: EASE.out });
    a?.finished?.catch(() => {});
    return () => a?.cancel();
  }, [turnOns, state, name]);

  const P = (i: number): ReactElement => {
    const part = def.parts[i]!;
    const Tag = part.tag;
    return (
      <Tag
        key={i}
        ref={(el: SVGElement | null) => {
          nodes.current[i] = el;
        }}
        {...part.attrs}
        {...toReact(attrsAt(part, target))}
      />
    );
  };
  const fx = (key: "ring" | "pop") => (el: SVGGElement | null) => {
    effects.current[key] = el;
  };

  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-state={state ? "on" : "off"}
      className={cn(
        "block flex-none overflow-visible",
        name === "heart" && "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) data-[state=on]:text-red-500 motion-reduce:transition-none dark:data-[state=on]:text-red-400",
        className,
      )}
      {...rest}
    >
      {def.render(P, uid, fx)}
      {name === "heart" && state && turnOns > 0 && !reduced && <Burst key={turnOns} />}
    </svg>
  );
}

export default IconMorph;
