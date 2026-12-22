"use client";
/** @registry part-of="template-restaurant" */
/* The fire as a still drawing: tongues of flame where the curve is high, lumps of coal with the heat showing between them, ash where it has gone cold. No WebGL and no state, so the server can send it too. */
import { memo, useId } from "react";

const W = 1000;
const H = 400;
/** A repeatable 0 to 1 for a whole number, the same on the server and in every browser. */
const rand = (n: number) => {
  let h = Math.imul(n + 1, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
const ramp = (from: number, to: number, v: number) => Math.min(1, Math.max(0, (v - from) / (to - from)));
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + ((b[i] ?? 0) - v) * t)).join(" ")})`;

/** A tongue of flame: broad at the foot, leaning and pointed at the top. */
function tongue(x: number, foot: number, w: number, h: number, lean: number): string {
  const n = (v: number) => v.toFixed(1);
  const tip = foot - h;
  return `M${n(x - w)} ${n(foot)}C${n(x - w * 1.25)} ${n(foot - h * 0.36)} ${n(x - w * 0.15 + lean * 0.2)} ${n(foot - h * 0.52)} ${n(x + lean)} ${n(tip)}C${n(x + lean * 0.7 + w * 0.45)} ${n(foot - h * 0.62)} ${n(x + w * 1.35)} ${n(foot - h * 0.4)} ${n(x + w)} ${n(foot)}Z`;
}

/** A lump with seven uneven corners. */
function lump(x: number, y: number, rx: number, ry: number, seed: number): string {
  const corners = [
    [1, 0.1],
    [0.62, 0.8],
    [-0.2, 1],
    [-0.88, 0.55],
    [-0.98, -0.3],
    [-0.35, -0.95],
    [0.55, -0.85],
  ];
  return `M${corners.map(([a = 0, b = 0], i) => `${(x + a * rx * (0.84 + 0.26 * rand(seed + i))).toFixed(1)} ${(y + b * ry * (0.84 + 0.26 * rand(seed + i + 40))).toFixed(1)}`).join("L")}Z`;
}

const FLAMES = [
  { color: "#8f1d06", w: 34, reach: 0.98, step: 34 },
  { color: "#e2500c", w: 23, reach: 0.8, step: 32 },
  { color: "#ffb02e", w: 13, reach: 0.56, step: 36 },
  { color: "#ffe9a8", w: 6, reach: 0.32, step: 44 },
];

/** `heightAt` gives the curve's height at 0 to 1 across, as a share of the drawing. */
export const HearthStill = memo(function HearthStill({ heightAt }: { heightAt: (t: number) => number }) {
  const at = (x: number) => heightAt(Math.min(1, Math.max(0, x / W)));
  const glow = (x: number) => ramp(0.2, 0.66, at(x));
  const bed = H - 74;
  const id = useId();
  const stops = Array.from({ length: 21 }, (_, i) => i / 20);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full">
      <rect width={W} height={H} fill="#140b08" />
      {/* The light the fire throws on the back wall, then the heat under the coals. */}
      <linearGradient id={`${id}w`}>
        {stops.map((t) => (
          <stop key={t} offset={t} stopColor="#5a1706" stopOpacity={(glow(t * W) * 0.62).toFixed(2)} />
        ))}
      </linearGradient>
      <linearGradient id={`${id}b`}>
        {stops.map((t) => (
          <stop key={t} offset={t} stopColor={mix([58, 48, 42], [255, 120, 20], glow(t * W))} />
        ))}
      </linearGradient>
      <rect width={W} height={H} fill={`url(#${id}w)`} />
      <rect y={bed + 12} width={W} height={H - bed} fill={`url(#${id}b)`} />
      {FLAMES.map((f, layer) =>
        Array.from({ length: Math.ceil(W / f.step) }, (_, i) => {
          const seed = layer * 97 + i * 7;
          const x = i * f.step + rand(seed) * f.step * 0.7;
          const amount = ramp(0.52, 0.8, at(x));
          if (amount <= 0.05) return null;
          const h = (at(x) * H - 30) * f.reach * (0.5 + 0.5 * rand(seed + 1)) * (0.35 + 0.65 * amount);
          return <path key={`${layer}-${i}`} d={tongue(x, H - 34, f.w * (0.7 + 0.6 * rand(seed + 2)), h, (rand(seed + 3) - 0.4) * 34)} fill={f.color} opacity={(0.55 + 0.4 * amount).toFixed(2)} />;
        }),
      )}
      {[0, 1, 2, 3].map((row) =>
        Array.from({ length: 31 }, (_, i) => {
          const seed = 500 + row * 131 + i * 11;
          const x = i * 34 + (row % 2) * 17 + (rand(seed) - 0.5) * 9;
          const ash = 1 - ramp(0.18, 0.52, at(x));
          const light = rand(seed + 5) * 0.5;
          return <path key={`${row}-${i}`} d={lump(x, bed + 10 + row * 20 + (rand(seed + 1) - 0.5) * 9, 18.5, 12, seed)} fill={mix([30 + 34 * light, 20 + 22 * light, 17 + 18 * light], [126 + 62 * light, 120 + 60 * light, 114 + 58 * light], ash)} />;
        }),
      )}
    </svg>
  );
});
