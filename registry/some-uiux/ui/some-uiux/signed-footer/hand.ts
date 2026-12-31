/*
 * A handwriting for any name, drawn for some-uiux. Every letter is the way a pen goes: points it passes through, upright,
 * with the baseline at 0, small letters 50 high and tall ones about 115. Small letters begin and end on the left and right
 * of their box, so that the letters of a word become one long stroke; dots, bars and accents are added after the word, as
 * a hand does. No React, no DOM.
 */

export type Point = readonly [x: number, y: number];

export interface Writing {
  /** One list of points per pen stroke, in writing order, y down. */
  strokes: Point[][];
  width: number;
  height: number;
  /** The baseline, from the top. */
  baseline: number;
  /** Characters this hand does not know. They are left out. */
  missing: string[];
}

interface Glyph {
  /** The strokes. The last one leads into the next letter when `on` is set. */
  s: Point[][];
  /** How far the pen moves on. */
  w: number;
  on?: boolean;
  /** The pen is lifted before it: joined, a c would be an e. */
  lift?: boolean;
  /** It ends high, so the next letter does not begin at the baseline. */
  high?: boolean;
  /** Added after the word. */
  late?: Point[][];
}

/** "2 30 10 48" as points. */
const pen = (path: string): Point[] => {
  const n = path.trim().split(/\s+/).map(Number);
  return Array.from({ length: n.length / 2 }, (_, i) => [n[i * 2]!, n[i * 2 + 1]!] as const);
};
const small = (path: string, w: number, late?: string[]): Glyph => ({ s: [pen(path)], w, on: true, late: late?.map(pen) });
const lifted = (g: Glyph): Glyph => ({ ...g, lift: true });
const high = (g: Glyph): Glyph => ({ ...g, high: true });
const big = (w: number, on: boolean, ...paths: string[]): Glyph => ({ s: paths.map(pen), w, on });

