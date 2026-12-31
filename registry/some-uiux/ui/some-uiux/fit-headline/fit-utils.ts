/** Line breaks and sizes for a headline that fills its box. Numbers in, numbers out; the same on the server and in the browser. */

/** Every width here is in em: a share of the font size, so it holds at any size. */
export interface WordWidths {
  /** Where each word starts and ends when the whole text is set on one line. */
  start: number[];
  end: number[];
  /** Empty space the font leaves before each word's first letter and after its last one. */
  before: number[];
  after: number[];
}

/** One way to set the text: which words end a line, and how wide each line is. */
export interface Setting {
  /** Index of the last word of each line. */
  ends: number[];
  /** Width of each line, in em. */
  widths: number[];
  widest: number;
}

const NARROW = /[ijlI.,:;'’‘|!¡·]/;
const SLIM = /[frt()[\]{}\-/"“”*]/;
const WIDE = /[mwMW@%&—…]/;
const FULL = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\uff00-\uff60\u{1f000}-\u{1faff}]/u;

const guess = (ch: string) => (FULL.test(ch) ? 1 : NARROW.test(ch) ? 0.28 : SLIM.test(ch) ? 0.38 : WIDE.test(ch) ? 0.88 : /[A-Z]/.test(ch) ? 0.69 : /\d/.test(ch) ? 0.61 : 0.575);

/** Widths for an average semibold sans, for the first paint, before the real font can be measured. */
export function guessWidths(words: readonly string[], tracking: number): WordWidths {
  const out: WordWidths = { start: [], end: [], before: [], after: [] };
  let x = 0;
  for (const word of words) {
    out.start.push(x);
    for (const ch of word) x += guess(ch) + tracking;
    out.end.push(x - tracking);
    out.before.push(0.05);
    out.after.push(0.04);
    x += 0.24 + tracking;
  }
  return out;
}

const lineWidth = (w: WordWidths, from: number, to: number) => Math.max(0.1, w.end[to] - w.start[from] - w.before[from] - w.after[to]);

function settingOf(w: WordWidths, ends: number[]): Setting {
  const widths = ends.map((end, i) => lineWidth(w, i ? ends[i - 1] + 1 : 0, end));
  return { ends, widths, widest: Math.max(...widths) };
}

/** The words over `count` lines so that the widest line is as short as it can be (the letters then get as large as they can). */
export function balance(w: WordWidths, count: number): Setting {
  const n = w.start.length;
  const lines = Math.max(1, Math.min(count, n));
  // best[l][j]: the widest line when words 0..j take l + 1 lines; from[l][j]: where the last of those lines starts.
  let best = Array.from({ length: n }, (_, j) => lineWidth(w, 0, j));
  const from: number[][] = [];
  for (let l = 1; l < lines; l++) {
    const row = new Array<number>(n).fill(Infinity);
    const cut = new Array<number>(n).fill(0);
    for (let j = l; j < n; j++)
      for (let i = l; i <= j; i++) {
        const v = Math.max(best[i - 1], lineWidth(w, i, j));
        if (v < row[j]) {
          row[j] = v;
          cut[j] = i;
        }
      }
    best = row;
    from.push(cut);
  }
  const ends = [n - 1];
  for (let l = lines - 2; l >= 0; l--) ends.unshift(from[l][ends[0]] - 1);
  return settingOf(w, ends);
}

/**
 * The settings a headline goes through as its box gets narrower: `lines` first (or the breaks written into the text),
 * then one more line each time, up to `max`.
 */
export function settings(w: WordWidths, written: readonly number[] | null, lines: number, max: number): Setting[] {
  const n = w.start.length;
  if (!n) return [];
  const first = written ? settingOf(w, [...written]) : balance(w, lines);
  const out = [first];
  for (let k = first.ends.length + 1; k <= Math.min(max, n); k++) {
    const next = balance(w, k);
    // A line more that does not make the letters larger (one long word) is no use.
    if (next.widest < out[out.length - 1].widest - 0.01) out.push(next);
  }
  return out;
}
