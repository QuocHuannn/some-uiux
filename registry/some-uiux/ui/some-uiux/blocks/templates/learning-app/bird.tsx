"use client";
/** @registry part-of="template-learning-app" */
/** A bird in profile, put together from a few shapes and its own colours. The bill opens while it sings. */
import { useId } from "react";
import { cn } from "@/lib/some-uiux/utils";

export interface BirdLook {
  shape: "round" | "slim" | "wren" | "thrush" | "dove" | "cuckoo";
  back: string;
  belly: string;
  breast: string;
  wing: string;
  bill: string;
  /** Cheeks, or the whole face for a robin. */
  face?: string;
  cap?: string;
  /** A stripe through the eye. */
  stripe?: string;
  /** A pale line over the eye. */
  brow?: string;
  /** A ring round the eye. */
  ring?: string;
  /** Spots on the breast, bars on the belly, a tie down the middle. */
  spots?: string;
  bars?: string;
  tie?: string;
  /** A flash on the wing. */
  patch?: string;
  /** A half ring on the neck. */
  collar?: string;
}

interface Shape {
  body: string;
  tail: string;
  wing: string;
  /** Centre of the head and its radius. */
  head: [number, number, number];
  legs: string;
  /** Length of the bill. */
  bill: number;
}

const SHAPES: Record<BirdLook["shape"], Shape> = {
  round: { body: "M112 20c17 0 28 11 28 27 0 8-2 13-3 20-2 21-20 35-44 35-25 0-46-13-60-30 14-4 26-14 36-26 11-14 23-26 43-26z", tail: "M46 62 6 86l3 9 46-13z", wing: "M96 52c-18 0-36 12-58 24 14 12 42 16 56 4 10-9 12-22 2-28z", head: [114, 45, 25], legs: "M86 100v14m14-15v15", bill: 13 },
  slim: { body: "M114 24c14 0 24 9 25 23 0 7-3 12-6 19-7 17-24 29-46 29-22 0-42-10-56-23 14-4 26-12 37-23 12-12 26-25 46-25z", tail: "M44 62 0 84l3 9 50-11z", wing: "M98 52c-20 1-40 13-64 23 16 9 46 11 60 0 9-8 12-19 4-23z", head: [115, 46, 22], legs: "M84 94v20m14-21v21", bill: 14 },
  wren: { body: "M112 30c16 0 26 10 26 25 0 8-3 12-4 18-4 17-19 28-40 28-22 0-42-12-54-28 10-4 20-10 30-20 12-12 24-23 42-23z", tail: "M52 72 30 26l10-4 26 38z", wing: "M96 58c-17 1-32 10-52 18 13 11 38 14 51 4 9-7 10-19 1-22z", head: [113, 52, 23], legs: "M86 99v15m14-16v16", bill: 16 },
  thrush: { body: "M118 14c16 0 26 10 27 25 0 9-4 16-7 26-7 22-26 36-50 36-26 0-48-12-64-28 16-5 30-15 42-29 13-15 29-30 52-30z", tail: "M42 62 0 92l5 9 50-16z", wing: "M100 48c-22 1-44 14-70 28 18 12 50 14 66 1 11-9 14-25 4-29z", head: [120, 38, 24], legs: "M84 99v15m15-16v16", bill: 18 },
  dove: { body: "M122 16c12 0 20 8 21 19 0 8-5 12-6 22-2 26-24 44-54 44-26 0-48-11-66-26 18-4 34-13 48-26 16-15 31-33 57-33z", tail: "M36 66 0 84l2 12 48-8z", wing: "M96 50c-22 2-46 14-74 26 20 14 56 16 72 1 12-11 14-25 2-27z", head: [124, 34, 18], legs: "M84 100v14m14-15v15", bill: 12 },
  cuckoo: { body: "M118 22c13 0 22 9 22 21 0 8-4 13-8 21-9 17-26 29-49 29-24 0-46-9-62-21 17-5 32-13 46-24 14-12 28-26 51-26z", tail: "M40 62 0 98l8 10 48-28z", wing: "M98 50c-22 1-48 13-78 24 20 10 58 13 74 1 10-8 14-22 4-25z", head: [119, 42, 20], legs: "M82 92v22m14-23v23", bill: 14 },
};

