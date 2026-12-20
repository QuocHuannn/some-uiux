"use client";
/** @registry name="leaderboard-rankings" type="ui" title="Leaderboard Rankings" description="A ranked list of people that keeps your own place in view: rank, a quiet movement mark (up in green, down in grey, never red, or New), avatar, name and score with rolling digits. The top of the board and the rows around you show; the stretches between fold into a Show ranks 6–19 row that opens in place. In a scrolling box your row sticks to the edge instead of scrolling away; rows glide when the standings change, ties share a rank, and a change to your place is read once." */
/* Adapted from trophyso/ui (MIT, © 2026 Trophy) apps/www/registry/trophy/ui/leaderboard-rankings.tsx @bf4d489. */

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, useFlip } from "@/lib/some-uiux/motion";
import { Avatar } from "../avatar";
import { rankEntries } from "../leaderboard-podium/leaderboard-podium";

export interface RankingEntry {
  id: string;
  name: string;
  value: number;
  /** A photo; initials otherwise. */
  avatar?: string;
  /** A short line under the name: a team, a city, a streak. */
  note?: ReactNode;
  /** The rank last period. `null` marks someone new to the board; left out, no movement shows. */
  previousRank?: number | null;
}

export interface LeaderboardRankingsProps {
  /** Everyone on the board, in any order. Sorted by value here, with shared ranks for ties (1, 2, 2, 4). */
  entries: readonly RankingEntry[];
  /** Names the list: "Weekly distance". */
  label: string;
  /** A value as text. Default: grouped integers. */
  format?: (n: number) => string;
  /** The unit after a value in spoken text: "km". */
  unit?: string;
  /** The reader's id: their row is marked, always shown, and sticks in view in a scrolling box. */
  you?: string;
  /** Rows always shown from the top. Default 5. */
  top?: number;
  /** Rows shown on each side of yours. Default 1. */
  around?: number;
  /** Caps the height and scrolls the list; your row sticks to the top or bottom edge while it is out of view. */
  maxHeight?: number;
  /** Makes each row a button, such as to open a profile. */
  onSelect?: (entry: RankingEntry & { rank: number }) => void;
  /** Show the movement column. Default true. */
  movement?: boolean;
  /** Read a change to your place once ("You are now 9th, up 3 places"). Never on load. Default true. */
  announce?: boolean;
  className?: string;
}

const ORDINAL = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
const intFormat = (n: number) => new Intl.NumberFormat("en-US").format(n);
/* The podium's tier tones, with their values spelled out for apps that do not emit these theme variables. */
const TONE: Record<number, string> = {
  1: "var(--color-amber-400, oklch(82.8% 0.189 84.429))",
  2: "var(--color-slate-400, oklch(70.4% 0.04 256.788))",
  3: "var(--color-orange-500, oklch(70.5% 0.213 47.604))",
};

const Arrow = ({ up }: { up: boolean }) => (
  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3">
    <path d={up ? "M6 9.5v-7M3 5.5l3-3 3 3" : "M6 2.5v7M3 6.5l3 3 3-3"} />
  </svg>
);

type Ranked = RankingEntry & { rank: number };
type Row = { kind: "entry"; entry: Ranked; tied: boolean } | { kind: "gap"; key: string; ids: string[]; from: number; to: number };

/** Movement in words, for the row's spoken text. */
function moveWords(e: Ranked): string {
  if (e.previousRank === undefined) return "";
  if (e.previousRank === null) return ", new on the board";
  const d = e.previousRank - e.rank;
  return d === 0 ? ", no change" : `, ${d > 0 ? "up" : "down"} ${Math.abs(d)} ${Math.abs(d) === 1 ? "place" : "places"}`;
}

/**
 * Rows are keyed by person and glide with the shared FLIP when the standings change. Folded stretches are rows of
 * their own; opening one keeps those people open across later updates and moves focus to the first of them, since the
 * fold button goes away.
 */
