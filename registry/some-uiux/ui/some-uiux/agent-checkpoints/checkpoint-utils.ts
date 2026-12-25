/** Pure parts of the agent checkpoints: ordering, netting of files across checkpoints, line diff, formatting. No React. */

export type FileStatus = "added" | "modified" | "deleted";

export interface CheckpointFile {
  path: string;
  status?: FileStatus;
  added?: number;
  removed?: number;
  /** Contents before and after the checkpoint. With both, a comparison shows the real diff; otherwise the counts. */
  before?: string;
  after?: string;
}

export interface Checkpoint {
  id: string;
  /** The step that saved it. */
  step: string;
  /** Epoch ms. */
  at: number;
  /** The run's elapsed time when it was saved. */
  elapsedMs: number;
  /** The run's total cost when it was saved. */
  cost: number;
  summary?: string;
  files: CheckpointFile[];
}

export interface NetFile {
  path: string;
  status: FileStatus;
  added: number;
  removed: number;
  /** The real diff, when contents are known. */
  diff?: DiffLine[];
}

export type DiffLine = { kind: "add" | "del" | "ctx"; text: string };

/** Oldest first. */
export const byAge = (list: Checkpoint[]) => [...list].sort((a, b) => a.at - b.at);

export const fileCounts = (f: CheckpointFile) => ({ added: f.added ?? 0, removed: f.removed ?? 0 });

export function totals(files: CheckpointFile[]) {
  return files.reduce((t, f) => ({ added: t.added + (f.added ?? 0), removed: t.removed + (f.removed ?? 0) }), { added: 0, removed: 0 });
}

export function statusOf(f: CheckpointFile): FileStatus {
  return f.status ?? "modified";
}

export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}

export function formatClock(at: number): string {
  const d = new Date(at);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")} UTC`;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** A line diff by longest common subsequence: enough for file-sized text. */
export function lineDiff(before: string, after: string): DiffLine[] {
  const a = before === "" ? [] : before.split("\n");
  const b = after === "" ? [] : after.split("\n");
  const n = a.length;
  const m = b.length;
  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) lcs[i]![j] = a[i] === b[j] ? lcs[i + 1]![j + 1]! + 1 : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!);
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ kind: "ctx", text: a[i++]! });
      j++;
    } else if (lcs[i + 1]![j]! >= lcs[i]![j + 1]!) out.push({ kind: "del", text: a[i++]! });
    else out.push({ kind: "add", text: b[j++]! });
  }
  while (i < n) out.push({ kind: "del", text: a[i++]! });
  while (j < m) out.push({ kind: "add", text: b[j++]! });
  return out;
}

/**
 * The files changed from after checkpoint `from` up to and including checkpoint `to` (both oldest-first positions), as one entry
 * per path: the status of the first touch (deleted if the last is a delete), the first `before` against the last `after`.
 * A file added and then deleted is dropped. Without contents the counts are summed.
 */
export function netFiles(ordered: Checkpoint[], from: number, to: number): NetFile[] {
  const map = new Map<string, CheckpointFile[]>();
  for (let i = from + 1; i <= to; i++) for (const f of ordered[i]?.files ?? []) map.set(f.path, [...(map.get(f.path) ?? []), f]);
  const out: NetFile[] = [];
  for (const [path, touches] of map) {
    const first = touches[0]!;
    const last = touches[touches.length - 1]!;
    if (statusOf(first) === "added" && statusOf(last) === "deleted") continue;
    const status: FileStatus = statusOf(last) === "deleted" ? "deleted" : statusOf(first) === "added" ? "added" : "modified";
    const known = (first.before !== undefined || statusOf(first) === "added") && (last.after !== undefined || statusOf(last) === "deleted");
    if (known) {
      const diff = lineDiff(status === "added" ? "" : (first.before ?? ""), status === "deleted" ? "" : (last.after ?? ""));
      out.push({ path, status, diff, added: diff.filter((l) => l.kind === "add").length, removed: diff.filter((l) => l.kind === "del").length });
    } else {
      const t = totals(touches);
      out.push({ path, status, ...t });
    }
  }
  return out;
}

/** What a restore to `target` changes: every checkpoint between the run's position and the target, its files summed by path. */
export function restoreImpact(ordered: Checkpoint[], currentIdx: number, targetIdx: number) {
  const reapply = targetIdx > currentIdx;
  const lo = Math.min(currentIdx, targetIdx);
  const hi = Math.max(currentIdx, targetIdx);
  const map = new Map<string, { path: string; status: FileStatus; added: number; removed: number }>();
  for (let i = lo + 1; i <= hi; i++)
    for (const f of ordered[i]?.files ?? []) {
      const prev = map.get(f.path);
      const c = fileCounts(f);
      map.set(f.path, { path: f.path, status: statusOf(f), added: (prev?.added ?? 0) + c.added, removed: (prev?.removed ?? 0) + c.removed });
    }
  const files = [...map.values()];
  const t = totals(files);
  return { reapply, checkpoints: hi - lo, files, added: t.added, removed: t.removed, cost: Math.abs((ordered[hi]?.cost ?? 0) - (ordered[lo]?.cost ?? 0)) };
}

/** Squares for a file's change bar: a green one per 4 added lines and a red one per 4 removed, five at most. */
export function barSquares(added: number, removed: number): ("add" | "del" | "none")[] {
  const a = Math.ceil(added / 4);
  const d = Math.ceil(removed / 4);
  const k = Math.min(5, a + d);
  const ga = a + d > 5 ? Math.round((a / (a + d)) * 5) : a;
  return Array.from({ length: 5 }, (_, i): "add" | "del" | "none" => (i < ga ? "add" : i < k ? "del" : "none"));
}
