/** @registry part-of="agent-avatar" */
import type { CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";

export type AvatarShape = "head" | "cloud";
export type AvatarCloud = "puffs" | "soft" | "flat";
export type AvatarEyes = "pill" | "round";
export type AvatarTone = "auto" | "light" | "dark";
export type AvatarSize = "sm" | "md" | "lg" | number;

export const AVATAR_SIZES = { sm: 120, md: 200, lg: 300 } as const;
export const avatarPx = (size: AvatarSize) => (typeof size === "number" ? size : AVATAR_SIZES[size]);
export const DEFAULT_HUE = "#6366f1";
export const DEFAULT_ACCENT = "#8b5cf6";

/** Ellipses [cx, cy, rx, ry] in a 100×100 box and the y below which the body is cut flat (0 = none). */
export const CLOUDS: Record<AvatarCloud, { clip: number; puffs: [number, number, number, number][] }> = {
  puffs: {
    clip: 0,
    puffs: [
      [24.7, 58.1, 11.9, 8.7],
      [30.4, 43.2, 9.7, 11.5],
      [37, 41, 15.3, 12.7],
      [50.5, 54.7, 31.4, 13.4],
      [53.1, 34.2, 15.9, 14.6],
      [39.3, 43.5, 9.4, 16.6],
      [64.5, 43.7, 19.1, 13.7],
      [68.9, 49.9, 16.9, 8.2],
      [77.3, 57.1, 11.3, 9.6],
      [23.5, 56.1, 10.1, 10.4],
      [45.9, 49.2, 27.6, 15.9],
      [67, 31.1, 3.4, 2.2],
    ],
  },
  soft: {
    clip: 0,
    puffs: [
      [36, 53.7, 21, 18.3],
      [68, 44.5, 6.2, 11.1],
      [51.4, 47.9, 28, 23.9],
      [62.3, 62.8, 18, 8.7],
      [75.4, 54.8, 8.9, 11.6],
      [65.6, 45.9, 15.9, 8.9],
    ],
  },
  flat: {
    clip: 0,
    puffs: [
      [35.2, 54.8, 18.6, 11.1],
      [36.6, 51.1, 18.7, 14.7],
      [47.7, 44.4, 19.9, 20],
      [58.7, 50.4, 22.8, 15.5],
      [72.7, 52.7, 9.8, 12.1],
      [40.3, 39.6, 13.4, 7.3],
    ],
  },
};

/** Eye pill [width, height] in 100-box units for each `eyes` look. */
export const EYE_SIZE: Record<AvatarEyes, [number, number]> = { pill: [4, 10.2], round: [4.4, 8.4] };

const EYE_FILL = "color-mix(in srgb, var(--av-hue) 18%, #fff 82%)";
const EYE_GLOW = "color-mix(in srgb, var(--av-hue) 70%, transparent 30%)";
const VISOR = "#0c0e17";

function CloudSvg({ cloud, dark, id, eyes }: { cloud: AvatarCloud; dark: boolean; id: string; eyes: AvatarEyes }) {
  const { clip, puffs } = CLOUDS[cloud];
  const [ew, eh] = EYE_SIZE[eyes];
  const fill = dark ? "color-mix(in srgb, var(--av-hue) 30%, rgb(28,29,43) 70%)" : "color-mix(in srgb, var(--av-hue) 10%, rgb(241,241,246) 90%)";
  const stroke = dark ? "color-mix(in srgb, var(--av-accent) 55%, transparent 45%)" : "color-mix(in srgb, var(--av-hue) 25%, rgb(213,214,226) 75%)";
  const body = (
    <g style={{ fill, stroke, strokeWidth: 1.2, paintOrder: "stroke" }} clipPath={clip ? `url(#${id})` : undefined}>
      {puffs.map(([cx, cy, rx, ry]) => (
        <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} />
      ))}
    </g>
  );
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={cn("absolute inset-0 size-full", dark ? "hidden dark:block" : "dark:hidden")}>
      {clip ? (
        <defs>
          <clipPath id={id}>
            <rect x="0" y="0" width="100" height={clip} />
          </clipPath>
        </defs>
      ) : null}
      {body}
      <ellipse cx="50" cy="51" rx="14" ry="9.5" fill={VISOR} />
      {[45, 55].map((x) => (
        <rect key={x} x={x - ew / 2} y={49.5 - eh / 2} width={ew} height={eh} rx={ew / 2} style={{ fill: EYE_FILL, filter: `drop-shadow(${EYE_GLOW} 0 0 1.6px)` }} />
      ))}
    </svg>
  );
}

