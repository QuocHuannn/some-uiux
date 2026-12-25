"use client";
/** @registry part-of="template-recipes" */
/**
 * A dinner seen from above, to scale: ten units are one centimetre. The pan is the size the sums ask for and the food in
 * it is counted, so two eggs a person are four eggs for two. The same pans stand on the hob, in the list and in the
 * cooking view, where the rim is a timer and the flame is the heat of the step.
 */
import { useMemo, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { Dish, Food, Kitchen, Recipe } from "./recipes-data";
import { dishAt, panFor } from "./recipes-utils";

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
/** The same scatter every time: a number from 0 to 1 for a pair of numbers. */
const chance = (i: number, salt: number) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const n1 = (n: number) => Math.round(n * 10) / 10;

/** One piece of food around (0, 0), `s` across. */
function Piece({ food, s, i }: { food: Food; s: number; i: number }): ReactNode {
  const k = s / 100;
  const g = (children: ReactNode) => <g transform={`scale(${n1(k * 100) / 100})`}>{children}</g>;
  switch (food) {
    case "egg":
      return g(
        <>
          <path d="M-6-48C22-56 50-34 48-6 47 22 34 46 6 48-20 51-49 36-48 6-47-22-34-41-6-48Z" fill="#fffaf0" />
          <path d="M-30 22C-18 40 14 42 30 24" fill="none" stroke="#e9dcc4" strokeWidth="5" strokeLinecap="round" />
          <circle cx="2" cy="-3" r="21" fill="#f5a313" />
          <circle cx="2" cy="-3" r="21" fill="none" stroke="#df8304" strokeWidth="3" />
          <path d="M-9-10Q-4-18 6-18" fill="none" stroke="#ffe1a0" strokeWidth="5" strokeLinecap="round" />
        </>,
      );
    case "bean":
      return g(
        <>
          <path d="M-46 4C-50-26-16-40 14-34 44-28 54 0 42 18 32 33 14 14-4 16-22 18-24 36-36 28-43 23-45 14-46 4Z" fill="#fbf6e4" />
          <path d="M-32-8C-24-24 4-26 20-20" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
          <path d="M-34 26C-22 34-20 18-4 16 14 14 30 32 41 19" fill="none" stroke="#c9bf94" strokeWidth="5" />
        </>,
      );
    case "leek":
      return g(
        <>
          <circle r="48" fill={i % 3 ? "#a9cb6c" : "#7fb052"} />
          <circle r="37" fill="#d9ebad" />
          <circle r="26" fill="none" stroke="#9dc468" strokeWidth="6" />
          <circle r="12" fill="#eef7d2" stroke="#b4d583" strokeWidth="5" />
        </>,
      );
    case "thigh":
      return g(
        <>
          <path d="M-46-14C-40-42-10-40 10-36 38-31 52-12 46 10 41 30 18 32 0 36-22 41-42 32-48 14-50 4-49-4-46-14Z" fill="#c9782c" />
          <path d="M-38-12C-30-32-6-32 10-28 32-23 42-9 37 8 33 22 14 23-2 27-20 31-35 24-39 10Z" fill="#e39a45" />
          <path d="M-24-12C-10-22 6-18 20-12M-28 4C-10-4 12-2 28 4M-20 17C-6 11 8 12 20 14" fill="none" stroke="#a65d1c" strokeWidth="5" strokeLinecap="round" />
        </>,
      );
    case "mussel":
      return g(
        <>
          <path d="M0 44C-30 38-50 8-40-24-34-42-14-36-6-20 2-4 4 22 0 44Z" fill="#232a42" />
          <path d="M0 44C30 38 50 8 40-24 34-42 14-36 6-20-2-4-4 22 0 44Z" fill="#2c3552" />
          <path d="M-6 32C-26 22-38 2-32-18-27-29-16-24-11-12-6 2-4 18-6 32Z" fill="#a9b4cf" />
          <path d="M6 32C26 22 38 2 32-18 27-29 16-24 11-12 6 2 4 18 6 32Z" fill="#c4cde0" />
          <path d="M9 24C22 16 30 0 25-12 20-20 14-14 12-4 9 6 8 14 9 24Z" fill="#ee8f35" />
          <path d="M14 10C20 4 23-3 22-9" fill="none" stroke="#ffc582" strokeWidth="4" strokeLinecap="round" />
        </>,
      );
    case "fritter":
      return g(
        <>
          <path d="M-8-47C16-52 34-40 43-22 53-2 46 22 28 37 10 51-18 48-34 34-51 18-52-10-40-28-32-40-20-45-8-47Z" fill="#a8621b" />
          <path d="M-7-39C13-43 28-33 36-18 43-2 38 18 23 30 8 41-15 39-28 28-42 14-42-8-33-23-26-33-17-37-7-39Z" fill="#dc9a3a" />
          <path d="M-20-18l14 6M8-26l12 9M-26 8l13-3M2 2l15 5M-8 20l14-2M22 12l7-10" stroke="#5f8a33" strokeWidth="6" strokeLinecap="round" />
          <path d="M-4-12l8 3M-14 14l6 4M14-6l7 3" stroke="#fff4dc" strokeWidth="6" strokeLinecap="round" />
        </>,
      );
    case "patty":
      return g(
        <>
          <circle r="48" fill="#6e3f1d" />
          <circle r="40" fill="#8f562a" />
          <path d="M-26-10C-10-24 14-22 28-8M-22 14C-8 4 12 6 24 16" fill="none" stroke="#5b3216" strokeWidth="6" strokeLinecap="round" />
        </>,
      );
    case "noodle": {
      const a = 34 + chance(i, 3) * 14;
      return g(<path d={`M-${n1(a)} ${n1(chance(i, 4) * 20 - 10)}C-20-${n1(a)} 22-${n1(a)} ${n1(a)} ${n1(chance(i, 5) * 16)}S-6 ${n1(a)}-14 10`} fill="none" stroke={["#f3d79c", "#e8c27c", "#f8e3b4"][i % 3]} strokeWidth="6.5" strokeLinecap="round" />);
    }
    case "meatball":
      return g(
        <>
          <circle r="49" fill="#54290f" />
          <circle cx="-2" cy="-3" r="43" fill="#8a4a20" />
          <path d="M-26-18C-16-32 4-34 16-28" fill="none" stroke="#c07a42" strokeWidth="9" strokeLinecap="round" />
          <circle cx="12" cy="12" r="5" fill="#632f12" />
          <circle cx="-12" cy="8" r="4" fill="#632f12" />
        </>,
      );
    case "pea":
      return g(
        <>
          <circle r="49" fill="#5e9a34" />
          <circle cx="-12" cy="-14" r="16" fill="#9acb63" />
        </>,
      );
    case "potato":
      return g(
        <>
          <ellipse rx="49" ry="38" fill="#c9a457" />
          <ellipse cx="1" cy="-1" rx="42" ry="31" fill="#f3e0a2" />
          <path d="M-22-10C-10-18 10-18 22-10" fill="none" stroke="#fdf3cf" strokeWidth="7" strokeLinecap="round" />
        </>,
      );
    case "pepper":
      return g(<path d="M-46 12C-30-26 24-32 46 6" fill="none" stroke={i % 4 ? "#e8552b" : "#f07c3a"} strokeWidth="15" strokeLinecap="round" />);
    case "herb":
      return g(<path d="M0 48C-4 24-10 16-30 14-44 12-46-4-34-10-36-28-20-34-10-26-8-46 14-46 14-26 28-34 42-20 34-8 46 2 38 18 22 14 8 14 4 26 0 48Z" fill={i % 2 ? "#3f8a34" : "#54a03f"} />);
    case "onion":
      return g(<path d="M-44 14C-30-22 22-28 44 8" fill="none" stroke={i % 3 ? "#fbeec6" : "#f0d59a"} strokeWidth="11" strokeLinecap="round" opacity=".9" />);
    case "greens":
      return g(
        <>
          <path d="M-48 6C-46-14-30-14-26-26-14-34-4-24 6-30 20-36 26-22 38-20 52-10 44 4 48 14 38 26 26 20 16 28 2 34-8 24-20 28-36 30-40 18-48 6Z" fill={["#2f7a35", "#3f9040", "#256a30"][i % 3]} />
          <path d="M-38 6C-14-4 14-4 38 2M-14 1l-8-16M6-1l8-16M-4 1l-8 18M16 0l8 16" fill="none" stroke="#a5d07c" strokeWidth="4" strokeLinecap="round" />
        </>,
      );
    case "spinach":
      return g(<path d="M-46 14C-40-16-12-38 16-34 40-30 50-8 38 10 24 32-20 40-46 14Zm12-2C-10 2 12-6 32-14" fill={i % 2 ? "#2f6b2c" : "#3d7d33"} stroke="#8fb866" strokeWidth="3" />);
    case "lemon":
      return g(
        <>
          <circle r="48" fill="#f0c419" />
          <circle r="40" fill="#fff3b8" />
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <path key={a} d="M4-5 28-20A35 35 0 0 1 28 20L4 5Z" transform={`rotate(${a})`} fill="#f9dc55" />
          ))}
        </>,
      );
    case "chilli":
      return g(
        <>
          <circle r="42" fill="#d32a1e" />
          <circle r="25" fill="#f6b9a0" />
          <circle cx="6" cy="-4" r="7" fill="#fff0d0" />
        </>,
      );
    case "tomato":
      return g(<path d="M-44 6C-40-26-8-38 18-30 44-22 50 8 32 26 12 42-36 38-44 6Z" fill={i % 2 ? "#e2512c" : "#b02c14"} />);
    case "cheese":
      return g(<path d="M-44-6C-14-20 14 12 44-4" fill="none" stroke="#fff4c4" strokeWidth="14" strokeLinecap="round" />);
    case "rice":
    case "lentil":
      return null;
  }
}