export function LeaderboardRankings({ entries, label, format = intFormat, unit, you, top = 5, around = 1, maxHeight, onSelect, movement = true, announce = true, className }: LeaderboardRankingsProps) {
  const ranked = rankEntries(entries);
  const youIndex = you ? ranked.findIndex((e) => e.id === you) : -1;
  const [opened, setOpened] = useState<ReadonlySet<string>>(() => new Set());
  const list = useRef<HTMLOListElement>(null);
  const focusId = useRef<string | null>(null);
  useFlip(list, { selector: "[data-su-flip]" });

  // Which rows show: the top, yours and its neighbours, and anything opened. A fold of one row just shows it.
  const shown = ranked.map((e, i) => i < top || (youIndex >= 0 && Math.abs(i - youIndex) <= around) || opened.has(e.id));
  const rows: Row[] = [];
  for (let i = 0; i < ranked.length; ) {
    if (shown[i]) {
      const e = ranked[i]!;
      rows.push({ kind: "entry", entry: e, tied: ranked[i - 1]?.rank === e.rank || ranked[i + 1]?.rank === e.rank });
      i += 1;
      continue;
    }
    let j = i;
    while (j < ranked.length && !shown[j]) j += 1;
    const stretch = ranked.slice(i, j);
    if (stretch.length === 1) rows.push({ kind: "entry", entry: stretch[0]!, tied: ranked[i - 1]?.rank === stretch[0]!.rank || ranked[i + 1]?.rank === stretch[0]!.rank });
    else rows.push({ kind: "gap", key: `gap-${stretch[0]!.id}`, ids: stretch.map((e) => e.id), from: stretch[0]!.rank, to: stretch[stretch.length - 1]!.rank });
    i = j;
  }

  // Your place, read once when it changes; the first render, and a different reader (signing in or out), say nothing.
  const mine = youIndex >= 0 ? ranked[youIndex]! : null;
  const [said, setSaid] = useState({ you: mine ? you : undefined, rank: mine?.rank ?? null, text: "" });
  if ((mine ? you : undefined) !== said.you) setSaid({ you: mine ? you : undefined, rank: mine?.rank ?? null, text: "" });
  else if (mine && said.rank !== mine.rank) {
    const d = said.rank === null ? 0 : said.rank - mine.rank;
    setSaid({ you, rank: mine.rank, text: announce && said.rank !== null ? `You are now ${ORDINAL(mine.rank)}${d ? `, ${d > 0 ? "up" : "down"} ${Math.abs(d)} ${Math.abs(d) === 1 ? "place" : "places"}` : ""}.` : "" });
  }

  // After a fold opens, focus its first person (the fold button is gone).
  useEffect(() => {
    if (!focusId.current) return;
    list.current?.querySelector<HTMLElement>(`[data-row="${focusId.current}"]`)?.focus();
    focusId.current = null;
  }, [opened]);

  // A focused row that folds away on an update hands focus to the fold that now holds it; a focused fold that is
  // regrouped or opened by an update hands it to the fold or row now holding its first person.
  const focusedRow = useRef<{ el: HTMLElement; ids: string[] } | null>(null);
  useLayoutEffect(() => {
    const was = focusedRow.current;
    const root = list.current;
    if (!was || !root || was.el.isConnected) return;
    focusedRow.current = null;
    for (const id of was.ids) {
      const to = root.querySelector<HTMLElement>(`[data-row="${id}"]`) ?? root.querySelector<HTMLElement>(`[data-ids~="${id}"]`);
      if (to) return to.focus();
    }
  });

  const unitText = unit ? ` ${unit}` : "";
  const scroll = maxHeight !== undefined;

  const entryRow = (e: Ranked, tied: boolean) => {
    const isYou = e.id === you;
    const d = e.previousRank === undefined || e.previousRank === null ? null : e.previousRank - e.rank;
    const spoken = `${ORDINAL(e.rank)}${tied ? ", tied" : ""}: ${e.name}, ${format(e.value)}${unitText}${movement ? moveWords(e) : ""}${isYou ? ", you" : ""}`;
    const inner = (
      <>
        <span className="sr-only">{spoken}</span>
        <span aria-hidden="true" className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="relative grid h-7 w-7 flex-none place-items-center text-[13px] font-semibold tabular-nums">
            {e.rank <= 3 && <span className="absolute inset-0 rounded-full" style={{ background: `color-mix(in oklab, ${TONE[e.rank]} 22%, transparent)`, boxShadow: `inset 0 0 0 1.5px color-mix(in oklab, ${TONE[e.rank]} 70%, transparent)` }} />}
            <span className="relative">{e.rank}</span>
          </span>
          {movement && (
            <span className="w-9 flex-none text-[11.5px] font-medium tabular-nums">
              {e.previousRank === null ? (
                <span className="rounded-full bg-[color-mix(in_oklab,var(--su-accent,var(--primary))_12%,transparent)] px-1.5 py-px text-[10.5px] text-[var(--su-accent,var(--primary))]">New</span>
              ) : d === null ? null : d === 0 ? (
                <span className="text-muted-foreground/70">–</span>
              ) : (
                <span className={cn("inline-flex items-center gap-0.5", d > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>
                  <Arrow up={d > 0} />
                  {Math.abs(d)}
                </span>
              )}
            </span>
          )}
          <Avatar label={e.name} src={e.avatar} size="sm" shape="circle" decorative />
          <span className="grid min-w-0 flex-1">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-[13.5px] font-medium" title={e.name}>
                {e.name}
              </span>
              {isYou && <span className="flex-none rounded-full bg-[color-mix(in_oklab,var(--su-accent,var(--primary))_14%,transparent)] px-1.5 text-[10.5px] font-medium leading-[18px] text-[var(--su-accent,var(--primary))]">You</span>}
            </span>
            {e.note && <span className="truncate text-[12px] text-muted-foreground">{e.note}</span>}
          </span>
          <span className="flex-none text-[13.5px] font-semibold tabular-nums">
            <Odometer value={e.value} format={format} />
          </span>
        </span>
      </>
    );
    const rowClass = cn(
      "flex w-full min-w-0 items-center rounded-lg px-2.5 py-2 text-left outline-none",
      focusRing,
      isYou && "bg-[color-mix(in_oklab,var(--su-accent,var(--primary))_8%,var(--card))] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--su-accent,var(--primary))_35%,transparent)]",
    );
    return (
      <li key={e.id} data-su-flip={e.id} className={cn("min-w-0", isYou && scroll && "sticky bottom-0 top-0 z-[1] rounded-lg bg-card")}>
        {onSelect ? (
          <button type="button" data-row={e.id} onClick={() => onSelect(e)} className={cn(rowClass, "select-none transition-colors hover:bg-muted/70", isYou && "hover:bg-[color-mix(in_oklab,var(--su-accent,var(--primary))_12%,var(--card))]")}>
            {inner}
          </button>
        ) : (
          <div data-row={e.id} tabIndex={-1} className={rowClass}>
            {inner}
          </div>
        )}
      </li>
    );
  };

  return (
    <div className={cn("w-full min-w-0", className)}>
      <MotionStyle />
      <div
        role={scroll && !onSelect ? "region" : undefined}
        aria-label={scroll && !onSelect ? label : undefined}
        tabIndex={scroll && !onSelect ? 0 : undefined}
        className={cn(scroll && "-mx-1 overflow-y-auto overscroll-contain rounded-lg px-1 py-1 outline-none", scroll && focusRing)}
        style={scroll ? { maxHeight } : undefined}
      >
        <ol
          ref={list}
          aria-label={label}
          onFocus={(ev) => {
            const el = ev.target as HTMLElement;
            const ids = el.dataset.row ? [el.dataset.row] : el.dataset.ids?.split(" ");
            focusedRow.current = ids ? { el, ids } : null;
          }}
          onBlur={(ev) => {
            if (ev.relatedTarget) focusedRow.current = null;
          }}
          className="relative grid gap-0.5"
        >
          {rows.map((r) =>
            r.kind === "entry" ? (
              entryRow(r.entry, r.tied)
            ) : (
              <li key={r.key} data-su-flip={r.key}>
                <button
                  type="button"
                  data-ids={r.ids.join(" ")}
                  onClick={() => {
                    focusId.current = r.ids[0]!;
                    setOpened((s) => new Set([...s, ...r.ids]));
                  }}
                  className={cn("flex h-8 w-full items-center justify-center gap-2 rounded-lg text-[12px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground", focusRing)}
                >
                  <span aria-hidden="true" className="h-px flex-1 bg-border" />
                  <span className="tabular-nums">{r.from === r.to ? `Show ${r.ids.length} tied at ${ORDINAL(r.from)}` : `Show ranks ${r.from}–${r.to}`}</span>
                  <span aria-hidden="true" className="h-px flex-1 bg-border" />
                </button>
              </li>
            ),
          )}
        </ol>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {said.text}
      </p>
    </div>
  );
}

export default LeaderboardRankings;
