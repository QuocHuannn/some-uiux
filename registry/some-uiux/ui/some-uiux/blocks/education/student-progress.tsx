"use client";
/** @registry name="student-progress" type="block" title="Student Progress" description="One student at a glance: their scores over time against the class average, mastery by topic and month as a heatmap, the strongest and weakest topic, and the latest scores." */

import { useId, useMemo } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { AvatarLabel } from "@/components/ui/some-uiux/avatar";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { Heatmap } from "@/components/ui/some-uiux/heatmap/heatmap";
import {
  assignmentAverage,
  byDate,
  formatPercent,
  formatPoints,
  masteryByTopic,
  masteryGrid,
  mean,
  percentOf,
  progressSeries,
  studentAverage,
  type Assignment,
  type ClassStudent,
  type ScoreBook,
} from "@/components/ui/some-uiux/blocks/education/class-core";

export interface StudentProgressProps {
  /** Who to show. */
  student: ClassStudent;
  /** The whole class, for the class average line. */
  students: readonly ClassStudent[];
  /** Give each a date (`at`) for the line and a topic for the heatmap. */
  assignments: readonly Assignment[];
  /** The same score book the gradebook edits. */
  book: ScoreBook;
  /** How many latest scores to list. Default 4. */
  recent?: number;
  className?: string;
}

const pct = (n: number) => `${Math.round(n)}%`;

/** One student over time: the line against the class, mastery by topic and what to work on. */
export function StudentProgress({ student, students, assignments, book, recent = 4, className }: StudentProgressProps) {
  const uid = useId();
  const avg = studentAverage(book, student.id, assignments);
  const classAvg = useMemo(() => mean(students.map((s) => studentAverage(book, s.id, assignments))), [students, book, assignments]);
  const gap = avg !== null && classAvg !== null ? Math.round(avg) - Math.round(classAvg) : null;
  const series = useMemo(() => progressSeries(book, students, student.id, assignments), [book, students, student.id, assignments]);
  const grid = useMemo(() => masteryGrid(book, student.id, assignments), [book, student.id, assignments]);
  const topics = useMemo(() => masteryByTopic(book, student.id, assignments).filter((t) => t.percent !== null), [book, student.id, assignments]);
  const best = topics.reduce<(typeof topics)[number] | null>((m, t) => (m === null || (t.percent ?? 0) > (m.percent ?? 0) ? t : m), null);
  const worst = topics.reduce<(typeof topics)[number] | null>((m, t) => (m === null || (t.percent ?? 0) < (m.percent ?? 0) ? t : m), null);
  const latest = useMemo(
    () =>
      byDate(assignments)
        .filter((a) => percentOf(book[student.id]?.[a.id], a.max) !== null)
        .reverse()
        .slice(0, recent),
    [assignments, book, student.id, recent],
  );

  return (
    <section aria-labelledby={`${uid}-t`} className={cn("flex w-full min-w-0 max-w-[880px] flex-col gap-5 rounded-2xl border border-border bg-card p-5 text-[13px] text-card-foreground", className)}>
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h3 id={`${uid}-t`} className="font-heading min-w-0 text-[15px] font-semibold">
          <AvatarLabel label={student.name} description={student.email} size="lg" />
        </h3>
        <dl className="flex gap-6">
          <div>
            <dt className="text-[12px] text-muted-foreground">Average</dt>
            <dd className="text-[22px] leading-tight font-semibold tracking-[-0.02em] tabular-nums">{formatPercent(avg)}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-muted-foreground">Against class</dt>
            <dd className="text-[22px] leading-tight font-semibold tracking-[-0.02em] tabular-nums">{gap === null ? "-" : `${gap > 0 ? "+" : ""}${gap}`}</dd>
          </div>
        </dl>
      </header>

      {series.length >= 2 ? (
        <Chart
          type="line"
          curve="linear"
          label={`${student.name}'s scores over time against the class average`}
          data={series.map((p) => ({ label: p.label, student: p.student, class: p.class }))}
          x="label"
          series={[
            { key: "student", label: student.name, color: "oklch(0.585 0.2 277)" },
            { key: "class", label: "Class average", dashed: true, color: "oklch(0.62 0 0)" },
          ]}
          domain={[0, 100]}
          format={pct}
          height={200}
          legend
        />
      ) : (
        <p className="rounded-xl border border-dashed px-4 py-8 text-center text-muted-foreground">{series.length === 1 ? "One graded assignment so far. The line starts with the second." : "Nothing graded yet."}</p>
      )}

      {grid.topics.length > 0 && (
        <div className="flex flex-col gap-2 [--background:var(--card)]">
          <h4 className="text-[13px] font-medium">Mastery by topic</h4>
          <Heatmap rows={grid.topics} columns={grid.months} values={grid.values} label={`${student.name}'s mastery by topic and month`} min={0} max={100} format={pct} minCellWidth={44} />
        </div>
      )}

      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        <div>
          <dt className="text-[12px] text-muted-foreground">Strongest topic</dt>
          <dd className="font-medium">{best ? <>{best.topic} <span className="font-normal text-muted-foreground tabular-nums">{pct(best.percent ?? 0)}</span></> : "-"}</dd>
        </div>
        <div>
          <dt className="text-[12px] text-muted-foreground">Needs work</dt>
          <dd className="font-medium">{worst ? <>{worst.topic} <span className="font-normal text-muted-foreground tabular-nums">{pct(worst.percent ?? 0)}</span></> : "-"}</dd>
        </div>
      </dl>

      {latest.length > 0 && (
        <div className="flex flex-col gap-1">
          <h4 className="text-[13px] font-medium">Recent scores</h4>
          <ul className="flex flex-col">
            {latest.map((a, i) => {
              const c = assignmentAverage(book, students, a);
              return (
                <li key={a.id} className={cn("flex items-baseline justify-between gap-3 py-2", i > 0 && "border-t")}>
                  <span>{a.title}</span>
                  <span className="tabular-nums">
                    <span className="font-medium">{formatPoints(book[student.id]?.[a.id])}</span>
                    <span className="text-muted-foreground"> / {a.max}</span>
                    <span className="ml-3 text-muted-foreground">class {formatPercent(c)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

export default StudentProgress;
