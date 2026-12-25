"use client";
/** @registry name="agent-checkpoints" type="ui" title="Agent checkpoints" description="The restore points an agent saved during a run: the step that made each one, the files it changed with +/- counts, a summary, and the cost and time so far. Pick two to compare, restore after a question that shows what will be undone, and undo the restore." */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { formatUsd } from "@/lib/some-uiux/status";
import { Fold, MotionStyle, RowShell, useMotionList } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { Badge } from "@/components/ui/some-uiux/badge";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import {
  barSquares,
  byAge,
  fileCounts,
  formatClock,
  formatElapsed,
  netFiles,
  plural,
  restoreImpact,
  statusOf,
  totals,
  type Checkpoint,
  type CheckpointFile,
  type DiffLine,
  type FileStatus,
  type NetFile,
} from "./checkpoint-utils";

export type { Checkpoint, CheckpointFile, FileStatus } from "./checkpoint-utils";

export interface AgentCheckpointsProps {
  checkpoints: Checkpoint[];
  /** The checkpoint the run is at (controlled). Default: the latest. */
  current?: string | null;
  onCurrentChange?: (id: string) => void;
  /** Restore the run to a checkpoint, after the question. The signal aborts on Cancel and on unmount; throw to show the message. Without it there is no Restore. */
  onRestore?: (id: string, signal: AbortSignal) => Promise<void>;
  compared?: string[];
  defaultCompared?: string[];
  onComparedChange?: (ids: string[]) => void;
  open?: string | null;
  defaultOpen?: string | null;
  onOpenChange?: (id: string | null) => void;
  formatCost?: (n: number) => string;
  /** Height of the list before it scrolls. Default 440. */
  height?: number;
  /** Announce each new checkpoint to screen readers. Default true. */
  live?: boolean;
  title?: ReactNode;
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

/** A value that is controlled when its prop is given, otherwise kept here. */
function useControllable<T>(prop: T | undefined, initial: T, onChange?: (v: T) => void) {
  const [state, setState] = useState(initial);
  const value = prop !== undefined ? prop : state;
  const set = useCallback(
    (v: T) => {
      setState(v);
      onChange?.(v);
    },
    [onChange],
  );
  return [value, set] as const;
}

const HAIRLINE = "[border-color:color-mix(in_srgb,var(--foreground)_8%,transparent)]";
const STATUS_LETTER: Record<FileStatus, string> = { added: "A", modified: "M", deleted: "D" };
const STATUS_WORD: Record<FileStatus, string> = { added: "added", modified: "modified", deleted: "deleted" };
const STATUS_LETTER_CLASS: Record<FileStatus, string> = {
  added: "text-emerald-700 dark:text-emerald-300",
  modified: "text-amber-700 dark:text-amber-300",
  deleted: "text-red-700 dark:text-red-300",
};
const STATUS_CHIP: Record<FileStatus, string> = {
  added: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  modified: "bg-amber-500/12 text-amber-700 dark:text-amber-400",
  deleted: "bg-red-500/12 text-red-700 dark:text-red-400",
};
const STATUS_NAME: Record<FileStatus, string> = { added: "Added", modified: "Modified", deleted: "Deleted" };

const Chevron = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="m6 3.5 4.5 4.5L6 12.5" />
  </svg>
);
const CompareIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 3v10M11 3v10M2.5 6 5 3.5 7.5 6M8.5 10l2.5 2.5L13.5 10" />
  </svg>
);
const RestoreIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.5v3h3" />
  </svg>
);

function Counts({ added, removed }: { added: number; removed: number }) {
  return (
    <span className="inline-flex gap-1.5 font-mono text-[12px] tabular-nums" aria-label={`${added} added, ${removed} removed`}>
      <span className="text-emerald-700 dark:text-emerald-400">+{added}</span>
      <span className="text-red-700 dark:text-red-400">−{removed}</span>
    </span>
  );
}

function FileList({ files }: { files: { path: string; status?: FileStatus; added?: number; removed?: number }[] }) {
  return (
    <ul className="flex flex-col gap-1">
      {files.map((f) => {
        const s = f.status ?? "modified";
        const c = { added: f.added ?? 0, removed: f.removed ?? 0 };
        return (
          <li key={f.path} className="flex min-w-0 items-center gap-2 text-[12.5px]">
            <span className={cn("w-3 flex-none text-center font-mono font-semibold", STATUS_LETTER_CLASS[s])} aria-label={STATUS_WORD[s]}>
              {STATUS_LETTER[s]}
            </span>
            <span className="min-w-0 flex-1 truncate font-mono text-foreground" title={f.path}>
              {f.path}
            </span>
            <Counts {...c} />
          </li>
        );
      })}
    </ul>
  );
}

