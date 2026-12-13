export type RevisionKind = "manual" | "autosave";

export interface Revision {
  id: string;
  /** Epoch ms. */
  createdAt: number;
  author: string;
  kind: RevisionKind;
  text: string;
  /** A name for a manual save. */
  label?: string;
  title?: string;
}

export type DiffOp = { type: "equal" | "del" | "ins"; text: string };
export type DiffPiece = DiffOp | { type: "fold"; lines: number; text: string; id: string };

const pad = (n: number) => String(n).padStart(2, "0");
const dayKey = (ts: number) => Math.floor(ts / 86_400_000);

/** "16:48", in UTC so a version reads the same everywhere. */
export const clock = (ts: number) => {
  const d = new Date(ts);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Today", "Yesterday" or "Nov 24". */
export function dayLabel(ts: number, now: number): string {
  const diff = dayKey(now) - dayKey(ts);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  const d = new Date(ts);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}${d.getUTCFullYear() === new Date(now).getUTCFullYear() ? "" : `, ${d.getUTCFullYear()}`}`;
}

export const stamp = (ts: number, now: number) => `${dayLabel(ts, now)} ${clock(ts)}`;

export const revisionTitle = (r: Revision) => r.title ?? r.label ?? (r.kind === "autosave" ? "Autosave" : "Manual save");

/** Newest first. */
export const byNewest = (revisions: Revision[]) => [...revisions].sort((a, b) => b.createdAt - a.createdAt);

/** The versions to list: autosaves only when asked, but never the open or the current one. */
export function visibleRevisions(sorted: Revision[], showAutosaves: boolean, keep: (string | undefined)[]): Revision[] {
  return sorted.filter((r) => showAutosaves || r.kind === "manual" || keep.includes(r.id));
}

export function groupByDay(revisions: Revision[], now: number): { label: string; items: Revision[] }[] {
  const groups: { label: string; key: number; items: Revision[] }[] = [];
  for (const r of revisions) {
    const key = dayKey(r.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(r);
    else groups.push({ label: dayLabel(r.createdAt, now), key, items: [r] });
  }
  return groups;
}

const tokens = (s: string) => s.match(/\s+|[^\s]+/g) ?? [];
const isSpace = (t: string) => /^\s/.test(t);

/** A word by word diff (longest common subsequence). */
export function wordDiff(from: string, to: string): DiffOp[] {
  const a = tokens(from);
  const b = tokens(to);
  if (a.length * b.length > 4_000_000) return [{ type: "del", text: from }, { type: "ins", text: to }].filter((o) => o.text) as DiffOp[];
  const n = a.length;
  const m = b.length;
  const dp: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ops: DiffOp[] = [];
  const push = (type: DiffOp["type"], text: string) => {
    const last = ops[ops.length - 1];
    if (last && last.type === type) last.text += text;
    else ops.push({ type, text });
  };
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      push("equal", a[i]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) push("del", a[i++]);
    else push("ins", b[j++]);
  }
  while (i < n) push("del", a[i++]);
  while (j < m) push("ins", b[j++]);
  // A change that swallows a space next to an unchanged word reads better with the space kept with the word: move leading blanks of a change into the equal run before it.
  return mergeBlanks(ops);
}

/** Put a run of blanks between two changes of the same kind inside one change, so "year round." stays one mark. */
function mergeBlanks(ops: DiffOp[]): DiffOp[] {
  const out: DiffOp[] = [];
  for (let k = 0; k < ops.length; k++) {
    const op = ops[k];
    const prev = out[out.length - 1];
    const next = ops[k + 1];
    const after = ops[k + 2];
    if (op.type === "equal" && !op.text.trim() && !op.text.includes("\n") && prev && next && after && prev.type !== "equal" && next.type !== "equal" && after.type !== "equal") {
      // blanks only between changes: keep them inside both sides
      prev.text += op.text;
      continue;
    }
    if (prev && prev.type === op.type) prev.text += op.text;
    else out.push({ ...op });
  }
  return orderChanges(out);
}

/** Within a run of changes, deletions come before insertions. */
function orderChanges(ops: DiffOp[]): DiffOp[] {
  const out: DiffOp[] = [];
  let i = 0;
  while (i < ops.length) {
    if (ops[i].type === "equal") {
      out.push(ops[i++]);
      continue;
    }
    let del = "";
    let ins = "";
    while (i < ops.length && ops[i].type !== "equal") {
      if (ops[i].type === "del") del += ops[i].text;
      else ins += ops[i].text;
      i++;
    }
    if (del) out.push({ type: "del", text: del });
    if (ins) out.push({ type: "ins", text: ins });
  }
  return out;
}

export function diffStats(ops: DiffOp[]): { added: number; removed: number } {
  const count = (type: DiffOp["type"]) => ops.filter((o) => o.type === type).reduce((n, o) => n + tokens(o.text).filter((t) => !isSpace(t)).length, 0);
  return { added: count("ins"), removed: count("del") };
}

/** "+1 word, -2 words", or "No changes". */
export function statsText({ added, removed }: { added: number; removed: number }): string {
  if (!added && !removed) return "No changes";
  const w = (n: number) => `${n} ${n === 1 ? "word" : "words"}`;
  return [added ? `+${w(added)}` : "", removed ? `-${w(removed)}` : ""].filter(Boolean).join(", ");
}

const CONTEXT = 3;

/** Folds long unchanged stretches: keeps `context` lines next to a change and hides the rest behind one line, when that hides at least two lines. */
export function foldUnchanged(ops: DiffOp[], context = CONTEXT): DiffPiece[] {
  const out: DiffPiece[] = [];
  const hasChange = ops.some((o) => o.type !== "equal");
  ops.forEach((op, idx) => {
    if (op.type !== "equal" || !hasChange) {
      out.push(op);
      return;
    }
    const head = idx > 0 ? context : 0;
    const tail = idx < ops.length - 1 ? context : 0;
    const pieces = op.text.split("\n");
    const hidden = pieces.length - head - tail;
    if (hidden < 2) {
      out.push(op);
      return;
    }
    const shownHead = pieces.slice(0, head).join("\n");
    const shownTail = pieces.slice(pieces.length - tail).join("\n");
    const fold = pieces.slice(head, pieces.length - tail);
    if (head) out.push({ type: "equal", text: shownHead });
    out.push({ type: "fold", lines: fold.length, text: (head ? "\n" : "") + fold.join("\n") + (tail ? "\n" : ""), id: `${idx}` });
    if (tail) out.push({ type: "equal", text: shownTail });
  });
  return out;
}
