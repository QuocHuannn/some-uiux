"use client";
/** @registry name="revision-history" type="block" title="Revision History" description="The saved versions of a post: who saved each one and when, a word by word comparison of any two, and a restore that asks first and can be undone." */

import { type ReactNode, Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Select } from "@/components/ui/some-uiux/select";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { Switch } from "@/components/ui/some-uiux/switch";
import { byNewest, diffStats, foldUnchanged, groupByDay, revisionTitle, stamp, statsText, clock, visibleRevisions, wordDiff, type Revision } from "./revision-history-utils";

export type { Revision, RevisionKind } from "./revision-history-utils";

export type RevisionBase = "previous" | "current" | (string & {});

export interface RevisionHistoryProps {
  /** The saved versions. */
  revisions: Revision[];
  /** The version that is live. It shows a Current badge and cannot be restored. Default: the newest. */
  currentId?: string;
  /** Restores a version. Called again with the previous current id when the person presses Undo. A rejection keeps the dialog open with the error. Without it the Restore button is hidden. */
  onRestore?: (id: string) => void | Promise<unknown>;
  /** How long the Undo bar stays, in ms. Default 8000. */
  undoMs?: number;
  base?: RevisionBase;
  defaultBase?: RevisionBase;
  onBaseChange?: (base: RevisionBase) => void;
  selectedId?: string;
  defaultSelectedId?: string;
  onSelectedChange?: (id: string) => void;
  showAutosaves?: boolean;
  defaultShowAutosaves?: boolean;
  onShowAutosavesChange?: (show: boolean) => void;
  /** Shows skeleton rows. */
  loading?: boolean;
  /** Draws the comparison of a pair yourself (a diff from your server, say). The built-in word diff of the body is then not computed; the title diff stays. */
  renderDiff?: (base: Revision, target: Revision) => ReactNode;
  /** The word counts above the comparison, called once per pair. Without it, renderDiff shows no counts. */
  diffStats?: (base: Revision, target: Revision) => { added: number; removed: number };
  /** Draws a version shown on its own (the first save), for example as rendered Markdown. Default plain text. */
  renderBody?: (revision: Revision) => ReactNode;
  /** Fixes the clock for the day headings, for tests and screenshots. */
  now?: number;
  className?: string;
}

function useControlled<T>(value: T | undefined, initial: T, onChange?: (v: T) => void) {
  const [own, setOwn] = useState(initial);
  const current = value !== undefined ? value : own;
  const set = (v: T) => {
    if (value === undefined) setOwn(v);
    onChange?.(v);
  };
  return [current, set] as const;
}

const messageOf = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