export interface BirdFigureProps {
  look: BirdLook;
  singing?: boolean;
  /** Not met yet: one flat shape. */
  unknown?: boolean;
  className?: string;
}

export function BirdFigure({ look: k, singing, unknown, className }: BirdFigureProps) {
  const id = useId();
  const s = SHAPES[k.shape];
  const [x, y, r] = s.head;
  const tip = x + r - 2;
  if (unknown)
    return (
      <svg viewBox="0 0 164 120" aria-hidden="true" className={cn("block overflow-visible", className)}>
        <path d={`${s.tail}${s.body}M${tip} ${y - 5}l${s.bill} 5-${s.bill} 5z`} fill="currentColor" />
      </svg>
    );
  return (
    <svg viewBox="0 0 164 120" aria-hidden="true" className={cn("block overflow-visible", className)}>
      <clipPath id={id}>
        <path d={s.body} />
      </clipPath>
      <path d={s.legs} stroke="#5b4a3c" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d={s.tail} fill={k.wing} stroke="var(--bird-edge, transparent)" strokeWidth="1.5" />
      {/* The bill opens on its hinge. */}
      <path d={`M${tip} ${y - 5}l${s.bill} 4-${s.bill} 2z`} fill={k.bill} className={singing ? "su-dawn-upper" : undefined} style={{ transformOrigin: `${tip}px ${y}px` }} />
      <path d={`M${tip} ${y}l${s.bill - 2} 0-${s.bill - 2} 5z`} fill={k.bill} className={singing ? "su-dawn-lower" : undefined} style={{ transformOrigin: `${tip}px ${y}px` }} />
      <g clipPath={`url(#${id})`}>
        <path d={s.body} fill={k.back} />
        <ellipse cx="104" cy="98" rx="66" ry="30" fill={k.belly} />
        <ellipse cx={x + 2} cy={y + r + 18} rx="30" ry="27" fill={k.breast} />
        {/* The throat, so that no back shows between the face and the breast. */}
        <circle cx={x + r - 4} cy={y + r - 6} r="13" fill={k.breast} />
        {k.bars && <path d="M70 84c20 8 44 6 62-8m-66 16c22 8 46 6 62-8m-66 16c22 6 40 6 56-6" stroke={k.bars} strokeWidth="2.4" fill="none" />}
        {k.face && <circle cx={x + 6} cy={y + 4} r={r - 4} fill={k.face} />}
        {k.cap && <ellipse cx={x - 2} cy={y - r + 1} rx={r + 3} ry={r * 0.78} fill={k.cap} />}
        {k.tie && <path d={`M${x + r - 14} ${y + r - 6}c10 6 12 0 14-8l14 30c-14 12-20 30-34 44l-12-4c12-16 16-40 18-62z`} fill={k.tie} />}
        {k.stripe && <path d={`M${x - 14} ${y + 1}h${r + 24}`} stroke={k.stripe} strokeWidth="4.5" />}
        {k.brow && <path d={`M${x - 14} ${y - 6}c8-6 18-6 ${r + 8} 0`} stroke={k.brow} strokeWidth="4" fill="none" />}
        {k.spots && [[116, 66], [126, 72], [108, 76], [118, 82], [98, 86], [108, 92], [88, 94], [128, 58], [98, 97]].map(([a, b]) => <ellipse key={`${a}${b}`} cx={a} cy={b} rx="2.6" ry="3.6" fill={k.spots} />)}
        {k.collar && <path d={`M${x - 20} ${y + 8}c4 8 10 12 18 13`} stroke={k.collar} strokeWidth="5" fill="none" strokeLinecap="round" />}
      </g>
      <path d={s.body} fill="none" stroke="var(--bird-edge, transparent)" strokeWidth="1.5" />
      <path d={s.wing} fill={k.wing} />
      {k.patch && <path d={k.shape === "dove" ? `M${x - 26} ${y + 6}c4 6 8 8 14 9l-3 8c-8-2-13-6-16-12z` : "M72 62c8-4 16-7 24-8l-2 8c-8 1-14 3-20 6z"} fill={k.patch} />}
      {k.ring && <circle cx={x + 7} cy={y - 2} r="5.4" fill={k.ring} />}
      <circle cx={x + 7} cy={y - 2} r="3.6" fill="#14110f" />
      <circle cx={x + 8.2} cy={y - 3.2} r="1.1" fill="#fff" />
    </svg>
  );
}
