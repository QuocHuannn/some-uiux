/**
 * Product pictures for the Storefront template, drawn in SVG so the template ships without photos: each product
 * kind is a flat drawing tinted with the chosen colour, shown in three views (the whole thing, a close-up and the
 * thing on a plinth). The backdrop mixes the colour into the theme's muted tone, so it reads in light and dark.
 * Replace `ProductArt` with your own <img> when you have photography: products take an `images` map too.
 */
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

export type ProductKind = "mug" | "tote" | "tee" | "beanie" | "backpack" | "candle" | "carafe" | "notebook" | "cap" | "planter" | "throw" | "bottle";
export type ArtView = "front" | "detail" | "scene";

export const ART_VIEWS: ArtView[] = ["front", "detail", "scene"];
export const VIEW_LABEL: Record<ArtView, string> = { front: "Front", detail: "Close-up", scene: "On a plinth" };

/* ── Colour helpers: shades of the product colour, computed so the drawing needs one hex ── */

function rgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: string, b: string, t: number) {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
  return `#${c(r1, r2)}${c(g1, g2)}${c(b1, b2)}`;
}
const dk = (c: string, t: number) => mix(c, "#141210", t);
const lt = (c: string, t: number) => mix(c, "#ffffff", t);
/** Relative lightness 0..1, to pick a light or dark line on top of the colour. */
function luma(hex: string) {
  const [r, g, b] = rgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

const LEAF = "#5d8a5a";
const WOOD = "#b98b5e";
const METAL = "#c8c2b4";
const PAPER = "#f3eee4";

/* ── Drawings, each in a 200 × 200 box, standing on y = 156 ── */

type Draw = (c: string) => ReactNode;

const DRAW: Record<ProductKind, Draw> = {
  mug: (c) => (
    <>
      <path d="M134 90c20 0 24 10 24 20s-7 22-24 22" fill="none" stroke={dk(c, 0.14)} strokeWidth="11" strokeLinecap="round" />
      <path d="M64 72h72v64c0 11-9 20-20 20H84c-11 0-20-9-20-20z" fill={c} />
      <path d="M116 72h20v64c0 11-9 20-20 20h-8c6-4 8-11 8-20z" fill={dk(c, 0.1)} />
      <rect x="73" y="82" width="7" height="58" rx="3.5" fill="#fff" opacity=".22" />
      <ellipse cx="100" cy="72" rx="36" ry="9" fill={lt(c, 0.14)} />
      <ellipse cx="100" cy="73" rx="31" ry="6.5" fill={dk(c, 0.3)} />
    </>
  ),
  tote: (c) => (
    <>
      <path d="M76 86c0-46 48-46 48 0" fill="none" stroke={dk(c, 0.26)} strokeWidth="6" strokeLinecap="round" />
      <path d="M58 84h84l-4 72H62z" fill={c} />
      <path d="M122 84h20l-4 72h-20z" fill={dk(c, 0.08)} />
      <path d="M82 118V84c0-34 36-34 36 0v34" fill="none" stroke={dk(c, 0.1)} strokeWidth="7" strokeLinejoin="round" />
      <path d="M82 118V86M118 118V86" stroke={dk(c, 0.22)} strokeWidth="1" strokeDasharray="2.5 2.5" />
      <rect x="74" y="124" width="52" height="24" rx="3" fill={dk(c, 0.06)} />
      <path d="M62 92h76" stroke={dk(c, 0.18)} strokeWidth="1.5" strokeDasharray="3 3" />
    </>
  ),
  tee: (c) => (
    <>
      <path d="M76 50 56 58 38 84l18 12 10-8v68h68V88l10 8 18-12-18-26-20-8c-4 10-14 16-24 16s-20-6-24-16z" fill={c} />
      <path d="M134 88v68h-16V70c6-4 10-10 12-18l14 6 18 26-18 12z" fill={dk(c, 0.07)} />
      <path d="M76 50c4 10 14 16 24 16s20-6 24-16" fill="none" stroke={dk(c, 0.22)} strokeWidth="5" strokeLinecap="round" />
      <path d="M66 88v12M134 88v12" stroke={dk(c, 0.16)} strokeWidth="1.5" />
      <path d="M86 112c6 14 4 28 2 40" stroke={dk(c, 0.1)} strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  ),
  beanie: (c) => (
    <>
      <circle cx="100" cy="52" r="13" fill={lt(c, 0.1)} />
      <circle cx="104" cy="49" r="5" fill="#fff" opacity=".18" />
      <path d="M60 122c0-42 18-62 40-62s40 20 40 62z" fill={c} />
      <path d="M118 66c14 10 22 28 22 56h-16c0-26-2-44-6-56z" fill={dk(c, 0.08)} />
      {[76, 88, 100, 112, 124].map((x) => (
        <path key={x} d={`M${x} 118c0-20 ${(x - 100) * 0.3} -40 ${(100 - x) * 0.25} -54`} stroke={dk(c, 0.12)} strokeWidth="1.5" fill="none" />
      ))}
      <rect x="54" y="114" width="92" height="36" rx="9" fill={dk(c, 0.06)} />
      {[62, 70, 78, 86, 94, 102, 110, 118, 126, 134].map((x) => (
        <path key={x} d={`M${x} 119v26`} stroke={dk(c, 0.18)} strokeWidth="2" strokeLinecap="round" />
      ))}
    </>
  ),
  backpack: (c) => (
    <>
      <path d="M88 60c0-14 24-14 24 0" fill="none" stroke={dk(c, 0.25)} strokeWidth="5" />
      <rect x="62" y="58" width="76" height="98" rx="24" fill={c} />
      <path d="M120 60c10 4 18 14 18 26v46c0 13-11 24-24 24h-4c6-6 10-14 10-24z" fill={dk(c, 0.08)} />
      <path d="M62 86c0-18 16-28 38-28s38 10 38 28v6H62z" fill={dk(c, 0.1)} />
      <rect x="72" y="106" width="56" height="42" rx="12" fill={dk(c, 0.06)} />
      <path d="M78 116h44" stroke={dk(c, 0.25)} strokeWidth="2" strokeLinecap="round" />
      <rect x="94" y="88" width="12" height="12" rx="2" fill={METAL} />
      <rect x="114" y="112" width="5" height="9" rx="1.5" fill={METAL} />
    </>
  ),
  candle: (c) => (
    <>
      <path d="M100 52v12" stroke="#3b3631" strokeWidth="2" strokeLinecap="round" />
      <path d="M100 34c6 7 7 13 0 19-7-6-6-12 0-19z" fill="#f1a43c" />
      <path d="M100 42c3 4 3 7 0 10-3-3-3-6 0-10z" fill="#ffd98a" />
      <rect x="68" y="68" width="64" height="88" rx="12" fill={lt(c, 0.15)} />
      <rect x="72" y="72" width="56" height="80" rx="9" fill={c} />
      <ellipse cx="100" cy="72" rx="28" ry="5" fill={lt(c, 0.25)} />
      <rect x="76" y="100" width="48" height="32" rx="3" fill={PAPER} />
      <path d="M86 111h28M90 120h20" stroke="#8a8174" strokeWidth="2" strokeLinecap="round" />
      <rect x="74" y="76" width="6" height="70" rx="3" fill="#fff" opacity=".28" />
    </>
  ),
  carafe: (c) => (
    <>
      <rect x="88" y="34" width="24" height="12" rx="3" fill={WOOD} />
      <path d="M88 46h24v24c0 6 28 18 28 52v18c0 9-7 16-16 16H76c-9 0-16-7-16-16v-18c0-34 28-46 28-52z" fill={c} opacity=".5" />
      <path d="M62 120h76v20c0 9-7 16-16 16H78c-9 0-16-7-16-16z" fill={c} opacity=".75" />
      <path d="M88 46h24v24c0 6 28 18 28 52v18c0 9-7 16-16 16H76c-9 0-16-7-16-16v-18c0-34 28-46 28-52z" fill="none" stroke={dk(c, 0.35)} strokeWidth="2" />
      <path d="M72 108c4-14 12-22 18-26" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".4" fill="none" />
    </>
  ),
  notebook: (c) => (
    <g transform="rotate(-6 100 100)">
      <rect x="70" y="46" width="70" height="110" rx="5" fill={PAPER} />
      <rect x="64" y="44" width="72" height="112" rx="6" fill={c} />
      <rect x="64" y="44" width="12" height="112" rx="4" fill={dk(c, 0.14)} />
      <rect x="86" y="62" width="38" height="20" rx="2" fill={luma(c) > 0.6 ? dk(c, 0.12) : lt(c, 0.75)} />
      <rect x="122" y="44" width="5" height="112" fill={dk(c, 0.32)} />
    </g>
  ),
  cap: (c) => (
    <>
      <path d="M50 124c0-38 24-60 52-60s50 22 50 60z" fill={c} />
      <path d="M118 66c20 6 34 26 34 58h-18c0-26-6-46-16-58z" fill={dk(c, 0.08)} />
      <path d="M102 64c-6 16-8 38-6 60" stroke={dk(c, 0.18)} strokeWidth="1.5" fill="none" />
      <circle cx="102" cy="62" r="4" fill={dk(c, 0.15)} />
      <circle cx="80" cy="92" r="2.5" fill={dk(c, 0.3)} />
      <path d="M50 122c34-4 82-2 124 10-8 10-40 14-70 12-24-2-44-6-54-10z" fill={dk(c, 0.12)} />
      <path d="M50 122c40-2 84 2 124 10" stroke={dk(c, 0.25)} strokeWidth="1.5" fill="none" />
    </>
  ),
  planter: (c) => (
    <>
      <path d="M100 94c-4-22-20-34-36-34 2 18 14 32 36 34z" fill={LEAF} />
      <path d="M100 94c2-26 16-42 34-46 0 22-12 40-34 46z" fill={dk(LEAF, 0.15)} />
      <path d="M100 94c-2-20 2-40 0-58 8 14 10 34 0 58z" fill={lt(LEAF, 0.12)} />
      <path d="M68 104h64l-8 52H76z" fill={c} />
      <path d="M114 104h18l-8 52h-16z" fill={dk(c, 0.1)} />
      <rect x="60" y="92" width="80" height="14" rx="3" fill={lt(c, 0.08)} />
      <rect x="60" y="102" width="80" height="4" fill={dk(c, 0.12)} />
    </>
  ),
  throw: (c) => (
    <>
      <rect x="50" y="122" width="100" height="34" rx="8" fill={dk(c, 0.06)} />
      <rect x="50" y="96" width="100" height="32" rx="8" fill={c} />
      <rect x="50" y="70" width="100" height="32" rx="8" fill={lt(c, 0.06)} />
      {[70, 96, 122].map((y) => (
        <g key={y} stroke={luma(c) > 0.6 ? dk(c, 0.2) : lt(c, 0.35)} strokeWidth="2">
          <path d={`M50 ${y + 11}h100`} />
          <path d={`M50 ${y + 18}h100`} opacity=".6" />
        </g>
      ))}
      {[56, 64, 72, 80, 88].map((y) => (
        <path key={y} d={`M150 ${y + 18}h6`} stroke={dk(c, 0.2)} strokeWidth="2" strokeLinecap="round" />
      ))}
    </>
  ),
  bottle: (c) => (
    <>
      <path d="M92 40c0-6 16-6 16 0" fill="none" stroke={dk(c, 0.45)} strokeWidth="4" />
      <rect x="86" y="44" width="28" height="20" rx="6" fill={dk(c, 0.45)} />
      <rect x="80" y="62" width="40" height="94" rx="18" fill={c} />
      <path d="M106 64c8 2 14 10 14 20v54c0 10-8 18-18 18h-4c6-4 8-10 8-18z" fill={dk(c, 0.1)} />
      <rect x="80" y="112" width="40" height="10" fill={dk(c, 0.08)} />
      <rect x="86" y="72" width="6" height="64" rx="3" fill="#fff" opacity=".25" />
    </>
  ),
};

/** Where the close-up looks: a square inside the 200 × 200 box. */
const DETAIL: Record<ProductKind, string> = {
  mug: "48 46 110 110",
  tote: "50 64 104 104",
  tee: "46 32 108 108",
  beanie: "46 52 104 104",
  backpack: "48 60 104 104",
  candle: "46 30 108 108",
  carafe: "44 32 112 112",
  notebook: "48 40 112 112",
  cap: "52 50 112 112",
  planter: "46 30 108 108",
  throw: "64 58 100 100",
  bottle: "52 36 96 96",
};

export interface ProductArtProps {
  kind: ProductKind;
  /** The product colour as a hex. */
  color: string;
  view?: ArtView;
  /** An accessible name. Without it the picture is decorative. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** A product picture: the drawing of `kind` in `color` on a backdrop tinted by the same colour. */
export function ProductArt({ kind, color, view = "front", label, className, style }: ProductArtProps) {
  const draw = DRAW[kind];
  // A pale product would vanish into the muted tone, so its backdrop takes a little of the foreground.
  const base = luma(color) > 0.78 ? "color-mix(in oklab, var(--foreground) 8%, var(--muted))" : "var(--muted)";
  const backdrop = `color-mix(in oklab, ${color} ${view === "detail" ? 22 : 14}%, ${base})`;
  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("relative isolate overflow-hidden", className)}
      style={{ background: backdrop, ...style }}
    >
      {view === "scene" && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[34%]"
          style={{ background: `color-mix(in oklab, ${color} 10%, color-mix(in oklab, var(--foreground) 7%, var(--muted)))` }}
        />
      )}
      <svg viewBox={view === "detail" ? DETAIL[kind] : view === "front" ? "22 22 156 156" : "0 0 200 200"} className="relative block size-full" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
        {view === "scene" ? (
          <g transform="translate(30 22) scale(.7)">
            <ellipse cx="100" cy="212" rx="78" ry="10" fill="#000" opacity=".12" />
            <rect x="26" y="156" width="148" height="56" rx="4" className="fill-white/60 dark:fill-white/12" />
            <rect x="26" y="156" width="148" height="8" rx="2" fill="#fff" opacity=".22" />
            {draw(color)}
          </g>
        ) : (
          <>
            <ellipse cx="100" cy="157" rx="48" ry="6" fill="#000" opacity=".1" />
            {draw(color)}
          </>
        )}
      </svg>
    </div>
  );
}

/**
 * The front view as one self-contained <svg> with a fixed light backdrop, for places that need a picture file
 * rather than a node (an <img src>, e.g. through a data URL). It cannot follow the theme, like a photo.
 */
export function ProductArtSvg({ kind, color, size = 200 }: { kind: ProductKind; color: string; size?: number }) {
  const backdrop = mix(color, luma(color) > 0.78 ? "#e2ded6" : "#f1efea", 0.84);
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="22 22 156 156">
      <rect x="22" y="22" width="156" height="156" fill={backdrop} />
      <ellipse cx="100" cy="157" rx="48" ry="6" fill="#000" opacity=".1" />
      {DRAW[kind](color)}
    </svg>
  );
}
