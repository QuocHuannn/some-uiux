/**
 * The maths behind Inline Diff, Change Summary and Prose Diff: a Myers sequence diff, line operations, hunks (built
 * from two texts or read from a unified patch), the changed words inside a line, and the +/- block bar.
 */

export type DiffOpType = "ctx" | "del" | "add";
export interface DiffOp {
  type: DiffOpType;
  text: string;
  /** 1-based line in the old file (unchanged and removed lines). */
  old?: number;
  /** 1-based line in the new file (unchanged and added lines). */
  new?: number;
}

export interface Hunk {
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  /** The text after the second "@@" of a patch header (a function name, for example). */
  section?: string;
  ops: DiffOp[];
}

export type HunkDecision = "accept" | "reject";
export type FileStatus = "A" | "M" | "D" | "R";

/** Past this many lines (both sides together) a diff is not computed; the whole file shows as replaced. */
const MAX_SEQUENCE = 12_000;

export type SeqOp<T> = { kind: "eq" | "del" | "add"; a?: T; b?: T };

/**
 * Myers' O(ND) shortest edit script between two sequences. `eq` decides whether two items are the same.
 * Returns the edits in order; deletions come before additions inside every change.
 */
export function diffSeq<T>(a: readonly T[], b: readonly T[], eq: (x: T, y: T) => boolean = (x, y) => x === y): SeqOp<T>[] {
  let lo = 0;
  while (lo < a.length && lo < b.length && eq(a[lo]!, b[lo]!)) lo++;
  let hiA = a.length;
  let hiB = b.length;
  while (hiA > lo && hiB > lo && eq(a[hiA - 1]!, b[hiB - 1]!)) {
    hiA--;
    hiB--;
  }
  const out: SeqOp<T>[] = [];
  for (let i = 0; i < lo; i++) out.push({ kind: "eq", a: a[i], b: b[i] });
  const x0 = a.slice(lo, hiA);
  const y0 = b.slice(lo, hiB);
  const n = x0.length;
  const m = y0.length;
  if (n + m > MAX_SEQUENCE) {
    for (const x of x0) out.push({ kind: "del", a: x });
    for (const y of y0) out.push({ kind: "add", b: y });
  } else if (n === 0 || m === 0) {
    for (const x of x0) out.push({ kind: "del", a: x });
    for (const y of y0) out.push({ kind: "add", b: y });
  } else {
    const max = n + m;
    const off = max + 1;
    const v = new Int32Array(2 * max + 3);
    const trace: Int32Array[] = [];
    search: for (let d = 0; d <= max; d++) {
      trace.push(v.slice());
      for (let k = -d; k <= d; k += 2) {
        let x = k === -d || (k !== d && v[off + k - 1]! < v[off + k + 1]!) ? v[off + k + 1]! : v[off + k - 1]! + 1;
        let y = x - k;
        while (x < n && y < m && eq(x0[x]!, y0[y]!)) {
          x++;
          y++;
        }
        v[off + k] = x;
        if (x >= n && y >= m) break search;
      }
    }
    const rev: SeqOp<T>[] = [];
    let x = n;
    let y = m;
    for (let d = trace.length - 1; d >= 0; d--) {
      const vv = trace[d]!;
      const k = x - y;
      const prevK = k === -d || (k !== d && vv[off + k - 1]! < vv[off + k + 1]!) ? k + 1 : k - 1;
      const prevX = vv[off + prevK]!;
      const prevY = prevX - prevK;
      while (x > prevX && y > prevY) {
        rev.push({ kind: "eq", a: x0[x - 1], b: y0[y - 1] });
        x--;
        y--;
      }
      if (d > 0) {
        if (x === prevX) rev.push({ kind: "add", b: y0[y - 1] });
        else rev.push({ kind: "del", a: x0[x - 1] });
      }
      x = prevX;
      y = prevY;
    }
    rev.reverse();
    out.push(...rev);
  }
  for (let i = hiA; i < a.length; i++) out.push({ kind: "eq", a: a[i], b: b[hiB + i - hiA] });
  // Removed items first inside every change, so a removed line sits right above its replacement.
  for (let k = 0; k < out.length; k++) {
    if (out[k]!.kind === "eq") continue;
    let end = k;
    while (end < out.length && out[end]!.kind !== "eq") end++;
    const run = out.slice(k, end);
    out.splice(k, run.length, ...run.filter((o) => o.kind === "del"), ...run.filter((o) => o.kind === "add"));
    k = end;
  }
  return out;
}