/** One changed file of a comparison: the path, the counts, a change bar; opens the diff when contents are known. */
function NetRow({ file, open, onToggle, split }: { file: NetFile; open: boolean; onToggle: () => void; split: boolean }) {
  const slash = file.path.lastIndexOf("/") + 1;
  const hasDiff = !!file.diff;
  const sq = barSquares(file.added, file.removed);
  return (
    <li className="border-b last:border-b-0">
      <button
        type="button"
        aria-expanded={hasDiff ? open : undefined}
        disabled={!hasDiff}
        onClick={onToggle}
        className="flex w-full items-center gap-2.5 px-4 py-2 text-left enabled:hover:bg-muted/50 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2"
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" className={cn("size-3.5 flex-none text-muted-foreground transition-transform ease-(--su-ease-out) duration-(--su-dur) motion-reduce:transition-none", open && "rotate-90", !hasDiff && "opacity-0")}>
          <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span title={STATUS_NAME[file.status]} className={cn("grid size-[18px] flex-none place-items-center rounded-[5px] font-mono text-[11px] font-semibold", STATUS_CHIP[file.status])}>
          <span aria-hidden="true">{STATUS_LETTER[file.status]}</span>
          <span className="sr-only">{STATUS_NAME[file.status]}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-mono text-[12.5px]">
            <span className="text-muted-foreground">{file.path.slice(0, slash)}</span>
            <span className="font-medium">{file.path.slice(slash)}</span>
          </span>
        </span>
        <span className="flex-none">
          <Counts added={file.added} removed={file.removed} />
        </span>
        <span className="hidden @sm:block">
          <span aria-hidden="true" className="flex gap-[2px]">
            {sq.map((k, i) => (
              <span key={i} className={cn("size-2 rounded-[3px]", k === "add" ? "bg-emerald-500" : k === "del" ? "bg-red-500" : "bg-foreground/15")} />
            ))}
          </span>
        </span>
      </button>
      {hasDiff && (
        <Fold open={open}>
          <DiffView lines={file.diff!} split={split} />
        </Fold>
      )}
    </li>
  );
}

const LINE = { add: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300", del: "bg-red-500/10 text-red-800 dark:text-red-300", ctx: "text-muted-foreground" } as const;
const MARK = { add: "+", del: "−", ctx: " " } as const;

function DiffView({ lines, split }: { lines: DiffLine[]; split: boolean }) {
  if (!split)
    return (
      <div className="overflow-x-auto border-t bg-muted/30 py-1 font-mono text-[12px] leading-5">
        {lines.map((l, i) => (
          <div key={i} className={cn("flex whitespace-pre px-4", LINE[l.kind])}>
            <span className="w-4 flex-none select-none" aria-hidden="true">
              {MARK[l.kind]}
            </span>
            <span>{l.text || " "}</span>
          </div>
        ))}
      </div>
    );
  // Split: removed lines on the left, added on the right, context on both.
  const rows: [DiffLine | null, DiffLine | null][] = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i]!;
    if (l.kind === "ctx") {
      rows.push([l, l]);
      i++;
      continue;
    }
    const dels: DiffLine[] = [];
    const adds: DiffLine[] = [];
    while (i < lines.length && lines[i]!.kind !== "ctx") (lines[i]!.kind === "del" ? dels : adds).push(lines[i++]!);
    for (let k = 0; k < Math.max(dels.length, adds.length); k++) rows.push([dels[k] ?? null, adds[k] ?? null]);
  }
  return (
    <div className="grid grid-cols-2 overflow-x-auto border-t bg-muted/30 py-1 font-mono text-[12px] leading-5">
      {rows.map(([a, b], r) => (
        <div key={r} className="contents">
          <div className={cn("whitespace-pre px-4", a ? LINE[a.kind] : "")}>{a ? a.text || " " : " "}</div>
          <div className={cn("whitespace-pre border-l px-4", b ? LINE[b.kind] : "")}>{b ? b.text || " " : " "}</div>
        </div>
      ))}
    </div>
  );
}

