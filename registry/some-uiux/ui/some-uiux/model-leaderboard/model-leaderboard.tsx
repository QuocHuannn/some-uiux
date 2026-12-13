"use client";
/** @registry name="model-leaderboard" type="ui" title="Model Leaderboard" description="Models ranked by score or Elo per task: rank with its movement, a confidence-interval bar on a shared axis, win rate, votes, cost and latency columns that sort, a task filter, your model marked with a tint and a badge, rows that glide to their new place, and a narrow card that scrolls the table under a sticky model column." */
/* Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/diagrammatic/src/react/charts/leaderboard.tsx @ec26e44. */

import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Badge } from "@/components/ui/some-uiux/badge";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export interface LeaderboardScore {
  score: number;
  /** The confidence interval of the score: [low, high]. */
  ci?: [number, number];
  /** Share of head-to-head comparisons won, 0 to 1. */
  winRate?: number;
  /** Comparisons or graded cases behind the score. */
  votes?: number;
  /** The rank in the previous period, for the movement arrow. */
  previousRank?: number;
}

export interface LeaderboardModel {
  id: string;
  name: string;
  /** The vendor or team under the name. */
  provider?: string;
  /** A 20px mark before the name. Default: a monogram of the name. */
  icon?: ReactNode;
  /** One entry per task id. A model without a score for the current task is listed last as "not rated". */
  scores: Record<string, LeaderboardScore>;
  /** Blended price per million tokens, in your currency. */
  cost?: number;
  /** Median latency in ms. */
  latency?: number;
}

export type LeaderboardSort = "score" | "winRate" | "votes" | "cost" | "latency";

export interface ModelLeaderboardProps {
  models: LeaderboardModel[];
  /** Names the table for assistive tech: "Model leaderboard, November eval". */
  label: string;
  /** The tasks to filter by; the first is the default. Default: one task, "overall". */
  tasks?: { id: string; label: string }[];
  /** The current task (controlled). */
  task?: string;
  defaultTask?: string;
  onTaskChange?: (task: string) => void;
  /** The heading of the score column: "Elo", "Pass rate". Default "Score". */
  scoreLabel?: string;
  /** A score as text. Default: integers. */
  formatScore?: (n: number) => string;
  /** A price as text. Default: USD with two decimals. */
  formatCost?: (n: number) => string;
  /** Columns after the score. Default: all that any model has. */
  columns?: Exclude<LeaderboardSort, "score">[];
  /** The starting sort. Default "score". */
  defaultSort?: LeaderboardSort;
  /** The id of your model: its row gets a mark and a "Yours" badge. */
  highlight?: string;
  /** Called when a model name is pressed (names become buttons). */
  onSelect?: (model: LeaderboardModel) => void;
  /** Shown when no model has a score. Default "No models rated yet". */
  empty?: ReactNode;
  className?: string;
}

const intFormat = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);
const usdFormat = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const MINUS = "\u2212";
const COLUMN_LABEL: Record<Exclude<LeaderboardSort, "score">, string> = { winRate: "Win rate", votes: "Votes", cost: "Price / 1M", latency: "Latency" };
/** Which way is better per column: a higher score, win rate and vote count; a lower price and latency. */
const BETTER_HIGH: Record<LeaderboardSort, boolean> = { score: true, winRate: true, votes: true, cost: false, latency: false };

