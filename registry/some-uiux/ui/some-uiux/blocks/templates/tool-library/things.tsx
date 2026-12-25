/** @registry part-of="template-tool-library" */
/* Every thing on the wall, drawn once. `out` paints the same drawing in one colour, which is the outline it leaves behind. */
import type { ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { ArtId } from "./tool-library-data";

const C = { steel: "var(--t-steel)", lo: "var(--t-steel-lo)", dark: "var(--t-dark)", yellow: "var(--t-yellow)", blue: "var(--t-blue)", green: "var(--t-green)", leaf: "var(--t-leaf)", wood: "var(--t-wood)", woodLo: "var(--t-wood-lo)", orange: "var(--t-orange)", white: "var(--t-white)", glow: "var(--t-glow)" };
const teeth = (x: number, y: number, n: number, w: number, h: number) => Array.from({ length: n }, (_, i) => `M${x + i * w} ${y}l${w / 2} ${h}l${w / 2} ${-h}z`).join("");
const LINE = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** `w` and `h` are hooks across and down; the drawing is `box` units wide and high. */
export const ART: Record<ArtId, { w: number; h: number; box: [number, number]; draw: ReactNode }> = {
  drill: {
    w: 2,
    h: 2,
    box: [200, 150],
    draw: (
      <>
        <path d="M130 76h14v44a7 7 0 0 1-14 0z" fill={C.dark} />
        <path d="M174 50h24v8h-24z" fill={C.steel} />
        <path d="M148 40h16l12 8v12l-12 8h-16z" fill={C.dark} />
        <path d="M34 28H138q14 0 14 14v24q0 14-14 14H98l-9 46H50l10-46H40q-20 0-20-20V44q0-16 14-16z" fill={C.yellow} />
        <path d="M63 86h31l-7 38H55z" fill={C.dark} />
        <path d="M40 122h62a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H40a6 6 0 0 1-6-6v-10a6 6 0 0 1 6-6z" fill={C.dark} />
        <path d="M96 84h10v16q-8 2-13 0z" fill={C.orange} />
        <path d="M34 42v24M44 42v24M54 42v24" stroke={C.dark} strokeWidth="4" {...LINE} />
        <path d="M78 46h50" stroke={C.dark} strokeWidth="7" {...LINE} />
      </>
    ),
  },
  level: {
    w: 3,
    h: 1,
    box: [300, 56],
    draw: (
      <>
        <path d="M10 10h280v36H10z" fill={C.blue} />
        <path d="M4 8h14v40H4zM282 8h14v40h-14z" fill={C.dark} />
        <path d="M128 17h44v22h-44z" fill={C.glow} />
        <path d="M44 18h20v20H44zM236 18h20v20h-20z" fill={C.glow} />
        <path d="M143 17v22M157 17v22" stroke={C.dark} strokeWidth="2.5" {...LINE} />
        <path d="M146 24h8v8h-8z" fill={C.white} />
      </>
    ),
  },
  finder: {
    w: 1,
    h: 2,
    box: [100, 150],
    draw: (
      <>
        <path d="M36 10h28q16 0 16 18v84q0 28-30 28T20 112V28q0-18 16-18z" fill={C.orange} />
        <path d="M32 24h36v30H32z" fill={C.dark} />
        <path d="M40 46v-6M47 46V36M54 46V32M61 46V42" stroke={C.glow} strokeWidth="4" {...LINE} />
        <circle cx="50" cy="76" r="10" fill={C.white} />
        <path d="M34 104q16 16 32 0" stroke={C.dark} strokeWidth="6" {...LINE} />
      </>
    ),
  },
  ladder: {
    w: 2,
    h: 3,
    box: [200, 250],
    draw: (
      <>
        <path d="M84 16L66 226M116 16L134 226" stroke={C.lo} strokeWidth="8" {...LINE} />
        <path d="M70 16L36 238M130 16L164 238" stroke={C.steel} strokeWidth="11" {...LINE} />
        <path d="M62 66H138M55 108H145M48 150H152M42 192H158" stroke={C.steel} strokeWidth="13" {...LINE} />
        <path d="M58 6h84v18H58z" fill={C.orange} />
        <path d="M28 232h16v12H28zM156 232h16v12h-16z" fill={C.dark} />
      </>
    ),
  },
  saw: {
    w: 3,
    h: 1,
    box: [300, 80],
    draw: (
      <>
        <path d="M6 24L214 6V66H6z" fill={C.steel} />
        <path d={teeth(6, 65, 26, 8, 7)} fill={C.steel} />
        <path fillRule="evenodd" d="M204 6h58q28 0 28 28t-28 38h-46q-14-6-8-20t-4-46zM236 24q-10 2-8 14t10 16h18q12-4 12-16t-12-14z" fill={C.wood} />
        <circle cx="216" cy="20" r="4" fill={C.dark} />
        <circle cx="222" cy="58" r="4" fill={C.dark} />
      </>
    ),
  },
  sander: {
    w: 2,
    h: 1,
    box: [200, 100],
    draw: (
      <>
        <path d="M146 26h42q10 0 10 12v14q0 12-10 12h-42z" fill={C.dark} />
        <path d="M44 66V34Q44 8 74 8h48q30 0 30 26v32z" fill={C.blue} />
        <path d="M66 18h60q8 0 8 8H58q0-8 8-8z" fill={C.dark} />
        <path d="M30 66h132v12H30z" fill={C.dark} />
        <path d="M30 80h132v9H30z" fill={C.wood} />
        <circle cx="66" cy="48" r="6" fill={C.orange} />
      </>
    ),
  },
  tent: {
    w: 3,
    h: 2,
    box: [300, 160],
    draw: (
      <>
        <path d="M96 20L8 150M240 34L294 150" stroke={C.woodLo} strokeWidth="4" {...LINE} />
        <path d="M96 18L238 32L278 146H168z" fill={C.green} />
        <path d="M96 18L172 146H26z" fill={C.leaf} />
        <path d="M96 54L124 146H70z" fill={C.dark} />
        <path d="M96 54L70 146H48q34-36 48-92z" fill={C.yellow} />
        <path d="M200 66l36 5 10 26-40-4z" fill={C.dark} />
      </>
    ),
  },
  stove: {
    w: 2,
    h: 1,
    box: [200, 100],
    draw: (
      <>
        <path d="M14 6h172v42H14z" fill={C.green} />
        <path d="M26 14h148v26H26z" fill={C.leaf} />
        <path d="M8 56h184v34H8z" fill={C.green} />
        <path d="M30 48h52v8H30zM118 48h52v8h-52z" fill={C.dark} />
        <circle cx="56" cy="74" r="8" fill={C.white} />
        <circle cx="144" cy="74" r="8" fill={C.white} />
        <path d="M86 70h28v8H86z" fill={C.dark} />
      </>
    ),
  },
  coolbox: {
    w: 2,
    h: 2,
    box: [200, 150],
    draw: (
      <>
        <path d="M36 46V26q0-14 14-14h100q14 0 14 14v20" stroke={C.dark} strokeWidth="9" {...LINE} />
        <path d="M22 62h156l-8 74q-1 8-9 8H39q-8 0-9-8z" fill={C.blue} />
        <path d="M22 42h156q8 0 8 8v14H14V50q0-8 8-8z" fill={C.white} />
        <path d="M88 60h24v14H88z" fill={C.dark} />
        <path d="M46 88v34M154 88v34" stroke={C.white} strokeWidth="6" {...LINE} />
      </>
    ),
  },
  press: {
    w: 2,
    h: 3,
    box: [200, 250],
    draw: (
      <>
        <path d="M44 224L30 246M156 224L170 246" stroke={C.dark} strokeWidth="11" {...LINE} />
        <path d="M94 8h12v112H94z" fill={C.steel} />
        <path d="M94 22l12 5M94 34l12 5M94 82l12 5M94 94l12 5" stroke={C.lo} strokeWidth="3" {...LINE} />
        <path d="M34 14H166" stroke={C.wood} strokeWidth="11" {...LINE} />
        <path d="M30 60V220M170 60V220" stroke={C.dark} strokeWidth="11" {...LINE} />
        <path d="M22 54h156v18H22z" fill={C.dark} />
        <path d="M62 104h76v14H62z" fill={C.woodLo} />
        <path d="M48 122h15v78H48zM66 122h15v78H66zM84 122h15v78H84zM102 122h15v78h-15zM120 122h15v78h-15zM138 122h14v78h-14z" fill={C.wood} />
        <path d="M44 136h112v8H44zM44 178h112v8H44z" fill={C.dark} />
        <path d="M24 202h152v18H24z" fill={C.green} />
        <path d="M92 220h16l-3 14H95z" fill={C.green} />
      </>
    ),
  },
  crusher: {
    w: 2,
    h: 2,
    box: [200, 150],
    draw: (
      <>
        <path d="M42 126L30 146M130 126L142 146" stroke={C.dark} strokeWidth="10" {...LINE} />
        <path d="M20 10H152L122 78H50z" fill={C.wood} />
        <path d="M14 6h144v12H14z" fill={C.woodLo} />
        <path d="M42 76h88v50H42z" fill={C.green} />
        <circle cx="86" cy="101" r="15" fill={C.dark} />
        <path d="M130 100H156" stroke={C.steel} strokeWidth="8" {...LINE} />
        <path d="M156 100L182 62" stroke={C.steel} strokeWidth="9" {...LINE} />
        <path d="M176 50h16v22h-16z" fill={C.orange} />
      </>
    ),
  },
  pan: {
    w: 2,
    h: 1,
    box: [200, 100],
    draw: (
      <>
        <path d="M22 34Q100-22 178 34" stroke={C.dark} strokeWidth="7" {...LINE} />
        <path d="M18 36h164l-18 50q-3 8-12 8H48q-9 0-12-8z" fill={C.orange} />
        <path d="M10 30h180v11H10z" fill={C.yellow} />
        <path d="M44 56l10 26" stroke={C.yellow} strokeWidth="6" {...LINE} />
      </>
    ),
  },
  sewing: {
    w: 2,
    h: 2,
    box: [200, 150],
    draw: (
      <>
        <path d="M126 14h12V4h-12z" fill={C.orange} />
        <path d="M12 116h176v26H12z" fill={C.woodLo} />
        <path d="M22 26q0-12 12-12h118q24 0 24 24v80h-40V66H60v22H28V60q-6-4-6-12z" fill={C.green} />
        <path d="M40 88h8v16h-8z" fill={C.steel} />
        <path d="M44 102v12" stroke={C.steel} strokeWidth="4" {...LINE} />
        <path d="M26 110h52v7H26z" fill={C.steel} />
        <circle cx="184" cy="50" r="14" fill={C.dark} />
        <path d="M70 40h64" stroke={C.yellow} strokeWidth="6" {...LINE} />
        <circle cx="156" cy="92" r="8" fill={C.white} />
      </>
    ),
  },
  carpet: {
    w: 2,
    h: 3,
    box: [200, 250],
    draw: (
      <>
        <path d="M146 18L118 118" stroke={C.dark} strokeWidth="11" {...LINE} />
        <path d="M128 12h36v14h-36z" fill={C.dark} />
        <path d="M84 84h62q10 0 9 10l-13 110H66L74 94q1-10 10-10z" fill={C.blue} />
        <path d="M88 100h48l-5 44H84z" fill={C.white} />
        <path d="M87 124h45l-2 20H84z" fill={C.steel} />
        <path d="M46 200h108q14 0 14 14v18H32v-12q0-20 14-20z" fill={C.blue} />
        <path d="M24 230h64v12H24z" fill={C.dark} />
        <circle cx="146" cy="228" r="17" fill={C.dark} />
        <circle cx="146" cy="228" r="6" fill={C.steel} />
      </>
    ),
  },
  hedge: {
    w: 3,
    h: 1,
    box: [300, 80],
    draw: (
      <>
        <path d={`${teeth(118, 46, 14, 12, 11)}${teeth(118, 36, 14, 12, -11)}`} fill={C.lo} />
        <path d="M108 35h182q6 6 0 12H108z" fill={C.steel} />
        <path fillRule="evenodd" d="M30 14h60q28 0 32 14v28q-6 14-34 14H30Q6 70 6 42t24-28zM36 30q-12 0-12 12t12 12h22V30z" fill={C.orange} />
        <path d="M84 6h12v26H84z" fill={C.dark} />
        <path d="M98 26h14v34H98z" fill={C.dark} />
      </>
    ),
  },
  loppers: {
    w: 3,
    h: 1,
    box: [300, 80],
    draw: (
      <>
        <path d="M206 34L96 16M206 46L96 64" stroke={C.steel} strokeWidth="9" {...LINE} />
        <path d="M100 17L14 10M100 63L14 70" stroke={C.green} strokeWidth="15" {...LINE} />
        <path d="M200 30q50-26 92-6-34 6-50 20z" fill={C.steel} />
        <path d="M200 50q40 26 74 12 6-10-6-14-26 4-46-8z" fill={C.lo} />
        <circle cx="212" cy="40" r="10" fill={C.dark} />
      </>
    ),
  },
  stand: {
    w: 2,
    h: 3,
    box: [200, 250],
    draw: (
      <>
        <path d="M84 176L30 240M84 176L150 240M84 176L88 240" stroke={C.steel} strokeWidth="10" {...LINE} />
        <path d="M84 30V190" stroke={C.steel} strokeWidth="12" {...LINE} />
        <path d="M72 92h24v20H72zM70 164h28v22H70z" fill={C.dark} />
        <path d="M84 34H142" stroke={C.steel} strokeWidth="10" {...LINE} />
        <path d="M136 14h40v14h-26v14h26v14h-40z" fill={C.orange} />
        <circle cx="84" cy="32" r="13" fill={C.dark} />
        <path d="M20 234h20v10H20zM140 234h20v10h-20z" fill={C.dark} />
      </>
    ),
  },
  spanners: {
    w: 2,
    h: 2,
    box: [200, 150],
    draw: (
      <>
        <path fillRule="evenodd" d="M30 14a14 14 0 0 1 20 0v14l-5 5v50H35V33l-5-5zM36 12v14h8V12z" fill={C.steel} />
        <path d="M66 24h10v60H66zM71 24h20v-9H66v9z" fill={C.dark} />
        <path d="M98 8h8v76h-8z" fill={C.steel} />
        <path d="M94 34h16v52H94z" fill={C.yellow} />
        <circle cx="136" cy="24" r="14" fill={C.steel} />
        <circle cx="136" cy="24" r="6" fill={C.dark} />
        <path d="M131 36h10v50h-10z" fill={C.steel} />
        <path d="M160 18q14 0 14 20v48h-10V40z" fill={C.orange} />
        <path d="M10 64h180v78H10z" fill={C.blue} />
        <path d="M52 64v78M90 64v78M120 64v78M152 64v78" stroke={C.white} strokeWidth="3" strokeDasharray="6 7" {...LINE} />
        <path d="M10 64h180v8H10z" fill={C.dark} />
      </>
    ),
  },
  projector: {
    w: 2,
    h: 1,
    box: [200, 100],
    draw: (
      <>
        <path d="M26 80h20v12H26zM152 80h20v12h-20z" fill={C.dark} />
        <path d="M22 16h156q12 0 12 12v42q0 12-12 12H22q-12 0-12-12V28q0-12 12-12z" fill={C.white} />
        <circle cx="138" cy="49" r="27" fill={C.dark} />
        <circle cx="138" cy="49" r="16" fill={C.blue} />
        <circle cx="131" cy="42" r="5" fill={C.white} />
        <path d="M28 36h52M28 48h52M28 60h34" stroke={C.lo} strokeWidth="5" {...LINE} />
      </>
    ),
  },
  lights: {
    w: 3,
    h: 1,
    box: [300, 80],
    draw: (
      <>
        <path d="M4 10Q76 66 150 14T296 10" stroke={C.dark} strokeWidth="5" {...LINE} />
        {[
          [30, 27],
          [68, 38],
          [108, 32],
          [146, 17],
          [186, 13],
          [226, 17],
          [264, 15],
        ].map(([x, y]) => (
          <g key={x}>
            <path d={`M${x! - 6} ${y}h12v11h-12z`} fill={C.dark} />
            <circle cx={x} cy={y! + 21} r="12" fill={C.yellow} />
          </g>
        ))}
      </>
    ),
  },
  table: {
    w: 3,
    h: 2,
    box: [300, 150],
    draw: (
      <>
        <path d="M66 40L36 142M66 40L100 142M234 40L200 142M234 40L264 142" stroke={C.woodLo} strokeWidth="10" {...LINE} />
        <path d="M50 100H88M212 100H250" stroke={C.woodLo} strokeWidth="8" {...LINE} />
        <path d="M6 22h288v20H6z" fill={C.wood} />
        <path d="M40 32h70M140 32h40M210 32h50" stroke={C.woodLo} strokeWidth="3" {...LINE} />
      </>
    ),
  },
  washer: {
    w: 2,
    h: 3,
    box: [200, 250],
    draw: (
      <>
        <path d="M60 96V30q0-14 14-14h42q14 0 14 14v66" stroke={C.dark} strokeWidth="11" {...LINE} />
        <path d="M168 20V190" stroke={C.steel} strokeWidth="8" {...LINE} />
        <path d="M156 10h26v44h-14v26h-12z" fill={C.dark} />
        <path d="M48 92h94q12 0 12 12v96q0 14-14 14H50q-14 0-14-14v-96q0-12 12-12z" fill={C.yellow} />
        <circle cx="95" cy="138" r="29" stroke={C.dark} strokeWidth="9" fill="none" />
        <circle cx="95" cy="138" r="13" stroke={C.dark} strokeWidth="7" fill="none" />
        <path d="M60 184h70v12H60z" fill={C.dark} />
        <circle cx="48" cy="218" r="25" fill={C.dark} />
        <circle cx="48" cy="218" r="9" fill={C.steel} />
        <path d="M118 212h30v26h-30z" fill={C.dark} />
      </>
    ),
  },
  steamer: {
    w: 2,
    h: 2,
    box: [200, 150],
    draw: (
      <>
        <path d="M84 60Q150 40 128 100T168 108" stroke={C.dark} strokeWidth="8" {...LINE} />
        <path d="M34 34V22q0-10 10-10h24q10 0 10 10v12" stroke={C.dark} strokeWidth="8" {...LINE} />
        <path d="M22 40q0-10 12-10h44q12 0 12 10l10 90q0 12-12 12H24q-12 0-12-12z" fill={C.white} />
        <path d="M18 78h76l5 40H14z" fill={C.blue} />
        <path d="M134 66h54v78h-54z" fill={C.orange} />
        <path d="M146 80h30M146 96h30M146 112h30M146 128h30" stroke={C.dark} strokeWidth="4" {...LINE} />
      </>
    ),
  },
  cutter: {
    w: 3,
    h: 1,
    box: [300, 80],
    draw: (
      <>
        <path d="M8 56h284v16H8z" fill={C.green} />
        <path d="M22 30h14v28H22zM264 30h14v28h-14z" fill={C.dark} />
        <path d="M24 34H276" stroke={C.steel} strokeWidth="7" {...LINE} />
        <path d="M128 24h34v22h-34z" fill={C.dark} />
        <path d="M150 26L214 6" stroke={C.dark} strokeWidth="9" {...LINE} />
        <path d="M206 0h30v14l-30 4z" fill={C.orange} />
        <circle cx="140" cy="50" r="7" fill={C.steel} />
      </>
    ),
  },
};

/** Paints a drawing in one colour. Goes into the template's style once. */
export const SHADOW_CSS = `.su-ss-out [fill]:not([fill=none]){fill:var(--shadow)}.su-ss-out [stroke]{stroke:var(--shadow);stroke-dasharray:none}`;

/** `hang` puts it right under its hook instead of in the middle. */
export function ThingArt({ art, out, hang, className }: { art: ArtId; out?: boolean; hang?: boolean; className?: string }) {
  const { box, draw } = ART[art];
  return (
    <svg viewBox={`0 0 ${box[0]} ${box[1]}`} preserveAspectRatio={hang ? "xMidYMin" : undefined} aria-hidden="true" className={cn("block size-full overflow-visible", out && "su-ss-out", className)}>
      {draw}
    </svg>
  );
}
