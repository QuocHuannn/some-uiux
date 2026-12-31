/* Reading what was typed against the name, and where the letters come to lie. No React. */

/** A stretch of the name that falls as one: a letter, or a whole word in scripts whose letters join up. */
export interface NamePiece {
  text: string;
  /** How many letters of the name are typed once this one is down. */
  end: number;
  space: boolean;
}

/** What a person sees as one letter: "é", "👩‍🚀" and "ề" are one each. */
export function letters(text: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) return Array.from(new Intl.Segmenter("und", { granularity: "grapheme" }).segment(text), (s) => s.segment);
  return Array.from(text);
}

/** Marks nobody sees and nobody can type, which come along when a name was copied. */
const UNSEEN = /[\u200b\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff\u00ad]/g;
/** The name as it can be read and typed: on one line, without marks that do not show. */
export const readable = (name: string) => name.replace(UNSEEN, "").replace(/[\r\n\t]+/g, " ").trim();

/** Letters of these scripts are drawn joined to their neighbours, so taking one out would break the word. */
const JOINED = /[\u0600-\u07ff\u0840-\u08ff\u1800-\u18af\u0900-\u0dff\u0f00-\u0fff]/;

export function pieces(name: string): NamePiece[] {
  const all = letters(name);
  const out: NamePiece[] = [];
  const whole = JOINED.test(name);
  all.forEach((text, i) => {
    const space = /^\s+$/.test(text);
    const last = out[out.length - 1];
    if (whole && last && !space && !last.space) {
      last.text += text;
      last.end = i + 1;
    } else out.push({ text, end: i + 1, space });
  });
  return out;
}

/** The pieces in words, so a long name breaks between them. A space stays with the word before it. */
export function words(all: NamePiece[]): { piece: NamePiece; index: number }[][] {
  const out: { piece: NamePiece; index: number }[][] = [];
  all.forEach((piece, index) => {
    const last = out[out.length - 1];
    if (!last || (last[last.length - 1]!.piece.space && !piece.space)) out.push([{ piece, index }]);
    else last.push({ piece, index });
  });
  return out;
}

/** The same letter however it was put in: one or two code points, curly or straight quotes, long dashes, hard spaces. */
const plain = (s: string, matchCase: boolean) => {
  const t = s
    .normalize("NFC")
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/\s/g, " ");
  return matchCase ? t : t.toLowerCase();
};
const bare = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");

export interface Typed {
  /** Letters of the name that are right, from the start. */
  count: number;
  /** All of it, and nothing more. */
  done: boolean;
  /**
   * "wrong": the next letter typed is another one. "accent": it is the right letter without its accent, which is also how
   * an accented letter begins on many keyboards.
   */
  slip: "wrong" | "accent" | null;
}

export function readTyped(name: string, typed: string, matchCase = false): Typed {
  const want = letters(name).map((l) => plain(l, matchCase));
  // A pasted name often brings spaces along.
  const got = letters(typed.replace(UNSEEN, "").replace(/^\s+/, "")).map((l) => plain(l, matchCase));
  let count = 0;
  while (count < want.length && count < got.length && want[count] === got[count]) count++;
  const rest = got.slice(count);
  if (rest.every((l) => l === " ")) return { count, done: count === want.length, slip: rest.length > 0 && count < want.length ? "wrong" : null };
  const near = rest.length <= want.length - count && rest.every((l, i) => bare(l) === bare(want[count + i]!));
  return { count, done: false, slip: near ? "accent" : "wrong" };
}

/** A number from 0 to 1 that is always the same for the same letter, so the heap looks thrown but never changes. */
export const chance = (i: number, n: number) => {
  const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export interface PieceBox {
  /** Middle of the letter's ink where it stands in the name. */
  x: number;
  y: number;
  /** Size of the ink. */
  w: number;
  h: number;
}
export interface Lie {
  dx: number;
  dy: number;
  turn: number;
}

/** Where each letter comes to lie, in the order they fall: on the floor, or on the ones already there. */
export function heap(boxes: (PieceBox | null)[], floor: number, width: number): Lie[] {
  const down: { x: number; half: number; top: number }[] = [];
  return boxes.map((b, i) => {
    if (!b) return { dx: 0, dy: 0, turn: 0 };
    const long = b.w > b.h * 2.2;
    const turn = long ? (chance(i, 2) - 0.5) * 10 : (chance(i, 2) - 0.5) * 150;
    const a = (turn * Math.PI) / 180;
    const half = (Math.abs(b.w * Math.cos(a)) + Math.abs(b.h * Math.sin(a))) / 2;
    const tall = (Math.abs(b.h * Math.cos(a)) + Math.abs(b.w * Math.sin(a))) / 2;
    const x = Math.min(width - half - 4, Math.max(half + 4, b.x + (chance(i, 1) - 0.5) * 26));
    let ground = floor;
    // Ink boxes have empty corners, so a letter sinks a little into the one under it.
    for (const d of down) if (Math.abs(d.x - x) < (d.half + half) * 0.62) ground = Math.min(ground, d.top + tall * 0.35);
    const y = ground - tall;
    down.push({ x, half, top: y - tall });
    return { dx: x - b.x, dy: y - b.y, turn };
  });
}
