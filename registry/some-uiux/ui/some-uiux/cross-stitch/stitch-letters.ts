/** @registry part-of="cross-stitch" */
/**
 * Letters to sew: capitals are 7 stitches high, small letters 5, with room above for the two marks a Vietnamese vowel
 * can carry and below for tails and the dot. Letters with marks are put together from the letter and its marks.
 */

/** Rows one line of text takes: 5 for marks, 7 for capitals, 2 for tails. */
export const TEXT_ROWS = 14;
const TOP = 5;

// Rows from top to bottom, set on the line; a leading number is how many rows hang below it.
const GLYPHS: Record<string, string> = {
  A: ".xxx./x...x/x...x/xxxxx/x...x/x...x/x...x", B: "xxxx./x...x/x...x/xxxx./x...x/x...x/xxxx.", C: ".xxx./x...x/x..../x..../x..../x...x/.xxx.",
  D: "xxxx./x...x/x...x/x...x/x...x/x...x/xxxx.", E: "xxxxx/x..../x..../xxxx./x..../x..../xxxxx", F: "xxxxx/x..../x..../xxxx./x..../x..../x....",
  G: ".xxx./x...x/x..../x.xxx/x...x/x...x/.xxx.", H: "x...x/x...x/x...x/xxxxx/x...x/x...x/x...x", I: "xxx/.x./.x./.x./.x./.x./xxx",
  J: "..xxx/...x./...x./...x./...x./x..x./.xx..", K: "x...x/x..x./x.x../xx.../x.x../x..x./x...x", L: "x..../x..../x..../x..../x..../x..../xxxxx",
  M: "x...x/xx.xx/x.x.x/x.x.x/x...x/x...x/x...x", N: "x...x/xx..x/x.x.x/x..xx/x...x/x...x/x...x", O: ".xxx./x...x/x...x/x...x/x...x/x...x/.xxx.",
  P: "xxxx./x...x/x...x/xxxx./x..../x..../x....", Q: ".xxx./x...x/x...x/x...x/x.x.x/x..x./.xx.x", R: "xxxx./x...x/x...x/xxxx./x.x../x..x./x...x",
  S: ".xxxx/x..../x..../.xxx./....x/....x/xxxx.", T: "xxxxx/..x../..x../..x../..x../..x../..x..", U: "x...x/x...x/x...x/x...x/x...x/x...x/.xxx.",
  V: "x...x/x...x/x...x/x...x/x...x/.x.x./..x..", W: "x...x/x...x/x...x/x.x.x/x.x.x/xx.xx/x...x", X: "x...x/x...x/.x.x./..x../.x.x./x...x/x...x",
  Y: "x...x/x...x/.x.x./..x../..x../..x../..x..", Z: "xxxxx/....x/...x./..x../.x.../x..../xxxxx",
  a: ".xx./...x/.xxx/x..x/.xxx", b: "x.../x.../xxx./x..x/x..x/x..x/xxx.", c: ".xxx/x.../x.../x.../.xxx", d: "...x/...x/.xxx/x..x/x..x/x..x/.xxx",
  e: ".xx./x..x/xxxx/x.../.xxx", f: ".xx/x../xxx/x../x../x../x..", g: "2.xxx/x..x/x..x/x..x/.xxx/...x/.xx.", h: "x.../x.../xxx./x..x/x..x/x..x/x..x",
  i: "x/./x/x/x/x/x", j: "2.x/../.x/.x/.x/.x/.x/.x/x.", k: "x.../x.../x..x/x.x./xx../x.x./x..x", l: "x./x./x./x./x./x./.x",
  m: "xxxx./x.x.x/x.x.x/x.x.x/x.x.x", n: "xxx./x..x/x..x/x..x/x..x", o: ".xx./x..x/x..x/x..x/.xx.", p: "2xxx./x..x/x..x/x..x/xxx./x.../x...",
  q: "2.xxx/x..x/x..x/x..x/.xxx/...x/...x", r: "x.xx/xx../x.../x.../x...", s: ".xxx/x.../.xx./...x/xxx.", t: "x../x../xxx/x../x../x../.xx",
  u: "x..x/x..x/x..x/x..x/.xxx", v: "x...x/x...x/.x.x./.x.x./..x..", w: "x...x/x.x.x/x.x.x/x.x.x/.x.x.", x: "x..x/x..x/.xx./x..x/x..x",
  y: "2x..x/x..x/x..x/x..x/.xxx/...x/.xx.", z: "xxxx/...x/.xx./x.../xxxx", ı: "x/x/x/x/x",
  0: ".xxx./x...x/x..xx/x.x.x/xx..x/x...x/.xxx.", 1: ".x./xx./.x./.x./.x./.x./xxx", 2: ".xxx./x...x/....x/..xx./.x.../x..../xxxxx",
  3: ".xxx./x...x/....x/..xx./....x/x...x/.xxx.", 4: "...x./..xx./.x.x./x..x./xxxxx/...x./...x.", 5: "xxxxx/x..../xxxx./....x/....x/x...x/.xxx.",
  6: "..xx./.x.../x..../xxxx./x...x/x...x/.xxx.", 7: "xxxxx/....x/...x./..x../..x../..x../..x..", 8: ".xxx./x...x/x...x/.xxx./x...x/x...x/.xxx.",
  9: ".xxx./x...x/x...x/.xxxx/....x/...x./.xx..",
  Đ: ".xxxx./.x...x/.x...x/xxx..x/.x...x/.x...x/.xxxx.", đ: "..xxx/...x./.xxx./x..x./x..x./x..x./.xxx.",
  ß: ".xx./x..x/x..x/x.x./x..x/x..x/x.x.", Ø: ".xxxx/x...x/x..xx/x.x.x/xx..x/x...x/xxxx.", ø: ".xxx/x.xx/xx.x/xx.x/xxx.",
  Æ: ".xxxxx/x..x../x..x../xxxxx./x..x../x..x../x..xxx", æ: ".xxxx./..x..x/.xxxxx/x.x.../.xxxxx", Œ: ".xxxxx/x..x../x..x../x..xx./x..x../x..x../.xxxxx", œ: ".xxxx./x.x..x/x.xxxx/x.x.../.xxxxx",
  ".": "x", ",": "1.x/x.", "'": "x/x/./././.", "’": "x/x/./././.", "-": "xxx/.../...", "–": "xxxx/..../....", "+": "..x../..x../xxxxx/..x../..x..", "&": ".xx../x..x./x.x../.x.../x.x.x/x..x./.xx.x",
  "!": "x/x/x/x/x/./x", "?": ".xxx./x...x/....x/..xx./..x../...../..x..", ":": "x/././x", "/": "...x/...x/..x./..x./.x../x.../x...", "(": ".x/x./x./x./x./x./.x", ")": "x./.x/.x/.x/.x/.x/x.",
  "·": "x/./.", "•": "xx/xx/../..", "#": ".x.x./xxxxx/.x.x./.x.x./.x.x./xxxxx/.x.x.", '"': "x.x/x.x/.../.../.../...", "♥": ".x.x./xxxxx/xxxxx/.xxx./..x..",
};
/** Marks over a letter, two rows high. */
const ABOVE: Record<string, string> = { "\u0300": "x./.x", "\u0301": ".x/x.", "\u0302": ".x./x.x", "\u0303": ".x.x/x.x.", "\u0304": "xxx/...", "\u0306": "x.x/.x.", "\u0307": ".x/..", "\u0308": "x.x/...", "\u0309": "xx/.x", "\u030a": "xx/xx", "\u030b": ".x.x/x.x.", "\u030c": "x.x/.x." };
const SHAPE = new Set(["\u0302", "\u0306"]);
/** Shapes for letters that take their marks as one piece, or under them. */
const HORN = "\u031b";
const DOT = "\u0323";
const CEDILLA = "\u0327";

