"use client";
/** @registry part-of="template-conference" */
/**
 * Cloth, drawn the way it is made: a grid that says which thread is on top at every crossing. The masthead, the
 * speakers' samples and the lanyard all come from the same few lines, so the lanyard is a true picture of a schedule.
 */
import { useId, useMemo } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { ClothDraft, Conference, Session, SessionKind } from "./conference-data";
import { endOf, startOf } from "./conference-utils";

interface Weave {
  cols: number;
  rows: number;
  /** Whether the warp (vertical) thread is on top at x, y. */
  up: (x: number, y: number) => boolean;
  /** CSS colour of each vertical and horizontal thread. */
  warp: (x: number) => string;
  weft: (y: number) => string;
}

const n = (v: number) => String(Math.round(v * 100) / 100);

/** Every visible float as a stroke with round ends, one path per colour. */
function floats({ cols, rows, up, warp, weft }: Weave): { colour: string; d: string }[] {
  const paths = new Map<string, string>();
  const add = (colour: string, d: string) => paths.set(colour, (paths.get(colour) ?? "") + d);
  for (let x = 0; x < cols; x++) {
    for (let y = 0; y < rows; y++) {
      if (!up(x, y)) continue;
      const from = y;
      while (y + 1 < rows && up(x, y + 1)) y++;
      add(warp(x), `M${n(x + 0.5)} ${n(from + 0.42)}V${n(y + 0.58)}`);
    }
  }
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (up(x, y)) continue;
      const from = x;
      while (x + 1 < cols && !up(x + 1, y)) x++;
      add(weft(y), `M${n(from + 0.42)} ${n(y + 0.5)}H${n(x + 0.58)}`);
    }
  }
  return [...paths].map(([colour, d]) => ({ colour, d }));
}

function Threads({ weave }: { weave: Weave }) {
  const id = useId();
  const paths = useMemo(() => floats(weave), [weave]);
  return (
    <>
      <rect width={weave.cols} height={weave.rows} fill="var(--cloth-gap)" />
      <defs>
        {paths.map((p, i) => (
          <path key={p.colour} id={`${id}${i}`} d={p.d} />
        ))}
      </defs>
      <g fill="none" strokeLinecap="round">
        <g strokeWidth="0.86">
          {paths.map((p, i) => (
            <use key={p.colour} href={`#${id}${i}`} stroke={p.colour} />
          ))}
        </g>
        {/* The light catches the upper left of every thread. */}
        <g stroke="#fff" strokeWidth="0.2" opacity="0.22" transform="translate(-0.14 -0.14)">
          {paths.map((p, i) => (
            <use key={p.colour} href={`#${id}${i}`} />
          ))}
        </g>
      </g>
    </>
  );
}

/* ── The name, woven ── */

// 5 by 7, written out in full so every letter can be checked by eye.
const FONT = `
A .###. #...# #...# ##### #...# #...# #...#
B ####. #...# #...# ####. #...# #...# ####.
C .#### #.... #.... #.... #.... #.... .####
D ####. #...# #...# #...# #...# #...# ####.
E ##### #.... #.... ####. #.... #.... #####
F ##### #.... #.... ####. #.... #.... #....
G .#### #.... #.... #..## #...# #...# .####
H #...# #...# #...# ##### #...# #...# #...#
I ##### ..#.. ..#.. ..#.. ..#.. ..#.. #####
J ..### ...#. ...#. ...#. ...#. #..#. .##..
K #...# #..#. #.#.. ##... #.#.. #..#. #...#
L #.... #.... #.... #.... #.... #.... #####
M #...# ##.## #.#.# #.#.# #...# #...# #...#
N #...# ##..# ##..# #.#.# #..## #..## #...#
O .###. #...# #...# #...# #...# #...# .###.
P ####. #...# #...# ####. #.... #.... #....
Q .###. #...# #...# #...# #.#.# #..#. .##.#
R ####. #...# #...# ####. #.#.. #..#. #...#
S .#### #.... #.... .###. ....# ....# ####.
T ##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..
U #...# #...# #...# #...# #...# #...# .###.
V #...# #...# #...# #...# #...# .#.#. ..#..
W #...# #...# #...# #.#.# #.#.# ##.## #...#
X #...# #...# .#.#. ..#.. .#.#. #...# #...#
Y #...# #...# .#.#. ..#.. ..#.. ..#.. ..#..
Z ##### ....# ...#. ..#.. .#... #.... #####
0 .###. #...# #..## #.#.# ##..# #...# .###.
1 ..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.
2 .###. #...# ....# ..##. .#... #.... #####
3 ####. ....# ....# .###. ....# ....# ####.
4 #...# #...# #...# ##### ....# ....# ....#
5 ##### #.... ####. ....# ....# #...# .###.
6 .###. #.... #.... ####. #...# #...# .###.
7 ##### ....# ...#. ..#.. ..#.. ..#.. ..#..
8 .###. #...# #...# .###. #...# #...# .###.
9 .###. #...# #...# .#### ....# ....# .###.
& .##.. #..#. #.#.. .#... #.#.# #..#. .##.#
- ..... ..... ..... .###. ..... ..... .....`;