function Comparison({ older, newer, ordered, fmt, onClear }: { older: number; newer: number; ordered: Checkpoint[]; fmt: (n: number) => string; onClear: () => void }) {
  const titleId = useId();
  const a = ordered[older]!;
  const b = ordered[newer]!;
  const between = ordered.slice(older + 1, newer + 1);
  const net = useMemo(() => netFiles(ordered, older, newer), [ordered, older, newer]);
  const sum = totals(between.flatMap((c) => c.files));
  const netTotal = net.reduce((t, f) => ({ added: t.added + f.added, removed: t.removed + f.removed }), { added: 0, removed: 0 });
  const [view, setView] = useState("unified");
  const [openFiles, setOpenFiles] = useState<Set<string>>(new Set());
  const expandable = net.filter((f) => f.diff).map((f) => f.path);
  const allOpen = expandable.length > 0 && expandable.every((p) => openFiles.has(p));
  return (
    <div className={cn("mx-5 mb-3 flex flex-col gap-3 rounded-xl border border-border p-3.5", HAIRLINE)}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-[13px] font-semibold text-foreground">
            {a.step} to {b.step}
          </h3>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground tabular-nums">
            {plural(between.length, "checkpoint")}, {plural(net.length, "file")} +{sum.added} -{sum.removed}, {fmt(b.cost - a.cost)}, {formatElapsed(b.elapsedMs - a.elapsedMs)}
          </p>
        </div>
        <Button variant="ghost" size="xs" onClick={onClear}>
          Clear
        </Button>
      </div>
      <section aria-labelledby={titleId} className="@container flex flex-col rounded-2xl border bg-card text-foreground">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3">
          <div className="min-w-0 flex-1 basis-48">
            <div id={titleId} className="font-semibold">
              Net change
            </div>
            <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
              {plural(net.length, "file")} changed
              <Counts {...netTotal} />
            </div>
          </div>
          <div className="flex items-center gap-2 @max-sm:w-full @max-sm:justify-between">
            <Button variant="ghost" size="xs" disabled={!expandable.length} onClick={() => setOpenFiles(allOpen ? new Set() : new Set(expandable))}>
              {allOpen ? "Collapse all" : "Expand all"}
            </Button>
            <SegmentedControl
              aria-label="Diff view"
              size="sm"
              value={view}
              onValueChange={setView}
              options={[
                { value: "unified", label: "Unified" },
                { value: "split", label: "Split" },
              ]}
            />
          </div>
        </div>
        {net.length ? (
          <ul className="flex flex-col">
            {net.map((f) => (
              <NetRow
                key={f.path}
                file={f}
                split={view === "split"}
                open={openFiles.has(f.path)}
                onToggle={() =>
                  setOpenFiles((s) => {
                    const n = new Set(s);
                    if (!n.delete(f.path)) n.add(f.path);
                    return n;
                  })
                }
              />
            ))}
          </ul>
        ) : (
          <p className="px-4 py-3 text-[12.5px] text-muted-foreground">No file differs between the two.</p>
        )}
      </section>
    </div>
  );
}

