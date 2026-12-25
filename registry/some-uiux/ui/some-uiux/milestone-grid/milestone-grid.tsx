"use client";
/** @registry name="milestone-grid" type="ui" title="Milestone Grid" description="A collection of milestones as medals: earned ones in bronze, silver, gold or your accent with the date, locked ones in grey with a ring and a count of how far along they are, hidden ones kept a surprise. A summary bar counts what is earned, filter chips rearrange the grid with a glide, a medal that is earned while you watch pops in and its ring fills, and each medal can open its details. MilestoneBadge is one medal tile on its own." */
/* Adapted from trophyso/ui (MIT, © 2026 Trophy) apps/www/registry/trophy/ui/milestone-grid.tsx and milestone-badge.tsx @bf4d489. */

import { useId, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { MilestoneMedal, type MedalTier } from "../milestone-unlocked/milestone-unlocked";
import { FilterGrid, type FilterGridFilter } from "../filter-grid/filter-grid";

export interface MilestoneItem {
  id: string;
  name: string;
  /** What it marks or how to earn it. Shown in details, and as the tile's description. */
  description?: ReactNode;
  /** The glyph on the medal (an SVG using currentColor). */
  icon: ReactNode;
  tier?: MedalTier;
  /** When it was earned, "YYYY-MM-DD" or an ISO time. Set means earned. */
  earnedAt?: string;
  /** How far along a locked milestone is: "6 of 10 lessons". */
  progress?: { value: number; goal: number; unit?: string };
  /** A surprise: name and progress stay hidden until it is earned. */
  secret?: boolean;
}

export interface MilestoneBadgeProps {
  milestone: MilestoneItem;
  /** Medal width in px. Default 64. */
  size?: number;
  /** Makes the tile a button: open details, share. */
  onSelect?: (milestone: MilestoneItem) => void;
  /** Marks the tile whose details are open (aria-pressed). */
  selected?: boolean;
  /** The secret's stand-in name. Default "Hidden milestone". */
  secretLabel?: string;
  className?: string;
}

const isEarned = (m: MilestoneItem) => !!m.earnedAt;
const noSubscribe = () => () => {};
/** The day in the reader's zone. The server does not know it, so `hydrated` false (there and while hydrating) reads UTC. */
const earnedDate = (at: string, hydrated: boolean) => {
  const dayOnly = /^\d{4}-\d{2}-\d{2}$/.test(at);
  const d = new Date(dayOnly ? `${at}T12:00:00Z` : at);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: dayOnly || !hydrated ? "UTC" : undefined });
};

const Lock = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
    <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
  </svg>
);

/**
 * One medal tile. Locked medals sit a size smaller than earned ones, so earned ones stand out. A locked medal with progress draws its own ring (in MilestoneMedal's geometry) so the ring can ease
 * to a new value; a medal that turns earned after the first render pops in once.
 */
export function MilestoneBadge({ milestone: m, size = 64, onSelect, selected, secretLabel = "Hidden milestone", className }: MilestoneBadgeProps) {
  const earned = isEarned(m);
  const hidden = !earned && !!m.secret;
  const ratio = !earned && !hidden && m.progress ? Math.min(1, Math.max(0, m.progress.value / Math.max(1, m.progress.goal))) : null;
  // Remember whether it was earned when we first saw it: only a change while on screen pops.
  const [wasEarned, setWasEarned] = useState(earned);
  const [fresh, setFresh] = useState(false);
  if (wasEarned !== earned) {
    setWasEarned(earned);
    setFresh(earned);
  }
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const date = earned ? earnedDate(m.earnedAt!, hydrated) : null;
  const name = hidden ? secretLabel : m.name;
  const sub = earned ? (date ? `Earned ${date}` : "Earned") : hidden ? "Keep going to find out" : m.progress ? `${m.progress.value} of ${m.progress.goal}${m.progress.unit ? ` ${m.progress.unit}` : ""}` : "Not earned yet";

  const medal = (
    <span aria-hidden="true" className="relative grid place-items-center" style={{ width: size, height: size }}>
      {ratio !== null && (
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90 overflow-visible rtl:-scale-x-100">
          <circle cx="50" cy="50" r="49" fill="none" stroke="currentColor" strokeWidth="3" className="text-border" />
          <circle cx="50" cy="50" r="49" fill="none" stroke="var(--su-accent, var(--primary))" strokeWidth="3" strokeLinecap="round" pathLength={100} strokeDasharray={`${ratio * 100} 100`} className={cn("transition-[stroke-dasharray] duration-(--su-dur-travel) ease-(--su-ease-out) motion-reduce:transition-none", ratio === 0 && "opacity-0")} />
        </svg>
      )}
      <span key={earned ? "earned" : "locked"} data-su-m={fresh ? "confirm" : undefined} className="grid place-items-center">
        <MilestoneMedal icon={hidden ? <Lock /> : m.icon} tier={m.tier} locked={!earned} size={earned ? size : size * 0.8} />
      </span>
    </span>
  );
  const body = (
    <>
      {medal}
      <span className="mt-2 grid min-w-0 justify-items-center gap-0.5">
        <span className={cn("line-clamp-2 text-[12.5px] font-medium leading-snug", !earned && "text-foreground/80")}>{name}</span>
        <span className="text-[11.5px] tabular-nums text-muted-foreground">
          <span className="sr-only">{earned ? ", " : ", locked, "}</span>
          {sub}
        </span>
      </span>
    </>
  );
  const tile = "flex w-full min-w-0 flex-col items-center rounded-xl border border-border bg-card px-2.5 pb-3 pt-3.5 text-center";
  return (
    <>
      <MotionStyle />
      {onSelect ? (
        <button
          type="button"
          aria-pressed={selected ?? undefined}
          onClick={() => onSelect(m)}
          className={cn(tile, "h-full select-none transition-[background-color,border-color] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/60 motion-reduce:transition-none", selected && "border-[color:var(--su-accent,var(--primary))] bg-[color-mix(in_oklab,var(--su-accent,var(--primary))_6%,var(--card))]", focusRing, className)}
          style={{ touchAction: "manipulation" }}
        >
          {body}
        </button>
      ) : (
        <div className={cn(tile, "h-full", className)}>{body}</div>
      )}
    </>
  );
}

