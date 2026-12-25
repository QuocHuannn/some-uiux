"use client";
/**
 * InlineDiff: one file as a line diff, unified or side by side, with the changed words inside a line marked and an
 * Accept / Reject on every hunk. Give it `before` and `after` (the diff is computed here), a one-file `patch`, or
 * `hunks` you already have. No syntax colours: changed lines are tinted and the changed words stand out.
 *
 * DiffBody is the drawing without the header; ChangeSummary uses it for every open file.
 */
import { Fragment, useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { countOps, diffLines, pairOps, parsePatch, toHunks, wordMarks, type DiffOp, type Hunk, type HunkDecision } from "./diff-core";

export * from "./diff-core";

export type DiffView = "unified" | "split";

export interface InlineDiffProps {
  /** The file before and after; the line diff is computed here (Myers). */
  before?: string;
  after?: string;
  /** Or a one-file unified diff ("@@ -a,b +c,d @@" blocks). */
  patch?: string;
  /** Or hunks you already have. */
  hunks?: Hunk[];
  view?: DiffView;
  /** Default "unified". */
  defaultView?: DiffView;
  onViewChange?: (view: DiffView) => void;
  /** A decision on a hunk: "accept" or "reject", or null when it was undone. */
  onHunk?: (index: number, decision: HunkDecision | null, hunk: Hunk) => void;
  /** Controls the decisions by hunk index. Without it they are kept inside. */
  decisions?: Record<number, HunkDecision>;
  /** Lines kept around each change. Default 3. */
  context?: number;
  /** Wrap long lines in the split view; otherwise they scroll sideways. Default true. */
  wrap?: boolean;
  /** The file path shown in the header. */
  path?: ReactNode;
  /** The header with the path, the +/- counts and the view switch. Default true. */
  header?: boolean;
  /** Your own controls in the header, before the view switch. */
  actions?: ReactNode;
  className?: string;
}

const ROW_TINT = { ctx: "", del: "bg-red-500/[0.055] dark:bg-red-400/[0.09]", add: "bg-emerald-500/[0.06] dark:bg-emerald-400/[0.09]" } as const;
const SIGN = { ctx: "", del: "−", add: "+" } as const;
const SIGN_INK = { ctx: "", del: "text-red-700 dark:text-red-400", add: "text-emerald-700 dark:text-emerald-400" } as const;
const NUM = "select-none px-2 text-right tabular-nums text-muted-foreground";

function Text({ op, pair }: { op: DiffOp; pair?: DiffOp }) {
  if (op.type === "ctx") return <>{op.text || " "}</>;
  const sr = <span className="sr-only">{op.type === "del" ? "Removed: " : "Added: "}</span>;
  const marks = pair ? (op.type === "del" ? wordMarks(op.text, pair.text)?.[0] : wordMarks(pair.text, op.text)?.[1]) : undefined;
  if (!marks) {
    return (
      <>
        {sr}
        {op.text || " "}
      </>
    );
  }
  return (
    <>
      {sr}
      {marks.map((m, i) =>
        !m.mark ? (
          m.text
        ) : op.type === "del" ? (
          <del key={i} className="rounded-[3px] bg-red-500/[0.16] no-underline dark:bg-red-400/25">
            {m.text}
          </del>
        ) : (
          <ins key={i} className="rounded-[3px] bg-emerald-500/[0.18] no-underline dark:bg-emerald-400/25">
            {m.text}
          </ins>
        ),
      )}
    </>
  );
}

const plural = (n: number) => `${n} unchanged ${n === 1 ? "line" : "lines"}`;

export interface DiffBodyProps {
  hunks: Hunk[];
  /** Unchanged lines between hunks (before / after mode); folds[i] sits before hunk i. Without them the gaps are read from the hunk numbers and cannot be opened. */
  folds?: DiffOp[][];
  view: DiffView;
  wrap?: boolean;
  decisions: Record<number, HunkDecision>;
  onDecide: (index: number, decision: HunkDecision | null) => void;
  /** Rounded corners and a border: the diff as its own box. */
  boxed?: boolean;
  className?: string;
}

/** The hunks of one file: headers with Accept / Reject, line rows, folded unchanged runs. */
export function DiffBody({ hunks, folds, view, wrap = true, decisions, onDecide, boxed, className }: DiffBodyProps) {
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set());
  const all = useMemo(() => hunks.flatMap((h) => h.ops), [hunks]);
  const paired = useMemo(() => pairOps(all), [all]);
  const split = view === "split";
  const wrapped = split && wrap;
  const cols = split
    ? wrapped
      ? "grid-cols-[3.25rem_1.25rem_minmax(0,1fr)_3.25rem_1.25rem_minmax(0,1fr)]"
      : "grid-cols-[3.25rem_1.25rem_minmax(max-content,1fr)_3.25rem_1.25rem_minmax(max-content,1fr)]"
    : "grid-cols-[3.25rem_3.25rem_1.25rem_max-content]";

  const line = (op: DiffOp, key: string, dim?: boolean) => (
    <div key={key} className={cn("grid min-w-full", cols, ROW_TINT[op.type], dim && "opacity-50")}>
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
  const splitRows = (ops: DiffOp[], key: string, dim?: boolean) => {
    const rows: [DiffOp | undefined, DiffOp | undefined][] = [];
    for (let k = 0; k < ops.length; ) {
      const op = ops[k]!;
      if (op.type === "ctx") {
        rows.push([op, op]);
        k++;
        continue;
      }
      const dels: DiffOp[] = [];
      const adds: DiffOp[] = [];
      while (k < ops.length && ops[k]!.type !== "ctx") (ops[k]!.type === "del" ? dels : adds).push(ops[k++]!);
      for (let i = 0; i < Math.max(dels.length, adds.length); i++) rows.push([dels[i], adds[i]]);
    }
    const side = (op: DiffOp | undefined, which: "old" | "new") =>
      op ? (
        <>
          <span className={cn(NUM, ROW_TINT[op.type])}>{op[which]}</span>
          <span aria-hidden="true" className={cn("select-none text-center", ROW_TINT[op.type], SIGN_INK[op.type])}>
            {SIGN[op.type]}
          </span>
          <span className={cn("min-w-0 pr-3", ROW_TINT[op.type], wrapped ? "break-words whitespace-pre-wrap" : "whitespace-pre")}>
            <Text op={op} pair={paired.get(op)} />
          </span>
        </>
      ) : (
        <span className="col-span-3 bg-muted/40" />
      );
    return rows.map(([l, r], i) => (
      <div key={`${key}-${i}`} className={cn("grid min-w-full", cols, dim && "opacity-50")}>
        {side(l, "old")}
        {side(r, "new")}
      </div>
    ));
  };

  const foldRow = (index: number) => {
    const ops = folds?.[index];
    if (ops !== undefined) {
      if (!ops.length) return null;
      if (open.has(index)) return view === "unified" ? ops.map((op, i) => line(op, `f${index}-${i}`)) : splitRows(ops, `f${index}`);
      return (
        <div className="flex items-center bg-muted/40 px-3 py-1 text-[12px] text-muted-foreground">
          <button type="button" className={cn("rounded px-1 hover:bg-muted hover:text-foreground", focusRing)} onClick={() => setOpen((s) => new Set(s).add(index))}>
            Show {plural(ops.length)}
          </button>
        </div>
      );
    }
    // A patch knows the line numbers only: how many lines lie before this hunk, but not what they say.
    const h = hunks[index];
    if (!h) return null;
    const prev = hunks[index - 1];
    const hidden = prev ? h.oldStart - (prev.oldStart + prev.oldLines) : h.oldStart - 1;
    if (hidden <= 0) return null;
    return (
      <div className="bg-muted/40 px-3 py-1 text-[12px] text-muted-foreground">
        <span className="px-1">{plural(hidden)}</span>
      </div>
    );
  };

  return (
    <div dir="ltr" className={cn(boxed && "rounded-lg border", "@container overflow-x-auto font-mono text-[12.5px] leading-5", className)}>
      <div className={wrapped ? "w-full" : "w-max min-w-full"}>
        {hunks.map((h, i) => {
          const decision = decisions[i];
          const rejected = decision === "reject";
          const lines = h.newLines || h.oldLines;
          return (
            <Fragment key={i}>
              {foldRow(i)}
              <section aria-label={`Change ${i + 1} of ${hunks.length}, lines ${h.newStart}–${h.newStart + Math.max(0, lines - 1)}${decision ? (decision === "accept" ? ", accepted" : ", rejected") : ""}`}>
                {/* As wide as the box and pinned left, so Accept / Reject stay in view while long lines scroll sideways. */}
                <div className="sticky left-0 flex w-[100cqw] items-center justify-between gap-3 border-b bg-indigo-500/[0.05] px-3 py-1 font-sans text-[12px] whitespace-nowrap text-muted-foreground dark:bg-indigo-400/[0.06]">
                  <span className="min-w-0 truncate font-mono text-[12px]">
                    @@ -{h.oldStart},{h.oldLines} +{h.newStart},{h.newLines} @@{h.section ? ` ${h.section}` : ""}
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {decision ? (
                      <>
                        <span className={cn("text-[12px]", decision === "accept" ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>{decision === "accept" ? "Accepted" : "Rejected"}</span>
                        <Button variant="ghost" size="xs" onClick={() => onDecide(i, null)} aria-label={`Undo ${decision === "accept" ? "accept" : "reject"} of change ${i + 1}`}>
                          Undo
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button variant="ghost" size="xs" onClick={() => onDecide(i, "reject")} aria-label={`Reject change ${i + 1}`}>
                          Reject
                        </Button>
                        <Button variant="secondary" size="xs" onClick={() => onDecide(i, "accept")} aria-label={`Accept change ${i + 1}`}>
                          Accept
                        </Button>
                      </>
                    )}
                  </span>
                </div>
                {view === "unified" ? h.ops.map((op, k) => line(op, `${i}-${k}`, rejected)) : splitRows(h.ops, `${i}`, rejected)}
              </section>
            </Fragment>
          );
        })}
        {folds ? foldRow(hunks.length) : null}
      </div>
    </div>
  );
}

/** Hunks and the folds between them, from whichever input was given. */
export function useDiffHunks({ before, after, patch, hunks, context = 3 }: Pick<InlineDiffProps, "before" | "after" | "patch" | "hunks" | "context">): { hunks: Hunk[]; folds?: DiffOp[][] } {
  return useMemo(() => {
    if (hunks) return { hunks };
    if (patch !== undefined) return { hunks: parsePatch(patch) };
    return toHunks(diffLines(before ?? "", after ?? ""), context);
  }, [before, after, patch, hunks, context]);
}

/** Decisions kept inside unless `decisions` is passed. */
export function useDecisions(controlled: Record<number, HunkDecision> | undefined) {
  const [own, setOwn] = useState<Record<number, HunkDecision>>({});
  const current = controlled ?? own;
  const set = (index: number, decision: HunkDecision | null) => {
    if (controlled === undefined)
      setOwn((s) => {
        const next = { ...s };
        if (decision) next[index] = decision;
        else delete next[index];
        return next;
      });
  };
  return [current, set] as const;
}

export const VIEW_OPTIONS = [
  { value: "unified", label: "Unified" },
  { value: "split", label: "Split" },
];

/** One file as a line diff with a Unified / Split switch and Accept / Reject on each hunk. */
export function InlineDiff({ before, after, patch, hunks: given, view, defaultView = "unified", onViewChange, onHunk, decisions, context = 3, wrap = true, path, header = true, actions, className }: InlineDiffProps) {
  const [ownView, setOwnView] = useState<DiffView>(defaultView);
  const current = view ?? ownView;
  const { hunks, folds } = useDiffHunks({ before, after, patch, hunks: given, context });
  const [decided, setDecided] = useDecisions(decisions);
  const { added, removed } = useMemo(() => countOps(hunks), [hunks]);

  return (
    <div className={cn("overflow-hidden rounded-xl border bg-card dark:bg-[color-mix(in_srgb,var(--card)_50%,var(--background))] text-foreground", className)}>
      {header ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-muted/30 px-3 py-2">
          <span className="min-w-0 flex-auto truncate font-mono text-[12.5px]">{path}</span>
          <span className="inline-flex gap-1.5 text-[12px] tabular-nums" aria-label={`${added} added, ${removed} removed`}>
            <span className="text-emerald-700 dark:text-emerald-400">+{added}</span>
            <span className="text-red-700 dark:text-red-400">−{removed}</span>
          </span>
          {actions}
          <SegmentedControl
            aria-label="Diff view"
            size="sm"
            value={current}
            onValueChange={(v) => {
              setOwnView(v as DiffView);
              onViewChange?.(v as DiffView);
            }}
            options={VIEW_OPTIONS}
          />
        </div>
      ) : null}
      <DiffBody
        hunks={hunks}
        folds={folds}
        view={current}
        wrap={wrap}
        decisions={decided}
        onDecide={(i, d) => {
          setDecided(i, d);
          onHunk?.(i, d, hunks[i]!);
        }}
      />
    </div>
  );
}