/** Line operations between two texts, with line numbers. */
export function diffLines(before: string, after: string): DiffOp[] {
  const a = before === "" ? [] : before.split("\n");
  const b = after === "" ? [] : after.split("\n");
  let o = 0;
  let nw = 0;
  return diffSeq(a, b).map((e): DiffOp => {
    if (e.kind === "eq") return { type: "ctx", text: e.a!, old: ++o, new: ++nw };
    if (e.kind === "del") return { type: "del", text: e.a!, old: ++o };
    return { type: "add", text: e.b!, new: ++nw };
  });
}

const HEAD = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@ ?(.*)$/;

/** Hunks of a one-file unified diff (the "@@ -a,b +c,d @@" blocks; anything before the first one is ignored). */
export function parsePatch(patch: string): Hunk[] {
  const hunks: Hunk[] = [];
  let h: Hunk | undefined;
  let o = 0;
  let nw = 0;
  for (const line of patch.replace(/\r\n/g, "\n").replace(/\n+$/, "").split("\n")) {
    const head = HEAD.exec(line);
    if (head) {
      h = { oldStart: +head[1]!, oldLines: +(head[2] ?? 1), newStart: +head[3]!, newLines: +(head[4] ?? 1), section: head[5] || undefined, ops: [] };
      hunks.push(h);
      o = h.oldStart;
      nw = h.newStart;
      continue;
    }
    if (!h || line.startsWith("\\")) continue;
    // A hunk ends where the counts of its header are met; what follows (the next "diff --git") is not part of it.
    if (h.ops.filter((p) => p.type !== "add").length >= h.oldLines && h.ops.filter((p) => p.type !== "del").length >= h.newLines) continue;
    if (line.startsWith("+")) h.ops.push({ type: "add", text: line.slice(1), new: nw++ });
    else if (line.startsWith("-")) h.ops.push({ type: "del", text: line.slice(1), old: o++ });
    else if (line.startsWith(" ") || line === "") h.ops.push({ type: "ctx", text: line.slice(1), old: o++, new: nw++ });
  }
  return hunks;
}

export interface PatchFile {
  path: string;
  oldPath?: string;
  status: FileStatus;
  patch: string;
}

