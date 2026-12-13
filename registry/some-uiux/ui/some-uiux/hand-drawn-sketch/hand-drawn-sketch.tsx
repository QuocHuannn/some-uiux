"use client";
/** @registry name="hand-drawn-sketch" type="ui" title="Hand-drawn Sketch" description="Whiteboard-style drawings that sketch themselves stroke by stroke: an agent flow, a dashboard wireframe or a chat, with wobbly double strokes, hachure fills in your accent and labels in your font. Plus SketchFrame, a hand-drawn box with a hatched shadow round any content. Seeded SVG; pauses offscreen, drawn at once with reduced motion." */

// Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#style-hand-drawn.html and style-line-art.html @3fe7293.
// The sketch geometry (wobbly lines, ellipses, hachure, arrows) is written fresh here; no paths are copied.

/**
 * Every stroke is a seeded path (the same wobble on the server and the client), drawn with pathLength=1 and a
 * dash offset that runs from 1 to 0, one stroke after another on a computed timeline. Boxes get a second, fainter
 * pass a little off the first, like a pen going over a line again. Labels fade in once their shape is drawn.
 * The drawing waits offscreen (the motion gate pauses it) and is simply there with reduced motion.
 */

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MOTION_GATE, useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

/* ── Sketch geometry ── */

type Rng = () => number;

