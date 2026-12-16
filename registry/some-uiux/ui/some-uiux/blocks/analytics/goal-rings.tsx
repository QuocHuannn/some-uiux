"use client";
/** @registry name="goal-rings" type="block" title="Goal rings" description="A compact card of progress rings with a stat for each ring: label, value, goal and percent. Pointing at or focusing a ring or its stat brings that ring forward and dims the others; a ring past its goal laps the start." */

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { AnimatedNumber } from "../../animated-number";
import { Card } from "../../card";
import { Chart, VIVID_COLORS } from "../../chart/chart";

export interface GoalRing {
  /** Name of the measure, in the stat list and for screen readers. */
  label: string;
  value: number;
  goal: number;
  /** Written after the numbers, such as "min" or "runs". */
  unit?: string;
  /** Any CSS colour. Default: the card's palette, one colour per ring. */
  color?: string;
}

/** One day for the day picker: its values line up with `goals` by index. */
export interface GoalRingsDay {
  id: string;
  /** Short name under the day's mini rings, such as "Tue". */
  short: string;
  /** Full name for screen readers and the description line, such as "Tuesday, March 9". */
  label: string;
  /** Each goal's value on that day, in the order of `goals`. */
  values: number[];
}

export interface GoalRingsProps {
  title: ReactNode;
  /** A line under the title, such as the period. */
  description?: ReactNode;
  goals: GoalRing[];
  /** Beside the title: a period switch, say. */
  action?: ReactNode;
  /** The overall figure in the hole: "total" (the mean progress, each ring capped at 100%), a node, or false for none. Default "total". */
  center?: "total" | ReactNode | false;
  /** Caption under the overall figure. Default "Overall". */
  centerLabel?: string;
  /** Diameter of the rings in px. Default 184. */
  size?: number;
  /** Fired with the ring's index when its ring or stat is pressed. */
  onSelect?: (index: number, goal: GoalRing) => void;
  /** Adds a row of days under the card, each with small rings; picking one shows that day's values (the goals' own `value` is then unused). */
  days?: GoalRingsDay[];
  /** The picked day's id, controlled. */
  day?: string;
  /** The day picked first when uncontrolled. Default: the last day. */
  defaultDay?: string;
  onDayChange?: (id: string) => void;
  className?: string;
}

/** The card's own colours: bold, one per ring. Pass `color` per goal to change one. */
export const GOAL_RING_COLORS = [...VIVID_COLORS, "oklch(0.74 0.15 75)"];

const num = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: 1 });
const pct = (g: GoalRing) => `${Math.round((g.goal > 0 ? g.value / g.goal : 0) * 100)}%`;

