/** @registry part-of="template-job-board" */

/**
 * NightBar: one shift on the shared clock. The tape is as long as the shift, its striped part is the hours that pay
 * extra, the thin lines are the board's marks (last tram, sunrise), and the hatched ends are the hours the reader has
 * ruled out. JobBoardTemplate gives every bar the same width, so a column of them reads straight down.
 */
import { cn } from "@/lib/some-uiux/utils";
import type { Board, Job, Weekday } from "./job-board-data";
import { DAY_NAMES, daysLabel, hoursOf, minutes, onAxis, share, type Axis } from "./job-board-utils";

export interface NightBarProps {
  board: Board;
  job: Job;
  axis: Axis;
  from?: number | null;
  until?: number | null;
  className?: string;
}

const pct = (n: number) => `${Math.min(1, Math.max(0, n)) * 100}%`;

export function NightBar({ board, job, axis, from = null, until = null, className }: NightBarProps) {
  const [s, e] = hoursOf(job, axis);
  const extra = job.extra && (["from", "to"] as const).map((k) => minutes(job.extra![k]));
  // The extra stretch, brought to the evening this shift is on and cut to it.
  const day = 1440;
  let stripe: [number, number] | null = null;
  if (extra) {
    const length = (extra[1]! - extra[0]! + day) % day || day;
    for (const at of [extra[0]! - day, extra[0]!, extra[0]! + day]) {
      const a = Math.max(s, at);
      const b = Math.min(e, at + length);
      if (b > a) stripe = [a, b];
    }
  }
  // What runs past either end of the clock is cut there.
  const left = Math.max(s, axis.from);
  const right = Math.min(e, axis.to);
  const width = right - left;
  // Too short to print two times on: they stand beside the tape.
  const short = width / (axis.to - axis.from) < 0.21;
  const times = (
    <>
      <span className="relative rounded-[1px] bg-inherit">{job.start}</span>
      <span className="relative rounded-[1px] bg-inherit">{job.end}</span>
    </>
  );
  return (
    <div className={cn("pointer-events-none relative h-10", className)} aria-hidden="true">
      {board.marks.map((m) => (
        <span key={m.label} className="absolute inset-y-0 w-px bg-foreground/25" style={{ left: pct(share(onAxis(m.at, axis), axis)) }} />
      ))}
      {from !== null && <span data-su-out="" className="absolute inset-y-0 left-0" style={{ width: pct(share(from, axis)) }} />}
      {until !== null && <span data-su-out="" className="absolute inset-y-0 right-0" style={{ width: pct(1 - share(until, axis)) }} />}
      <span
        className={cn(
          "absolute top-1/2 flex h-7 -translate-y-1/2 items-center justify-between gap-1 overflow-hidden rounded-[2px] px-1 text-[13px] leading-none font-semibold tabular-nums @max-[30rem]:text-[12px] @max-[22rem]:gap-0.5 @max-[22rem]:px-0.5 @max-[22rem]:text-[11px] @min-[58rem]:@max-[72rem]:px-0.5 @min-[58rem]:@max-[72rem]:text-[12px]",
          job.closed ? "border border-dashed border-foreground/50 text-muted-foreground" : "bg-(--tape) text-(--tape-ink) shadow-[0_0_0_1.5px_var(--tape-edge)]",
        )}
        style={{ left: pct(share(left, axis)), width: pct(share(right, axis) - share(left, axis)) }}
      >
        {stripe && !job.closed && <span data-su-extra="" className="absolute inset-y-0" style={{ left: pct((stripe[0] - left) / width), width: pct((Math.min(stripe[1], right) - Math.max(stripe[0], left)) / width) }} />}
        {!short && times}
      </span>
      {short && (
        <span className="absolute top-1/2 flex -translate-y-1/2 gap-1.5 px-1.5 text-[13px] leading-none font-semibold tabular-nums" style={share(right, axis) > 0.7 ? { right: pct(1 - share(left, axis)) } : { left: pct(share(right, axis)) }}>
          {times}
        </span>
      )}
    </div>
  );
}

/** Which days of the week, as seven boxes; a rota in words. */
export function WeekBoxes({ job, className }: { job: Job; className?: string }) {
  if (!("fixed" in job.days)) return <span className={cn("text-[14px] leading-[1.3] text-balance", className)}>{job.days.rota}</span>;
  const fixed = job.days.fixed;
  return (
    <span className={cn("inline-block", className)}>
      <span className="sr-only">{daysLabel(job)}</span>
      <span aria-hidden="true" className="flex gap-[3px]">
        {DAY_NAMES.map((d, i) => (
          <span key={d} className={cn("grid size-[18px] place-items-center rounded-[2px] text-[11px] font-semibold", fixed.includes(i as Weekday) ? "bg-foreground text-background" : "text-muted-foreground")}>
            {d[0]}
          </span>
        ))}
      </span>
    </span>
  );
}
