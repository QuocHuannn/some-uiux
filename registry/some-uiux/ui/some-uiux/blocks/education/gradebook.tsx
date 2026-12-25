"use client";
/** @registry name="gradebook" type="block" title="Gradebook" description="Students by assignments in one grid that works like a spreadsheet: arrows, Home, End, Page Up and Down move, Enter, F2 or typing edits. Takes 8.5 or 85%, keeps names and headers in view, averages by percent and exports CSV." */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import {
  assignmentAverage,
  describeScore,
  formatPercent,
  formatPoints,
  gradedCount,
  isLow,
  parseScore,
  percentOf,
  studentAverage,
  toCsv,
  type Assignment,
  type ClassStudent,
  type ScoreBook,
} from "@/components/ui/some-uiux/blocks/education/class-core";

export interface GradebookProps {
  /** The rows, in the order shown. */
  students: readonly ClassStudent[];
  /** The columns: id, title, max marks, and optionally topic and date. */
  assignments: readonly Assignment[];
  /** Points per student per assignment. Missing or null is not graded. */
  book: ScoreBook;
  /** Fired when a cell is committed or cleared. Update `book` from it. */
  onScoreChange?: (studentId: string, assignmentId: string, value: number | null) => void;
  /** Fired by Export CSV. Leave it out to download the file. */
  onExport?: (csv: string, filename: string) => void;
  /** Keyboard movement only, no editing. */
  readOnly?: boolean;
  /** Rows in view before the grid scrolls. The box is cut at a whole row. Default 10. */
  visibleRows?: number;
  /** Tint each score with the accent, up to about 18%. */
  heat?: boolean;
  /** A score under this percent is written in the error colour and read as below the pass mark. Default 50. */
  passMark?: number;
  /** The heading of the card. */
  title?: string;
  className?: string;
}

const ROW_H = 36;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "gradebook";
const HEAD_CELL = "border-b bg-card px-3 py-2 align-bottom text-[12.5px] font-medium text-muted-foreground sticky top-0 z-20 min-w-[88px] text-right";

