"use client";
/** @registry name="confusion-matrix" type="ui" title="Confusion Matrix" description="A classifier's results as a grid of actual by predicted class: correct cells on the diagonal in the accent, confusions in red, counts or shares by row or column, per-class recall and precision margins, accuracy, macro and weighted F1 and Cohen's kappa, TP/FP/FN/TN tags for two classes, arrow keys between cells, and a tooltip that reads each cell in words." */
/* Adapted from klar-run/klar (MIT, © 2026 The Klar authors) src/components/charts/science/ConfusionMatrix.tsx @dff08d8. */

import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { cn, localRect } from "@/lib/some-uiux/utils";
import { moveCell, type HeatCell } from "@/components/ui/some-uiux/heatmap/heatmap-utils";

export interface ClassMetrics {
  /** TP / (TP + FP); 0 when nothing was predicted as the class. */
  precision: number;
  /** TP / (TP + FN); 0 for a class with no actual cases. */
  recall: number;
  f1: number;
  /** Actual cases of the class (its row sum). */
  support: number;
  /** Cases predicted as the class (its column sum). */
  predicted: number;
  tp: number;
}

export interface ConfusionStats {
  n: number;
  accuracy: number;
  perClass: ClassMetrics[];
  macroF1: number;
  /** F1 averaged with support weights. */
  weightedF1: number;
  /** Cohen's kappa: agreement beyond chance. */
  kappa: number;
}

/** Accuracy, per-class precision, recall and F1, macro and support-weighted F1, and Cohen's kappa of a square count matrix (rows actual, columns predicted). */
export function confusionStats(m: number[][]): ConfusionStats {
  const k = m.length;
  const cell = (i: number, j: number) => Math.max(0, m[i]?.[j] ?? 0);
  let n = 0;
  let diag = 0;
  const perClass: ClassMetrics[] = [];
  for (let c = 0; c < k; c++) {
    let support = 0;
    let predicted = 0;
    for (let j = 0; j < k; j++) support += cell(c, j);
    for (let i = 0; i < k; i++) predicted += cell(i, c);
    const tp = cell(c, c);
    const precision = predicted ? tp / predicted : 0;
    const recall = support ? tp / support : 0;
    perClass.push({ precision, recall, f1: precision + recall ? (2 * precision * recall) / (precision + recall) : 0, support, predicted, tp });
    n += support;
    diag += tp;
  }
  let chance = 0;
  for (const c of perClass) chance += n ? (c.support * c.predicted) / (n * n) : 0;
  const accuracy = n ? diag / n : 0;
  return {
    n,
    accuracy,
    perClass,
    macroF1: k ? perClass.reduce((s, c) => s + c.f1, 0) / k : 0,
    weightedF1: n ? perClass.reduce((s, c) => s + c.f1 * c.support, 0) / n : 0,
    kappa: !n ? 0 : 1 - chance > 1e-12 ? (accuracy - chance) / (1 - chance) : accuracy === 1 ? 1 : 0,
  };
}

export interface ConfusionMatrixProps {
  /** Class names, in matrix order. */
  classes: string[];
  /** K x K counts: matrix[actual][predicted]. */
  matrix: number[][];
  /** Names the grid for assistive tech: "Ticket intent classifier, eval set of 2,400 tickets". */
  label: string;
  /** What the cells show: counts, the share of each actual class (row, reads recall) or of each predicted class (column, reads precision). Default "none". */
  normalize?: "none" | "row" | "column";
  /** What is classified, after a count: "tickets". Default "cases". */
  unit?: string;
  /** Per-class recall on the right and precision along the bottom. Default true. */
  metrics?: boolean;
  /** Accuracy, macro F1, weighted F1, kappa and the case count over the grid. Default true. */
  summary?: boolean;
  /** With two classes, the one counted as positive for the TP / FP / FN / TN tags. Default: the second class. */
  positiveClass?: string;
  /** Called on a click, Enter or Space on a cell: open the misclassified examples behind it. */
  onCellSelect?: (actual: string, predicted: string, count: number) => void;
  /** Shown when there are no classes. Default "No data". */
  empty?: string;
  className?: string;
}