/** The files of a whole git patch ("diff --git" blocks): path, status from its headers, and the patch of each. */
export function parseMultiPatch(patch: string): PatchFile[] {
  const lines = patch.replace(/\r\n/g, "\n").split("\n");
  const files: PatchFile[] = [];
  let cur: { head: string[]; body: string[]; from?: string; to?: string; status?: FileStatus } | undefined;
  const flush = () => {
    if (!cur) return;
    const path = cur.to ?? cur.from ?? "";
    const status: FileStatus = cur.status ?? (cur.from && cur.to && cur.from !== cur.to ? "R" : "M");
    files.push({ path, oldPath: cur.from && cur.from !== path ? cur.from : undefined, status, patch: cur.body.join("\n") });
    cur = undefined;
  };
  const strip = (p: string) => (p === "/dev/null" ? undefined : p.replace(/^[ab]\//, ""));
  for (const line of lines) {
    const git = /^diff --git a\/(.+?) b\/(.+)$/.exec(line);
    if (git) {
      flush();
      cur = { head: [], body: [], from: git[1], to: git[2] };
      continue;
    }
    if (!cur) {
      // A plain "--- a/x" / "+++ b/y" patch without git headers.
      if (line.startsWith("--- ")) cur = { head: [], body: [], from: strip(line.slice(4).trim()) };
      continue;
    }
    if (line.startsWith("new file mode")) cur.status = "A";
    else if (line.startsWith("deleted file mode")) cur.status = "D";
    else if (line.startsWith("rename from ")) {
      cur.status = "R";
      cur.from = line.slice(12);
    } else if (line.startsWith("rename to ")) cur.to = line.slice(10);
    else if (line.startsWith("--- ") && !cur.body.length) {
      const p = strip(line.slice(4).trim());
      if (p === undefined) cur.status ??= "A";
      else cur.from = p;
    } else if (line.startsWith("+++ ") && !cur.body.length) {
      const p = strip(line.slice(4).trim());
      if (p === undefined) cur.status ??= "D";
      else cur.to = p;
    } else if (HEAD.test(line) || cur.body.length) cur.body.push(line);
    if (cur.status === "D" && cur.from) cur.to = cur.from;
  }
  flush();
  return files.filter((f) => f.path);
}

/** Changes with `context` lines around them. What lies between hunks is returned as folds: folds[i] sits before hunk i, the last one after the final hunk. */
export function toHunks(ops: DiffOp[], context: number): { hunks: Hunk[]; folds: DiffOp[][] } {
  const changed = ops.map((op, i) => (op.type !== "ctx" ? i : -1)).filter((i) => i >= 0);
  if (!changed.length) return { hunks: [], folds: [ops] };
  const ranges: [number, number][] = [];
  for (const i of changed) {
    const lo = Math.max(0, i - context);
    const hi = Math.min(ops.length - 1, i + context);
    const last = ranges[ranges.length - 1];
    if (last && lo <= last[1] + 1) last[1] = Math.max(last[1], hi);
    else ranges.push([lo, hi]);
  }
  const folds: DiffOp[][] = [];
  const hunks: Hunk[] = [];
  let at = 0;
  for (const [lo, hi] of ranges) {
    folds.push(ops.slice(at, lo));
    const part = ops.slice(lo, hi + 1);
    const firstOld = part.find((o) => o.old !== undefined)?.old;
    const firstNew = part.find((o) => o.new !== undefined)?.new;
    const prevOld = ops.slice(0, lo).filter((o) => o.type !== "add").length;
    const prevNew = ops.slice(0, lo).filter((o) => o.type !== "del").length;
    hunks.push({
      oldStart: firstOld ?? prevOld + 1,
      oldLines: part.filter((o) => o.type !== "add").length,
      newStart: firstNew ?? prevNew + 1,
      newLines: part.filter((o) => o.type !== "del").length,
      ops: part,
    });
    at = hi + 1;
  }
  folds.push(ops.slice(at));
  return { hunks, folds };
}

export function countOps(hunks: readonly Hunk[]): { added: number; removed: number } {
  let added = 0;
  let removed = 0;
  for (const h of hunks)
    for (const o of h.ops) {
      if (o.type === "add") added++;
      else if (o.type === "del") removed++;
    }
  return { added, removed };
}

const TOKENS = /\w+|\s+|[^\w\s]/g;

/** Words of a line: runs of letters and digits, runs of space, single marks. */
export const lineTokens = (s: string): string[] => s.match(TOKENS) ?? [];

export interface MarkedText {
  text: string;
  /** The words that changed: drawn as <ins> / <del>. */
  mark: boolean;
}

const nonSpace = (t: string[]) => t.filter((x) => x.trim()).length;

/** Joins neighbouring pieces with the same mark, so a run of changed words is one mark. */
function runs(parts: MarkedText[]): MarkedText[] {
  const out: MarkedText[] = [];
  for (const p of parts) {
    if (!p.text) continue;
    const last = out[out.length - 1];
    if (last && last.mark === p.mark) last.text += p.text;
    else out.push({ ...p });
  }
  return out;
}

/**
 * What changed inside a removed / added pair of lines, as [removed side, added side]. The shared start and end are
 * left alone; of the middle, the words that differ are marked (an insertion marks only the inserted words). Returns
 * null when the lines have little in common: a line rewritten end to end gains nothing from word marks.
 */
export function wordMarks(a: string, b: string): [MarkedText[], MarkedText[]] | null {
  const x = lineTokens(a);
  const y = lineTokens(b);
  let p = 0;
  while (p < x.length && p < y.length && x[p] === y[p]) p++;
  let s = 0;
  while (s < x.length - p && s < y.length - p && x[x.length - 1 - s] === y[y.length - 1 - s]) s++;
  const pre = x.slice(0, p).join("");
  const post = x.slice(x.length - s).join("");
  const mx = x.slice(p, x.length - s);
  const my = y.slice(p, y.length - s);
  if (!pre.trim() && !post.trim()) return null;
  const share = (mid: string[], total: string) => (total.length ? mid.join("").length / total.length : 0);
  if (Math.max(share(mx, a), share(my, b)) > 0.6) return null;
  const whole = (): [MarkedText[], MarkedText[]] => [
    runs([{ text: pre, mark: false }, { text: mx.join(""), mark: true }, { text: post, mark: false }]),
    runs([{ text: pre, mark: false }, { text: my.join(""), mark: true }, { text: post, mark: false }]),
  ];
  if (!mx.length || !my.length) return whole();
  const ops = diffSeq(mx, my);
  const matched = ops.filter((o) => o.kind === "eq" && o.a!.trim()).length;
  // A middle with little in common is one changed stretch, not a scatter of marks.
  if (matched / Math.min(nonSpace(mx), nonSpace(my)) < 0.5) return whole();
  const left: MarkedText[] = [{ text: pre, mark: false }];
  const right: MarkedText[] = [{ text: pre, mark: false }];
  for (const o of ops) {
    if (o.kind === "eq") {
      left.push({ text: o.a!, mark: false });
      right.push({ text: o.b!, mark: false });
    } else if (o.kind === "del") left.push({ text: o.a!, mark: true });
    else right.push({ text: o.b!, mark: true });
  }
  left.push({ text: post, mark: false });
  right.push({ text: post, mark: false });
  return [runs(left), runs(right)];
}

/** Pairs of removed and added lines inside each change (first with first), for word marks and the split view. */
export function pairOps(ops: readonly DiffOp[]): Map<DiffOp, DiffOp> {
  const map = new Map<DiffOp, DiffOp>();
  for (let k = 0; k < ops.length; ) {
    if (ops[k]!.type === "ctx") {
      k++;
      continue;
    }
    const dels: DiffOp[] = [];
    const adds: DiffOp[] = [];
    while (k < ops.length && ops[k]!.type !== "ctx") (ops[k]!.type === "del" ? dels : adds).push(ops[k++]!);
    dels.forEach((d, i) => {
      const a = adds[i];
      if (a) {
        map.set(d, a);
        map.set(a, d);
      }
    });
  }
  return map;
}

/** Five blocks for a +/- count: [green, red]; the rest are grey. How many blocks light up grows with the size of the change. */
export function changeBlocks(added: number, removed: number): [number, number] {
  const total = added + removed;
  if (total <= 0) return [0, 0];
  const n = Math.min(5, Math.max(1, Math.ceil(Math.log(total) / Math.log(2.5))));
  const green = Math.round((added / total) * n);
  return [green, n - green];
}

/** Status of a file from what is known about it. */
export function fileStatus(f: { status?: FileStatus; oldPath?: string; path: string; before?: string; after?: string }): FileStatus {
  if (f.status) return f.status;
  if (f.oldPath && f.oldPath !== f.path) return "R";
  if (f.before !== undefined && f.after !== undefined) {
    if (f.before === "" && f.after !== "") return "A";
    if (f.after === "" && f.before !== "") return "D";
  } else if (f.before === undefined && f.after !== undefined) return "A";
  else if (f.after === undefined && f.before !== undefined) return "D";
  return "M";
}
