"use client";
/** @registry part-of="agent-cli-core" */
/** The marks the themes open with, drawn as SVG cells so they stay crisp and join in any font. */

import type { ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** The neutral "who is running" glyph, for any agent without a mark of its own. */
export const TERMINAL_GLYPH = (
  <svg {...svg}>
    <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2" />
    <path d="m4.75 6.25 2 1.75-2 1.75M8.5 10h2.75" />
  </svg>
);

/** Rows of "1" (lit) and "0" as one rect per run of lit cells, so no seam shows between them. */
function runs(rows: string[], cellH = 1): ReactNode[] {
  const rects: ReactNode[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      if (row[x] !== "1") {
        x += 1;
        continue;
      }
      let end = x;
      while (end < row.length && row[end] === "1") end += 1;
      rects.push(<rect key={`${x}-${y}`} x={x} y={y * cellH} width={end - x} height={cellH} />);
      x = end;
    }
  });
  return rects;
}

// The plum theme's mark: a round fruit with a stem, a leaf and a shine, one square pixel per cell.
const PLUM = [
  "00000011000000",
  "00000110011100",
  "00000100111000",
  "00111111111000",
  "01111111111100",
  "11011111111110",
  "11011111111110",
  "11111111111110",
  "01111111111100",
  "00111111111000",
  "00001111100000",
];

/** The plum theme's opening mark: a pixel fruit in the accent colour. */
export function PixelMark({ scale = 3, className }: { scale?: number; className?: string }) {
  const w = PLUM[0]?.length ?? 0;
  return (
    <svg aria-hidden width={w * scale} height={PLUM.length * scale} viewBox={`0 0 ${w} ${PLUM.length}`} shapeRendering="crispEdges" fill="currentColor" className={cn("block flex-none", className)}>
      {runs(PLUM)}
    </svg>
  );
}

// A 5-row pixel face for the wordmark, rows split by "/": letters three cells wide (M, N and W five or four, so
// they read), digits, a hyphen, a dot and a space. Lowercase prints as capitals.
const FONT: Record<string, string> = {
  a: "010/101/111/101/101", b: "110/101/110/101/110", c: "011/100/100/100/011", d: "110/101/101/101/110", e: "111/100/110/100/111",
  f: "111/100/110/100/100", g: "011/100/101/101/011", h: "101/101/111/101/101", i: "111/010/010/010/111", j: "001/001/001/101/010",
  k: "101/101/110/101/101", l: "100/100/100/100/111", m: "10001/11011/10101/10001/10001", n: "1001/1101/1011/1001/1001",
  o: "010/101/101/101/010", p: "110/101/110/100/100", q: "010/101/101/110/011", r: "110/101/110/101/101", s: "011/100/010/001/110",
  t: "111/010/010/010/010", u: "101/101/101/101/111", v: "101/101/101/101/010", w: "10001/10001/10101/11011/10001",
  x: "101/101/010/101/101", y: "101/101/010/010/010", z: "111/001/010/100/111", "0": "111/101/101/101/111", "1": "010/110/010/010/111",
  "2": "110/001/010/100/111", "3": "110/001/010/001/110", "4": "101/101/111/001/001", "5": "111/100/110/001/110", "6": "011/100/111/101/111",
  "7": "111/001/010/010/010", "8": "111/101/111/101/111", "9": "111/101/111/001/110", "-": "000/000/111/000/000", ".": "0/0/0/0/1",
  " ": "00/00/00/00/00",
};

/**
 * The tide theme's launch wordmark: any short name in square block letters, each pixel with a shade cell behind it
 * down and to the right. Letters the face lacks print as a space.
 */
export function BlockWordmark({ text, scale = 7, className }: { text: string; scale?: number; className?: string }) {
  const lit: ReactNode[] = [];
  const shade: ReactNode[] = [];
  let x0 = 0;
  Array.from(text.toLowerCase()).forEach((ch, i) => {
    const rows = (FONT[ch] ?? FONT[" "] ?? "").split("/");
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] !== "1") continue;
        lit.push(<rect key={`l${i}-${x}-${y}`} x={x0 + x} y={y} width={1} height={1} />);
        shade.push(<rect key={`s${i}-${x}-${y}`} x={x0 + x + 0.5} y={y + 0.5} width={1} height={1} />);
      }
    });
    x0 += (rows[0]?.length ?? 0) + 1;
  });
  const w = Math.max(x0 - 1, 1) + 0.5;
  return (
    <svg role="img" aria-label={text} width={w * scale} height={5.5 * scale} viewBox={`0 0 ${w} 5.5`} shapeRendering="crispEdges" className={cn("block h-auto max-w-full flex-none", className)}>
      <g style={{ fill: "color-mix(in srgb, var(--cli-accent) 35%, var(--cli-bg))" }}>{shade}</g>
      <g style={{ fill: "var(--cli-fg)" }}>{lit}</g>
    </svg>
  );
}

/**
 * The ember theme's panel mark: rings of dots around a bright core, like coals seen from above. Worked out from the
 * distance to the centre, so it has no source art; the rings take the accent, frame and muted colours.
 */
export function EmberMark({ size = 21, scale = 4.5, className }: { size?: number; scale?: number; className?: string }) {
  const c = (size - 1) / 2;
  const dots: ReactNode[] = [];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c, y - c) / c;
      // A solid core, a broken middle ring and a sparse rim: every other dot, then every third, by a fixed pattern.
      const on = d < 0.3 || (d > 0.48 && d < 0.66 && (x + y) % 2 === 0) || (d > 0.82 && d <= 1 && (x * 3 + y) % 4 === 0);
      if (!on) continue;
      const fill = d < 0.3 ? "var(--cli-accent)" : d < 0.7 ? "var(--cli-frame)" : "var(--cli-muted)";
      dots.push(<circle key={`${x}-${y}`} cx={x + 0.5} cy={y + 0.5} r={0.36} style={{ fill }} />);
    }
  return (
    <svg aria-hidden width={size * scale} height={size * scale} viewBox={`0 0 ${size} ${size}`} className={cn("block flex-none", className)}>
      {dots}
    </svg>
  );
}