/** Rice and lentils: too many to be pieces of their own, so one path of short strokes. */
function Grains({ food, count, radius }: { food: "rice" | "lentil"; count: number; radius: number }) {
  const d = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const r = radius * Math.sqrt((i + 0.5) / count);
        const a = i * GOLDEN + chance(i, 1);
        const t = chance(i, 2) * Math.PI;
        const l = food === "rice" ? 3.6 : 0.4;
        return `M${n1(Math.cos(a) * r - Math.cos(t) * l)} ${n1(Math.sin(a) * r - Math.sin(t) * l)}l${n1(Math.cos(t) * l * 2)} ${n1(Math.sin(t) * l * 2)}`;
      }).join(""),
    [count, radius, food],
  );
  return (
    <>
      <path d={d} stroke={food === "rice" ? "#c9bd98" : "#b86d12"} strokeWidth={food === "rice" ? 4.6 : 6} strokeLinecap="round" transform="translate(.8 1.4)" />
      <path d={d} stroke={food === "rice" ? "#fffdf4" : "#f3b847"} strokeWidth={food === "rice" ? 3.4 : 4.6} strokeLinecap="round" />
    </>
  );
}

const ENAMEL = { red: ["#c02a22", "#e35a48"], blue: ["#1f4f8f", "#4b80c4"], white: ["#e6e8df", "#2a5aa0"], yellow: ["#e2a81c", "#f7cf5b"] } as const;

