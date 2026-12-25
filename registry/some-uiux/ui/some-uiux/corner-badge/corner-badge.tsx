/* Adapted from goosen-x/gooseui (MIT, © 2024 GooseUI) registry/gooseui/ui/corner-badge.tsx @2898c0d. */

/**
 * CornerBadge: a badge that grows out of a card's corner. The tab takes the card's own corner radius on the outside
 * and a rounded inner corner, and two small concave fillets join it to the card edges, so it reads as part of the card
 * rather than a sticker on top. One background runs through the tab and both fillets, so a gradient has no seams.
 *
 * `variant="cutout"` does the opposite: the corner is cut out of the card with a CSS mask and an avatar, a photo or
 * an icon sits in the hole with an even gap all around, joined to the card edges by fillets. The card keeps its
 * shadow (the mask bleeds past it) and the rest of the card is untouched.
 *
 * The card needs `position: relative`, and the badge must be its direct child (the cutout masks its parent). Pure CSS:
 * no JavaScript, no layout reads, works in server components.
 *
 * Changes from the source: kit tone names (primary, foreground, muted, destructive, inverse) and --su-corner-bg /
 * --su-corner-fg overrides, the photo variant renamed `cutout` with clearer geometry names, a decorative default for
 * empty images, and one stylesheet per cutout geometry keyed by its numbers.
 */

