"use client";
/**
 * ChangeSummary: every file a run touched, each with its status (A / M / D / R), +/- counts and a five-block bar.
 * Open a file to see its diff and decide per hunk. Give it `files` (with their contents, a patch, or only your
 * counts) or a whole multi-file git `patch`.
 */
import { useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { DiffBody, VIEW_OPTIONS, type DiffView } from "./inline-diff";
import { changeBlocks, countOps, diffLines, fileStatus, parseMultiPatch, parsePatch, toHunks, type DiffOp, type FileStatus, type Hunk, type HunkDecision } from "./diff-core";

export interface ChangeFile {
  path: string;
  /** Where the file was before a rename. */
  oldPath?: string;
  /** A added, M modified, D deleted, R renamed. Worked out from the contents and paths when missing. */
  status?: FileStatus;
  before?: string;
  after?: string;
  /** A one-file unified diff, instead of before / after. */
  patch?: string;
  /** Your own counts. Without contents they are all there is to show. */
  added?: number;
  removed?: number;
  /** One line under the path: what the change does. */
  note?: ReactNode;
}

export interface ChangeSummaryProps {
  files?: ChangeFile[];
  /** Or a whole multi-file git patch; statuses come from its headers (new, deleted, renamed). */
  patch?: string;
  /** The heading. Default "Changes". */
  title?: ReactNode;
  /** A decision on a hunk of a file: "accept" or "reject", or null when it was undone. */
  onHunk?: (path: string, index: number, decision: HunkDecision | null, hunk: Hunk) => void;
  /** Paths that start open. */
  defaultExpanded?: string[];
  view?: DiffView;
  /** Default "unified". */
  defaultView?: DiffView;
  onViewChange?: (view: DiffView) => void;
  /** Lines kept around each change (files with contents). Default 3. */
  context?: number;
  /** Wrap long lines in the split view. Default true. */
  wrap?: boolean;
  className?: string;
}

interface Row {
  path: string;
  status: FileStatus;
  oldPath?: string;
  added: number;
  removed: number;
  note?: ReactNode;
  hunks?: Hunk[];
  folds?: DiffOp[][];
}

const STATUS: Record<FileStatus, { label: string; ink: string }> = {
  A: { label: "Added", ink: "bg-emerald-500/[0.12] text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-400" },
  M: { label: "Modified", ink: "bg-amber-500/[0.14] text-amber-700 dark:bg-amber-400/15 dark:text-amber-400" },
  D: { label: "Deleted", ink: "bg-red-500/[0.12] text-red-700 dark:bg-red-400/15 dark:text-red-400" },
  R: { label: "Renamed", ink: "bg-sky-500/[0.12] text-sky-700 dark:bg-sky-400/15 dark:text-sky-400" },
};

function rowOf(f: ChangeFile, context: number): Row {
  const status = fileStatus(f);
  let hunks: Hunk[] | undefined;
  let folds: DiffOp[][] | undefined;
  if (f.patch !== undefined) hunks = parsePatch(f.patch);
  else if (f.before !== undefined || f.after !== undefined) ({ hunks, folds } = toHunks(diffLines(f.before ?? "", f.after ?? ""), context));
  const counted = hunks ? countOps(hunks) : { added: 0, removed: 0 };
  return { path: f.path, oldPath: f.oldPath, status, added: f.added ?? counted.added, removed: f.removed ?? counted.removed, note: f.note, hunks: hunks?.length ? hunks : undefined, folds };
}

function Bar({ added, removed }: { added: number; removed: number }) {
  const [green, red] = changeBlocks(added, removed);
  return (
    <span aria-hidden="true" className="inline-flex gap-[3px]">
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={cn("size-[7px] rounded-[2.5px]", i < green ? "bg-emerald-500" : i < green + red ? "bg-red-500" : "bg-foreground/[0.14]")} />
      ))}
    </span>
  );
}

const Chevron = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("shrink-0 text-muted-foreground transition-transform duration-(--su-dur-fast) motion-reduce:transition-none", open && "rotate-90")}>
    <path d="m6 3.5 4.5 4.5L6 12.5" />
  </svg>
);