const LETTERS: Readonly<Record<string, Glyph>> = {
  a: small("38 42 27 50 13 42 5 22 11 3 24 5 35 22 41 47 39 20 45 2 58 11", 58),
  b: high(small("8 22 21 66 27 100 20 115 12 100 9 60 10 16 20 1 35 9 40 30 32 45 27 36 40 32 54 38", 54)),
  c: lifted(small("36 38 35 46 25 50 12 41 5 20 13 2 28 2 44 13", 44)),
  d: small("38 42 27 50 13 42 5 22 11 3 24 5 36 26 44 76 47 113 43 70 41 20 47 2 60 11", 60),
  e: small("6 14 22 25 32 39 25 51 12 42 6 21 14 2 28 3 42 13", 42),
  f: small("8 18 24 62 32 100 25 116 17 100 15 50 13 -20 17 -53 27 -50 26 -26 17 2 30 4 44 13", 44),
  g: small("38 42 27 50 13 42 5 22 11 3 24 6 35 24 41 47 40 4 36 -38 24 -56 13 -45 24 -20 44 0 58 12", 58),
  h: small("8 20 21 66 27 100 20 115 12 98 9 50 8 1 14 27 27 48 37 42 37 18 43 2 56 11", 56),
  i: small("7 24 14 48 12 18 19 1 33 11", 33, ["17 73 19 76"]),
  j: small("7 26 16 49 15 4 10 -40 -1 -56 -11 -44 1 -18 20 2 34 12", 34, ["20 73 22 76"]),
  k: small("8 20 21 66 27 100 20 115 12 98 9 50 8 1 13 24 27 46 36 40 28 26 15 23 27 16 39 2 54 11", 54),
  l: small("8 20 21 66 28 100 21 115 13 98 10 44 14 6 22 1 34 11", 34),
  m: small("4 28 11 48 11 24 9 1 15 29 26 49 34 42 32 1 38 29 49 49 58 41 57 16 63 2 76 11", 76),
  n: small("4 28 11 48 11 24 9 1 15 28 28 49 38 41 37 16 43 2 56 11", 56),
  o: high(small("30 47 17 49 6 34 7 12 18 1 31 9 37 28 30 46 24 40 38 36 52 40", 52)),
  p: small("5 26 14 49 13 8 8 -54 13 2 21 38 34 50 44 36 40 11 27 1 17 9 34 1 56 11", 56),
  q: small("38 42 27 50 13 42 5 22 11 3 24 6 35 24 41 47 39 -4 36 -54 45 -42 48 -14 62 12", 62),
  r: small("7 26 14 49 19 55 20 43 32 43 30 18 36 2 49 11", 49),
  s: small("7 14 20 40 25 54 28 38 36 19 29 2 14 2 12 9 30 2 50 11", 50),
  t: small("8 22 18 62 22 92 18 60 15 18 23 1 37 11", 37, ["2 61 20 63 38 67"]),
  u: small("5 26 12 48 10 18 18 1 30 11 39 33 42 48 39 18 46 2 59 11", 59),
  v: high(small("4 28 11 48 15 24 23 1 35 22 39 44 33 47 36 38 52 41", 52)),
  w: high(small("4 28 11 48 10 18 18 1 29 12 36 42 35 18 44 1 57 13 62 42 56 47 60 38 76 41", 76)),
  x: small("6 32 16 49 25 36 30 13 39 1 53 11", 53, ["44 48 26 26 7 1"]),
  y: small("5 26 12 48 11 20 20 3 32 14 41 47 40 4 36 -38 24 -56 13 -45 24 -20 44 0 58 12", 58),
  z: small("7 36 17 49 27 44 36 47 24 25 8 3 21 6 34 -1 50 11", 50),
  ı: small("7 24 14 48 12 18 19 1 33 11", 33),
  æ: small("38 42 27 50 13 42 5 22 11 3 24 5 35 22 41 47 40 20 46 5 58 18 71 36 66 50 54 43 48 24 54 3 68 3 82 13", 82),
  œ: small("30 47 17 49 6 34 7 12 18 1 31 7 40 20 54 26 66 38 60 51 48 44 41 24 48 3 62 3 76 13", 76),
  ß: big(54, false, "10 -4 16 50 24 96 38 114 51 102 46 78 32 62 46 52 54 30 46 6 28 0 22 8"),
  þ: big(50, false, "24 112 17 56 6 -52", "13 12 22 38 36 50 46 38 42 12 28 0 13 8"),

  A: big(80, true, "2 14 9 1 22 22 44 86 56 114 58 88 60 26 67 2 80 11", "18 40 42 41 70 47"),
  B: big(74, false, "20 106 16 52 11 0", "2 90 22 112 52 108 60 84 44 62 24 58 50 58 68 36 58 8 32 -3 8 8"),
  C: big(70, true, "58 88 60 106 42 114 18 88 7 44 17 6 42 -2 70 13"),
  D: big(86, false, "24 106 20 52 14 4", "2 88 26 112 60 102 78 62 64 18 36 -2 5 3"),
  E: big(66, true, "54 92 48 112 28 110 21 84 30 64 44 62 24 58 8 34 14 4 38 -1 66 13"),
  F: big(54, false, "4 92 16 110 42 105 74 114", "44 106 38 52 28 6 12 -3 2 12", "20 56 40 57 60 63"),
  G: big(80, true, "58 90 58 108 42 114 18 90 7 46 17 8 40 6 56 34 60 56 58 4 50 -38 32 -50 22 -36 46 -10 80 12"),
  H: big(84, true, "2 90 14 112 18 88 14 34 8 0", "12 52 36 54 64 60", "72 113 62 66 57 16 66 1 84 11"),
  I: big(48, false, "18 107 34 109 54 113", "36 109 31 56 24 3", "2 1 22 3 42 7"),
  J: big(60, true, "8 90 22 111 42 107 62 113", "46 109 42 50 34 -18 18 -44 6 -30 24 -8 60 12"),
  K: big(76, true, "4 92 16 110 17 86 13 36 8 0", "70 112 44 78 17 52 36 46 50 16 60 0 76 11"),
  L: big(68, true, "10 74 26 106 40 112 40 92 28 48 18 10 4 3 10 13 32 2 50 -2 68 12"),
  M: big(102, true, "2 12 9 1 18 34 30 108 38 62 48 12 62 60 78 112 80 66 82 14 89 1 102 11"),
  N: big(82, false, "2 12 9 1 16 40 26 110 40 62 60 4 68 52 78 104 92 113"),
  O: big(82, false, "46 113 20 98 7 56 18 8 44 -2 70 26 75 72 60 104 44 108 38 97 50 90 70 95 86 106"),
  P: big(66, false, "20 105 16 52 10 -3", "2 88 24 112 54 108 66 84 52 60 22 53"),
  Q: big(92, true, "44 113 20 98 7 56 18 8 44 -2 70 26 75 72 60 104 42 110 30 104", "36 24 52 10 70 -6 92 10"),
  R: big(80, true, "20 105 16 52 10 0", "2 88 24 112 52 108 62 86 46 62 22 55 42 46 54 16 64 1 80 11"),
  S: big(64, false, "56 88 56 108 38 114 18 98 22 76 44 56 52 28 36 2 14 0 2 16 12 22"),
  T: big(50, false, "2 90 14 110 42 105 76 114", "44 106 38 50 30 6 16 -3 6 9"),
  U: big(84, true, "2 90 13 112 17 86 12 34 26 3 48 14 62 60 70 111 62 60 60 16 69 1 84 11"),
  V: big(70, false, "2 90 13 112 20 82 30 2 48 48 64 100 80 113"),
  W: big(100, false, "2 90 13 112 17 72 24 3 40 48 52 98 55 50 62 3 82 52 96 102 112 113"),
  X: big(78, true, "4 94 18 112 30 92 46 24 60 1 78 11", "72 112 38 60 4 2"),
  Y: big(72, true, "2 90 13 112 17 82 28 60 46 74 60 111 56 58 46 -16 30 -48 14 -38 32 -10 72 12"),
  Z: big(72, true, "8 90 20 110 42 105 66 112 42 62 6 4 24 9 50 -3 72 12"),

  Æ: big(98, true, "2 14 9 1 26 28 46 70 66 111", "64 110 82 109 102 114", "28 44 54 45 84 51", "66 110 61 58 57 8 72 -2 98 11"),
  Œ: big(98, true, "62 104 42 114 18 96 7 54 18 8 40 -2 58 10", "64 110 80 109 100 114", "58 56 72 56 86 60", "65 110 60 58 57 8 72 -2 98 11"),
  Þ: big(62, false, "20 110 14 54 8 -2", "12 82 38 90 58 74 52 48 34 36 14 34"),

  "0": big(58, false, "36 82 24 84 12 68 6 38 14 5 30 -2 44 14 49 46 42 76 28 86"),
  "1": big(40, false, "8 62 28 84 24 42 20 0"),
  "2": big(58, false, "8 66 24 84 42 72 34 42 6 2 24 6 50 0"),
  "3": big(54, false, "10 74 28 84 42 68 22 46 42 34 36 6 16 -2 4 10"),
  "4": big(58, false, "28 84 6 30 28 28 52 32", "40 52 36 24 32 -4"),
  "5": big(56, false, "16 82 11 48 34 50 44 28 32 2 14 -2 4 8", "16 82 32 80 48 84"),
  "6": big(54, false, "38 84 14 56 6 22 20 0 40 14 32 38 10 22"),
  "7": big(52, false, "6 76 26 80 48 82 30 40 20 0", "14 40 40 44"),
  "8": big(54, false, "42 74 30 85 16 78 16 62 30 46 42 28 38 6 22 -2 9 10 14 30 32 48 43 62 42 76"),
  "9": big(52, false, "40 72 24 84 9 66 18 46 36 56 41 74 36 34 26 -2"),
  "&": big(82, false, "72 38 50 6 26 -2 8 14 20 40 40 62 38 84 24 82 26 58 48 24 76 2"),
  ".": big(24, false, "10 1 12 3"),
  ",": big(24, false, "12 4 11 -6 4 -16"),
  "'": big(22, false, "16 114 14 100 9 90"),
  "-": big(44, false, "6 30 20 31 38 34"),
  "+": big(52, false, "6 34 24 35 46 38", "28 56 26 36 23 14"),
  "!": big(28, false, "20 110 14 60 10 24", "8 2 10 4"),
  "/": big(44, false, "42 112 22 52 2 -14"),
};