interface Letter {
  /** Cells as [x, y], y counted from the top of the line. */
  cells: [number, number][];
  w: number;
}

function letter(char: string): Letter {
  const [base = " ", ...marks] = Array.from(char.normalize("NFD"));
  if (!base.trim()) return { cells: [], w: 3 };
  const over = marks.filter((m) => ABOVE[m]);
  const g = GLYPHS[base === "i" && over.length ? "ı" : base];
  // A script this alphabet does not have leaves a gap the width of a letter.
  if (!g) return { cells: [], w: 4 };
  const low = /^\d(?=[.x])/.test(g) ? Number(g[0]) : 0;
  const rows = (low ? g.slice(1) : g).split("/");
  const cells: [number, number][] = [];
  const top = TOP + 7 + low - rows.length;
  const put = (shape: readonly string[], x0: number, y0: number) => shape.forEach((r, y) => Array.from(r).forEach((c, x) => c === "x" && cells.push([x + x0, y + y0])));
  put(rows, 0, top);
  let w = Math.max(...rows.map((r) => r.length));
  const wide = w;
  // One empty row, the circumflex or breve, and the tone mark above it, a little to the right as it is printed.
  let y = top - 3;
  const shape = over.find((m) => SHAPE.has(m));
  const tones = over.filter((m) => m !== shape);
  if (shape) {
    put((ABOVE[shape] ?? "").split("/"), Math.floor((wide - 3) / 2), y);
    y -= 2;
  }
  for (const m of tones) {
    const s = (ABOVE[m] ?? "").split("/");
    const mw = s[0]?.length ?? 2;
    const x = Math.max(0, Math.floor((wide - mw + 1) / 2)) + (shape && m !== "\u0303" && m !== "\u0300" ? 1 : 0);
    put(s, x, Math.max(0, y));
    w = Math.max(w, x + mw);
    y -= 2;
  }
  if (marks.includes(HORN)) {
    cells.push([wide, top - 1], [wide - 1, top]);
    w = Math.max(w, wide + 1);
  }
  if (marks.includes(DOT)) cells.push([Math.floor((wide - 1) / 2), TOP + 8]);
  if (marks.includes(CEDILLA)) cells.push([Math.floor(wide / 2), TOP + 7], [Math.floor(wide / 2) - 1, TOP + 8]);
  return { cells, w };
}

/**
 * Text as rows of a pattern, "x" for a stitch and "." for cloth, ready for `rows`. Latin letters with their marks, all
 * of Vietnamese, digits and common signs; a line break starts a new line.
 */
export function stitchText(text: string): string[] {
  const lines = text.normalize("NFC").split(/\r?\n/).map((line) => {
    let x = 0;
    const cells: [number, number][] = [];
    for (const char of Array.from(line.trim())) {
      const l = letter(char);
      for (const [cx, cy] of l.cells) cells.push([cx + x, cy]);
      x += l.w + 1;
    }
    return { cells, w: Math.max(0, x - 1) };
  });
  const wide = Math.max(1, ...lines.map((l) => l.w));
  return lines.flatMap(({ cells, w }) => {
    const rows = Array.from({ length: TEXT_ROWS }, () => new Array<string>(wide).fill("."));
    const from = Math.floor((wide - w) / 2);
    for (const [x, y] of cells) {
      const row = rows[y];
      if (row && x + from < wide) row[x + from] = "x";
    }
    return rows.map((r) => r.join(""));
  });
}