const LETTERS = new Map(
  FONT.trim()
    .split("\n")
    .map((line) => {
      const [glyph, ...rows] = line.split(" ");
      return [glyph!, rows] as const;
    }),
);

/** Lines of text as cells, `scale` threads to a pixel, with a margin of ground cloth all round. */
function lettering(lines: string[], scale: number, margin: number) {
  const text = lines.map((l) => [...l.toUpperCase().normalize("NFD").replace(/\p{M}/gu, "")]);
  const width = (l: string[]) => l.reduce((w, ch) => w + (ch === " " ? 3 : 6), -1);
  const wide = Math.max(...text.map(width));
  const on = new Set<string>();
  text.forEach((line, row) => {
    let x = 0;
    for (const ch of line) {
      LETTERS.get(ch)?.forEach((bits, gy) => [...bits].forEach((bit, gx) => bit === "#" && on.add(`${x + gx},${row * 9 + gy}`)));
      x += ch === " " ? 3 : 6;
    }
  });
  const cols = wide * scale + margin * 2;
  const rows = (text.length * 9 - 2) * scale + margin * 2;
  return { cols, rows, at: (x: number, y: number) => on.has(`${Math.floor((x - margin) / scale)},${Math.floor((y - margin) / scale)}`) };
}

/** The masthead: ink cloth where the coloured warp comes to the surface to write the name, and hangs loose below. */
export function WovenName({ lines, rooms, fringe = 7, className }: { lines: string[]; rooms: number; fringe?: number; className?: string }) {
  const { weave, ends } = useMemo(() => {
    const { cols, rows, at } = lettering(lines, 2, 4);
    // A thread keeps its colour from top to bottom, so colours change in the gap between two letters, not inside one.
    const empty = (x: number) => Array.from({ length: rows }, (_, y) => at(x, y)).every((v) => !v);
    const edges = Array.from({ length: rooms - 1 }, (_, i) => {
      const ideal = Math.round(((i + 1) * cols) / rooms);
      for (let d = 0; d < cols; d++) for (const x of [ideal + d, ideal - d]) if (x > 0 && x < cols && empty(x) && empty(x - 1)) return x;
      return ideal;
    });
    const colour = (x: number) => `var(--loom-${edges.filter((e) => x >= e).length})`;
    const near = (x: number, y: number) => [-2, -1, 0, 1, 2].some((dx) => [-2, -1, 0, 1, 2].some((dy) => at(x + dx, y + dy)));
    const w: Weave = {
      cols,
      rows,
      // Letters: warp on top. Ground: warp underneath, with a speck of it at the binding points away from the letters.
      up: (x, y) => at(x, y) || (!near(x, y) && (x * 5 + y * 3) % 16 === 0),
      warp: colour,
      weft: () => "var(--thread-ink)",
    };
    const loose = new Map<string, string>();
    for (let x = 0; x < cols; x++) {
      const length = fringe * (0.62 + (((x * 7) % 5) + ((x * 3) % 4)) / 18);
      loose.set(colour(x), `${loose.get(colour(x)) ?? ""}M${x + 0.5} ${rows}v${n(length)}`);
    }
    return { weave: w, ends: [...loose] };
  }, [lines, rooms, fringe]);
  return (
    <svg viewBox={`0 0 ${weave.cols} ${weave.rows + fringe + 1}`} aria-hidden="true" focusable="false" className={cn("block h-auto w-full", className)}>
      <g fill="none" strokeWidth="0.5" strokeLinecap="round">
        {ends.map(([c, d]) => (
          <path key={c} d={d} stroke={c} />
        ))}
      </g>
      <Threads weave={weave} />
    </svg>
  );
}

