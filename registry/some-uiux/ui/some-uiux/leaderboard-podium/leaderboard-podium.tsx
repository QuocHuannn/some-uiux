"use client";
/** @registry name="leaderboard-podium" type="ui" title="Leaderboard Podium" description="The top three of a leaderboard on a podium: second, first and third on stepped plinths in bronze, silver and gold tones, a crown over first, names and scores with rolling digits. The plinths rise on arrival with first landing last; when the standings change, people glide to their new plinth and the new top three is announced politely. Ties share a rank, and your own place shows below in neutral words, never as a deficit." */
/* Adapted from trophyso/ui (MIT, © 2026 Trophy) apps/www/registry/trophy/ui/leaderboard-podium.tsx @bf4d489. */

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, MOTION, Odometer, prefersReducedMotion, useFlip } from "@/lib/some-uiux/motion";
import { Avatar } from "../avatar";

export interface PodiumEntry {
  id: string;
  name: string;
  value: number;
  /** A photo; initials otherwise. */
  avatar?: string;
}

export interface PodiumYou {
  rank: number;
  value: number;
  /** How many people are ranked. */
  total?: number;
  /** A neutral note after the numbers, such as "120 points to 13th". */
  note?: ReactNode;
  name?: string;
  avatar?: string;
}

export interface LeaderboardPodiumProps {
  /** Everyone, or just the leaders. Sorted by value here; the top three stand on the podium. */
  entries: readonly PodiumEntry[];
  /** Names the podium: "Top readers this week". */
  label: string;
  /** A value as text. Default: grouped integers. */
  format?: (n: number) => string;
  /** The unit after a value in names and the your-place line: "points". */
  unit?: string;
  /** The id of the person looking: their place on the podium gets a You tag. */
  highlight?: string;
  /** The reader's own place when they are not on the podium. */
  you?: PodiumYou;
  /** Announce a new top three when the order changes. Default true. */
  announce?: boolean;
  /** "sm" fits a sidebar card; "md" a page. Default "md". */
  size?: "sm" | "md";
  className?: string;
}

/* Tier tones with their values spelled out, for apps that do not emit these theme variables. */
const TONE = {
  1: "var(--color-amber-400, oklch(82.8% 0.189 84.429))",
  2: "var(--color-slate-400, oklch(70.4% 0.04 256.788))",
  3: "var(--color-orange-500, oklch(70.5% 0.213 47.604))",
} as const;
const HEIGHT = { md: { 1: 112, 2: 84, 3: 64 }, sm: { 1: 84, 2: 64, 3: 48 } } as const;
const ORDINAL = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
const intFormat = (n: number) => new Intl.NumberFormat("en-US").format(n);

/** Standard competition ranking: equal values share a rank, and the next rank skips (1, 1, 3). */
export function rankEntries<T extends { value: number }>(entries: readonly T[]): (T & { rank: number })[] {
  const sorted = [...entries].sort((a, b) => b.value - a.value);
  // Sorted, so a person's rank is one past everyone above them: the index of the first entry with their value.
  let rank = 0;
  return sorted.map((e, i) => {
    if (i === 0 || e.value !== sorted[i - 1]!.value) rank = i + 1;
    return { ...e, rank };
  });
}

const Crown = () => (
  <svg viewBox="0 0 24 16" aria-hidden="true" className="h-3.5 w-5">
    <path d="M2 13.5 3.5 3.8l5 4.6L12 1.5l3.5 6.9 5-4.6L22 13.5Z" fill={TONE[1]} stroke="color-mix(in oklab, var(--color-amber-700, oklch(55.5% 0.163 48.998)) 70%, transparent)" strokeWidth="1" strokeLinejoin="round" />
  </svg>
);

/**
 * People are keyed by id and the plinths by place, so a change in the standings lifts a person off one plinth and
 * glides them onto another (the shared FLIP glide), while the plinths stay where they are.
 */