/** Accents over a small letter, around its middle; a capital moves them up. y counts from the baseline. */
const MARKS: Readonly<Record<string, string[]>> = {
  "\u0300": ["-10 82 0 72 5 64"],
  "\u0301": ["-5 64 3 74 12 84"],
  "\u0302": ["-12 64 -1 80 11 65"],
  "\u0303": ["-14 66 -6 76 4 68 14 78"],
  "\u0304": ["-12 70 0 71 13 73"],
  "\u0306": ["-14 80 -11 70 -2 65 8 69 14 81"],
  "\u0307": ["0 73 2 76"],
  "\u0308": ["-9 72 -7 75", "8 74 10 77"],
  "\u0309": ["-6 78 3 86 7 76 -1 66"],
  "\u030a": ["1 65 -6 68 -8 75 -4 82 3 84 9 79 9 71 4 65 -1 66"],
  "\u030b": ["-9 64 -3 80", "4 65 11 82"],
  "\u030c": ["-11 80 -1 65 12 81"],
  "\u031b": ["17 46 26 54 24 66"],
  "\u0323": ["0 -16 2 -13"],
  "\u0326": ["3 -12 5 -20 -1 -30"],
  "\u0327": ["2 -2 9 -10 8 -19 -5 -22"],
  "\u0328": ["10 0 4 -14 16 -18"],
};
/** Letters that do not come apart into a letter and an accent. */
const TWINS: Readonly<Record<string, { base: string; late?: string[] }>> = {
  đ: { base: "d", late: ["26 84 42 86 58 90"] },
  Đ: { base: "D", late: ["4 52 22 54 42 58"] },
  Ð: { base: "D", late: ["4 52 22 54 42 58"] },
  // On a tall letter the hook is a comma beside it.
  ď: { base: "d", late: ["62 114 61 104 55 93"] },
  ť: { base: "t", late: ["40 104 39 95 33 85"] },
  ľ: { base: "l", late: ["44 114 43 104 37 93"] },
  Ľ: { base: "L", late: ["58 114 57 104 51 93"] },
  ģ: { base: "g", late: ["22 66 21 76 28 85"] },
  ð: { base: "d", late: ["30 84 44 90 56 98"] },
  ø: { base: "o", late: ["38 56 22 24 4 -8"] },
  Ø: { base: "O", late: ["76 118 42 56 6 -8"] },
  ł: { base: "l", late: ["2 48 16 58 32 70"] },
  Ł: { base: "L", late: ["10 44 28 56 50 70"] },
  "’": { base: "'" },
  "‘": { base: "'" },
  "–": { base: "-" },
  "—": { base: "-" },
};
const PAIRS: Readonly<Record<string, string>> = { ẞ: "SS", ĳ: "ij", Ĳ: "IJ", "…": "..." };

