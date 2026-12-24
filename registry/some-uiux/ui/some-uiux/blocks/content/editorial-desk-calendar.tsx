"use client";

import { useState } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { clock12 } from "./editorial-desk-utils";
import type { DeskPost } from "./editorial-desk-utils";
import { DAY, moveToDay, monthGrid } from "./editorial-desk-utils";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const startOfDay = (ts: number) => Math.floor(ts / DAY) * DAY;
const longDay = (ts: number) =>
  new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(ts);

export interface EditorialCalendarProps {
  posts: DeskPost[];
  now: number;
  onOpen?: (post: DeskPost) => void;
  onChange: (id: string, patch: { scheduledAt: number }) => void;
}

/** Scheduled posts on a month grid (Monday first, UTC). Drag a post onto another day to move its publish time, keeping the hour. */
export function EditorialCalendar({ posts, now, onOpen, onChange }: EditorialCalendarProps) {
  const [anchor, setAnchor] = useState(now);
  // The month follows the desk's own clock: a new `now` (another fixed date, say) opens on its month.
  const [seen, setSeen] = useState(now);
  if (seen !== now) {
    setSeen(now);
    setAnchor(now);
  }
  const { month, days } = monthGrid(anchor);
  const year = new Date(anchor).getUTCFullYear();
  const scheduled = posts.filter((p) => p.status === "scheduled" && p.scheduledAt !== undefined);
  const [over, setOver] = useState<number | null>(null);
  const shift = (by: number) => {
    const d = new Date(anchor);
    setAnchor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + by, 1));
  };
  const today = startOfDay(now);

  const drop = (e: React.DragEvent, dayStart: number) => {
    e.preventDefault();
    setOver(null);
    const id = e.dataTransfer.getData("text/plain");
    const post = scheduled.find((p) => p.id === id);
    if (post?.scheduledAt !== undefined && startOfDay(post.scheduledAt) !== dayStart) onChange(id, { scheduledAt: moveToDay(post.scheduledAt, dayStart) });
  };

  return (
    <section aria-label="Calendar" className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="ghost" aria-label="Previous month" onClick={() => shift(-1)} icon={<Chevron dir="left" />} />
        <Button size="sm" variant="ghost" onClick={() => setAnchor(now)}>
          Today
        </Button>
        <Button size="sm" variant="ghost" aria-label="Next month" onClick={() => shift(1)} icon={<Chevron dir="right" />} />
        <h3 className="font-heading ml-2 text-[15px] font-semibold tracking-tight" aria-live="polite">
          {MONTH_NAMES[month]} {year}
        </h3>
        <span className="ml-auto text-[12px] text-muted-foreground">UTC</span>
      </div>
      <div className="overflow-hidden rounded-2xl border border-border bg-card" role="grid" aria-label={`${MONTH_NAMES[month]} ${year}`}>
        <div role="row" className="grid grid-cols-7 border-b border-border">
          {WEEKDAYS.map((w) => (
            <div key={w} role="columnheader" className="px-2 py-2 text-center text-[11.5px] font-medium text-muted-foreground">
              {w}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d) => {
            const date = new Date(d);
            const inMonth = date.getUTCMonth() === month;
            const events = scheduled.filter((p) => startOfDay(p.scheduledAt!) === d).sort((a, b) => a.scheduledAt! - b.scheduledAt!);
            const isToday = d === today;
            return (
              <div
                key={d}
                role="gridcell"
                aria-label={`${longDay(d)}${events.length ? `, ${events.length} ${events.length === 1 ? "post" : "posts"}` : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOver(d);
                }}
                onDragLeave={() => setOver((o) => (o === d ? null : o))}
                onDrop={(e) => drop(e, d)}
                className={cn("relative flex min-h-[92px] flex-col gap-0.5 border-t border-l border-border p-1 [&:nth-child(7n+1)]:border-l-0", !inMonth && "bg-muted/30", over === d && "bg-muted")}
              >
                <span className={cn("grid size-6 place-items-center self-start rounded-full text-[12px] font-medium tabular-nums", isToday ? "bg-primary text-primary-foreground" : inMonth ? "text-foreground" : "text-muted-foreground")}>{date.getUTCDate()}</span>
                {events.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    draggable
                    data-chip={p.id}
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", p.id)}
                    onClick={() => onOpen?.(p)}
                    aria-label={`${p.title}, post, ${longDay(d)}, ${clock12(p.scheduledAt!)}`}
                    className={cn("flex min-w-0 cursor-grab items-center gap-1 rounded-[5px] bg-indigo-500/12 px-1.5 py-0.5 text-left text-[11.5px] leading-tight text-foreground ring-1 ring-indigo-500/25 ring-inset", focusRing)}
                  >
                    <span className="truncate font-medium">{p.title}</span>
                    <span className="ml-auto hidden flex-none text-muted-foreground tabular-nums xl:inline">{clock12(p.scheduledAt!)}</span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4">
    <path d={dir === "left" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
  </svg>
);
