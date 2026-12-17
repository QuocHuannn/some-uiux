/** @registry part-of="code-magic-move" */
/* Pure helpers for CodeMagicMove (no React): code is cut into words, the words of two versions are paired, and every
   word's place, opacity and typed length during a move is a function of the move's progress alone. */
import { tokenize, type TokenKind } from "../code-block/code-block-utils";

export interface Word {
  text: string;
  kind: TokenKind;
  line: number;
  col: number;
}

export interface MoveWord {
  text: string;
  kind: TokenKind;
  /** Kept words have both ends; removed words only `from`; added words only `to`. */
  from?: { line: number; col: number };
  to?: { line: number; col: number };
  /** Added words: characters typed before this word starts, and the total typed in the move. */
  typedBefore?: number;
}

export interface MovePlan {
  words: MoveWord[];
  fromLines: number;
  toLines: number;
  typedTotal: number;
  /** Lines (0-based) of the destination that the step changed or added. */
  changed: Set<number>;
  added: number;
  removed: number;
}

const WORD = /[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|=>|===|!==|==|&&|\|\||\?\?|\.\.\.|[^\sA-Za-z_$\d]/g;

/** Tabs become two spaces; trailing blank lines go. */
export const cleanCode = (code: string) => code.replace(/\t/g, "  ").replace(/\r\n?/g, "\n").replace(/\s+$/, "");

/** The words of a snippet, in reading order, with their line and column. */
export function wordsOf(code: string, language?: string): { words: Word[]; lines: string[] } {
  const text = cleanCode(code);
  const lines = text.split("\n");
  const words: Word[] = [];
  tokenize(text, language).forEach((tokens, line) => {
    let col = 0;
    for (const t of tokens) {
      for (const m of t.text.matchAll(WORD)) words.push({ text: m[0], kind: t.kind, line, col: col + (m.index ?? 0) });
      col += t.text.length;
    }
  });
  return { words, lines };
}

/** Index pairs of a longest common subsequence of two lists under `same`. */
function lcs<T>(a: T[], b: T[], same: (x: T, y: T) => boolean): [number, number][] {
  const n = a.length;
  const m = b.length;
  const w = m + 1;
  const dp = new Uint16Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i * w + j] = same(a[i] as T, b[j] as T) ? (dp[(i + 1) * w + j + 1] ?? 0) + 1 : Math.max(dp[(i + 1) * w + j] ?? 0, dp[i * w + j + 1] ?? 0);
    }
  }
  const out: [number, number][] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (same(a[i] as T, b[j] as T)) {
      out.push([i, j]);
      i++;
      j++;
    } else if ((dp[(i + 1) * w + j] ?? 0) >= (dp[i * w + j + 1] ?? 0)) i++;
    else j++;
  }
  return out;
}

/** How two versions differ, line by line, for the header counts and the changed-line marks. */
function lineDiff(a: string[], b: string[]) {
  const kept = lcs(a, b, (x, y) => x === y);
  const keptB = new Set(kept.map(([, j]) => j));
  const changed = new Set<number>();
  b.forEach((l, j) => {
    if (!keptB.has(j) && l.trim()) changed.add(j);
  });
  const added = b.filter((l, j) => !keptB.has(j) && l.trim()).length;
  const removed = a.filter((l, i) => !kept.some(([k]) => k === i) && l.trim()).length;
  return { changed, added, removed };
}

/**
 * How a move between two versions plays: words common to both are paired along their longest shared run, then
 * leftover words with equal text are matched to the closest candidate, which lets a relocated line slide rather than
 * be typed again.
 */