/** Where an accent goes over a letter: the middle of its body, not of its box. */
const MIDDLE: Readonly<Record<string, number>> = { i: 15, ı: 15, j: 17, l: 22, t: 20, m: 34, w: 34, c: 24, e: 22, r: 22, s: 24, A: 52, E: 36, I: 36, O: 42, U: 40, C: 36, N: 50, S: 36, Y: 36, Z: 40 };

/** Accents that do not stand on the letter. */
const LOW = "\u031b\u0323\u0326\u0327\u0328";
/** Letters that go below the line themselves: what belongs under them moves to the right of it. */
const DEEP = "gjpqyGJY";

const SPACE = 34;
/** How far tall letters lean to the right. */
const SLANT = 0.24;

/** The name as the way a pen goes over the paper. `hand` other than 0 gives every letter a small difference of its own. */
export function writeName(name: string, hand = 1): Writing {
  const strokes: Point[][] = [];
  const missing: string[] = [];
  let x = 0;
  /** The stroke a small letter can go on with. */
  let open: Point[] | null = null;
  /** Dots and bars wait until the word is written. */
  let late: Point[][] = [];
  let up = false;
  let roof = false;
  let seed = 7;
  const loose = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647 - 0.5) * 2 * hand;
  };
  const endWord = () => {
    strokes.push(...late);
    late = [];
    open = null;
  };
  let text = name.normalize("NFC");
  for (const [from, to] of Object.entries(PAIRS)) text = text.replaceAll(from, to);
  for (const char of text) {
    if (/\s/.test(char)) {
      endWord();
      x += SPACE;
      continue;
    }
    const twin = TWINS[char];
    const [base = "", ...given] = twin ? [twin.base] : Array.from(char.normalize("NFD"));
    // Unicode calls the comma of Latvian a cedilla.
    const marks = given.map((m) => (m === "\u0327" && "GKLNRgklnr".includes(base) ? "\u0326" : m));
    // A dot makes room for an accent.
    const glyph = LETTERS[base === "i" && marks.some((m) => !LOW.includes(m)) ? "ı" : base];
    if (!glyph || marks.some((m) => !MARKS[m])) {
      if (!missing.includes(char)) missing.push(char);
      continue;
    }
    // A tall letter does not run into the roof of a T.
    if (roof && "bdfhkl".includes(base)) x += 15;
    roof = base === "T" || base === "F";
    const [dy, wide] = [loose() * 1.6, 1 + loose() * 0.035];
    const put = (p: Point): Point => [x + p[0] * wide, p[1] + (p[1] > 8 ? dy : 0)];
    const joins = glyph.on && !glyph.lift && base === base.toLowerCase() && /\p{L}/u.test(base);
    glyph.s.forEach((s, i) => {
      const points = s.map(put);
      if (i === 0 && open && joins) open.push(...(up && s[0]![1] < 35 ? points.slice(1) : points));
      else strokes.push(points);
      if (i === glyph.s.length - 1) open = glyph.on ? (i === 0 && open && joins ? open : points) : null;
    });
    const capital = base !== base.toLowerCase();
    // The bar of an A is not the end of the pen's way: the leg before it is.
    if (glyph.on && capital && glyph.s.length > 1 && glyph.s.at(-1)!.at(-1)![0] < glyph.w - 4) {
      const bar = strokes.pop()!;
      late.unshift(bar);
      open = strokes.at(-1)!;
    }
    late.push(...(glyph.late ?? []).map((s) => s.map(put)), ...(twin?.late ?? []).map((s) => pen(s).map(put)));
    const middle = MIDDLE[base] ?? glyph.w * 0.42;
    marks.forEach((m, i) => {
      const horn = m === "\u031b";
      // A second accent stands on the first, and the horn of a capital at its shoulder.
      const over = LOW.includes(m) ? (horn && capital ? 52 : 0) : (capital ? 62 : "bdfhklt".includes(base) ? 52 : 0) + marks.slice(0, i).filter((o) => !LOW.includes(o)).length * 18;
      const beside = horn ? glyph.w * (capital ? 0.26 : 0.1) : m === "\u0328" ? glyph.w * 0.26 : LOW.includes(m) && DEEP.includes(base) ? 34 : 0;
      late.push(...MARKS[m]!.map((s) => pen(s).map(([px, py]): Point => put([px + middle + beside, py + over]))));
    });
    x += glyph.w * wide + (glyph.on ? 0 : 8);
    if (!glyph.on) open = null;
    up = !!glyph.high;
  }
  endWord();

  const all = strokes.flat().map(([px, py]): Point => [px + py * SLANT, -py]);
  if (!all.length) return { strokes: [], width: 0, height: 0, baseline: 0, missing };
  const pad = 10;
  const left = Math.min(...all.map((p) => p[0])) - pad;
  const top = Math.min(...all.map((p) => p[1])) - pad;
  return {
    strokes: strokes.map((s) => s.map(([px, py]): Point => [px + py * SLANT - left, -py - top])),
    width: Math.max(...all.map((p) => p[0])) - left + pad,
    height: Math.max(...all.map((p) => p[1])) - top + pad,
    baseline: -top,
    missing,
  };
}