/** One pan with its dinner, around (0, 0). `people` sizes it and counts what is in it; `step` (from 1) shows how far it has got, left out it is done. */
export function Pan({ dish: d, people, step }: { dish: Dish; people: number; step?: number }) {
  const { size, batches } = panFor(d, people);
  const R = size * 5;
  const inner = d.vessel === "pot" ? R - 7 : R - 11;
  const food = inner - 3;
  const each = d.piece && batches > 1 ? Math.ceil((d.piece.per * people) / batches) : null;
  const area = (Math.PI * (food / 10) ** 2) / 100;
  return (
    <g>
      <ellipse cx="5" cy="9" rx={R + 3} ry={R + 3} fill="var(--pan-shadow)" />
      {d.vessel === "frying" ? (
        <>
          <g transform="rotate(38)">
            <path d={`M${R - 4}-11h34l${R * 0.85}-3a13 13 0 0 1 0 28l-${R * 0.85}-3h-34Z`} fill="var(--iron)" transform="translate(0 -1)" />
            <circle cx={R + R * 0.85 + 26} cy="0" r="5" fill="var(--hob)" />
          </g>
          <circle r={R} fill="var(--iron)" />
          <circle r={R - 4} fill="none" stroke="var(--iron-edge)" strokeWidth="2.5" />
          <circle r={inner} fill="#24211d" />
        </>
      ) : (
        <>
          {[0, 180].map((a) => (
            <path key={a} d={`M${R - 6}-20h16a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10h-16v-11h11v-18h-11Z`} transform={`rotate(${a})`} fill={ENAMEL[d.enamel ?? "red"][0]} />
          ))}
          <circle r={R} fill={ENAMEL[d.enamel ?? "red"][0]} />
          <circle r={R - 3} fill="none" stroke={ENAMEL[d.enamel ?? "red"][1]} strokeWidth="3" />
          <circle r={inner} fill="#d8dcd6" />
        </>
      )}
        {(step === undefined || step >= (d.from ?? 1)) && (
          <>
            <circle r={food} fill={d.surface} />
            <circle r={food - 4} fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="5" />
          </>
        )}
        {d.layers.map((l, at) => {
          if (step !== undefined && (step < (l.from ?? d.from ?? 1) || step === l.out)) return null;
          const count = each && l.food !== "pea" && l.food !== "herb" && l.per ? each : Math.round(l.per ? l.per * people : (l.dense ?? 0) * area);
          if (l.food === "rice" || l.food === "lentil") return <Grains key={at} food={l.food} count={Math.round(count * 2.6)} radius={food - 4} />;
          const s = l.size * 10;
          const reach = Math.max(0, food * (l.spread ?? 1) - s * 0.5);
          return Array.from({ length: count }, (_, i) => {
            // A ring of its own for a handful, the sunflower for many.
            const few = count <= 5;
            const r = count === 1 ? reach * 0.45 : few ? Math.min(reach, (s * 0.54) / Math.sin(Math.PI / count)) : reach * Math.sqrt((i + 0.5) / count);
            const a = few ? (i / count) * Math.PI * 2 + at + 0.4 : i * GOLDEN + at * 1.7;
            const j = few ? 0 : s * 0.12;
            return (
              <g key={`${at}-${i}`} transform={`translate(${n1(Math.cos(a) * r + (chance(i, at) - 0.5) * j)} ${n1(Math.sin(a) * r + (chance(i, at + 9) - 0.5) * j)}) rotate(${Math.round(chance(i, at + 5) * 360)})`}>
                <Piece food={l.food} s={s} i={i} />
              </g>
            );
          });
        })}
      <path d={`M${n1(-R * 0.78)} ${n1(-R * 0.5)}A${n1(R * 0.93)} ${n1(R * 0.93)} 0 0 1 ${n1(-R * 0.2)} ${n1(-R * 0.91)}`} fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

/** The main pan of a dinner by itself. The frame holds the largest pan, so every picture is to the same scale. */
export function PanPicture({ recipe: r, people, className }: { recipe: Recipe; people: number; className?: string }) {
  return (
    <svg viewBox="-190 -168 380 344" aria-hidden="true" className={cn("block w-full overflow-visible", className)}>
      {r.dishes[0] && <Pan dish={r.dishes[0]} people={people} />}
    </svg>
  );
}

export interface RingState {
  /** What stands on it. */
  recipe?: Recipe;
  heat?: number;
  /** How far the dinner has got: the step, from 1. Left out, it is ready to eat. */
  step?: number;
  /** 1 full to 0 done. */
  left?: number;
  done?: boolean;
}

const FLAMES = 32;
/** The hob from above. Rings, supports and flames are drawn once; what stands on them comes from outside. */
export function Hob({ kitchen: k, people, rings, className, children }: { kitchen: Kitchen; people: number; rings: Record<string, RingState | undefined>; className?: string; /** Placed over the drawing. */ children?: ReactNode }) {
  const width = k.rings.length * 360;
  return (
    <div className={cn("relative", className)}>
      <svg viewBox={`0 0 ${width} 380`} aria-hidden="true" className="block w-full overflow-visible">
        {k.rings.map((ring, i) => {
          const s = rings[ring.id];
          const dish = s?.recipe && dishAt(s.recipe, ring.id);
          const r = dish ? panFor(dish, people).size * 5 : 70;
          return (
            <g key={ring.id} transform={`translate(${180 + i * 360} 186)`}>
              <circle r="172" fill="var(--well)" />
              <circle r="172" fill="none" stroke="var(--well-edge)" strokeWidth="2" />
              {[45, 135, 225, 315].map((a) => (
                <rect key={a} x="34" y="-6" width="140" height="12" rx="5" transform={`rotate(${a})`} fill="var(--iron)" />
              ))}
              <circle r="46" fill="var(--iron)" />
              <circle r="34" fill="none" stroke="var(--iron-edge)" strokeWidth="4" />
              {!!s?.heat && (
                <g className="su-hob-flame">
                  {Array.from({ length: FLAMES }, (_, f) => {
                    const long = (dish ? 5 : 0) + s.heat! * 6.5 + (f % 2) * 3;
                    const at = dish ? r - 2 : 48;
                    return <path key={f} d={`M${n1(at)}-6Q${n1(at + long * 0.7)}-5 ${n1(at + long)} 0 ${n1(at + long * 0.7)} 5 ${n1(at)} 6Z`} transform={`rotate(${(f * 360) / FLAMES})`} fill={f % 2 ? "var(--flame)" : "var(--flame-hi)"} />;
                  })}
                </g>
              )}
              {dish && (
                <g key={s.recipe!.id} className="su-hob-land">
                  <Pan dish={dish} people={people} step={s.step} />
                </g>
              )}
              {s?.left !== undefined && (
                <g transform="rotate(-90)">
                  <circle r={r + 19} fill="none" stroke="var(--rim)" strokeWidth="13" />
                  <circle r={r + 19} fill="none" stroke={s.done ? "var(--alarm)" : "var(--timer)"} strokeWidth="9" pathLength="100" strokeDasharray={`${s.done ? 100 : Math.max(0, s.left * 100)} 100`} className={s.done ? "su-hob-ring" : undefined} />
                </g>
              )}
            </g>
          );
        })}
      </svg>
      {children}
    </div>
  );
}