/** A card of goal rings: the rings on the left, a stat for each on the right, stacked when the card is narrow. */
export function GoalRings({ title, description, goals: goalsProp, action, center = "total", centerLabel = "Overall", size = 184, onSelect, days, day, defaultDay, onDayChange, className }: GoalRingsProps) {
  const id = useId();
  const [focus, setFocus] = useState<number | null>(null);
  const [innerDay, setInnerDay] = useState(defaultDay ?? days?.at(-1)?.id);
  const picked = days?.find((d) => d.id === (day ?? innerDay)) ?? days?.at(-1);
  const goals = picked ? goalsProp.map((g, i) => ({ ...g, value: picked.values[i] ?? 0 })) : goalsProp;
  const pickDay = (next: string) => {
    if (day === undefined) setInnerDay(next);
    onDayChange?.(next);
  };
  const colors = goals.map((g, i) => g.color ?? GOAL_RING_COLORS[i % GOAL_RING_COLORS.length]!);
  const data = goals.map((g) => ({ name: g.label, value: g.value, goal: g.goal }));

  return (
    <Card data-slot="goal-rings" className={cn("@container min-w-0 w-full p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04),inset_0_1px_0_color-mix(in_srgb,white_4%,transparent)]", className)} aria-labelledby={`${id}-t`}>
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1">
          <h3 id={`${id}-t`} className="text-[15px] leading-snug font-semibold tracking-tight [overflow-wrap:anywhere]">{title}</h3>
          {(description ?? picked?.label) && <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground [overflow-wrap:anywhere]">{description ?? picked?.label}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      <div className="mt-4 flex flex-col items-center gap-5 @sm:flex-row @sm:items-center @sm:gap-8">
        <div className="max-w-full flex-none tabular-nums" style={{ width: size }}>
          <Chart
            type="rings"
            label={typeof title === "string" ? title : "Goals"}
            data={data}
            x="name"
            goalKey="goal"
            series={[{ key: "value", label: "Value" }]}
            barColors={colors}
            height={size}
            legend={false}
            tooltip={false}
            center={center === false ? undefined : center}
            centerLabel={centerLabel}
            focused={focus}
            onFocusChange={setFocus}
            onSelect={onSelect ? (i) => onSelect(i, goals[i]!) : undefined}
          />
        </div>

        <ul className="flex w-full min-w-0 flex-1 flex-col gap-1" aria-label="Goals">
          {goals.map((g, i) => {
            const on = focus === i;
            const dim = focus !== null && !on;
            return (
              <li key={g.label}>
                <button
                  type="button"
                  data-stat={i}
                  data-active={on ? "" : undefined}
                  aria-label={`${g.label}: ${num(g.value)} of ${num(g.goal)}${g.unit ? ` ${g.unit}` : ""}, ${pct(g)}`}
                  onPointerEnter={(e) => { if (e.pointerType !== "touch") setFocus(i); }}
                  onPointerLeave={(e) => { if (e.pointerType !== "touch") setFocus(null); }}
                  onFocus={() => setFocus(i)}
                  onBlur={() => setFocus(null)}
                  onClick={onSelect ? () => onSelect(i, g) : undefined}
                  className={cn(
                    "flex w-full min-w-0 items-center gap-3 rounded-[9px] px-2.5 py-2 text-left transition-[opacity,background-color,transform] duration-(--su-dur-fast) ease-(--su-ease-out)",
                    on ? "bg-muted" : "bg-transparent [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted/60",
                    dim && "opacity-45",
                    onSelect ? "cursor-pointer active:scale-[.97]" : "cursor-default",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70",
                  )}
                >
                  <span aria-hidden="true" className="size-2.5 flex-none rounded-full" style={{ background: colors[i] }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] text-muted-foreground [overflow-wrap:anywhere]" title={g.label}>{g.label}</span>
                    <span className="block text-[14px] font-medium tabular-nums [overflow-wrap:anywhere]">
                      <AnimatedNumber value={g.value} format={num} className="tabular-nums" />
                      <span className="font-normal text-muted-foreground"> / {num(g.goal)}{g.unit ? ` ${g.unit}` : ""}</span>
                    </span>
                  </span>
                  <span className="min-w-[3.2ch] flex-none text-right text-[14px] font-semibold tabular-nums">{pct(g)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {days && days.length > 0 && picked && <DayPicker days={days} goals={goalsProp} colors={colors} value={picked.id} onChange={pickDay} />}
    </Card>
  );
}

/** Small rings for one day: each goal's progress, capped at one lap, from the outside in. */
function MiniRings({ values, goals, colors }: { values: number[]; goals: GoalRing[]; colors: string[] }) {
  const n = Math.max(1, goals.length);
  const step = Math.min(4, 11 / n);
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8 -rotate-90">
      {goals.map((g, i) => {
        const r = 14 - i * step;
        const c = 2 * Math.PI * r;
        const p = Math.min(1, g.goal > 0 ? (values[i] ?? 0) / g.goal : 0);
        return (
          <g key={g.label} fill="none" strokeWidth={Math.max(1.5, step - 1.2)}>
            <circle cx="16" cy="16" r={r} stroke={colors[i]} strokeOpacity="0.18" />
            <circle cx="16" cy="16" r={r} stroke={colors[i]} strokeOpacity={p > 0 ? 1 : 0} strokeLinecap="round" strokeDasharray={`${(p * c).toFixed(2)} ${c.toFixed(2)}`} className="transition-[stroke-dasharray] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none" />
          </g>
        );
      })}
    </svg>
  );
}

/** The day row: a radiogroup with one tab stop; arrows, Home and End pick a day. */
function DayPicker({ days, goals, colors, value, onChange }: { days: GoalRingsDay[]; goals: GoalRing[]; colors: string[]; value: string; onChange: (id: string) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const at = Math.max(0, days.findIndex((d) => d.id === value));
  const move = (to: number) => {
    const next = days[Math.min(days.length - 1, Math.max(0, to))];
    if (!next) return;
    onChange(next.id);
    refs.current[days.indexOf(next)]?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const map: Record<string, number> = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: days.length - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    move(map[e.key] ?? at);
  };
  return (
    <div role="radiogroup" aria-label="Day" className="mt-4 flex justify-between gap-1 border-t border-border pt-3">
      {days.map((d, i) => {
        const on = i === at;
        return (
          <button
            key={d.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={d.label}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(d.id)}
            onKeyDown={onKeyDown}
            className={cn(
              "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-[9px] py-1.5 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
              on ? "bg-muted" : "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted/60",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70",
            )}
          >
            <MiniRings values={d.values} goals={goals} colors={colors} />
            <span className={cn("text-[12px] tabular-nums", on ? "font-semibold text-foreground" : "text-muted-foreground")}>{d.short}</span>
          </button>
        );
      })}
    </div>
  );
}