export function planMove(fromCode: string, toCode: string, language?: string, diffBase?: string): MovePlan {
  const A = wordsOf(fromCode, language);
  const B = wordsOf(toCode, language);
  const pairs = lcs(A.words, B.words, (x, y) => x.text === y.text && x.kind === y.kind);
  const pairOfB = new Map<number, number>();
  const usedA = new Set<number>();
  for (const [i, j] of pairs) {
    pairOfB.set(j, i);
    usedA.add(i);
  }
  B.words.forEach((bw, j) => {
    if (pairOfB.has(j)) return;
    let best = -1;
    let bestD = Infinity;
    A.words.forEach((aw, i) => {
      if (usedA.has(i) || aw.text !== bw.text || aw.kind !== bw.kind) return;
      const d = Math.abs(aw.line - bw.line) * 6 + Math.abs(aw.col - bw.col);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best >= 0) {
      pairOfB.set(j, best);
      usedA.add(best);
    }
  });
  const words: MoveWord[] = [];
  let typed = 0;
  B.words.forEach((bw, j) => {
    const i = pairOfB.get(j);
    const aw = i === undefined ? undefined : A.words[i];
    if (aw) words.push({ text: bw.text, kind: bw.kind, from: { line: aw.line, col: aw.col }, to: { line: bw.line, col: bw.col } });
    else {
      words.push({ text: bw.text, kind: bw.kind, to: { line: bw.line, col: bw.col }, typedBefore: typed });
      typed += bw.text.length;
    }
  });
  A.words.forEach((aw, i) => {
    if (!usedA.has(i)) words.push({ text: aw.text, kind: aw.kind, from: { line: aw.line, col: aw.col } });
  });
  const base = diffBase === undefined ? A.lines : cleanCode(diffBase).split("\n");
  const diff = lineDiff(base, B.lines);
  return { words, fromLines: A.lines.length, toLines: B.lines.length, typedTotal: typed, ...diff };
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

/** Where the typing runs in a move's progress, and where removed words fade. */
export const PHASE = { fadeEnd: 0.28, glideStart: 0.12, glideLength: 0.5, typeStart: 0.55, typeEnd: 0.97 } as const;

export interface WordFrame {
  line: number;
  col: number;
  /** Extra lift in em (removed words rise as they go). */
  lift: number;
  opacity: number;
  /** Characters shown (added words type in). */
  shown: number;
}

/** One word at progress `p` (0..1) of its move. */
export function wordAt(w: MoveWord, p: number, typedTotal: number): WordFrame {
  const len = w.text.length;
  if (w.from && w.to) {
    // Kept: lower lines start slightly later, so a block moves like a wave rather than a slab.
    const start = PHASE.glideStart + Math.min(0.14, w.to.line * 0.012);
    const u = easeInOut(clamp01((p - start) / PHASE.glideLength));
    return { line: w.from.line + (w.to.line - w.from.line) * u, col: w.from.col + (w.to.col - w.from.col) * u, lift: 0, opacity: 1, shown: len };
  }
  if (w.from) {
    const u = clamp01(p / PHASE.fadeEnd);
    return { line: w.from.line, col: w.from.col, lift: -0.35 * easeOut(u), opacity: 1 - u, shown: len };
  }
  const to = w.to ?? { line: 0, col: 0 };
  const typedNow = typedTotal ? clamp01((p - PHASE.typeStart) / (PHASE.typeEnd - PHASE.typeStart)) * typedTotal : 0;
  const shown = Math.max(0, Math.min(len, Math.floor(typedNow - (w.typedBefore ?? 0) + 1e-6)));
  return { line: to.line, col: to.col, lift: 0, opacity: shown > 0 ? 1 : 0, shown };
}

/** The caret during typing: the end of the newest typed character, or null when nothing is being typed. */
export function caretAt(plan: MovePlan, p: number): { line: number; col: number } | null {
  if (!plan.typedTotal || p < PHASE.typeStart || p >= 1) return null;
  const typedNow = clamp01((p - PHASE.typeStart) / (PHASE.typeEnd - PHASE.typeStart)) * plan.typedTotal;
  let spot: { line: number; col: number } | null = null;
  for (const w of plan.words) {
    if (w.from || w.typedBefore === undefined || !w.to) continue;
    if (w.typedBefore > typedNow) break;
    spot = { line: w.to.line, col: w.to.col + Math.min(w.text.length, Math.floor(typedNow - w.typedBefore)) };
  }
  return spot;
}

/** Lines shown at progress `p`: the block's height eases between the two counts. */
export const linesAt = (plan: MovePlan, p: number) => plan.fromLines + (plan.toLines - plan.fromLines) * easeInOut(clamp01((p - 0.1) / 0.7));

/** Length of a move in ms at speed 1: close to one second, stretched for long insertions. */
export const moveMs = (plan: MovePlan) => 820 + Math.min(900, plan.typedTotal * 9);