export function LeaderboardPodium({ entries, label, format = intFormat, unit, highlight, you, announce = true, size = "md", className }: LeaderboardPodiumProps) {
  const ranked = rankEntries(entries).slice(0, 3);
  // The list reads first, second, third; the grid stands them second, first, third.
  const slots = [ranked[0], ranked[1], ranked[2]] as const;
  const place = [1, 2, 3] as const;
  const column = { 1: 2, 2: 1, 3: 3 } as const;
  const root = useRef<HTMLDivElement>(null);
  useFlip(root, { selector: "[data-su-flip]" });

  // A new top three is announced once, in one sentence; the first render says nothing.
  const order = ranked.map((r) => `${r.id}:${r.rank}`).join(",");
  const [said, setSaid] = useState({ order, text: "" });
  if (said.order !== order) {
    setSaid({ order, text: announce ? `New top three: ${ranked.map((r) => `${ORDINAL(r.rank)} ${r.name}`).join(", ")}.` : "" });
  }

  // On arrival the plinths rise, third, then second, then first; the people settle on top after them.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion() || typeof el.animate !== "function") return;
    const anims: Animation[] = [];
    const delay: Record<string, number> = { "3": 0, "2": 90, "1": 180 };
    el.querySelectorAll<HTMLElement>("[data-plinth]").forEach((p) => anims.push(p.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { duration: MOTION.travel, delay: delay[p.dataset.plinth!], easing: EASE.out, fill: "backwards" })));
    el.querySelectorAll<HTMLElement>("[data-su-flip]").forEach((p) => anims.push(p.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: MOTION.slow, delay: 200 + delay[p.dataset.place!]!, easing: EASE.out, fill: "backwards" })));
    el.querySelectorAll<HTMLElement>("[data-crown]").forEach((c) => anims.push(c.animate([{ opacity: 0, transform: "translateY(4px) scale(0.6)" }, { opacity: 1, transform: "none" }], { duration: MOTION.pop, delay: 560, easing: EASE.pop, fill: "backwards" })));
    anims.forEach((a) => a.finished?.catch(() => {}));
    return () => anims.forEach((a) => a.cancel());
  }, []);

  const unitText = unit ? ` ${unit}` : "";
  const h = HEIGHT[size];

  // A plinth whose height changes (a tie forming or breaking, a size switch) grows to it with a scale, not a jump.
  const heights = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduced = prefersReducedMotion();
    el.querySelectorAll<HTMLElement>("[data-plinth]").forEach((p) => {
      const key = p.dataset.plinth!;
      const now = p.offsetHeight;
      const was = heights.current.get(key);
      heights.current.set(key, now);
      if (reduced || !was || was === now || typeof p.animate !== "function") return;
      p.animate([{ transform: `scaleY(${was / now})` }, { transform: "none" }], { duration: MOTION.glide, easing: EASE.glide }).finished?.catch(() => {});
    });
  });

  return (
    <div className={cn("w-full min-w-0", className)}>
      <div ref={root} role="list" aria-label={label} className={cn("relative mx-auto grid max-w-md grid-cols-3 items-end", size === "sm" ? "gap-1.5" : "gap-2 sm:gap-3")}>
        {slots.map((entry, i) => {
          const at = place[i];
          // A tie stands on plinths of its shared rank: two people tied for second get two silver plinths of one height.
          const tier = (entry ? Math.min(entry.rank, 3) : at) as 1 | 2 | 3;
          const mine = !!entry && entry.id === highlight;
          return (
            <div key={at} role={entry ? "listitem" : "none"} aria-hidden={entry ? undefined : true} className="row-start-1 flex min-w-0 flex-col items-center" style={{ gridColumn: column[at] }}>
              {entry && <span className="sr-only">{`${ORDINAL(entry.rank)}: ${entry.name}, ${format(entry.value)}${unitText}${mine ? ", you" : ""}`}</span>}
              {entry && (
                <div key={entry.id} data-su-flip={entry.id} data-place={at} aria-hidden="true" className="flex w-full min-w-0 flex-col items-center px-0.5 pb-2">
                  <span className="mb-1 grid h-4 place-items-end">{entry.rank === 1 && <span data-crown className="block"><Crown /></span>}</span>
                  <span className="relative">
                    <Avatar label={entry.name} src={entry.avatar} size={at === 1 ? (size === "sm" ? "lg" : "xl") : size === "sm" ? "md" : "lg"} shape="circle" decorative />
                    <span className="absolute inset-[-3px] rounded-full border-2" style={{ borderColor: TONE[Math.min(entry.rank, 3) as 1 | 2 | 3] }} />
                  </span>
                  <span className={cn("mt-2 flex w-full min-w-0 items-center justify-center gap-1", size === "sm" ? "text-[12px]" : "text-[13px]")}>
                    <span className="truncate font-medium" title={entry.name}>
                      {entry.name}
                    </span>
                    {mine && <span className="flex-none rounded-full bg-[color-mix(in_oklab,var(--su-accent,var(--primary))_14%,transparent)] px-1.5 text-[10.5px] font-medium leading-[18px] text-[var(--su-accent,var(--primary))]">You</span>}
                  </span>
                  <span className="text-[12px] tabular-nums text-muted-foreground">
                    <Odometer value={entry.value} format={format} />
                  </span>
                </div>
              )}
              <div
                data-plinth={at}
                aria-hidden="true"
                className="relative w-full origin-bottom overflow-hidden rounded-t-xl border border-b-0 border-border"
                style={{ height: h[tier], background: `linear-gradient(to bottom, color-mix(in oklab, ${TONE[tier]} 30%, var(--card)), color-mix(in oklab, ${TONE[tier]} 8%, var(--card)))` }}
              >
                <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: TONE[tier] }} />
                <span className={cn("absolute inset-x-0 top-2 text-center font-semibold tabular-nums text-foreground/70", size === "sm" ? "text-[15px]" : "text-[20px]")}>{entry ? entry.rank : at}</span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mx-auto h-px max-w-md bg-border" />
      {you && (
        <p className="mx-auto mt-3 flex max-w-md flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-muted/60 px-3 py-2 text-[12.5px]">
          {(you.name || you.avatar) && <Avatar label={you.name ?? "You"} src={you.avatar} size="xs" shape="circle" decorative />}
          <span className="font-medium">Your place</span>
          <span className="tabular-nums text-foreground/80">
            {ORDINAL(you.rank)}
            {you.total ? ` of ${intFormat(you.total)}` : ""} · {format(you.value)}
            {unitText}
          </span>
          {you.note && <span className="text-muted-foreground">{you.note}</span>}
        </p>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {said.text}
      </p>
    </div>
  );
}

export default LeaderboardPodium;