/** The files a run changed, each with an expandable diff. */
export function ChangeSummary({ files, patch, title = "Changes", onHunk, defaultExpanded, view, defaultView = "unified", onViewChange, context = 3, wrap = true, className }: ChangeSummaryProps) {
  const rows = useMemo<Row[]>(() => {
    const list: ChangeFile[] = files ?? (patch !== undefined ? parseMultiPatch(patch).map((f): ChangeFile => ({ path: f.path, oldPath: f.oldPath, status: f.status, patch: f.patch })) : []);
    return list.map((f) => rowOf(f, context));
  }, [files, patch, context]);
  const [ownView, setOwnView] = useState<DiffView>(defaultView);
  const current = view ?? ownView;
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(defaultExpanded));
  const [decided, setDecided] = useState<Record<string, Record<number, HunkDecision>>>({});

  const expandable = rows.filter((r) => r.hunks);
  const allOpen = expandable.length > 0 && expandable.every((r) => open.has(r.path));
  const added = rows.reduce((n, r) => n + r.added, 0);
  const removed = rows.reduce((n, r) => n + r.removed, 0);

  const toggle = (path: string) =>
    setOpen((s) => {
      const next = new Set(s);
      if (!next.delete(path)) next.add(path);
      return next;
    });

  return (
    <div className={cn("overflow-hidden rounded-xl border bg-card dark:bg-[color-mix(in_srgb,var(--card)_50%,var(--background))] text-foreground", className)}>
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <h3 className="m-0 truncate text-[15px] leading-5 font-semibold">{title}</h3>
          <p className="m-0 mt-0.5 text-[12.5px] leading-5 text-muted-foreground">
            {rows.length} {rows.length === 1 ? "file" : "files"} changed <span className="ml-1 text-emerald-700 dark:text-emerald-400">+{added}</span> <span className="text-red-700 dark:text-red-400">−{removed}</span>
          </p>
        </div>
        {expandable.length ? (
          <Button variant="quiet" size="sm" aria-expanded={allOpen} onClick={() => setOpen(allOpen ? new Set() : new Set(expandable.map((r) => r.path)))}>
            {allOpen ? "Collapse all" : "Expand all"}
          </Button>
        ) : null}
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
      <ul className="m-0 list-none divide-y border-t p-0">
        {rows.map((r) => {
          const isOpen = !!r.hunks && open.has(r.path);
          const slash = r.path.lastIndexOf("/");
          const dir = r.path.slice(0, slash + 1);
          const name = r.path.slice(slash + 1);
          const body = (
            <>
              {r.hunks ? <Chevron open={isOpen} /> : <span className="w-3.5 shrink-0" />}
              <span title={STATUS[r.status].label} className={cn("inline-flex size-[18px] shrink-0 items-center justify-center rounded-[5px] font-mono text-[10.5px] leading-none font-semibold", STATUS[r.status].ink)}>
                <span aria-hidden="true">{r.status}</span>
                <span className="sr-only">{STATUS[r.status].label}</span>
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="block truncate font-mono text-[12.5px] leading-5">
                  {r.oldPath ? <span className="text-muted-foreground">{r.oldPath} → </span> : null}
                  <span className="text-muted-foreground">{dir}</span>
                  <span className={cn(r.status === "D" && "line-through")}>{name}</span>
                </span>
                {r.note ? <span className="block text-[12.5px] leading-5 text-muted-foreground">{r.note}</span> : null}
              </span>
              <span className="inline-flex shrink-0 items-center gap-2 text-[12px] tabular-nums">
                <span className="inline-flex gap-1">
                  <span className="text-emerald-700 dark:text-emerald-400">+{r.added}</span>
                  <span className="text-red-700 dark:text-red-400">−{r.removed}</span>
                </span>
                <Bar added={r.added} removed={r.removed} />
              </span>
            </>
          );
          const inner = cn("flex w-full items-center gap-2.5 px-4 text-left", r.note ? "py-2" : "py-[7.5px]");
          return (
            <li key={r.path}>
              {r.hunks ? (
                <button type="button" aria-expanded={isOpen} onClick={() => toggle(r.path)} className={cn(inner, "cursor-pointer hover:bg-muted/40", focusRing)}>
                  {body}
                </button>
              ) : (
                <div className={inner}>{body}</div>
              )}
              {isOpen && r.hunks ? (
                <div className="px-3 pb-3">
                  <DiffBody
                    boxed
                    hunks={r.hunks}
                    folds={r.folds}
                    view={current}
                    wrap={wrap}
                    decisions={decided[r.path] ?? {}}
                    onDecide={(i, d) => {
                      setDecided((s) => {
                        const next = { ...(s[r.path] ?? {}) };
                        if (d) next[i] = d;
                        else delete next[i];
                        return { ...s, [r.path]: next };
                      });
                      onHunk?.(r.path, i, d, r.hunks![i]!);
                    }}
                  />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