/** Small seeded PRNG, so a sketch keeps its wobble across renders, server and client. */
export function sketchRng(seed: number): Rng {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** A hand-drawn straight line: the ends a little off and past the mark, the middle bowing slightly. */
export function sketchLine(x1: number, y1: number, x2: number, y2: number, rng: Rng, rough = 1): string {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const amp = Math.min(len * 0.035, 2.2) * rough;
  const j = () => (rng() - 0.5) * amp;
  const over = Math.min(len * 0.05, 3) * rough * rng();
  const bow = (rng() - 0.5) * amp * 2.2;
  const sx = x1 - ux * over * 0.4 + j();
  const sy = y1 - uy * over * 0.4 + j();
  const ex = x2 + ux * over + j();
  const ey = y2 + uy * over + j();
  const c = (t: number, b: number) => [r1(sx + (ex - sx) * t - uy * b + j() * 0.4), r1(sy + (ey - sy) * t + ux * b + j() * 0.4)];
  const [c1x, c1y] = c(0.32, bow);
  const [c2x, c2y] = c(0.7, bow * 0.7);
  return `M${r1(sx)} ${r1(sy)}C${c1x} ${c1y} ${c2x} ${c2y} ${r1(ex)} ${r1(ey)}`;
}

/** A rectangle as four separate wobbly lines that cross a little at the corners. */
export function sketchRect(x: number, y: number, w: number, h: number, rng: Rng, rough = 1): string {
  return [sketchLine(x, y, x + w, y, rng, rough), sketchLine(x + w, y, x + w, y + h, rng, rough), sketchLine(x + w, y + h, x, y + h, rng, rough), sketchLine(x, y + h, x, y, rng, rough)].join("");
}

/** An ellipse drawn in one go round, starting anywhere and running a little past where it began. */
export function sketchEllipse(cx: number, cy: number, rx: number, ry: number, rng: Rng, rough = 1): string {
  const n = 9;
  const start = rng() * Math.PI * 2;
  const sweep = Math.PI * 2 + 0.3 + rng() * 0.25;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const a = start + (sweep * i) / n;
    const k = 1 + (rng() - 0.5) * 0.07 * rough;
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k] as const;
  });
  // Catmull-Rom through the points, as cubic Béziers.
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n, i + 2)];
    d += `C${r1(p1[0] + (p2[0] - p0[0]) / 6)} ${r1(p1[1] + (p2[1] - p0[1]) / 6)} ${r1(p2[0] - (p3[0] - p1[0]) / 6)} ${r1(p2[1] - (p3[1] - p1[1]) / 6)} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d;
}

/** Diagonal hachure lines (down-left at 45°) covering a box, `gap` px apart. Clip them to any shape. */
export function sketchHachure(x: number, y: number, w: number, h: number, gap: number, rng: Rng, rough = 1): string {
  let d = "";
  for (let c = x + y + gap / 2; c < x + w + y + h; c += gap) {
    const ax = Math.min(c - y, x + w);
    const bx = Math.max(c - (y + h), x);
    d += sketchLine(ax, c - ax, bx, c - bx, rng, rough * 0.6);
  }
  return d;
}

/** A gently bent arrow from one point to another, and its two-stroke head. */
export function sketchArrow(x1: number, y1: number, x2: number, y2: number, rng: Rng, rough = 1, bend = 0.12): { line: string; head: string } {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const mx = (x1 + x2) / 2 - ((y2 - y1) / len) * len * bend;
  const my = (y1 + y2) / 2 + ((x2 - x1) / len) * len * bend;
  const j = () => (rng() - 0.5) * 1.6 * rough;
  const line = `M${r1(x1 + j())} ${r1(y1 + j())}Q${r1(mx + j())} ${r1(my + j())} ${r1(x2)} ${r1(y2)}`;
  const a = Math.atan2(y2 - my, x2 - mx);
  const s = 8;
  const wing = (da: number) => sketchLine(x2, y2, x2 - Math.cos(a + da) * s, y2 - Math.sin(a + da) * s, rng, rough * 0.5);
  return { line, head: wing(0.5) + wing(-0.5) };
}

/* ── Scenes ── */

export type SketchScene = "agent-flow" | "dashboard" | "chat";

/** Labels of the agent-flow scene. */
export interface SketchFlowLabels {
  prompt: [string, string];
  agent: string;
  tools: [string, string, string];
  result: [string, string];
}

const FLOW_LABELS: SketchFlowLabels = {
  prompt: ["Summarise", "new tickets"],
  agent: "Agent",
  tools: ["Search", "SQL", "Email"],
  result: ["Weekly", "report"],
};

type Piece =
  | { kind: "stroke"; d: string; t: number; pass?: 2; accent?: boolean; width?: number }
  | { kind: "hatch"; d: string; clip: string; t: number }
  /** `max`: the room the text has, in drawing units; longer text ends in an ellipsis. */
  | { kind: "text"; x: number; y: number; text: string; max: number; size?: number; muted?: boolean; anchor?: "start" | "middle" | "end" };

/** Box: two passes of a sketched rectangle. */
function box(out: Piece[], x: number, y: number, w: number, h: number, rng: Rng, rough: number, t = 0.55) {
  out.push({ kind: "stroke", d: sketchRect(x, y, w, h, rng, rough), t });
  out.push({ kind: "stroke", d: sketchRect(x + 0.8, y - 0.6, w - 0.6, h + 0.8, rng, rough * 1.3), t: t * 0.6, pass: 2 });
}

function arrow(out: Piece[], x1: number, y1: number, x2: number, y2: number, rng: Rng, rough: number, bend = 0.12) {
  const a = sketchArrow(x1, y1, x2, y2, rng, rough, bend);
  out.push({ kind: "stroke", d: a.line, t: 0.35 }, { kind: "stroke", d: a.head, t: 0.15 });
}

function hatchRect(out: Piece[], x: number, y: number, w: number, h: number, rng: Rng, rough: number, hatch: boolean) {
  if (hatch) out.push({ kind: "hatch", d: sketchHachure(x, y, w, h, 6, rng, rough), clip: `M${x} ${y}h${w}v${h}h${-w}Z`, t: 0.5 });
}

/** The pieces of a scene, in drawing order, in a 400 × 260 box. */
export function sketchScene(scene: SketchScene, seed: number, rough: number, hatch: boolean, labels: SketchFlowLabels = FLOW_LABELS): Piece[] {
  const rng = sketchRng(seed);
  const out: Piece[] = [];
  if (scene === "agent-flow") {
    box(out, 14, 44, 116, 56, rng, rough);
    out.push({ kind: "text", x: 72, y: 68, text: labels.prompt[0], max: 104, anchor: "middle" }, { kind: "text", x: 72, y: 85, text: labels.prompt[1], max: 104, anchor: "middle" });
    arrow(out, 136, 72, 162, 72, rng, rough, 0.2);
    if (hatch) out.push({ kind: "hatch", d: sketchHachure(166, 38, 68, 68, 6, rng, rough), clip: "M200 38a34 34 0 1 0 0.01 0Z", t: 0.55 });
    out.push({ kind: "stroke", d: sketchEllipse(200, 72, 34, 34, rng, rough), t: 0.6, accent: true });
    out.push({ kind: "stroke", d: sketchEllipse(200, 72, 35, 33, rng, rough * 1.4), t: 0.35, pass: 2, accent: true });
    // A face: two eyes and a smile.
    out.push({ kind: "stroke", d: `${sketchLine(190, 64, 190.5, 70, rng, 0.3)}${sketchLine(210, 64, 210.5, 70, rng, 0.3)}`, t: 0.2, width: 2.6 });
    out.push({ kind: "stroke", d: `M188 80Q200 ${88 + (rng() - 0.5) * 2} 212 80`, t: 0.25 });
    out.push({ kind: "text", x: 200, y: 124, text: labels.agent, max: 120, anchor: "middle", size: 13 });
    arrow(out, 238, 72, 268, 72, rng, rough, -0.2);
    box(out, 272, 44, 114, 56, rng, rough);
    hatchRect(out, 272, 44, 30, 56, rng, rough, false);
    out.push({ kind: "text", x: 329, y: 68, text: labels.result[0], max: 102, anchor: "middle" }, { kind: "text", x: 329, y: 85, text: labels.result[1], max: 102, anchor: "middle" });
    out.push({ kind: "stroke", d: `M366 36l6 7l12 -16`, t: 0.25, accent: true, width: 2.4 });
    const tx = [70, 200, 330];
    tx.forEach((cx, i) => {
      arrow(out, 200 + (cx - 200) * 0.18, 134, cx + (200 - cx) * 0.08, 176, rng, rough, i === 1 ? 0 : (cx < 200 ? -1 : 1) * 0.1);
    });
    tx.forEach((cx, i) => {
      box(out, cx - 50, 182, 100, 40, rng, rough, 0.45);
      hatchRect(out, cx - 50, 182, 100, 40, rng, rough, hatch && i === 0);
      out.push({ kind: "text", x: cx, y: 207, text: labels.tools[i] ?? "", max: 88, anchor: "middle" });
    });
    out.push({ kind: "text", x: 200, y: 246, text: "picks a tool for each step", max: 380, anchor: "middle", muted: true, size: 11 });
  } else if (scene === "dashboard") {
    box(out, 12, 12, 376, 236, rng, rough, 0.8);
    out.push({ kind: "stroke", d: sketchLine(12, 36, 388, 36, rng, rough), t: 0.35 });
    [26, 38, 50].forEach((x) => out.push({ kind: "stroke", d: sketchEllipse(x, 24, 3.5, 3.5, rng, rough * 0.4), t: 0.12 }));
    out.push({ kind: "stroke", d: sketchLine(96, 36, 96, 248, rng, rough), t: 0.35 });
    [58, 76, 94, 112].forEach((y, i) => out.push({ kind: "stroke", d: sketchLine(24, y, i === 0 ? 80 : 70 - i * 6, y, rng, rough), t: 0.18 }));
    const kpis: [string, string][] = [
      ["Runs", "1.2M"],
      ["Passed", "98%"],
      ["Spend", "$412"],
    ];
    kpis.forEach(([label, value], i) => {
      const x = 110 + i * 92;
      box(out, x, 50, 82, 52, rng, rough, 0.4);
      out.push({ kind: "text", x: x + 10, y: 68, text: label, max: 68, muted: true, size: 11 }, { kind: "text", x: x + 10, y: 90, text: value, max: 68, size: 16 });
    });
    box(out, 110, 114, 266, 120, rng, rough, 0.6);
    const pts: [number, number][] = [
      [122, 212],
      [156, 196],
      [190, 204],
      [224, 176],
      [258, 182],
      [292, 150],
      [326, 158],
      [362, 128],
    ];
    const area = `M${pts.map(([x, y]) => `${x} ${y}`).join("L")}L362 226L122 226Z`;
    if (hatch) out.push({ kind: "hatch", d: sketchHachure(122, 128, 240, 98, 7, rng, rough), clip: area, t: 0.6 });
    out.push({ kind: "stroke", d: pts.slice(1).map(([x, y], i) => sketchLine(pts[i][0], pts[i][1], x, y, rng, rough * 0.7)).join(""), t: 0.7, accent: true, width: 2.2 });
    out.push({ kind: "stroke", d: sketchLine(122, 226, 366, 226, rng, rough), t: 0.3 });
    arrow(out, 258, 134, 350, 127, rng, rough, -0.12);
    out.push({ kind: "text", x: 252, y: 138, text: "new high", max: 120, anchor: "end", size: 12 });
  } else {
    // Chat: a question on the right, an answer with a cited trace on the left.
    box(out, 168, 18, 214, 44, rng, rough);
    out.push({ kind: "stroke", d: `${sketchLine(352, 62, 362, 76, rng, rough)}${sketchLine(362, 76, 340, 62, rng, rough)}`, t: 0.2 });
    out.push({ kind: "text", x: 275, y: 45, text: "Why did run #318 fail?", max: 198, anchor: "middle" });
    box(out, 18, 92, 262, 98, rng, rough, 0.7);
    out.push({ kind: "stroke", d: `${sketchLine(40, 190, 32, 206, rng, rough)}${sketchLine(32, 206, 60, 190, rng, rough)}`, t: 0.2 });
    out.push({ kind: "text", x: 32, y: 116, text: "The SQL tool timed out after", max: 240 }, { kind: "text", x: 32, y: 134, text: "30 s on a 2-year window.", max: 240 }, { kind: "text", x: 32, y: 152, text: "Retry with 90 days?", max: 240 });
    box(out, 32, 160, 64, 22, rng, rough * 0.8, 0.3);
    hatchRect(out, 32, 160, 64, 22, rng, rough, hatch);
    out.push({ kind: "text", x: 64, y: 175, text: "Retry", max: 56, anchor: "middle", size: 12 });
    box(out, 104, 160, 100, 22, rng, rough * 0.8, 0.3);
    out.push({ kind: "text", x: 154, y: 175, text: "Open trace", max: 90, anchor: "middle", size: 12 });
    // The cited trace: a page with a folded corner and three lines.
    out.push({ kind: "stroke", d: `${sketchLine(312, 110, 346, 110, rng, rough)}${sketchLine(346, 110, 358, 122, rng, rough)}${sketchLine(358, 122, 358, 166, rng, rough)}${sketchLine(358, 166, 312, 166, rng, rough)}${sketchLine(312, 166, 312, 110, rng, rough)}`, t: 0.6, accent: true });
    [128, 140, 152].forEach((y, i) => out.push({ kind: "stroke", d: sketchLine(320, y, 350 - i * 6, y, rng, rough * 0.6), t: 0.12 }));
    arrow(out, 306, 142, 286, 136, rng, rough, 0.3);
    out.push({ kind: "text", x: 335, y: 188, text: "trace.json", max: 90, anchor: "middle", muted: true, size: 11 });
    out.push({ kind: "text", x: 200, y: 236, text: "answers cite the run they came from", max: 380, anchor: "middle", muted: true, size: 11 });
  }
  return out;
}

const CSS = `
${MOTION_GATE}
[data-su-sketch] .su-sk-stroke { stroke-dasharray: 1 1; stroke-dashoffset: 0; }
[data-su-sketch][data-draw="true"] .su-sk-stroke { animation: su-sketch-draw var(--su-sk-t) cubic-bezier(0.45, 0.05, 0.4, 0.95) var(--su-sk-d) backwards; }
[data-su-sketch][data-draw="true"] .su-sk-fade { animation: su-sketch-fade 0.35s ease-out var(--su-sk-d) backwards; }
[data-su-sketch] .su-sk-cycle { transition: opacity 0.4s ease-out; }
[data-su-sketch] .su-sk-cycle[data-fading="true"] { opacity: 0; }
`;

export interface HandDrawnSketchProps {
  /** The drawing: an agent flow, a dashboard wireframe or a chat with a cited answer. Default "agent-flow". */
  scene?: SketchScene;
  /** Wobble, 0 (neat) to 2 (wild). Default 1. */
  roughness?: number;
  /** Hachure fills in the accent colour. Default true. */
  hatch?: boolean;
  /** Draw stroke by stroke when it comes into view. false shows the finished drawing. Default true. */
  draw?: boolean;
  /** Wipe and redraw after a pause: true = 3 s, or a number of seconds. Default false. */
  loop?: boolean | number;
  /** Drawing speed, 0.25 to 4. Default 1 (about 6 s for a scene). */
  speed?: number;
  /** Labels of the agent-flow scene: prompt (two lines), agent, three tools, result (two lines). */
  labels?: Partial<SketchFlowLabels>;
  /** Accent for hachure and highlighted strokes: a theme token, a CSS variable or any CSS colour. Default "chart-1". */
  accent?: string;
  /** Seed for the wobble. Default 2. */
  seed?: number;
  paused?: boolean;
  /** Accessible description. Default describes the scene. */
  label?: string;
  className?: string;
}

const LABEL: Record<SketchScene, string> = {
  "agent-flow": "Hand-drawn sketch: a prompt goes to an agent, which picks a tool for each step and returns a report.",
  dashboard: "Hand-drawn sketch of a dashboard: three metrics and a rising chart marked as a new high.",
  chat: "Hand-drawn sketch of a chat: a question about a failed run and an answer that cites the run's trace and offers a retry.",
};

/** Text keeps at least this size on screen (px), however small the drawing is scaled. */
const MIN_TEXT = 12;
/** Average glyph width of the UI sans as a share of the font size, for fitting labels without measuring them. */
const GLYPH = 0.5;

/** `text` cut to fit `max` drawing units at `size`, ending in an ellipsis when it was cut. */
export function fitLabel(text: string, max: number, size: number): string {
  const room = Math.max(1, Math.floor(max / (size * GLYPH)));
  return text.length <= room ? text : `${text.slice(0, Math.max(1, room - 1)).trimEnd()}…`;
}

const TOKENS: Record<string, true> = { primary: true, foreground: true, ring: true, "chart-1": true, "chart-2": true, "chart-3": true, "chart-4": true, "chart-5": true };
const ink = (c: string) => (c.startsWith("--") ? `var(${c})` : Object.hasOwn(TOKENS, c) ? `var(--${c})` : c);

export function HandDrawnSketch({ scene = "agent-flow", roughness = 1, hatch = true, draw = true, loop = false, speed = 1, labels, accent = "chart-1", seed = 2, paused, label, className }: HandDrawnSketchProps) {
  const root = useRef<HTMLDivElement>(null);
  const { live, reduced } = useLive(root, paused);
  const clipBase = `su-sk-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const rough = Math.min(2, Math.max(0, roughness));
  const sp = Math.min(4, Math.max(0.25, speed));
  const flow = { ...FLOW_LABELS, ...labels };
  const pieces = sketchScene(scene, seed, rough, hatch, flow);

  // The drawing scales with its box; below about 430px wide text is enlarged (in drawing units) so it stays 12px on
  // screen, and fitLabel trims what no longer fits its box.
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const minSize = width ? (MIN_TEXT * 400) / width : 0;

  // The timeline: each stroke starts when the previous one is about two-thirds done; text fades in after its shape.
  const timed: { p: Piece; d: number; t: number }[] = [];
  let at = 0.15;
  for (const p of pieces) {
    timed.push({ p, d: at, t: p.kind === "text" ? 0.35 : p.t / sp });
    if (p.kind !== "text") at += (p.kind === "stroke" && p.pass === 2 ? p.t * 0.5 : p.t * 0.7) / sp;
  }
  const total = at + 0.4;

  // Loop: hold the finished drawing, fade it out, and draw it again.
  const [cycle, setCycle] = useState(0);
  const [fading, setFading] = useState(false);
  const hold = loop === true ? 3 : typeof loop === "number" ? Math.max(0.5, loop) : 0;
  useEffect(() => {
    if (!hold || !draw || !live) return;
    let swap = 0;
    const t = window.setTimeout(() => {
      setFading(true);
      swap = window.setTimeout(() => {
        setCycle((c) => c + 1);
        setFading(false);
      }, 420);
    }, (total + hold) * 1000);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(swap);
    };
  }, [hold, draw, live, total, cycle]);

  const accentColor = ink(accent);
  return (
    <div
      ref={root}
      role="img"
      aria-label={label ?? (scene === "agent-flow" && labels ? `Hand-drawn sketch: "${flow.prompt.join(" ")}" goes to ${flow.agent}, which uses ${flow.tools.join(", ")} and returns ${flow.result.join(" ")}.` : LABEL[scene])}
      data-slot="hand-drawn-sketch"
      data-su-ill="hand-drawn-sketch"
      data-su-sketch=""
      data-live={live}
      data-draw={draw && !reduced}
      className={cn("relative aspect-[400/260] w-full max-w-[640px] text-foreground", className)}
    >
      <style href="su-hand-drawn-sketch" precedence="default">
        {CSS}
      </style>
      <svg viewBox="0 0 400 260" className="absolute inset-0 size-full overflow-visible" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <g key={`${scene}-${cycle}`} className="su-sk-cycle" data-fading={fading}>
          {timed.map(({ p, d, t }, i) => {
            const vars = { "--su-sk-d": `${d.toFixed(2)}s`, "--su-sk-t": `${t.toFixed(2)}s` } as CSSProperties;
            if (p.kind === "text") {
              const size = Math.max(p.size ?? 12.5, minSize);
              return (
                <text
                  key={i}
                  className="su-sk-fade"
                  style={vars}
                  x={p.x}
                  y={p.y}
                  textAnchor={p.anchor ?? "start"}
                  fontSize={Math.round(size * 10) / 10}
                  fontWeight={p.size && p.size >= 13 ? 600 : 500}
                  fill={p.muted ? "var(--muted-foreground)" : "currentColor"}
                >
                  {fitLabel(p.text, p.max, size)}
                </text>
              );
            }
            if (p.kind === "hatch") {
              return (
                <g key={i}>
                  <clipPath id={`${clipBase}-${i}`}>
                    <path d={p.clip} />
                  </clipPath>
                  <path className="su-sk-stroke" style={vars} pathLength={1} d={p.d} clipPath={`url(#${clipBase}-${i})`} stroke={accentColor} strokeOpacity={0.55} strokeWidth={1.3} />
                </g>
              );
            }
            return (
              <path
                key={i}
                className="su-sk-stroke"
                style={vars}
                pathLength={1}
                d={p.d}
                stroke={p.accent ? accentColor : "currentColor"}
                strokeOpacity={p.pass === 2 ? 0.35 : 0.9}
                strokeWidth={p.width ?? (p.pass === 2 ? 1.1 : 1.7)}
              />
            );
          })}
        </g>
      </svg>
    </div>
  );
}

