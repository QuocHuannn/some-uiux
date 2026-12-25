"use client";
/**
 * The review drawing of Agent Inbox: one file as a line diff with a Unified / Split switch, folded unchanged runs and
 * the changed words inside a line marked (<ins> / <del>). Built from `before` and `after`, or from a one-file patch.
 */
import { Fragment, useMemo, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn, focusRing } from "@/lib/some-uiux/utils";

type Op = { type: "ctx" | "del" | "add"; text: string; old?: number; new?: number };
type Hunk = { oldStart: number; oldLines: number; newStart: number; newLines: number; ops: Op[] };

/** Line operations from two texts (LCS; huge inputs fall back to remove all, add all). */
export function diffLines(before: string, after: string): Op[] {
  const a = before.split("\n");
  const b = after.split("\n");
  const n = a.length;
  const m = b.length;
  if (n * m > 4_000_000) {
    return [...a.map((text, i): Op => ({ type: "del", text, old: i + 1 })), ...b.map((text, j): Op => ({ type: "add", text, new: j + 1 }))];
  }
  const lcs = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) lcs[i]![j] = a[i] === b[j] ? lcs[i + 1]![j + 1]! + 1 : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!);
  const ops: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) ops.push({ type: "ctx", text: a[i]!, old: ++i, new: ++j });
    else if (j < m && (i >= n || lcs[i]![j + 1]! >= lcs[i + 1]![j]!)) ops.push({ type: "add", text: b[j]!, new: ++j });
    else ops.push({ type: "del", text: a[i]!, old: ++i });
  }
  // Removed lines first inside every change, so a removed line sits right above its replacement.
  for (let k = 0; k < ops.length; k++) {
    if (ops[k]!.type === "ctx") continue;
    let end = k;
    while (end < ops.length && ops[end]!.type !== "ctx") end++;
    const run = ops.slice(k, end);
    ops.splice(k, run.length, ...run.filter((o) => o.type === "del"), ...run.filter((o) => o.type === "add"));
    k = end;
  }
  return ops;
}

/** Hunks of a one-file unified diff. */
export function parsePatch(patch: string): Hunk[] {
  const hunks: Hunk[] = [];
  let h: Hunk | undefined;
  let o = 0;
  let nw = 0;
  for (const line of patch.split("\n")) {
    const head = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (head) {
      h = { oldStart: +head[1]!, oldLines: +(head[2] ?? 1), newStart: +head[3]!, newLines: +(head[4] ?? 1), ops: [] };
      hunks.push(h);
      o = h.oldStart;
      nw = h.newStart;
      continue;
    }
    if (!h || line.startsWith("\\")) continue;
    if (line.startsWith("+")) h.ops.push({ type: "add", text: line.slice(1), new: nw++ });
    else if (line.startsWith("-")) h.ops.push({ type: "del", text: line.slice(1), old: o++ });
    else if (line.startsWith(" ") || line === "") h.ops.push({ type: "ctx", text: line.slice(1), old: o++, new: nw++ });
  }
  return hunks;
}

/** Changes with `context` lines around them; what is between is a fold. */
function toHunks(ops: Op[], context: number): { hunks: Hunk[]; folds: Op[][] } {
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
  const folds: Op[][] = [];
  const hunks: Hunk[] = [];
  let at = 0;
  for (const [lo, hi] of ranges) {
    folds.push(ops.slice(at, lo));
    const part = ops.slice(lo, hi + 1);
    const first = part.find((o) => o.old !== undefined)?.old ?? part.find((o) => o.new !== undefined)?.new ?? 1;
    const firstNew = part.find((o) => o.new !== undefined)?.new ?? first;
    hunks.push({ oldStart: first, oldLines: part.filter((o) => o.type !== "add").length, newStart: firstNew, newLines: part.filter((o) => o.type !== "del").length, ops: part });
    at = hi + 1;
  }
  folds.push(ops.slice(at));
  return { hunks, folds };
}

const TOKENS = /\w+|\s+|[^\w\s]/g;