function HeadLayer({ dark, glow, eyes }: { dark: boolean; glow: boolean; eyes: AvatarEyes }) {
  const [ew, eh] = EYE_SIZE[eyes];
  const bg = dark
    ? "radial-gradient(circle at 36% 30%, color-mix(in srgb, var(--av-hue) 34%, rgb(43,44,60) 66%), color-mix(in srgb, var(--av-hue) 26%, rgb(19,19,28) 74%) 72%)"
    : "radial-gradient(circle at 36% 30%, #fff, color-mix(in srgb, var(--av-hue) 10%, rgb(241,241,246) 90%) 45%, color-mix(in srgb, var(--av-hue) 26%, rgb(207,208,220) 74%))";
  const shadow = dark
    ? `inset 0 0 0 1.5px color-mix(in srgb, var(--av-accent) 55%, transparent 45%)${glow ? ", 0 0 28px color-mix(in srgb, var(--av-hue) 35%, transparent 65%)" : ""}`
    : glow
      ? "0 10px 24px -14px color-mix(in srgb, var(--av-hue) 45%, transparent 55%)"
      : "none";
  // eye box inside the visor (36.4 × 17): pill sizes are in 100-box units
  const visorW = 36.4;
  const visorH = 17;
  return (
    <>
      <span aria-hidden="true" className={cn("absolute top-[22.6%] left-[20.6%] h-[54.8%] w-[58.8%] rounded-[50%]", dark ? "hidden dark:block" : "dark:hidden")} style={{ background: bg, boxShadow: shadow }} />
      <span className="absolute top-[38.8%] left-[31.8%] h-[17%] w-[36.4%] rounded-[38%] bg-[#0c0e17] shadow-[inset_0_1px_0_rgb(255_255_255/0.18)]">
        {[44.2, 55.8].map((cx) => (
          <span
            key={cx}
            className="absolute rounded-full"
            style={{
              top: `${(((visorH - eh * 0.85) / 2) / visorH) * 100}%`,
              height: `${((eh * 0.85) / visorH) * 100}%`,
              width: `${(ew / visorW) * 100}%`,
              left: `${((cx - ew / 2 - 31.8) / visorW) * 100}%`,
              background: EYE_FILL,
              boxShadow: `0 0 8px ${EYE_GLOW}`,
            }}
          />
        ))}
      </span>
    </>
  );
}

/** The silhouette layers only, for use inside a positioned parent (the avatar's placeholder). */
export function SilhouetteLayers({ shape = "head", cloud = "puffs", eyes, tone = "auto", glow = true, uid }: Pick<AvatarSilhouetteProps, "shape" | "cloud" | "eyes" | "tone" | "glow"> & { uid: string }) {
  const kind = eyes ?? (shape === "cloud" ? "pill" : "round");
  const variants = tone === "auto" ? [false, true] : [tone === "dark"];
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      {variants.map((dark) =>
        shape === "cloud" ? <CloudSvg key={String(dark)} cloud={cloud} dark={dark} id={`${uid}${dark ? "d" : "l"}`} eyes={kind} /> : <HeadLayer key={String(dark)} dark={dark} glow={glow} eyes={kind} />,
      )}
    </span>
  );
}

export interface AvatarSilhouetteProps {
  hue?: string;
  accent?: string;
  tone?: AvatarTone;
  shape?: AvatarShape;
  cloud?: AvatarCloud;
  eyes?: AvatarEyes;
  /** Drop the halo for a small face in a list. Default true. */
  glow?: boolean;
  size?: AvatarSize;
  className?: string;
}

/** The resting silhouette of the avatar on its own, in plain CSS (no canvas, server-renderable). */
export function AvatarSilhouette({ hue = DEFAULT_HUE, accent = DEFAULT_ACCENT, size = "md", className, ...rest }: AvatarSilhouetteProps) {
  const uid = `su-sil-${String(rest.shape ?? "head")}${String(rest.cloud ?? "puffs")}${String(rest.tone ?? "auto")}`;
  return (
    <span aria-hidden="true" className={cn("relative block aspect-square max-w-full", className)} style={{ width: avatarPx(size), "--av-hue": hue, "--av-accent": accent } as CSSProperties}>
      <SilhouetteLayers {...rest} uid={uid} />
    </span>
  );
}