/* ── SketchFrame ── */

export interface SketchFrameProps {
  children?: ReactNode;
  /** A hatched shadow along the right and bottom edges. Default true. */
  shadow?: boolean;
  /** Wobble, 0 to 2. Default 1. */
  roughness?: number;
  /** Stroke colour, like `accent` on the sketch. Default "foreground". */
  color?: string;
  /** Shadow hatch colour. Default "chart-1". */
  accent?: string;
  /** Draw the frame when it comes into view. Default true. */
  draw?: boolean;
  /** Seed for the wobble. Default 1. */
  seed?: number;
  /** The box: padding, layout, background. Default "p-5". */
  className?: string;
  style?: CSSProperties;
}

/** A hand-drawn box round any content, measured so the strokes fit its size; the content is untouched. */
export function SketchFrame({ children, shadow = true, roughness = 1, color = "foreground", accent = "chart-1", draw = true, seed = 1, className, style }: SketchFrameProps) {
  const root = useRef<HTMLDivElement>(null);
  const { live, reduced } = useLive(root);
  const clip = `su-skf-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      setSize((s) => (s && Math.abs(s.w - w) < 1 && Math.abs(s.h - h) < 1 ? s : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const rough = Math.min(2, Math.max(0, roughness));
  const off = 6;
  let art: ReactNode = null;
  if (size) {
    const rng = sketchRng(seed);
    const { w, h } = size;
    const a = sketchRect(1.5, 1.5, w - 3, h - 3, rng, rough);
    const b = sketchRect(2.2, 1, w - 3.6, h - 2.6, rng, rough * 1.4);
    const strip = `M${w} ${off}h${off}v${h}h${-w}v${-off}h${w - off}Z`;
    const hatchD = sketchHachure(off, off, w + off, h + off, 5, rng, rough);
    const vars = (d: number, t: number) => ({ "--su-sk-d": `${d}s`, "--su-sk-t": `${t}s` }) as CSSProperties;
    art = (
      <svg className="pointer-events-none absolute -inset-0 size-[calc(100%+6px)] overflow-visible" aria-hidden="true" fill="none" strokeLinecap="round">
        {shadow && (
          <>
            <clipPath id={clip}>
              <path d={strip} />
            </clipPath>
            <path className="su-sk-stroke" style={vars(0.9, 0.5)} pathLength={1} d={hatchD} clipPath={`url(#${clip})`} stroke={ink(accent)} strokeOpacity={0.6} strokeWidth={1.2} />
          </>
        )}
        <path className="su-sk-stroke" style={vars(0.1, 0.7)} pathLength={1} d={a} stroke={ink(color)} strokeOpacity={0.9} strokeWidth={1.7} />
        <path className="su-sk-stroke" style={vars(0.6, 0.4)} pathLength={1} d={b} stroke={ink(color)} strokeOpacity={0.35} strokeWidth={1.1} />
      </svg>
    );
  }
  return (
    <div ref={root} data-slot="sketch-frame" data-su-ill="sketch-frame" data-su-sketch="" data-live={live} data-draw={draw && !reduced} className={cn("relative p-5", className)} style={style}>
      <style href="su-hand-drawn-sketch" precedence="default">
        {CSS}
      </style>
      {art}
      {children}
    </div>
  );
}

export default HandDrawnSketch;