export function RevisionHistory({
  revisions,
  currentId,
  onRestore,
  undoMs = 8000,
  base: baseProp,
  defaultBase = "previous",
  onBaseChange,
  selectedId: selectedProp,
  defaultSelectedId,
  onSelectedChange,
  showAutosaves: showProp,
  defaultShowAutosaves = false,
  onShowAutosavesChange,
  loading = false,
  renderDiff,
  diffStats: customStats,
  renderBody,
  now: nowProp,
  className,
}: RevisionHistoryProps) {
  const [clockNow, setClockNow] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setClockNow(Date.now()), []);
  const now = nowProp ?? clockNow;
  // "Today 14:05" needs the clock; until it is known, only the time of day shows.
  const when = (ts: number) => (now === null ? clock(ts) : stamp(ts, now));
  const sorted = useMemo(() => byNewest(revisions), [revisions]);
  const newest = sorted[0]?.id;
  const live = currentId ?? newest;
  const [selectedId, setSelected] = useControlled<string | undefined>(selectedProp, defaultSelectedId, onSelectedChange as ((v: string | undefined) => void) | undefined);
  // The newest version there was at first stays open: an autosave must not change the text under the reader.
  const [firstId, setFirstId] = useState(newest);
  if (!firstId && newest) setFirstId(newest);
  const [base, setBase] = useControlled<RevisionBase>(baseProp, defaultBase, onBaseChange);
  const [showAutosaves, setShow] = useControlled<boolean>(showProp, defaultShowAutosaves, onShowAutosavesChange);

  const selected = sorted.find((r) => r.id === (selectedId ?? firstId)) ?? sorted[0];
  const current = sorted.find((r) => r.id === live);
  const visible = visibleRevisions(sorted, showAutosaves, [selected?.id, live]);
  const hiddenAutosaves = sorted.filter((r) => r.kind === "autosave" && r.id !== selected?.id && r.id !== live).length;
  const groups = groupByDay(visible, now ?? 0).map((g) => (now === null ? { ...g, label: "" } : g));

  // The text the open version is compared with.
  const baseRevision = (() => {
    if (!selected) return undefined;
    if (base === "current") return current;
    if (base === "previous") return sorted[sorted.findIndex((r) => r.id === selected.id) + 1];
    return sorted.find((r) => r.id === base);
  })();
  // Custom diffs skip the built-in body diff; a version on its own (no base) can be drawn by renderBody.
  const custom = !!renderDiff && !!baseRevision;
  const alone = !baseRevision && !!renderBody;
  const ops = useMemo(() => (selected && !custom && !alone ? wordDiff(baseRevision?.text ?? "", selected.text) : []), [selected, baseRevision, custom, alone]);
  const pairStats = useMemo(
    () => (selected && baseRevision && customStats ? customStats(baseRevision, selected) : null),
    // Once per pair.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selected?.id, baseRevision?.id],
  );
  const stats = custom ? (pairStats ? statsText(pairStats) : "") : alone ? "" : statsText(pairStats ?? diffStats(ops));
  const titleOps = useMemo(
    () => (selected && baseRevision && (selected.title || baseRevision.title) && selected.title !== baseRevision.title ? wordDiff(baseRevision.title ?? "", selected.title ?? "") : null),
    [selected, baseRevision],
  );
  const pieces = useMemo(() => foldUnchanged(ops), [ops]);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  // Another pair starts with its unchanged lines folded.
  const pair = `${selected?.id} ${baseRevision?.id}`;
  const [lastPair, setLastPair] = useState(pair);
  if (pair !== lastPair) {
    setLastPair(pair);
    setOpen({});
  }

  // Restore, confirm and undo.
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ previousId: string; text: string } | null>(null);
  const [undoError, setUndoError] = useState<string | null>(null);
  const [undoPending, setUndoPending] = useState(false);
  const restoreButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!undo || undoPending) return;
    const t = setTimeout(() => setUndo(null), undoMs);
    return () => clearTimeout(t);
  }, [undo, undoMs, undoPending]);

  const restore = async () => {
    if (!selected || !onRestore) return;
    setPending(true);
    setError(null);
    const previousId = live;
    try {
      await onRestore(selected.id);
      setConfirming(false);
      setUndoError(null);
      setUndo(previousId ? { previousId, text: selected.label ? `Restored “${selected.label}”.` : `Restored the ${selected.kind === "autosave" ? "autosave" : "manual save"}.` } : null);
      restoreButton.current?.focus();
    } catch (e) {
      setError(messageOf(e, "Could not restore this version."));
    } finally {
      setPending(false);
    }
  };
  const doUndo = async () => {
    if (!undo || !onRestore) return;
    setUndoPending(true);
    setUndoError(null);
    try {
      await onRestore(undo.previousId);
      setUndo(null);
    } catch (e) {
      setUndoError(`Could not undo: ${messageOf(e, "the restore stays.")}`);
    } finally {
      setUndoPending(false);
    }
  };

  const onListKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    const i = visible.findIndex((r) => r.id === selected?.id);
    const next = e.key === "Home" ? 0 : e.key === "End" ? visible.length - 1 : Math.min(visible.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1)));
    const target = visible[next];
    if (!target) return;
    setSelected(target.id);
    // React clears currentTarget once the handler returns.
    const list = e.currentTarget;
    requestAnimationFrame(() => list.querySelector<HTMLElement>(`[data-revision-id="${CSS.escape(target.id)}"]`)?.focus());
  };

  const baseOptions = [
    { value: "previous", label: "Previous version" },
    { value: "current", label: "Current version" },
    ...sorted.filter((r) => r.id !== selected?.id).map((r) => ({ value: r.id, label: `${revisionTitle(r)} by ${r.author}, ${when(r.createdAt)}` })),
  ];
  const isCurrent = selected?.id === live;

  return (
    <section aria-label="Revision history" className={cn("@container flex min-h-0 flex-col gap-3 text-[13px]", className)}>
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 @3xl:grid-cols-[17rem_minmax(0,1fr)]">
        <div className="flex min-h-0 flex-col gap-3 rounded-xl border border-border bg-card p-3 max-@3xl:max-h-64">
          <Switch checked={showAutosaves} onCheckedChange={setShow} label={<span>Show autosaves ({hiddenAutosaves})</span>} />
          <div className="su-scroll-auto -mx-1 min-h-0 flex-1 overflow-y-auto px-1" role="group" aria-label="Versions" onKeyDown={onListKey}>
            {loading ? (
              <div className="flex flex-col gap-2" aria-busy>
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-2.5 px-2 py-1.5">
                    <Skeleton className="h-3 w-10" />
                    <div className="flex flex-1 flex-col gap-1.5">
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-2.5 w-16" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              groups.map((g, i) => (
                <div key={g.label || i} className="mb-2 last:mb-0">
                  <h3 className="px-2 pt-1 pb-1 text-[11.5px] font-medium text-muted-foreground">{g.label}</h3>
                  <ul className="flex flex-col gap-0.5">
                    {g.items.map((r) => {
                      const on = r.id === selected?.id;
                      return (
                        <li key={r.id}>
                          <button
                            type="button"
                            data-revision="true"
                            data-revision-id={r.id}
                            aria-current={on ? "true" : undefined}
                            tabIndex={on ? 0 : -1}
                            onClick={() => setSelected(r.id)}
                            className={cn("flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", on ? "bg-muted shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent)]" : "hover:bg-muted/50", focusRing)}
                          >
                            <span className="w-10 flex-none font-mono text-[12px] text-muted-foreground tabular-nums">{clock(r.createdAt)}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13px] font-medium">{revisionTitle(r)}</span>
                              <span className="block truncate text-[12px] text-muted-foreground">{r.author}</span>
                            </span>
                            {r.id === live && (
                              <Badge size="sm" tone="accent">
                                Current
                              </Badge>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex min-h-0 min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4">
          {loading || !selected ? (
            <div className="flex flex-col gap-3" aria-busy>
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-5/6" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          ) : (
            <>
              <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <div className="min-w-0">
                  <h3 className="font-heading truncate text-[15px] font-semibold tracking-tight">{when(selected.createdAt)}</h3>
                  <p className="text-[12.5px] text-muted-foreground">Saved by {selected.author}</p>
                </div>
                <div className="flex flex-none items-center gap-2">
                  {isCurrent && <Badge tone="accent">Current</Badge>}
                  <Badge>{selected.kind === "autosave" ? "Autosave" : "Manual save"}</Badge>
                  {onRestore && (
                    <Button ref={restoreButton} size="sm" disabled={isCurrent} onClick={() => { setError(null); setConfirming(true); }}>
                      Restore
                    </Button>
                  )}
                </div>
              </header>
              {(undo || undoError) && (
                <div role="status" className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-muted/60 px-3 py-1.5 text-[13px]">
                  <span className={undoError ? "text-red-700 dark:text-red-300" : undefined}>{undoError ?? undo?.text}</span>
                  <span className="flex items-center gap-1">
                    <Button size="xs" variant="ghost" loading={undoPending} onClick={doUndo}>
                      Undo
                    </Button>
                    <Button size="xs" variant="ghost" disabled={undoPending} onClick={() => { setUndo(null); setUndoError(null); }}>
                      Dismiss
                    </Button>
                  </span>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <label className="flex min-w-0 items-center gap-2 text-[12.5px] text-muted-foreground">
                  <span className="flex-none">Compare with</span>
                  <Select className="max-w-64 min-w-0 [&_select]:text-[13px]!" value={base} onChange={(e) => setBase(e.target.value)} options={baseOptions} />
                </label>
                <span role="status" aria-live="polite" className="text-[12.5px] text-muted-foreground tabular-nums">
                  {stats}
                </span>
              </div>
              <div className="su-scroll-auto min-h-40 min-w-0 flex-1 overflow-y-auto">
                <div className="w-full text-[14px] leading-relaxed">
                  {(titleOps || (selected?.title && !baseRevision)) && (
                    <h3 className="font-heading mb-2 text-[17px] leading-snug font-semibold tracking-tight">
                      {titleOps
                        ? titleOps.map((o, i) =>
                            o.type === "equal" ? (
                              <span key={i}>{o.text}</span>
                            ) : o.type === "del" ? (
                              <del key={i} className="rounded-[3px] bg-red-500/[0.06] text-red-700/85 decoration-red-500/45 decoration-1 dark:bg-red-400/10 dark:text-red-300">
                                {o.text}
                              </del>
                            ) : (
                              <ins key={i} className="rounded-[3px] bg-emerald-500/[0.07] text-emerald-800 no-underline shadow-[inset_0_-1.5px_0_rgb(16_185_129/0.4)] dark:bg-emerald-400/10 dark:text-emerald-300">
                                {o.text}
                              </ins>
                            ),
                          )
                        : selected?.title}
                    </h3>
                  )}
                  {custom && selected && baseRevision ? (
                    renderDiff(baseRevision, selected)
                  ) : alone && selected ? (
                    renderBody(selected)
                  ) : (
                  <div className="text-[14.5px] leading-7 whitespace-pre-wrap text-foreground/90">
                    {pieces.map((p, i) => {
                      if (p.type === "equal") return <span key={i}>{p.text}</span>;
                      if (p.type === "fold") {
                        const expanded = !!open[p.id];
                        return (
                          <Fragment key={i}>
                            {expanded && <span>{p.text}</span>}
                            <button
                              type="button"
                              aria-expanded={expanded}
                              onClick={() => setOpen((o) => ({ ...o, [p.id]: !expanded }))}
                              className={cn("flex w-full items-center gap-2 rounded-md bg-muted/50 px-2.5 py-0.5 text-left text-[12.5px] leading-5 whitespace-normal text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground", focusRing)}
                            >
                              <svg aria-hidden viewBox="0 0 16 16" className={cn("size-3 flex-none transition-transform duration-(--su-dur) ease-(--su-ease-out)", expanded && "rotate-90")}>
                                <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                              {expanded ? "Hide unchanged lines" : `… ${p.lines} unchanged ${p.lines === 1 ? "line" : "lines"}`}
                            </button>
                          </Fragment>
                        );
                      }
                      return p.type === "del" ? (
                        <span key={i} className="[box-decoration-break:clone]">
                          <del className="rounded-[3px] bg-red-500/[0.06] text-red-700/85 decoration-red-500/45 decoration-1 dark:bg-red-400/10 dark:text-red-300">{p.text}</del>
                          {pieces[i + 1]?.type === "ins" && <ins className="rounded-[3px] bg-emerald-500/[0.07] text-emerald-800 no-underline shadow-[inset_0_-1.5px_0_rgb(16_185_129/0.4)] dark:bg-emerald-400/10 dark:text-emerald-300">{(pieces[i + 1] as { text: string }).text}</ins>}
                        </span>
                      ) : pieces[i - 1]?.type === "del" ? null : (
                        <span key={i} className="[box-decoration-break:clone]">
                          <ins className="rounded-[3px] bg-emerald-500/[0.07] text-emerald-800 no-underline shadow-[inset_0_-1.5px_0_rgb(16_185_129/0.4)] dark:bg-emerald-400/10 dark:text-emerald-300">{p.text}</ins>
                        </span>
                      );
                    })}
                  </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      <Dialog
        open={confirming}
        onOpenChange={(v) => !pending && setConfirming(v)}
        size="sm"
        title="Restore this version?"
        description={selected ? `${revisionTitle(selected)} by ${selected.author}, ${when(selected.createdAt)}. It becomes the current version. You can undo this right after.` : undefined}
        footer={
          <>
            <Button variant="secondary" disabled={pending} onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button loading={pending} onClick={restore}>
              {error ? "Restore again" : "Restore"}
            </Button>
          </>
        }
      >
        {error && (
          <p role="alert" className="pb-2 text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
      </Dialog>
    </section>
  );
}

export default RevisionHistory;