/* ── Samples ── */

const KEY: Record<string, string> = { m: "var(--room-0)", i: "var(--room-1)", w: "var(--room-2)", k: "var(--thread-ink)", p: "var(--thread-raw)" };

/** A speaker's piece of cloth, cut with pinking shears. */
export function Swatch({ cloth, className }: { cloth: ClothDraft; className?: string }) {
  const id = useId();
  const cols = 28;
  const rows = 22;
  const weave = useMemo<Weave>(() => {
    const { draft, warp, weft } = cloth;
    return {
      cols,
      rows,
      up: (x, y) => draft[y % draft.length]![x % draft[0]!.length] === "1",
      warp: (x) => KEY[warp[x % warp.length]!] ?? KEY.p!,
      weft: (y) => KEY[weft[y % weft.length]!] ?? KEY.p!,
    };
  }, [cloth]);
  const teeth = [
    ...Array.from({ length: 14 }, (_, i) => `${i * 2} 1 ${i * 2 + 1} 0`),
    ...Array.from({ length: 11 }, (_, i) => `${cols - 1} ${i * 2} ${cols} ${i * 2 + 1}`),
    ...Array.from({ length: 14 }, (_, i) => `${cols - i * 2} ${rows - 1} ${cols - i * 2 - 1} ${rows}`),
    ...Array.from({ length: 11 }, (_, i) => `1 ${rows - i * 2} 0 ${rows - i * 2 - 1}`),
  ].join(" ");
  return (
    <svg viewBox={`0 0 ${cols} ${rows}`} aria-hidden="true" focusable="false" className={cn("block", className)}>
      <clipPath id={id}>
        <polygon points={teeth} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <Threads weave={weave} />
      </g>
    </svg>
  );
}

/* ── The lanyard ── */

/** One structure per kind of session, so a workshop feels different from a talk between your fingers. */
const STRUCTURE: Record<SessionKind, string[]> = {
  talk: ["1100", "0110", "0011", "1001"],
  demo: ["1000", "0101", "0010", "0101"],
  workshop: ["1100", "1100", "0011", "0011"],
  together: ["1001", "0110", "0110", "1001"],
  break: ["10", "01"],
};
const WIDTH = 13;

/** A quarter of an hour is one pick of weft. Sessions show in their room's colour, the rest stays undyed. */
function lanyard(conf: Conference, picked: Session[]): Weave {
  const colours: string[] = [];
  const kinds: SessionKind[] = [];
  conf.days.forEach((day, i) => {
    const all = conf.sessions.filter((s) => s.day === day);
    const from = Math.floor(Math.min(...all.map(startOf)) / 15) * 15;
    const to = Math.max(...all.map(endOf));
    if (i > 0) {
      colours.push(KEY.k!, KEY.k!, KEY.k!);
      kinds.push("break", "break", "break");
    }
    for (let t = from; t < to; t += 15) {
      const now = picked.filter((s) => s.day === day && startOf(s) < t + 15 && t < endOf(s));
      // Where two sessions clash their threads take turns.
      const s = now[(t / 15) % Math.max(1, now.length)];
      colours.push(s ? `var(--room-${conf.rooms.findIndex((r) => r.id === s.room)})` : KEY.p!);
      kinds.push(s?.kind ?? "break");
    }
  });
  return {
    cols: WIDTH,
    rows: colours.length,
    up: (x, y) => {
      const edge = x < 2 || x >= WIDTH - 2;
      const tile = STRUCTURE[edge ? "break" : kinds[y]!];
      return tile[y % tile.length]![x % tile[0]!.length] === "1";
    },
    warp: (x) => (x < 2 || x >= WIDTH - 2 ? KEY.k! : KEY.p!),
    weft: (y) => colours[y]!,
  };
}

/** The ribbon a schedule weaves, morning of the first day at the top (or left). */
export function Lanyard({ conf, picked, across = false, className }: { conf: Conference; picked: Session[]; across?: boolean; className?: string }) {
  const weave = useMemo(() => lanyard(conf, picked), [conf, picked]);
  return (
    <svg viewBox={across ? `0 0 ${weave.rows} ${weave.cols}` : `0 0 ${weave.cols} ${weave.rows}`} aria-hidden="true" focusable="false" className={cn("block", className)}>
      <g transform={across ? `matrix(0 1 1 0 0 0)` : undefined}>
        <Threads weave={weave} />
      </g>
    </svg>
  );
}
