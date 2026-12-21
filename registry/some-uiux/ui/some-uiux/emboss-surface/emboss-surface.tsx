"use client";
/** @registry name="emboss-surface" type="ui" title="Emboss Surface" description="A material surface whose content is pressed into it or raised out of it: emboss, deboss, plaster with a soft specular sheen, or a crisp metal stamp. Light and shade are mixed from the surface colour, so the relief follows any theme; the light can follow the pointer." */
/* Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/emboss-surface/index.tsx @dae24ee. */

import { useEffect, useId, useRef, useSyncExternalStore, type CSSProperties, type ElementType, type HTMLAttributes, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

export type EmbossVariant = "emboss" | "deboss" | "plaster" | "metal";

export interface EmbossSurfaceProps extends Omit<HTMLAttributes<HTMLElement>, "color"> {
  /** Element to render. */
  as?: ElementType;
  children: ReactNode;
  /** How the relief is built. */
  variant?: EmbossVariant;
  /** Surface colour, any CSS colour. Highlights and shadows are mixed from it, so a theme token keeps the relief on theme. */
  color?: string;
  /** Relief depth in px (0.5 to 8). */
  depth?: number;
  /** Where the light comes from, in degrees: 0 is the right, 90 the top. */
  lightAngle?: number;
  /** 0 is a hard edge, 1 a soft one. */
  softness?: number;
  /** Turn the light towards the pointer on devices with a fine pointer. Off under reduced motion. */
  interactive?: boolean;
}

interface Recipe {
  /** Inset shadow on the box (pressed in) or outer (raised). */
  inset: boolean;
  /** Light and shade swap sides when the content sits below the surface. */
  sunk: boolean;
  lift: number;
  shade: number;
  blur: number;
  /** Two extra zero-blur layers for a stamped, machined edge. */
  crisp: boolean;
  /** A specular-lighting filter that gives a chalky sheen. */
  sheen: boolean;
}

const RECIPES: Record<EmbossVariant, Recipe> = {
  emboss: { inset: false, sunk: false, lift: 46, shade: 34, blur: 1, crisp: false, sheen: false },
  deboss: { inset: true, sunk: true, lift: 46, shade: 34, blur: 1, crisp: false, sheen: false },
  plaster: { inset: true, sunk: true, lift: 64, shade: 26, blur: 1.8, crisp: false, sheen: true },
  metal: { inset: false, sunk: false, lift: 72, shade: 58, blur: 0.45, crisp: true, sheen: false },
};

const FINE_POINTER = "(hover: hover) and (pointer: fine)";
const REDUCE = "(prefers-reduced-motion: reduce)";
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Pointer light is allowed where a fine pointer hovers and motion is welcome; re-read when either preference changes. */
function subscribeLight(cb: () => void) {
  if (typeof matchMedia !== "function") return () => {};
  const queries = [matchMedia(FINE_POINTER), matchMedia(REDUCE)];
  for (const q of queries) q.addEventListener("change", cb);
  return () => queries.forEach((q) => q.removeEventListener("change", cb));
}
const lightAllowed = () => typeof matchMedia === "function" && matchMedia(FINE_POINTER).matches && !matchMedia(REDUCE).matches;

/** One shadow layer offset along the light vector held in --su-es-x / --su-es-y. */
const layer = (k: number, blur: string, tint: string) => `calc(var(--su-es-x) * ${k}px) calc(var(--su-es-y) * ${k}px) ${blur} ${tint}`;

/** `scale` shrinks offset and blur: text gets half the box relief, or small type smears. */
function shadows(r: Recipe, lift: string, shade: string, prefix: string, scale = 1) {
  const s = (r.sunk ? -1 : 1) * scale;
  const blur = `calc(var(--su-es-blur) * ${scale}px)`;
  const out = [prefix + layer(s, blur, lift), prefix + layer(-s, blur, shade)];
  if (r.crisp) out.push(prefix + layer(s * 1.8, "0px", lift), prefix + layer(-s * 1.8, "0px", shade));
  return out.join(", ");
}

export function EmbossSurface({
  as: Tag = "div",
  children,
  variant = "emboss",
  color = "var(--card)",
  depth = 2,
  lightAngle = 135,
  softness = 0.5,
  interactive = false,
  className,
  style,
  onPointerMove,
  onPointerLeave,
  ...rest
}: EmbossSurfaceProps) {
  const r = RECIPES[variant] ?? RECIPES.emboss;
  const d = clamp(depth, 0.5, 8);
  const rad = (lightAngle * Math.PI) / 180;
  // The highlight vector points at the light (the shade takes the opposite); screen y grows downwards.
  const lx = Math.cos(rad) * d;
  const ly = -Math.sin(rad) * d;
  const blur = Math.max(0.25, d * clamp(softness, 0, 1) * 2.4 * r.blur);
  const filterId = `su-es-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const ref = useRef<HTMLElement>(null);
  const tracks = useSyncExternalStore(subscribeLight, lightAllowed, () => false) && interactive;

  // Back to the resting light when tracking stops or the angle/depth props change.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--su-es-x", String(lx));
    el.style.setProperty("--su-es-y", String(ly));
  }, [lx, ly, tracks]);

  const lift = `color-mix(in oklab, ${color}, white ${r.lift}%)`;
  const shade = `color-mix(in oklab, ${color}, black ${r.shade}%)`;
  const edge = `calc(var(--su-es-blur) * 0.6px)`;

  const surface = {
    "--su-es-blur": blur,
    "--su-es-x": lx,
    "--su-es-y": ly,
    backgroundColor: color,
    boxShadow: shadows(r, lift, shade, r.inset ? "inset " : ""),
    textShadow: shadows(r, lift, shade, "", 0.5),
    filter: r.sheen ? `url(#${filterId})` : r.crisp ? `drop-shadow(${layer(1, edge, lift)}) drop-shadow(${layer(-1, edge, shade)})` : undefined,
    ...style,
  } as CSSProperties;

  const move = (e: PointerEvent<HTMLElement>) => {
    onPointerMove?.(e);
    if (!tracks || e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const box = el.getBoundingClientRect();
    const dx = e.clientX - (box.left + box.width / 2);
    const dy = e.clientY - (box.top + box.height / 2);
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    // The pointer is the lamp: highlights face it, shadows fall away from it.
    el.style.setProperty("--su-es-x", String((dx / len) * d));
    el.style.setProperty("--su-es-y", String((dy / len) * d));
  };
  const leave = (e: PointerEvent<HTMLElement>) => {
    onPointerLeave?.(e);
    if (!tracks) return;
    e.currentTarget.style.setProperty("--su-es-x", String(lx));
    e.currentTarget.style.setProperty("--su-es-y", String(ly));
  };

  return (
    <>
      {r.sheen ? (
        <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute size-0">
          <filter id={filterId} colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceAlpha" stdDeviation={d} result="relief" />
            <feSpecularLighting in="relief" surfaceScale={3} specularConstant={0.9} specularExponent={18} lightingColor="white" result="spec">
              <feDistantLight azimuth={(360 - lightAngle) % 360} elevation={42} />
            </feSpecularLighting>
            <feComposite in="spec" in2="SourceAlpha" operator="in" result="sheen" />
            <feComposite in="SourceGraphic" in2="sheen" operator="arithmetic" k1={0} k2={1} k3={0.35} k4={0} />
          </filter>
        </svg>
      ) : null}
      <Tag
        ref={ref}
        data-su-emboss={variant}
        className={cn("text-foreground transition-[box-shadow,text-shadow] duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none", className)}
        style={surface}
        onPointerMove={move}
        onPointerLeave={leave}
        {...rest}
      >
        {children}
      </Tag>
    </>
  );
}