import type { ComponentProps, CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";

export type CornerBadgeCorner = "top-left" | "top-right" | "bottom-left" | "bottom-right";
export type CornerBadgeTone = "primary" | "foreground" | "muted" | "destructive" | "inverse";

const TONES: Record<CornerBadgeTone, [bg: string, fg: string]> = {
  primary: ["var(--primary)", "var(--primary-foreground)"],
  foreground: ["var(--foreground)", "var(--background)"],
  muted: ["var(--muted)", "var(--foreground)"],
  destructive: ["var(--destructive)", "var(--_on-destructive)"],
  inverse: ["var(--background)", "var(--foreground)"],
};

export type CornerBadgeProps = Omit<ComponentProps<"div">, "color"> & {
  /** "tab" fills a notched tab with a colour; "cutout" cuts the corner out of the card and seats children in the hole. Default "tab". */
  variant?: "tab" | "cutout";
  /** The card corner. Default "top-right". */
  corner?: CornerBadgeCorner;
  /** Side of the tab, or of the seated element for a cutout, in px. Default 48. */
  size?: number;
  /** Tab: radius of the concave fillets (default 40% of size). Cutout: radius of the fillets where the cut meets the card edges (default 16). */
  fillet?: number;
  /** Tab: radius of its inner corner (default = fillet). Cutout with shape "rounded": radius of the seated element (default 25% of size). */
  radius?: number;
  /** Tab colour from the kit tokens. Override with --su-corner-bg (any background, gradients too) and --su-corner-fg. Default "primary". */
  tone?: CornerBadgeTone;
  /** Cutout: the seated element is a circle or a rounded square. Default "circle". */
  shape?: "circle" | "rounded";
  /** Cutout: gap between the seated element and the cut, in px. Default 4. */
  gap?: number;
  /** Cutout: an image to seat in the hole. */
  src?: string;
  /** Cutout: alt text of `src`. Empty (default) marks it decorative. */
  alt?: string;
};

/** How far the cutout mask reaches past the card, so the card's shadow survives the cut. */
const BLEED = 48;

const px = (expr: string) => `calc((${expr}) * 1px)`;
const SOLID = "linear-gradient(#000,#000)";

interface Layer {
  image: string;
  size: string;
  at: string;
  op: "add" | "subtract";
}

/**
 * The mask for a cutout card, as one CSS rule on the badge's parent. Layers are listed top first:
 *   1. the window where the seated element shows (added back),
 *   2. the whole card plus a bleed for its shadow,
 *   3. the cut (subtracted) with fillets where it meets the card edges.
 * Every length is a custom property (plain numbers, in px), so --su-corner-size and friends can resize it from CSS.
 * The cut is concentric with the seated element (its radius plus the gap), so the gap is even along the curve.
 */
function cutoutRule(key: string, corner: CornerBadgeCorner, rounded: boolean, d: { size: number; gap: number; fillet: number; radius: number }) {
  const h = corner.endsWith("left") ? "left" : "right";
  const v = corner.startsWith("top") ? "top" : "bottom";
  const place = (x: string, y: string) => `${h} ${px(x)} ${v} ${px(y)}`;
  const disc = (cx: string, cy: string, r: string) => `radial-gradient(circle at ${place(cx, cy)},#000 calc(${px(r)} - .5px),transparent ${px(r)})`;
  const hole = (cx: string, cy: string, r: string) => `radial-gradient(circle at ${place(cx, cy)},transparent calc(${px(r)} - .5px),#000 ${px(r)})`;
  const layers: Layer[] = [];
  const push = (image: string, w: string, hh: string, x: string, y: string, op: Layer["op"] = "add") => layers.push({ image, size: `${px(w)} ${px(hh)}`, at: place(x, y), op });

  // 1. The window. --_s: seated size, --_r: seated radius.
  if (rounded) {
    push(SOLID, "var(--_s) - 2 * var(--_r)", "var(--_s)", "var(--_r)", "0");
    push(SOLID, "var(--_s)", "var(--_s) - 2 * var(--_r)", "0", "var(--_r)");
    const far = "var(--_s) - var(--_r)";
    for (const [x, y, cx, cy] of [
      ["0", "0", "var(--_r)", "var(--_r)"],
      [far, "0", "0", "var(--_r)"],
      ["0", far, "var(--_r)", "0"],
      [far, far, "0", "0"],
    ])
      push(disc(cx, cy, "var(--_r)"), "var(--_r)", "var(--_r)", x, y);
  } else {
    push(disc("var(--_r)", "var(--_r)", "var(--_r)"), "var(--_s)", "var(--_s)", "0", "0");
  }

  // 2. The card and its bleed.
  layers.push({ image: SOLID, size: `calc(100% + ${BLEED * 2}px) calc(100% + ${BLEED * 2}px)`, at: `${-BLEED}px ${-BLEED}px`, op: "subtract" });

  // 3. The cut. --_c: cut radius, --_f: fillet radius, --_fx / --_fy: where the fillets sit (circle).
  if (rounded) {
    const edge = "var(--_s) + var(--_g)";
    const arm = "var(--_s) - var(--_r)";
    push(SOLID, `${edge} + ${BLEED}`, `${arm} + ${BLEED}`, `-${BLEED}`, `-${BLEED}`);
    push(SOLID, `${arm} + ${BLEED}`, `${edge} + ${BLEED}`, `-${BLEED}`, `-${BLEED}`);
    push(disc("0", "0", "var(--_c)"), "var(--_c)", "var(--_c)", arm, arm);
    push(hole("var(--_f)", "var(--_f)", "var(--_f)"), "var(--_f)", "var(--_f)", edge, "0");
    push(hole("var(--_f)", "var(--_f)", "var(--_f)"), "var(--_f)", "var(--_f)", "0", edge);
  } else {
    push(disc(`var(--_r) + ${BLEED}`, `var(--_r) + ${BLEED}`, "var(--_c)"), `var(--_r) + var(--_c) + ${BLEED}`, `var(--_r) + var(--_c) + ${BLEED}`, `-${BLEED}`, `-${BLEED}`);
    push(hole("var(--_fx)", "var(--_f)", "var(--_f)"), "var(--_fx)", "var(--_fy)", "0", "0");
    push(hole("var(--_f)", "var(--_fx)", "var(--_f)"), "var(--_fy)", "var(--_fx)", "0", "0");
  }

  const radius = rounded ? `var(--su-corner-radius,${d.radius})` : "calc(var(--_s) / 2)";
  const fillet = rounded ? `min(var(--su-corner-fillet,${d.fillet}),calc(var(--_s) - var(--_r)))` : `var(--su-corner-fillet,${d.fillet})`;
  return `*:has(> [data-su-corner="${key}"]){
--_s:var(--su-corner-size,${d.size});--_g:var(--su-corner-gap,${d.gap});--_r:${radius};--_f:${fillet};--_c:calc(var(--_r) + var(--_g));
--_fx:calc(var(--_r) + sqrt(pow(var(--_c) + var(--_f),2) - pow(var(--_r) - var(--_f),2)));
--_fy:calc(var(--_r) - var(--_c) * (var(--_r) - var(--_f)) / (var(--_c) + var(--_f)));
mask-image:${layers.map((l) => l.image).join(",")};
mask-size:${layers.map((l) => l.size).join(",")};
mask-position:${layers.map((l) => l.at).join(",")};
mask-composite:${layers.map((l, i) => (i === 0 ? "add" : l.op)).join(",")};
mask-repeat:no-repeat;mask-origin:border-box;mask-clip:no-clip}`;
}

const FILL = `.su-corner-fill{--_on-destructive:#fff}.dark .su-corner-fill{--_on-destructive:var(--background)}.su-corner-fill{background:var(--su-corner-bg,var(--_cb));background-size:var(--_canvas) var(--_canvas);background-position:var(--_x) var(--_y);background-repeat:no-repeat}`;

export function CornerBadge({ variant = "tab", corner = "top-right", size = 48, fillet, radius, tone = "primary", shape = "circle", gap = 4, src, alt = "", className, style, children, ...rest }: CornerBadgeProps) {
  const top = corner.startsWith("top");
  const left = corner.endsWith("left");
  const pin = cn("absolute z-10 flex items-center justify-center", top ? "top-0" : "bottom-0", left ? "left-0" : "right-0");

  if (variant === "cutout") {
    const rounded = shape === "rounded";
    const d = { size, gap, fillet: fillet ?? 16, radius: radius ?? Math.round(size * 0.25) };
    const key = `${corner}-${size}-${gap}-${d.fillet}-${d.radius}-${shape}`;
    const side = px(`var(--su-corner-size,${size})`);
    return (
      <div data-su-corner={key} className={cn(pin, "text-[13px] font-semibold", className)} style={{ width: side, height: side, ...style }} {...rest}>
        <style href={`su-corner-${key}`} precedence="default">
          {cutoutRule(key, corner, rounded, d)}
        </style>
        {(src || children) && (
          <span
            className={cn("relative flex size-full items-center justify-center overflow-hidden bg-muted text-foreground", !rounded && "rounded-full")}
            style={rounded ? { borderRadius: px(`var(--su-corner-radius,${d.radius})`) } : undefined}
          >
            {src ? (
              // eslint-disable-next-line @next/next/no-img-element -- must work outside Next.js
              <img src={src} alt={alt} loading="lazy" decoding="async" className="size-full object-cover" />
            ) : (
              children
            )}
          </span>
        )}
      </div>
    );
  }

  const f = fillet ?? Math.round(size * 0.4);
  const inner = radius ?? f;
  // The tab and both fillets paint one shared canvas (tab + fillet on each axis), each offset to its own place in it.
  const offset = (x: number, y: number) => ({ "--_x": `${-x}px`, "--_y": `${-y}px` }) as CSSProperties;
  const v = top ? "bottom" : "top";
  const hz = left ? "right" : "left";
  const mask = `radial-gradient(circle at ${v} ${hz},transparent ${f - 0.5}px,#000 ${f}px)`;
  const outerKey = `border${top ? "Top" : "Bottom"}${left ? "Left" : "Right"}Radius`;
  const innerKey = `border${top ? "Bottom" : "Top"}${left ? "Right" : "Left"}Radius`;
  const [bg, fg] = TONES[tone] ?? TONES.primary;
  return (
    <div
      className={cn("su-corner-fill", pin, "text-[12px] font-semibold", className)}
      style={
        {
          width: size,
          height: size,
          color: `var(--su-corner-fg,${fg})`,
          "--_cb": bg,
          "--_canvas": `${size + f}px`,
          [outerKey]: "inherit",
          [innerKey]: inner,
          ...offset(left ? 0 : f, top ? 0 : f),
          ...style,
        } as CSSProperties
      }
      {...rest}
    >
      <style href="su-corner-badge" precedence="default">
        {FILL}
      </style>
      {/* Fillet along the horizontal card edge, beside the tab. */}
      <span
        aria-hidden="true"
        className="su-corner-fill pointer-events-none absolute"
        style={{ width: f, height: f, [top ? "top" : "bottom"]: 0, [left ? "left" : "right"]: "100%", mask, WebkitMask: mask, ...offset(left ? size : 0, top ? 0 : size) }}
      />
      {/* Fillet along the vertical card edge, below or above the tab. */}
      <span
        aria-hidden="true"
        className="su-corner-fill pointer-events-none absolute"
        style={{ width: f, height: f, [left ? "left" : "right"]: 0, [top ? "top" : "bottom"]: "100%", mask, WebkitMask: mask, ...offset(left ? 0 : size, top ? size : 0) }}
      />
      {children}
    </div>
  );
}

export default CornerBadge;