function Monogram({ name }: { name: string }) {
  const letters = name
    .split(/[\s\-_.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  return (
    <span aria-hidden="true" className="grid size-5 flex-none place-items-center rounded-[6px] bg-muted text-[9.5px] font-semibold text-muted-foreground">
      {letters || "?"}
    </span>
  );
}

/** A model leaderboard table. Column headers sort (again to reverse); the task filter re-ranks. */
export function ModelLeaderboard({
  models,
  label,
  tasks = [{ id: "overall", label: "Overall" }],
  task: taskProp,
  defaultTask,
  onTaskChange,
  scoreLabel = "Score",
  formatScore = intFormat,
  formatCost = usdFormat,
  columns: columnsProp,
  defaultSort = "score",
  highlight,
  onSelect,
  empty = "No models rated yet",
  className,
}: ModelLeaderboardProps) {
  const [ownTask, setOwnTask] = useState(defaultTask ?? tasks[0]?.id ?? "overall");
  const task = taskProp ?? ownTask;
  const setTask = (t: string) => {
    if (taskProp === undefined) setOwnTask(t);
    onTaskChange?.(t);
  };
  const [sort, setSort] = useState<{ by: LeaderboardSort; flip: boolean }>({ by: defaultSort, flip: false });
  const body = useRef<HTMLTableSectionElement>(null);

  const rated = useMemo(() => models.filter((m) => m.scores[task]), [models, task]);
  const unrated = useMemo(() => models.filter((m) => !m.scores[task]), [models, task]);
  // Rank by score; equal scores share a rank.
  const rank = useMemo(() => {
    const byScore = [...rated].sort((a, b) => b.scores[task]!.score - a.scores[task]!.score);
    const out = new Map<string, number>();
    byScore.forEach((m, i) => {
      const prev = byScore[i - 1];
      out.set(m.id, prev && prev.scores[task]!.score === m.scores[task]!.score ? out.get(prev.id)! : i + 1);
    });
    return out;
  }, [rated, task]);

  const valueOf = (m: LeaderboardModel, by: LeaderboardSort): number | undefined => {
    const s = m.scores[task];
    return by === "score" ? s?.score : by === "winRate" ? s?.winRate : by === "votes" ? s?.votes : by === "cost" ? m.cost : m.latency;
  };
  const rows = useMemo(() => {
    const dir = (BETTER_HIGH[sort.by] ? -1 : 1) * (sort.flip ? -1 : 1);
    const sorted = [...rated].sort((a, b) => {
      const va = valueOf(a, sort.by);
      const vb = valueOf(b, sort.by);
      if (va === undefined || vb === undefined) return va === undefined ? (vb === undefined ? 0 : 1) : -1;
      return (va - vb) * dir || rank.get(a.id)! - rank.get(b.id)!;
    });
    return [...sorted, ...unrated];
  }, [rated, unrated, sort, rank]); // eslint-disable-line react-hooks/exhaustive-deps

  const columns = columnsProp ?? (["winRate", "votes", "cost", "latency"] as const).filter((c) => models.some((m) => (c === "cost" ? m.cost : c === "latency" ? m.latency : m.scores[task]?.[c]) !== undefined));
  const hasCi = rated.some((m) => m.scores[task]!.ci);
  const domain = useMemo(() => {
    const lows = rated.map((m) => m.scores[task]!.ci?.[0] ?? m.scores[task]!.score);
    const highs = rated.map((m) => m.scores[task]!.ci?.[1] ?? m.scores[task]!.score);
    const lo = Math.min(...lows);
    const hi = Math.max(...highs);
    const pad = (hi - lo) * 0.06 || 1;
    return [lo - pad, hi + pad] as const;
  }, [rated, task]);
  const at = (v: number) => ((v - domain[0]) / (domain[1] - domain[0] || 1)) * 100;
  const best = useMemo(() => {
    const out: Partial<Record<LeaderboardSort, number>> = {};
    for (const c of ["winRate", "votes", "cost", "latency"] as const) {
      const vals = rated.map((m) => valueOf(m, c)).filter((v): v is number => v !== undefined);
      if (vals.length > 1 && c !== "votes") out[c] = BETTER_HIGH[c] ? Math.max(...vals) : Math.min(...vals);
    }
    return out;
  }, [rated, task]); // eslint-disable-line react-hooks/exhaustive-deps

  // Rows glide to their new place when the order changes (transform only; instant with reduced motion).
  const tops = useRef(new Map<string, number>());
  const order = rows.map((m) => m.id).join("\u0000");
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.querySelectorAll<HTMLElement>("tr[data-id]").forEach((tr) => {
      const id = tr.dataset.id!;
      const was = tops.current.get(id);
      const now = tr.offsetTop;
      tops.current.set(id, now);
      if (was === undefined || was === now || still) return;
      tr.animate([{ transform: `translateY(${was - now}px)` }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.22,1,.36,1)" });
    });
  }, [order]);

  const cell = (m: LeaderboardModel, c: Exclude<LeaderboardSort, "score">) => {
    const v = valueOf(m, c);
    if (v === undefined) return <span className="text-muted-foreground">-</span>;
    const text = c === "winRate" ? `${Math.round(v * 1000) / 10}%` : c === "votes" ? intFormat(v) : c === "cost" ? formatCost(v) : v >= 1000 ? `${Number((v / 1000).toFixed(2))} s` : `${Math.round(v)} ms`;
    const top = best[c] === v;
    return (
      <span className={cn(top && "font-semibold text-foreground")}>
        {text}
        {top && <span className="sr-only"> (best)</span>}
      </span>
    );
  };

  const sortButton = (by: LeaderboardSort, text: string, align: "left" | "right") => {
    const on = sort.by === by;
    const high = BETTER_HIGH[by] !== sort.flip;
    return (
      <button
        type="button"
        onClick={() => setSort((s) => (s.by === by ? { by, flip: !s.flip } : { by, flip: false }))}
        className={cn("inline-flex items-center gap-1 rounded-md px-1 py-0.5 whitespace-nowrap transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:text-foreground", on ? "text-foreground" : "", align === "right" && "flex-row-reverse", focusRing)}
      >
        {text}
        <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3 flex-none transition-opacity", on ? "opacity-100" : "opacity-0")} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          {/* Down: highest first; up: lowest first. */}
          {high ? <path d="M8 3v10M4 9l4 4 4-4" /> : <path d="M8 13V3M4 7l4-4 4 4" />}
        </svg>
      </button>
    );
  };
  const ariaSort = (by: LeaderboardSort) => (sort.by !== by ? undefined : BETTER_HIGH[by] !== sort.flip ? "descending" : "ascending");
  const taskLabel = tasks.find((t) => t.id === task)?.label ?? task;
  const sticky = "sticky left-0 z-10 bg-(--su-chart-bg,var(--card))";

  return (
    <div data-slot="model-leaderboard" className={cn("flex w-full flex-col gap-3 text-[13px]", className)}>
      {tasks.length > 1 && (
        <div className="relative overflow-x-auto pb-0.5">
          <SegmentedControl aria-label="Task" size="sm" value={task} onValueChange={setTask} options={tasks.map((t) => ({ value: t.id, label: t.label }))} className="w-max" />
        </div>
      )}

      {!rated.length ? (
        <div role="status" className="grid min-h-32 place-items-center rounded-xl border border-dashed border-border text-[13px] text-muted-foreground">
          {empty}
        </div>
      ) : (
        // relative: the sr-only text in the cells is absolutely placed and must be clipped by this scroller, not the page.
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse tabular-nums">
            <caption className="sr-only">
              {label}, {taskLabel}. Ranked by {scoreLabel.toLowerCase()}; column headers sort.
            </caption>
            <thead>
              <tr className="border-b border-border text-left text-[12px] text-muted-foreground">
                <th scope="col" className={cn(sticky, "py-2 pr-3 pl-1 font-medium")}>
                  <span className="inline-flex items-center gap-3">
                    <span className="w-9">Rank</span>
                    Model
                  </span>
                </th>
                <th scope="col" aria-sort={ariaSort("score")} className="py-2 pr-3 font-medium">
                  {sortButton("score", scoreLabel, "left")}
                </th>
                {columns.map((c) => (
                  <th key={c} scope="col" aria-sort={ariaSort(c)} className="py-2 pl-3 text-right font-medium">
                    {sortButton(c, COLUMN_LABEL[c], "right")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody ref={body}>
              {rows.map((m) => {
                const s = m.scores[task];
                const r = rank.get(m.id);
                const move = s?.previousRank !== undefined && r !== undefined ? s.previousRank - r : null;
                const mine = m.id === highlight;
                const first = r === 1;
                return (
                  <tr key={m.id} data-id={m.id} className={cn("border-b border-border last:border-b-0", mine && "bg-muted/45")}>
                    <th scope="row" className={cn(sticky, "py-2 pr-3 pl-1 text-left font-normal", mine && "bg-[color-mix(in_oklab,var(--muted)_45%,var(--su-chart-bg,var(--card)))]")}>
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="flex w-9 flex-none flex-col leading-tight">
                          <span className={cn("text-[13px] font-semibold", !r && "text-muted-foreground")}>{r ?? "-"}</span>
                          {move !== null && (
                            <span className={cn("text-[11px]", move > 0 ? "text-emerald-700 dark:text-emerald-400" : move < 0 ? "text-red-700 dark:text-red-400" : "text-muted-foreground")}>
                              {move > 0 ? `▲${move}` : move < 0 ? `▼${-move}` : "–"}
                              <span className="sr-only">{move > 0 ? ` up ${move}` : move < 0 ? ` down ${-move}` : " no change"}</span>
                            </span>
                          )}
                        </span>
                        {m.icon ?? <Monogram name={m.name} />}
                        <span className="flex min-w-0 flex-col leading-tight">
                          <span className="flex min-w-0 items-center gap-1.5">
                            {onSelect ? (
                              <button type="button" onClick={() => onSelect(m)} className={cn("max-w-44 truncate rounded-sm text-left font-medium text-foreground hover:underline hover:underline-offset-2", focusRing)}>
                                {m.name}
                              </button>
                            ) : (
                              <span className="max-w-44 truncate font-medium text-foreground">{m.name}</span>
                            )}
                            {mine && (
                              <Badge tone="accent" size="sm">
                                Yours
                              </Badge>
                            )}
                          </span>
                          {m.provider && <span className="truncate text-[11.5px] text-muted-foreground">{m.provider}</span>}
                        </span>
                      </span>
                    </th>
                    <td className="py-2 pr-3">
                      {s ? (
                        <span className="flex items-center gap-3">
                          <span className="w-16 flex-none leading-tight">
                            <span className="block font-semibold text-foreground">{formatScore(s.score)}</span>
                            {s.ci && (
                              <span className="block text-[11px] text-muted-foreground">
                                +{formatScore(s.ci[1] - s.score)}/{MINUS}
                                {formatScore(s.score - s.ci[0])}
                                <span className="sr-only">, interval {formatScore(s.ci[0])} to {formatScore(s.ci[1])}</span>
                              </span>
                            )}
                          </span>
                          {hasCi && (
                            <span aria-hidden="true" className="relative hidden h-4 min-w-24 flex-1 sm:block">
                              <span className="absolute inset-x-0 top-1/2 h-px bg-border" />
                              {s.ci && (
                                <span
                                  className={cn("absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full", first ? "bg-[color-mix(in_oklab,var(--chart-1)_40%,transparent)]" : "bg-[color-mix(in_oklab,var(--foreground)_18%,transparent)]")}
                                  style={{ left: `${at(s.ci[0])}%`, width: `${Math.max(1, at(s.ci[1]) - at(s.ci[0]))}%` }}
                                />
                              )}
                              <span className={cn("absolute top-1/2 size-2.5 -translate-1/2 rounded-full ring-2 ring-(--su-chart-bg,var(--card))", first ? "bg-(--chart-1)" : "bg-foreground/70")} style={{ left: `${at(s.score)}%` }} />
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Not rated</span>
                      )}
                    </td>
                    {columns.map((c) => (
                      <td key={c} className="py-2 pl-3 text-right text-muted-foreground">
                        {cell(m, c)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ModelLeaderboard;