export function AgentCheckpoints({
  checkpoints,
  current: currentProp,
  onCurrentChange,
  onRestore,
  compared: comparedProp,
  defaultCompared = [],
  onComparedChange,
  open: openProp,
  defaultOpen = null,
  onOpenChange,
  formatCost = formatUsd,
  height = 440,
  live = true,
  title = "Checkpoints",
  headingLevel = 2,
  className,
}: AgentCheckpointsProps) {
  const uid = useId();
  const ordered = useMemo(() => byAge(checkpoints), [checkpoints]);
  const newestFirst = useMemo(() => [...ordered].reverse(), [ordered]);

  // Live run: a checkpoint that arrives while the list is scrolled waits behind a button.
  const scroller = useRef<HTMLDivElement>(null);
  const known = useRef(new Set(checkpoints.map((c) => c.id)));
  const [pending, setPending] = useState<string[]>([]);
  const [announce, setAnnounce] = useState("");
  useEffect(() => {
    const fresh = checkpoints.filter((c) => !known.current.has(c.id));
    if (!fresh.length) return;
    const atTop = (scroller.current?.scrollTop ?? 0) <= 4;
    for (const c of fresh) known.current.add(c.id);
    if (!atTop) setPending((p) => [...p, ...fresh.map((c) => c.id)]);
    const last = byAge(fresh).pop()!;
    if (live) setAnnounce(`Checkpoint saved: ${last.step}, ${plural(last.files.length, "file")}, ${formatCost(last.cost)}`);
  }, [checkpoints, live, formatCost]);
  const flush = useCallback(() => {
    setPending([]);
    scroller.current?.scrollTo({ top: 0 });
  }, []);
  const onScroll = () => {
    if (pending.length && (scroller.current?.scrollTop ?? 0) <= 4) setPending([]);
  };
  const waiting = useMemo(() => new Set(pending), [pending]);
  const visible = useMemo(() => newestFirst.filter((c) => !waiting.has(c.id)), [newestFirst, waiting]);
  const waitingCount = newestFirst.length - visible.length;

  const latestId = ordered[ordered.length - 1]?.id ?? null;
  const [currentState, setCurrentState] = useState<string | null>(null);
  const currentId = currentProp !== undefined ? currentProp : (currentState ?? latestId);
  const currentIdx = ordered.findIndex((c) => c.id === currentId);
  const setCurrent = (id: string) => {
    setCurrentState(id);
    onCurrentChange?.(id);
  };

  const [compared, setCompared] = useControllable<string[]>(comparedProp, defaultCompared, onComparedChange);
  const [openId, setOpenId] = useControllable<string | null>(openProp, defaultOpen, onOpenChange);
  const [asking, setAsking] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restored, setRestored] = useState<{ from: string; to: string } | null>(null);
  const abort = useRef<AbortController | null>(null);
  const [status, setStatus] = useState("");
  useEffect(() => () => abort.current?.abort(), []);

  const [focusId, setFocusId] = useState<string | null>(null);
  const tabId = visible.some((c) => c.id === focusId) ? focusId : (visible[0]?.id ?? null);

  const rows = useMotionList(visible, (c) => c.id);

  const toggleCompare = (id: string) => {
    const next = compared.includes(id) ? compared.filter((x) => x !== id) : [...compared, id].slice(-2);
    setCompared(next);
  };
  const toggleOpen = (id: string) => {
    if (openId === id) {
      setOpenId(null);
      setAsking(null);
      setError(null);
    } else {
      setOpenId(id);
      if (asking && asking !== id) {
        setAsking(null);
        setError(null);
      }
    }
  };

  const doRestore = async (id: string, back?: boolean) => {
    if (!onRestore || restoring) return;
    const from = currentId;
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    setRestoring(true);
    setError(null);
    try {
      await onRestore(id, ctl.signal);
      if (ctl.signal.aborted) return;
      setCurrent(id);
      setAsking(null);
      setRestored(back || !from ? null : { from, to: id });
      const step = ordered.find((c) => c.id === id)?.step ?? "";
      setStatus(back ? `Restore undone, the run is at ${step}` : `Restored to ${step}`);
    } catch (e) {
      if (!ctl.signal.aborted) setError(e instanceof Error ? e.message : "The restore failed.");
    } finally {
      if (abort.current === ctl) setRestoring(false);
    }
  };
  const cancelAsk = () => {
    abort.current?.abort();
    setRestoring(false);
    setAsking(null);
    setError(null);
  };

  const onKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const head = (e.target as HTMLElement).closest<HTMLElement>("[data-head]");
    if (!head) {
      if (e.key === "Escape" && asking) {
        e.stopPropagation();
        cancelAsk();
      }
      return;
    }
    const id = head.closest<HTMLElement>("[data-cp]")?.dataset.cp ?? "";
    const heads = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-head]")];
    const i = heads.indexOf(head);
    const per = Math.max(1, Math.floor((scroller.current?.clientHeight ?? 400) / 80));
    const target: Record<string, number> = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: heads.length - 1, PageDown: i + per, PageUp: i - per };
    if (e.key in target) {
      e.preventDefault();
      const next = heads[Math.min(heads.length - 1, Math.max(0, target[e.key]!))];
      if (next) {
        setFocusId(next.closest<HTMLElement>("[data-cp]")?.dataset.cp ?? null);
        next.focus();
      }
    } else if (e.key.toLowerCase() === "r" && onRestore && !e.metaKey && !e.ctrlKey && id !== currentId) {
      e.preventDefault();
      setOpenId(id);
      setAsking(id);
      setError(null);
    } else if (e.key.toLowerCase() === "c" && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      toggleCompare(id);
    } else if (e.key === "Escape" && asking) {
      e.stopPropagation();
      cancelAsk();
    }
  };

  // Keep focus on the checkpoint it was on when rows move.
  const lastFocus = useRef<string | null>(null);
  useLayoutEffect(() => {
    const active = document.activeElement?.closest<HTMLElement>("[data-cp]")?.dataset.cp;
    if (active) lastFocus.current = active;
  });

  // Two are compared only while both are in the list: checkpoints can come late or go.
  const found = compared.map((id) => ordered.findIndex((c) => c.id === id)).filter((i) => i >= 0).sort((a, b) => a - b);
  const pair = found.length === 2 ? found : null;
  const latest = ordered[ordered.length - 1];
  const askIdx = asking ? ordered.findIndex((c) => c.id === asking) : -1;
  const impact = asking && askIdx >= 0 && currentIdx >= 0 ? restoreImpact(ordered, currentIdx, askIdx) : null;
  const Heading = `h${headingLevel}` as "h2";
  const label = typeof title === "string" ? title : "Checkpoints";
  const restoredTo = restored ? ordered.findIndex((c) => c.id === restored.to) : -1;
  const restoredFrom = restored ? ordered.findIndex((c) => c.id === restored.from) : -1;

  return (
    <section aria-label={label} className={cn("flex min-w-0 flex-col rounded-2xl border border-border bg-card text-[13px] text-card-foreground shadow-xs dark:[background:color-mix(in_srgb,var(--card)_70%,#000)]", HAIRLINE, className)}>
      <MotionStyle />
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 pt-4 pb-3">
        <div className="min-w-0">
          <Heading className="text-[15px] font-semibold tracking-tight text-foreground">{title}</Heading>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground tabular-nums">
            {plural(ordered.length, "checkpoint")}, {formatCost(latest?.cost ?? 0)} so far
          </p>
        </div>
        <p className="text-[12px] text-muted-foreground" aria-live="off">
          {pair ? null : compared.length === 1 ? "Pick one more to compare" : onRestore ? "Pick two to compare, or restore to one" : "Pick two to compare"}
        </p>
      </header>
      <span className="sr-only" role="status">
        {status || announce}
      </span>

      <Fold open={!!restored}>
        {restored && (
          <div className={cn("mx-5 mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl border border-border bg-muted/40 px-3.5 py-2.5", HAIRLINE)}>
            <p className="text-[12.5px] text-muted-foreground">
              Restored to <span className="font-medium text-foreground">{ordered[restoredTo]?.step}</span>. {plural(Math.max(0, restoredFrom - restoredTo), "later checkpoint")} undone.
            </p>
            <Button variant="secondary" size="xs" loading={restoring} onClick={() => void doRestore(restored.from, true)}>
              Undo restore
            </Button>
          </div>
        )}
      </Fold>

      <Fold open={!!pair}>{pair && <Comparison older={pair[0]!} newer={pair[1]!} ordered={ordered} fmt={formatCost} onClear={() => setCompared([])} />}</Fold>

      <div className="relative">
        {waitingCount > 0 && (
          <button
            type="button"
            onClick={flush}
            className={cn("absolute top-2 left-1/2 z-10 -translate-x-1/2 rounded-full bg-foreground px-3 py-1 text-[12px] font-medium text-background shadow-md", focusRing)}
          >
            {waitingCount} new {waitingCount === 1 ? "checkpoint" : "checkpoints"}
          </button>
        )}
        <div ref={scroller} onScroll={onScroll} className={cn("overflow-auto overscroll-contain border-t", HAIRLINE)} style={{ maxHeight: height }}>
          <ul aria-label="Checkpoints, newest first" onKeyDown={onKey}>
            {rows.map((row) => {
              const c = row.item;
              const idx = ordered.findIndex((x) => x.id === c.id);
              const isCurrent = idx === currentIdx;
              const undone = currentIdx >= 0 && idx > currentIdx && !(asking && impact?.reapply);
              const willUndo = !!impact && !impact.reapply && idx > askIdx && idx <= currentIdx;
              const willApply = !!impact && impact.reapply && idx > currentIdx && idx <= askIdx;
              const isOpen = openId === c.id;
              const picked = compared.includes(c.id);
              const t = totals(c.files);
              const asked = asking === c.id;
              const stateLabel = isCurrent ? "Current" : willUndo ? "Will be undone" : willApply ? "Re-applies" : undone ? "Undone" : null;
              return (
                <RowShell key={row.key} row={row}>
                  <div data-cp={c.id} className={cn("relative border-b last:border-b-0", HAIRLINE)}>
                    <div className={cn("transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)", (willUndo || undone) && "opacity-55")}>
                      <div className="flex items-start gap-1 pr-3 pl-2">
                        <button
                          type="button"
                          data-head=""
                          tabIndex={tabId === c.id ? 0 : -1}
                          aria-expanded={isOpen}
                          aria-controls={`${uid}-${c.id}`}
                          onClick={() => {
                            setFocusId(c.id);
                            toggleOpen(c.id);
                          }}
                          onFocus={() => setFocusId(c.id)}
                          className={cn("group flex min-w-0 flex-1 items-start gap-2 rounded-lg px-2 py-2.5 text-left", focusRing)}
                        >
                          <span aria-hidden="true" className={cn("mt-0.5 flex size-4 flex-none items-center justify-center text-muted-foreground transition-transform duration-(--su-dur-fast) ease-(--su-ease-out)", isOpen && "rotate-90")}>
                            <Chevron className="size-3.5" />
                          </span>
                          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="truncate text-[13px] font-medium text-foreground">{c.step}</span>
                              {isCurrent ? (
                                <Badge tone="accent" size="sm">
                                  Current
                                </Badge>
                              ) : stateLabel ? (
                                <Badge tone={willUndo ? "warning" : "neutral"} size="sm">
                                  {stateLabel}
                                </Badge>
                              ) : null}
                            </span>
                            {c.summary && <span className={cn("text-[12.5px] leading-snug text-muted-foreground", !isOpen && "line-clamp-1")}>{c.summary}</span>}
                            <span className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12px] text-muted-foreground tabular-nums">
                              <span>{formatClock(c.at)}</span>
                              <span>{formatElapsed(c.elapsedMs)} in</span>
                              <span>{formatCost(c.cost)}</span>
                              <span className="inline-flex items-center gap-1.5">
                                {plural(c.files.length, "file")}
                                {c.files.length > 0 && <Counts {...t} />}
                              </span>
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          tabIndex={-1}
                          aria-pressed={picked}
                          aria-label={`Compare ${c.step}`}
                          onClick={() => toggleCompare(c.id)}
                          className={cn(
                            "mt-2 inline-flex h-6 flex-none items-center gap-1 rounded-[7px] px-1.5 text-[12px] font-medium transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-8",
                            picked ? "bg-foreground/10 text-foreground" : "text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground",
                            focusRing,
                          )}
                        >
                          <span className="size-3.5">
                            <CompareIcon />
                          </span>
                          <span className="hidden sm:inline">{picked ? "Picked" : "Compare"}</span>
                        </button>
                      </div>
                    </div>
                    <Fold open={isOpen}>
                      <div id={`${uid}-${c.id}`} className="flex flex-col gap-3 pr-5 pb-3 pl-10">
                        {c.files.length > 0 && <FileList files={c.files} />}
                        {onRestore && !isCurrent && !asked && (
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              icon={<RestoreIcon />}
                              onClick={() => {
                                setAsking(c.id);
                                setError(null);
                              }}
                            >
                              Restore to here
                            </Button>
                            <span className="text-[12px] text-muted-foreground">R restores, C compares</span>
                          </div>
                        )}
                      </div>
                    </Fold>
                    <Fold open={asked && !!impact}>
                      {impact && (
                        <div role="group" aria-label={`Restore to ${c.step}`} className={cn("mx-4 mb-3 flex flex-col gap-2.5 rounded-xl border border-border bg-muted/40 p-3.5", HAIRLINE)}>
                          <p className="text-[13px] font-medium text-foreground">
                            {impact.reapply ? "Re-apply the run up to" : "Restore the run to"} {c.step}?
                          </p>
                          <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                            {impact.reapply ? "Re-applies" : "Undoes"} {plural(impact.checkpoints, "checkpoint")} and {plural(impact.files.length, "file")} (+{impact.added} -{impact.removed}).{" "}
                            {impact.reapply ? "The run goes on from there." : `${formatCost(impact.cost)} already spent stays spent.`}
                          </p>
                          <FileList files={impact.files} />
                          {error && (
                            <p role="alert" className="text-[12.5px] text-red-700 dark:text-red-400">
                              {error}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            <Button size="sm" loading={restoring} onClick={() => void doRestore(c.id)}>
                              Restore
                            </Button>
                            <Button variant="ghost" size="sm" onClick={cancelAsk}>
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                    </Fold>
                  </div>
                </RowShell>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

export default AgentCheckpoints;

export { fileCounts, statusOf };
export type { CheckpointFile as AgentCheckpointFile };
