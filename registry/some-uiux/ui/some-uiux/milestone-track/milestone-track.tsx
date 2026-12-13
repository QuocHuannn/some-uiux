"use client";
/**
 * MilestoneTrack: the milestones of a project in one row. Each cell has a hairline of progress on top, the title, the
 * date and what is left. Picking a cell filters the list it controls; picking it again shows everything (null).
 * One tab stop: the arrow keys, Home and End move along the row. On a narrow screen the row scrolls with snap points.
 */
import { useRef, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export type MilestoneState = "done" | "active" | "upcoming" | "late";

export interface Milestone {
  id: string;
  title: string;
  /** The date as you want it read ("Dec 4"). */
  due: string;
  state: MilestoneState;
  /** 0 to 1. Done is always full. */
  progress?: number;
  /** Replaces the default note after the date ("Done" for done milestones). */
  meta?: string;
}

export interface MilestoneTrackProps {
  milestones: Milestone[];
  /** The picked milestone, or null for all. */
  value?: string | null;
  onValueChange?: (id: string | null) => void;
  /** The id of the list the track filters (aria-controls). */
  controls?: string;
  label?: string;
  className?: string;
}

const BAR: Record<MilestoneState, string> = {
  done: "bg-emerald-500",
  active: "bg-foreground",
  upcoming: "bg-foreground",
  late: "bg-red-500",
};

export function MilestoneTrack({ milestones, value = null, onValueChange, controls, label = "Milestones", className }: MilestoneTrackProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const picked = milestones.findIndex((m) => m.id === value);
  const tabStop = picked >= 0 ? picked : Math.max(0, milestones.findIndex((m) => m.state === "active" || m.state === "late"));

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const last = milestones.length - 1;
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? Math.min(last, i + 1) : e.key === "ArrowLeft" || e.key === "ArrowUp" ? Math.max(0, i - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : -1;
    if (to < 0) return;
    e.preventDefault();
    const el = refs.current[to];
    el?.focus();
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  return (
    <div
      role="group"
      aria-label={label}
      className={cn("flex snap-x snap-mandatory gap-1 overflow-x-auto overscroll-x-contain p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", className)}
    >
      {milestones.map((m, i) => {
        const p = m.state === "done" ? 1 : Math.min(1, Math.max(0, m.progress ?? 0));
        const isPicked = m.id === value;
        const note = m.meta ?? (m.state === "done" ? "Done" : undefined);
        const late = m.state === "late";
        return (
          <button
            key={m.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            tabIndex={i === tabStop ? 0 : -1}
            aria-pressed={isPicked}
            aria-controls={controls}
            onClick={() => onValueChange?.(isPicked ? null : m.id)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              "group/ms relative w-[150px] flex-none snap-start rounded-xl px-3 pt-3 pb-2.5 text-left transition-[background-color,box-shadow] duration-[120ms] ease-out motion-reduce:transition-none sm:w-[156px]",
              isPicked
                ? "bg-muted shadow-[0_0_0_1px_var(--border)]"
                : "hover:bg-[color-mix(in_srgb,var(--muted)_60%,transparent)]",
              focusRing,
            )}
          >
            <span aria-hidden className="block h-[3px] overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)]">
              <span className={cn("block h-full rounded-full", BAR[m.state])} style={{ width: `${p * 100}%` }} />
            </span>
            <span className={cn("mt-3 block truncate text-[13.5px] font-medium", m.state === "done" ? "text-muted-foreground" : "text-foreground")}>{m.title}</span>
            <span className={cn("mt-0.5 block truncate text-[12.5px]", late ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
              {m.due}
              {note ? ` · ${note}` : ""}
            </span>
            <span className="sr-only">{`, ${m.state === "done" ? "done" : `${Math.round(p * 100)}% done`}`}</span>
          </button>
        );
      })}
    </div>
  );
}

export default MilestoneTrack;