/** A class grid you can fill in like a spreadsheet. */
export function Gradebook({ students, assignments, book, onScoreChange, onExport, readOnly = false, visibleRows = 10, heat = false, passMark = 50, title = "Gradebook", className }: GradebookProps) {
  const uid = useId();
  const rows = students.length;
  const cols = assignments.length;
  const [pos, setPos] = useState({ r: 0, c: 0 });
  const [edit, setEdit] = useState<{ draft: string; error?: string } | null>(null);
  const [live, setLive] = useState("");
  const wrap = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLTableElement>(null);
  const focusAfter = useRef(false);
  const [maxH, setMaxH] = useState<number | undefined>();

  // Cut the box at a whole row: header, `visibleRows` rows and the class average row.
  useLayoutEffect(() => {
    const t = table.current;
    if (!t) return;
    const head = t.tHead?.offsetHeight ?? 0;
    const foot = t.tFoot?.offsetHeight ?? 0;
    setMaxH(head + foot + visibleRows * ROW_H + 5);
  }, [visibleRows, assignments]);

  const r = Math.min(pos.r, Math.max(0, rows - 1));
  const c = Math.min(pos.c, Math.max(0, cols - 1));

  useEffect(() => {
    if (!focusAfter.current || edit) return;
    focusAfter.current = false;
    table.current?.querySelector<HTMLElement>(`[data-r="${r}"][data-c="${c}"]`)?.focus({ preventScroll: false });
  });

  const move = (nr: number, nc: number) => {
    focusAfter.current = true;
    setPos({ r: Math.max(0, Math.min(rows - 1, nr)), c: Math.max(0, Math.min(cols - 1, nc)) });
  };

  const commit = (text: string, then?: "down" | "right" | "stay"): boolean => {
    const a = assignments[c];
    const s = students[r];
    if (!a || !s) return false;
    const p = parseScore(text, a.max);
    if (!p.ok) {
      setEdit({ draft: text, error: p.reason });
      setLive(`${p.reason}. ${describeScore(s.name, a, book[s.id]?.[a.id])}`);
      return false;
    }
    setEdit(null);
    if (p.value !== (book[s.id]?.[a.id] ?? null)) onScoreChange?.(s.id, a.id, p.value);
    setLive(describeScore(s.name, a, p.value, passMark));
    focusAfter.current = true;
    if (then === "down") setPos({ r: Math.min(rows - 1, r + 1), c });
    else if (then === "right") setPos({ r, c: Math.min(cols - 1, c + 1) });
    return true;
  };

  const onGridKey = (e: KeyboardEvent<HTMLTableElement>) => {
    if (edit || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    const a = assignments[c];
    const s = students[r];
    if (!a || !s) return;
    const go = (nr: number, nc: number) => (e.preventDefault(), move(nr, nc));
    if (k === "ArrowDown") return go(r + 1, c);
    if (k === "ArrowUp") return go(r - 1, c);
    if (k === "ArrowLeft") return go(r, c - 1);
    if (k === "ArrowRight") return go(r, c + 1);
    if (k === "Home") return go(e.shiftKey ? 0 : r, 0);
    if (k === "End") return go(e.shiftKey ? rows - 1 : r, cols - 1);
    if (k === "PageDown") return go(r + visibleRows, c);
    if (k === "PageUp") return go(r - visibleRows, c);
    if (readOnly) return;
    if (k === "Enter" || k === "F2") {
      e.preventDefault();
      setEdit({ draft: formatPoints(book[s.id]?.[a.id]) });
    } else if (k === "Delete" || k === "Backspace") {
      e.preventDefault();
      commit("");
    } else if (k.length === 1 && k.trim() !== "") {
      e.preventDefault();
      setEdit({ draft: k });
    }
  };

  const avgs = useMemo(() => students.map((s) => studentAverage(book, s.id, assignments)), [students, assignments, book]);

  const exportCsv = () => {
    const csv = toCsv(students, assignments, book);
    const filename = `${slug(title)}.csv`;
    if (onExport) return onExport(csv, filename);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const error = edit?.error;

  return (
    <section aria-labelledby={`${uid}-t`} className={cn("flex w-full min-w-0 max-w-full flex-col gap-3 rounded-2xl border bg-card p-4 text-[13px] text-card-foreground", className)}>
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h3 id={`${uid}-t`} className="text-[15px] font-semibold tracking-[-0.01em]">
            {title}
          </h3>
          <p className="text-[12.5px] text-muted-foreground tabular-nums">
            {rows} students, {cols} assignments
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={exportCsv}>
          Export CSV
        </Button>
      </header>
      <div ref={wrap} className="min-w-0 overflow-auto overscroll-contain rounded-xl border [scrollbar-width:thin]" tabIndex={-1} style={{ maxHeight: maxH }}>
        <table ref={table} role="grid" aria-labelledby={`${uid}-t`} aria-rowcount={rows + 2} aria-colcount={cols + 2} onKeyDown={onGridKey} className="w-max min-w-full border-separate border-spacing-0 text-[13px]">
          <thead>
            <tr aria-rowindex={1}>
              <th scope="col" aria-colindex={1} className="sticky top-0 left-0 z-30 min-w-[148px] border-r border-b bg-card px-3 py-2 text-left align-bottom text-[12.5px] font-medium text-muted-foreground">
                Student
              </th>
              {assignments.map((a, i) => (
                <th key={a.id} scope="col" aria-colindex={i + 2} className={HEAD_CELL}>
                  <span className="ml-auto block max-w-[112px] truncate" title={a.title}>
                    {a.title}
                  </span>
                  <span className="block text-[11.5px] font-normal tabular-nums">out of {a.max}</span>
                </th>
              ))}
              <th scope="col" aria-colindex={cols + 2} className={cn(HEAD_CELL, "border-l")}>
                Average
              </th>
            </tr>
          </thead>
          <tbody>
            {students.map((s, ri) => (
              <tr key={s.id} aria-rowindex={ri + 2}>
                <th scope="row" aria-colindex={1} className="sticky left-0 z-10 border-r border-b bg-card px-3 py-0 text-left font-medium">
                  <span className="block max-w-[160px] truncate py-2" title={s.name}>
                    {s.name}
                  </span>
                </th>
                {assignments.map((a, ci) => {
                  const v = book[s.id]?.[a.id];
                  const has = typeof v === "number" && Number.isFinite(v);
                  const active = ri === r && ci === c;
                  const editing = active && edit !== null;
                  const low = has && isLow(v, a.max, passMark);
                  const pct = percentOf(v, a.max);
                  return (
                    <td
                      key={a.id}
                      role="gridcell"
                      aria-colindex={ci + 2}
                      aria-selected={active}
                      aria-readonly={readOnly || undefined}
                      aria-label={describeScore(s.name, a, v, passMark)}
                      data-r={ri}
                      data-c={ci}
                      tabIndex={active ? 0 : -1}
                      onFocus={() => !active && setPos({ r: ri, c: ci })}
                      onMouseDown={() => !active && setPos({ r: ri, c: ci })}
                      onDoubleClick={() => !readOnly && setEdit({ draft: formatPoints(v) })}
                      style={heat && pct !== null ? { backgroundColor: `color-mix(in srgb, var(--su-accent, var(--primary)) ${Math.min(100, Math.max(0, pct)) * 0.18}%, transparent)` } : undefined}
                      className={cn(
                        "h-9 border-b px-3 text-right tabular-nums transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) outline-none",
                        // The selected cell keeps a faint ring while focus is elsewhere; the full ring means typing edits it (or is editing it).
                        active && "relative z-[1] ring-2 ring-inset ring-ring/40 focus-within:ring-ring",
                        low && "font-medium text-red-600 dark:text-red-400",
                        editing && error && "ring-red-500 focus-within:ring-red-500",
                      )}
                    >
                      {editing ? (
                        <input
                          autoFocus
                          value={edit.draft}
                          aria-label={`${s.name}, ${a.title}, out of ${a.max}`}
                          aria-invalid={error ? true : undefined}
                          aria-describedby={`${uid}-err`}
                          inputMode="decimal"
                          onChange={(e) => setEdit({ draft: e.target.value })}
                          onFocus={(e) => e.currentTarget.setSelectionRange(e.currentTarget.value.length, e.currentTarget.value.length)}
                          onBlur={() => {
                            if (edit && !error) commit(edit.draft);
                            else setEdit(null);
                          }}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === "Enter") {
                              e.preventDefault();
                              commit(edit.draft, "down");
                            } else if (e.key === "Tab") {
                              e.preventDefault();
                              commit(edit.draft, e.shiftKey ? "stay" : "right");
                            } else if (e.key === "Escape") {
                              e.preventDefault();
                              setEdit(null);
                              focusAfter.current = true;
                            }
                          }}
                          className={cn("-my-1 block h-7 w-full min-w-0 bg-transparent text-right outline-none", error && "text-red-600 dark:text-red-400")}
                        />
                      ) : has ? (
                        formatPoints(v)
                      ) : (
                        <span aria-hidden="true" className="text-muted-foreground/60">
                          –
                        </span>
                      )}
                    </td>
                  );
                })}
                <td role="gridcell" aria-colindex={cols + 2} aria-readonly="true" aria-label={`${s.name}, average ${formatPercent(avgs[ri])}`} className="h-9 border-b border-l px-3 text-right font-medium tabular-nums">
                  {formatPercent(avgs[ri])}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr aria-rowindex={rows + 2}>
              <th scope="row" aria-colindex={1} className="sticky bottom-0 left-0 z-30 border-t border-r bg-card px-3 py-2 text-left font-medium">
                Class average
              </th>
              {assignments.map((a, ci) => (
                <td key={a.id} role="gridcell" aria-readonly="true" aria-colindex={ci + 2} aria-label={`${a.title}, class average ${formatPercent(assignmentAverage(book, students, a))}, ${gradedCount(book, students, a)} graded`} className="sticky bottom-0 z-20 border-t bg-card px-3 py-2 text-right font-medium tabular-nums">
                  {formatPercent(assignmentAverage(book, students, a))}
                </td>
              ))}
              <td role="gridcell" aria-readonly="true" aria-colindex={cols + 2} className="sticky bottom-0 z-20 border-t border-l bg-card px-3 py-2 text-right font-medium tabular-nums">
                {formatPercent(avgOfAverages(avgs))}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-[12px] text-muted-foreground">Arrow keys move, Enter or typing edits, Esc cancels, Delete clears. Type 8.5 for points or 85% for a percent.</p>
      <p id={`${uid}-err`} role="status" aria-live="polite" className={cn("min-h-4 text-[12.5px]", error ? "text-red-600 dark:text-red-400" : "sr-only")}>
        {error ?? live}
      </p>
    </section>
  );
}

function avgOfAverages(avgs: (number | null)[]): number | null {
  const xs = avgs.filter((a): a is number => a !== null);
  return xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : null;
}

export default Gradebook;