/** The changed middle of a removed / added pair, by words: [prefix, changed, suffix]. */
function wordSplit(a: string, b: string): [[string, string, string], [string, string, string]] {
  const x = a.match(TOKENS) ?? [];
  const y = b.match(TOKENS) ?? [];
  let p = 0;
  while (p < x.length && p < y.length && x[p] === y[p]) p++;
  let s = 0;
  while (s < x.length - p && s < y.length - p && x[x.length - 1 - s] === y[y.length - 1 - s]) s++;
  const cut = (t: string[]): [string, string, string] => [t.slice(0, p).join(""), t.slice(p, t.length - s).join(""), t.slice(t.length - s).join("")];
  return [cut(x), cut(y)];
}

/** Pairs of removed and added lines inside each change, for word marks and the split view. */
function pairs(ops: Op[]): Map<Op, Op> {
  const map = new Map<Op, Op>();
  for (let k = 0; k < ops.length; ) {
    if (ops[k]!.type === "ctx") {
      k++;
      continue;
    }
    const dels: Op[] = [];
    const adds: Op[] = [];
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

const ROW_TINT = { ctx: "", del: "bg-red-500/[0.055] dark:bg-red-400/[0.09]", add: "bg-emerald-500/[0.06] dark:bg-emerald-400/[0.09]" } as const;
const SIGN = { ctx: "", del: "−", add: "+" } as const;
const SIGN_INK = { ctx: "", del: "text-red-700 dark:text-red-400", add: "text-emerald-700 dark:text-emerald-400" } as const;
const NUM = "select-none px-2 text-right tabular-nums text-muted-foreground";

function Text({ op, pair }: { op: Op; pair?: Op }) {
  if (op.type === "ctx") return <>{op.text}</>;
  const sr = <span className="sr-only">{op.type === "del" ? "Removed: " : "Added: "}</span>;
  if (!pair) return (
    <>
      {sr}
      {op.text}
    </>
  );
  const [dels, adds] = op.type === "del" ? wordSplit(op.text, pair.text) : wordSplit(pair.text, op.text);
  const [pre, mid, post] = op.type === "del" ? dels : adds;
  // A line rewritten end to end gains nothing from word marks.
  const whole = !pre.trim() && !post.trim();
  return (
    <>
      {sr}
      {pre}
      {mid && !whole ? op.type === "del" ? <del className="rounded-[3px] bg-red-500/[0.16] no-underline dark:bg-red-400/25">{mid}</del> : <ins className="rounded-[3px] bg-emerald-500/[0.18] no-underline dark:bg-emerald-400/25">{mid}</ins> : mid}
      {post}
    </>
  );
}

export interface InboxDiffProps {
  path: string;
  before?: string;
  after?: string;
  /** Or a one-file unified diff. */
  patch?: string;
  /** Unchanged lines kept around each change. Default 3. */
  context?: number;
  className?: string;
}

/** One file as a line diff, in the Review items of Agent Inbox. */
export function InboxDiff({ path, before, after, patch, context = 3, className }: InboxDiffProps) {
  const [view, setView] = useState<"unified" | "split">("unified");
  const [open, setOpen] = useState<Set<number>>(() => new Set());
  const { hunks, folds } = useMemo(() => (patch !== undefined ? { hunks: parsePatch(patch), folds: [] as Op[][] } : toHunks(diffLines(before ?? "", after ?? ""), context)), [patch, before, after, context]);
  const all = useMemo(() => hunks.flatMap((h) => h.ops), [hunks]);
  const paired = useMemo(() => pairs(all), [all]);
  const added = all.filter((o) => o.type === "add").length;
  const removed = all.filter((o) => o.type === "del").length;

  const cols = view === "unified" ? "grid-cols-[3.25rem_3.25rem_1.25rem_1fr]" : "grid-cols-[3.25rem_1.25rem_minmax(0,1fr)_3.25rem_1.25rem_minmax(0,1fr)]";

  const line = (op: Op, key: string) => (
    <div key={key} className={cn("grid", cols, ROW_TINT[op.type])}>
      <span className={NUM}>{op.old ?? ""}</span>
      <span className={NUM}>{op.new ?? ""}</span>
      <span aria-hidden="true" className={cn("select-none text-center", SIGN_INK[op.type])}>
        {SIGN[op.type]}
      </span>
      <span className="pr-3 whitespace-pre">
        <Text op={op} pair={paired.get(op)} />
      </span>
    </div>
  );

  // Split: unchanged lines on both sides, removed on the left paired with added on the right.
  const splitRows = (ops: Op[], key: string) => {
    const rows: [Op | undefined, Op | undefined][] = [];
    for (let k = 0; k < ops.length; ) {
      const op = ops[k]!;
      if (op.type === "ctx") {
        rows.push([op, op]);
        k++;
        continue;
      }
      const dels: Op[] = [];
      const adds: Op[] = [];
      while (k < ops.length && ops[k]!.type !== "ctx") (ops[k]!.type === "del" ? dels : adds).push(ops[k++]!);
      for (let i = 0; i < Math.max(dels.length, adds.length); i++) rows.push([dels[i], adds[i]]);
    }
    const side = (op: Op | undefined, which: "old" | "new") =>
      op ? (
        <>
          <span className={cn(NUM, ROW_TINT[op.type === "ctx" ? "ctx" : op.type])}>{op[which]}</span>
          <span aria-hidden="true" className={cn("select-none text-center", ROW_TINT[op.type], SIGN_INK[op.type])}>
            {SIGN[op.type]}
          </span>
          <span className={cn("overflow-hidden pr-3 whitespace-pre", ROW_TINT[op.type])}>
            <Text op={op} pair={paired.get(op)} />
          </span>
        </>
      ) : (
        <span className="col-span-3 bg-muted/40" />
      );
    return rows.map(([l, r], i) => (
      <div key={`${key}-${i}`} className={cn("grid", cols)}>
        {side(l, "old")}
        {side(r, "new")}
      </div>
    ));
  };

  const fold = (ops: Op[] | undefined, index: number) => {
    if (!ops?.length) return null;
    if (open.has(index)) return view === "unified" ? ops.map((op, i) => line(op, `f${index}-${i}`)) : splitRows(ops, `f${index}`);
    return (
      <div className="flex items-center gap-2 bg-muted/40 px-3 py-1 font-sans text-[12px] text-muted-foreground">
        <button type="button" className={cn("rounded px-1 hover:bg-muted hover:text-foreground", focusRing)} onClick={() => setOpen((s) => new Set(s).add(index))}>
          Show {ops.length} unchanged {ops.length === 1 ? "line" : "lines"}
        </button>
      </div>
    );
  };

  return (
    <div className={cn("overflow-hidden rounded-xl border bg-card text-foreground", className)}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-muted/30 px-3 py-2">
        <span className="min-w-0 flex-auto truncate font-mono text-[12.5px]">{path}</span>
        <span className="inline-flex gap-1.5 font-mono text-[12px] tabular-nums" aria-label={`${added} added, ${removed} removed`}>
          <span className="text-emerald-700 dark:text-emerald-400">+{added}</span>
          <span className="text-red-700 dark:text-red-400">−{removed}</span>
        </span>
        <SegmentedControl
          aria-label="Diff view"
          size="sm"
          value={view}
          onValueChange={(v) => setView(v as "unified" | "split")}
          options={[
            { value: "unified", label: "Unified" },
            { value: "split", label: "Split" },
          ]}
        />
      </div>
      <div dir="ltr" className="overflow-x-auto font-mono text-[12.5px] leading-5">
        <div className={view === "unified" ? "min-w-max" : "min-w-[36rem]"}>
          {hunks.map((h, i) => (
            <Fragment key={i}>
              {fold(folds[i], i)}
              <section aria-label={`Change ${i + 1} of ${hunks.length}, lines ${h.newStart}–${h.newStart + Math.max(0, h.newLines - 1)}`}>
                <div className="sticky left-0 flex items-center gap-2 border-y bg-indigo-500/[0.05] px-3 py-1 font-sans text-[12px] text-muted-foreground first:border-t-0 dark:bg-indigo-400/[0.06]">
                  <span className="truncate font-mono">
                    @@ −{h.oldStart},{h.oldLines} +{h.newStart},{h.newLines} @@
                  </span>
                </div>
                {view === "unified" ? h.ops.map((op, k) => line(op, `${i}-${k}`)) : splitRows(h.ops, `${i}`)}
              </section>
            </Fragment>
          ))}
          {fold(folds[hunks.length], hunks.length)}
        </div>
      </div>
    </div>
  );
}