const intFormat = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);
/** A share as text; a share that rounds to nothing but is not zero reads "<0.1%". */
const pct = (v: number, digits = 1) => {
  const t = (v * 100).toFixed(digits);
  if (v > 0 && Number(t) === 0) return `<${(10 ** -digits).toFixed(digits)}%`;
  return `${t.replace(/\.0+$/, "")}%`;
};
const CORRECT = "var(--chart-1, oklch(0.585 0.2 277))";
const WRONG = "var(--chart-5, oklch(0.62 0.19 20))";
const TIP =
  "pointer-events-none absolute left-0 top-0 z-20 w-max min-w-52 max-w-72 rounded-xl border border-border bg-popover px-3 py-2 text-[12.5px] text-popover-foreground shadow-md transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";

/** A confusion matrix. One tab stop: arrow keys move between cells, Home and End along a row, Ctrl+Home and Ctrl+End to the corners. */
export function ConfusionMatrix({
  classes,
  matrix: matrixIn,
  label,
  normalize = "none",
  unit = "cases",
  metrics = true,
  summary = true,
  positiveClass,
  onCellSelect,
  empty = "No data",
  className,
}: ConfusionMatrixProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const K = classes.length;
  const matrix = useMemo(() => classes.map((_, i) => classes.map((__, j) => Math.max(0, Number(matrixIn[i]?.[j]) || 0))), [classes, matrixIn]);
  const stats = useMemo(() => confusionStats(matrix), [matrix]);
  const colSum = stats.perClass.map((c) => c.predicted);
  const rowSum = stats.perClass.map((c) => c.support);
  const ofRow = (i: number, j: number) => (rowSum[i] ? matrix[i]![j]! / rowSum[i]! : 0);
  const ofCol = (i: number, j: number) => (colSum[j] ? matrix[i]![j]! / colSum[j]! : 0);

  // The matrix is only there with classes to draw, which can come after mount.
  const drawn = K > 0;
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [drawn]);

  const [tab, setTab] = useState<HeatCell>({ row: 0, col: 0 });
  const [hover, setHover] = useState<HeatCell | null>(null);
  const [focus, setFocus] = useState<HeatCell | null>(null);
  const [hidden, setHidden] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const clip = (c: HeatCell | null) => (c && c.row < K && c.col < K ? c : null);
  const active = hidden ? null : clip(hover ?? focus);
  const [tipCell, setTipCell] = useState<HeatCell | null>(null);
  if (active && (active.row !== tipCell?.row || active.col !== tipCell.col)) setTipCell(active);
  const tip = clip(tipCell);
  const tabAt = { row: Math.min(tab.row, K - 1), col: Math.min(tab.col, K - 1) };

  useLayoutEffect(() => {
    const el = root.current;
    const t = tipRef.current;
    if (!active || !el || !t) return;
    const cell = el.querySelector(`[data-r="${active.row}"][data-c="${active.col}"]`);
    if (!cell) return;
    const r = localRect(cell, el);
    const w = t.offsetWidth;
    const h = t.offsetHeight;
    const x = Math.max(0, Math.min(el.clientWidth - w, r.left + r.width / 2 - w / 2));
    const y = el.getBoundingClientRect().top + r.top - h - 6 >= 0 ? r.top - h - 6 : r.bottom + 6;
    setPos((p) => (p && p.x === x && p.y === y ? p : { x, y }));
  }, [active, tip, width]);

  if (!K) {
    return (
      <div role="img" aria-label={`${label}: no data`} className={cn("grid min-h-32 place-items-center rounded-xl border border-dashed border-border text-[13px] text-muted-foreground", className)}>
        {empty}
      </div>
    );
  }

  const binary = K === 2;
  const pos1 = binary ? Math.max(0, classes.indexOf(positiveClass ?? classes[1]!)) : 1;
  const tagOf = (i: number, j: number) => (i === pos1 ? (j === pos1 ? "TP" : "FN") : j === pos1 ? "FP" : "TN");
  const tagWords = { TP: "true positive", FN: "false negative", FP: "false positive", TN: "true negative" } as const;

  // Shade: the share the cells show (the row share when they show counts). Confusions are stretched so a 20% confusion reads.
  const shade = (i: number, j: number) => {
    if (!matrix[i]![j]) return 0;
    const v = normalize === "column" ? ofCol(i, j) : ofRow(i, j);
    return i === j ? 8 + 44 * v : 8 + 40 * Math.min(1, v * 2.5);
  };
  const main = (i: number, j: number) => (normalize === "none" ? intFormat(matrix[i]![j]!) : pct(normalize === "row" ? ofRow(i, j) : ofCol(i, j), 0));
  const sub = (i: number, j: number) => (normalize === "none" ? (stats.n ? pct(matrix[i]![j]! / stats.n) : "") : intFormat(matrix[i]![j]!));
  const sentence = (i: number, j: number) => {
    const c = matrix[i]![j]!;
    const lead = i === j ? `${intFormat(c)} ${classes[i]} ${unit} predicted correctly` : `${intFormat(c)} actual ${classes[i]} ${unit} predicted as ${classes[j]}`;
    return `${lead}${binary ? `, ${tagWords[tagOf(i, j)]}` : ""}. ${pct(ofRow(i, j))} of actual ${classes[i]}, ${pct(ofCol(i, j))} of predicted ${classes[j]}.`;
  };

  const focusCell = (c: HeatCell) => {
    setTab(c);
    root.current?.querySelector<HTMLElement>(`[data-r="${c.row}"][data-c="${c.col}"]`)?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>, c: HeatCell) => {
    if (e.key === "Escape" && active) {
      e.preventDefault();
      setHidden(true);
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      if (onCellSelect) {
        e.preventDefault();
        onCellSelect(classes[c.row]!, classes[c.col]!, matrix[c.row]![c.col]!);
      }
      return;
    }
    const next = moveCell(c, e.key, K, K, e.ctrlKey || e.metaKey);
    if (!next) return;
    e.preventDefault();
    setHidden(false);
    focusCell(next);
  };

  // Every row is its own grid on one template (a role="row" with display: contents can lose its role), so the label
  // column gets a fixed width from the longest class name.
  const labelW = `clamp(4.5rem, ${Math.max(...classes.map((c) => c.length), 9)}ch, 11rem)`;
  const template = `${labelW} repeat(${K}, minmax(2.75rem, 1fr))${metrics ? " 4rem" : ""}`;
  const minWidth = `calc(${labelW} + ${K} * 2.75rem + ${metrics ? "4rem" : "0px"} + ${K + (metrics ? 1 : 0)} * 3px)`;
  const wide = width >= 520;
  // The class names stay in view while a narrow card scrolls the grid sideways.
  const sticky = "sticky left-0 z-10 bg-(--su-chart-bg,var(--card))";
  const tall = wide ? "h-14" : "h-11";
  const head = "text-[11.5px] leading-tight text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)";
  const meter = (v: number, tone: string) => (
    <span aria-hidden="true" className="mt-1 block h-[3px] w-full rounded-full bg-muted">
      <span className="block h-full rounded-full" style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%`, background: tone }} />
    </span>
  );
  const stat = (name: string, value: string, strong = false) => (
    <div className={cn("flex items-baseline gap-1.5 rounded-lg border border-border px-2 py-1", strong ? "bg-muted/60" : "")}>
      <dt className="text-[11.5px] text-muted-foreground">{name}</dt>
      <dd className={cn("font-semibold tabular-nums", strong ? "text-[13.5px]" : "text-[12.5px]")}>{value}</dd>
    </div>
  );

  return (
    <div ref={root} data-slot="confusion-matrix" className={cn("relative w-full text-[13px]", className)} style={{ "--cm-ok": CORRECT, "--cm-bad": WRONG } as CSSProperties}>
      {summary && (
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <dl className="flex flex-wrap items-center gap-1.5">
            {stat("Accuracy", pct(stats.accuracy), true)}
            {stat("Macro F1", stats.macroF1.toFixed(3))}
            {stat("Weighted F1", stats.weightedF1.toFixed(3))}
            {stat("Kappa", stats.kappa.toFixed(3))}
          </dl>
          <span className="text-[12px] text-muted-foreground tabular-nums">
            {intFormat(stats.n)} {unit}
          </span>
        </div>
      )}

      <div className="relative overflow-x-auto pb-1">
        <div
          role="grid"
          aria-label={label}
          aria-describedby={`${uid}-sum`}
          className="flex flex-col gap-[3px]"
          style={{ minWidth }}
          onPointerLeave={(e) => e.pointerType !== "touch" && setHover(null)}
          onBlur={(e) => {
            if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
            setFocus(null);
            setHover(null);
          }}
        >
          <div role="row" className="grid gap-[3px]" style={{ gridTemplateColumns: template }}>
            <span role="columnheader" className={cn(sticky, "flex items-end pr-2 pb-1 text-[11px] leading-tight text-muted-foreground")}>
              <span>
                Actual <span aria-hidden="true">↓</span>
                <br />
                Predicted <span aria-hidden="true">→</span>
              </span>
            </span>
            {classes.map((c, j) => (
              <span key={`h${c}-${j}`} role="columnheader" aria-label={`Predicted ${c}`} className={cn(head, "flex items-end justify-center truncate px-0.5 pb-1 text-center", active?.col === j && "font-medium text-foreground")}>
                <span className="truncate">{c}</span>
              </span>
            ))}
            {metrics && (
              <span role="columnheader" className={cn(head, "flex items-end justify-end pb-1")}>
                Recall
              </span>
            )}
          </div>

          {classes.map((rowName, i) => (
            <div key={`r${rowName}-${i}`} role="row" className="grid gap-[3px]" style={{ gridTemplateColumns: template }}>
              <span role="rowheader" aria-label={`Actual ${rowName}`} className={cn(head, sticky, "flex items-center truncate pr-2 text-[12px]", active?.row === i && "font-medium text-foreground")}>
                <span className="truncate">{rowName}</span>
              </span>
              {classes.map((colName, j) => {
                const v = matrix[i]![j]!;
                const on = active?.row === i && active.col === j;
                const lit = active && (active.row === i || active.col === j);
                const diag = i === j;
                const cell = { row: i, col: j };
                return (
                  <div
                    key={`c${colName}-${j}`}
                    role="gridcell"
                    tabIndex={tabAt.row === i && tabAt.col === j ? 0 : -1}
                    aria-label={sentence(i, j)}
                    data-r={i}
                    data-c={j}
                    className={cn(
                      tall,
                      "relative flex min-w-0 flex-col items-center justify-center rounded-md leading-none outline-2 -outline-offset-2 outline-solid outline-transparent transition-[outline-color,opacity] duration-(--su-dur-fast) ease-(--su-ease-out) focus:outline-transparent focus-visible:outline-ring motion-reduce:transition-none",
                      on && "outline-foreground/70 focus-visible:outline-foreground/70",
                      active && !lit && "opacity-60",
                      diag && "ring-1 ring-(--cm-ok)/45 ring-inset",
                      onCellSelect && "cursor-pointer",
                    )}
                    style={{ background: v ? `color-mix(in oklab, ${diag ? "var(--cm-ok)" : "var(--cm-bad)"} ${shade(i, j).toFixed(0)}%, var(--su-chart-bg, var(--card)))` : "color-mix(in oklab, var(--muted) 55%, transparent)" }}
                    onPointerEnter={() => {
                      setHidden(false);
                      setHover(cell);
                    }}
                    onFocus={(e) => {
                      setTab(cell);
                      setHidden(false);
                      setFocus(e.currentTarget.matches(":focus-visible") ? cell : null);
                    }}
                    onClick={() => onCellSelect?.(rowName, colName, v)}
                    onKeyDown={(e) => onKeyDown(e, cell)}
                  >
                    {binary && wide && <span className="absolute top-1 left-1.5 text-[10px] font-semibold tracking-wide text-foreground">{tagOf(i, j)}</span>}
                    <span className={cn("tabular-nums", diag ? "font-semibold" : "font-medium", v ? "text-foreground" : "text-muted-foreground", wide ? "text-[14px]" : "text-[12.5px]")}>{main(i, j)}</span>
                    {wide && v > 0 && <span className="mt-1 text-[11px] text-foreground tabular-nums">{sub(i, j)}</span>}
                  </div>
                );
              })}
              {metrics && (
                <span role="gridcell" aria-label={`Recall of ${rowName}: ${pct(stats.perClass[i]!.recall)}, ${intFormat(stats.perClass[i]!.tp)} of ${intFormat(rowSum[i]!)}`} className={cn("flex flex-col justify-center pl-1 text-right text-[12px] tabular-nums", active?.row === i ? "font-medium text-foreground" : "text-muted-foreground")}>
                  {pct(stats.perClass[i]!.recall)}
                  {meter(stats.perClass[i]!.recall, "var(--cm-ok)")}
                </span>
              )}
            </div>
          ))}

          {metrics && (
            <div role="row" className="grid gap-[3px]" style={{ gridTemplateColumns: template }}>
              <span role="rowheader" className={cn(head, sticky, "flex items-center pr-2")}>
                Precision
              </span>
              {classes.map((c, j) => (
                <span key={`p${c}-${j}`} role="gridcell" aria-label={`Precision of ${c}: ${pct(stats.perClass[j]!.precision)}, ${intFormat(stats.perClass[j]!.tp)} of ${intFormat(colSum[j]!)}`} className={cn("px-1 pt-1 text-center text-[12px] tabular-nums", active?.col === j ? "font-medium text-foreground" : "text-muted-foreground")}>
                  {pct(stats.perClass[j]!.precision)}
                  {meter(stats.perClass[j]!.precision, "var(--cm-ok)")}
                </span>
              ))}
              <span role="gridcell" aria-label={`Accuracy ${pct(stats.accuracy)}`} className="pt-1 pl-1 text-right text-[12px] font-semibold tabular-nums">
                {pct(stats.accuracy)}
              </span>
            </div>
          )}
        </div>
      </div>

      <div aria-hidden="true" className="mt-2 flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-3.5 rounded-[3px] ring-1 ring-(--cm-ok)/45 ring-inset" style={{ background: "color-mix(in oklab, var(--cm-ok) 40%, var(--su-chart-bg, var(--card)))" }} />
          Correct (diagonal)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-3.5 rounded-[3px]" style={{ background: "color-mix(in oklab, var(--cm-bad) 40%, var(--su-chart-bg, var(--card)))" }} />
          Confused
        </span>
      </div>

      <p id={`${uid}-sum`} className="sr-only">
        {`Rows are the actual class, columns the predicted class. ${K} classes, ${intFormat(stats.n)} ${unit}. Accuracy ${pct(stats.accuracy)}, macro F1 ${stats.macroF1.toFixed(3)}, weighted F1 ${stats.weightedF1.toFixed(3)}, Cohen's kappa ${stats.kappa.toFixed(3)}.`}
      </p>

      <div ref={tipRef} aria-hidden="true" className={cn(TIP, active && pos ? "opacity-100" : "opacity-0")} style={{ transform: pos ? `translate(${pos.x}px, ${pos.y}px)` : undefined }}>
        {tip && (
          <>
            <div className="mb-1 flex min-w-0 items-center gap-1.5 font-medium">
              <span className="size-2 flex-none rounded-[3px]" style={{ background: tip.row === tip.col ? CORRECT : WRONG }} />
              <span className="min-w-0 truncate">{classes[tip.row]}</span>
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 flex-none text-muted-foreground" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
              <span className="min-w-0 truncate">{classes[tip.col]}</span>
              <span className="ml-auto pl-3 text-[11.5px] font-normal text-muted-foreground">{binary ? tagOf(tip.row, tip.col) : tip.row === tip.col ? "correct" : "confused"}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Count</span>
              <span className="ml-auto pl-3 font-medium tabular-nums">{intFormat(matrix[tip.row]![tip.col]!)}</span>
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="min-w-0 truncate text-muted-foreground">Of actual {classes[tip.row]}</span>
              <span className="ml-auto pl-3 font-medium tabular-nums">{pct(ofRow(tip.row, tip.col))}</span>
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="min-w-0 truncate text-muted-foreground">Of predicted {classes[tip.col]}</span>
              <span className="ml-auto pl-3 font-medium tabular-nums">{pct(ofCol(tip.row, tip.col))}</span>
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="text-muted-foreground">Of all {unit}</span>
              <span className="ml-auto pl-3 font-medium tabular-nums">{stats.n ? pct(matrix[tip.row]![tip.col]! / stats.n, 2) : "-"}</span>
            </div>
            {onCellSelect && <div className="mt-1.5 border-t border-border pt-1.5 text-[11.5px] text-muted-foreground">Click or press Enter to open these {unit}</div>}
          </>
        )}
      </div>
    </div>
  );
}

export default ConfusionMatrix;