export interface MilestoneGridProps {
  milestones: readonly MilestoneItem[];
  /** Names the collection: "Reading milestones". */
  label: string;
  /** Filter chips over the grid (All, Earned, To earn). Default true. */
  filters?: boolean;
  /** Words for the chips. */
  filterLabels?: { all?: string; earned?: string; locked?: string };
  /** The active chip ("all" | "earned" | "locked"), controlled or not. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Makes every tile a button. */
  onSelect?: (milestone: MilestoneItem) => void;
  /** The id whose details are open (aria-pressed on its tile). */
  selectedId?: string;
  /** Medal width in px. Default 64. */
  medalSize?: number;
  /** The narrowest a column gets. Default 128. */
  minColumnWidth?: number;
  /** The count line and bar above the grid. Default true. */
  summary?: boolean;
  /** Shown when a filter keeps nothing. */
  empty?: ReactNode;
  /** Read the filter result once after a change. Default true. */
  announce?: boolean;
  secretLabel?: string;
  className?: string;
}

/**
 * The grid is the kit's FilterGrid: chips with counts, cards that glide when a filter changes, and focus that moves to
 * the grid when the focused tile leaves. The summary counts earned medals out of all of them.
 */
export function MilestoneGrid({ milestones, label, filters = true, filterLabels, value, defaultValue, onValueChange, onSelect, selectedId, medalSize = 64, minColumnWidth = 128, summary = true, empty = "Nothing here yet", announce = true, secretLabel, className }: MilestoneGridProps) {
  const uid = useId();
  const earnedCount = milestones.filter(isEarned).length;
  const chips = useMemo<FilterGridFilter<MilestoneItem>[]>(
    () => [
      { id: "all", label: filterLabels?.all ?? "All", match: () => true },
      { id: "earned", label: filterLabels?.earned ?? "Earned", match: isEarned },
      { id: "locked", label: filterLabels?.locked ?? "To earn", match: (m) => !isEarned(m) },
    ],
    [filterLabels?.all, filterLabels?.earned, filterLabels?.locked],
  );
  const renderItem = (m: MilestoneItem) => <MilestoneBadge milestone={m} size={medalSize} onSelect={onSelect} selected={onSelect ? m.id === selectedId : undefined} secretLabel={secretLabel} />;
  const share = milestones.length ? earnedCount / milestones.length : 0;

  return (
    <section aria-labelledby={summary ? `${uid}-sum` : undefined} aria-label={summary ? undefined : label} className={cn("w-full min-w-0", className)}>
      {summary && (
        <div className="mb-3">
          <p id={`${uid}-sum`} className="flex items-baseline justify-between gap-3 text-[13px]">
            <span className="font-medium">{label}</span>
            <span className="tabular-nums text-muted-foreground">
              <span className="font-medium text-foreground">{earnedCount}</span> of {milestones.length} earned
            </span>
          </p>
          <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full origin-left rounded-full bg-[color:var(--su-accent,var(--primary))] transition-transform duration-(--su-dur-travel) ease-(--su-ease-out) motion-reduce:transition-none rtl:origin-right" style={{ transform: `scaleX(${share})` }} />
          </div>
        </div>
      )}
      {filters ? (
        <FilterGrid
          items={milestones}
          filters={chips}
          getKey={(m) => m.id}
          label={`Show ${label.toLowerCase()}`}
          value={value}
          defaultValue={defaultValue}
          onValueChange={onValueChange}
          minColumnWidth={minColumnWidth}
          gap={10}
          empty={empty}
          announce={announce}
          itemClassName=""
          renderItem={renderItem}
        />
      ) : (
        <ul aria-label={label} className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${minColumnWidth}px), 1fr))` }}>
          {milestones.map((m) => (
            <li key={m.id} className="min-w-0">
              {renderItem(m)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default MilestoneGrid;
