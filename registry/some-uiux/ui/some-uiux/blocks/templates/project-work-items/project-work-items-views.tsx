"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import type { Group, WorkItem } from "./project-work-items-data";
import { EmojiTile, glyph, OwnerChip, StatusBadge, WhoAvatar } from "./project-work-items-parts";
import { formatDay, formatRange, lengthOf, monthGrid, resolveOwner, statusOf, toDay, TRACK_COLOR } from "./project-work-items-utils";

interface ViewProps {
  items: WorkItem[];
  groups: Group[];
  today: string;
  onOpen: (id: string) => void;
}

const doneOf = (items: WorkItem[]) => items.filter((i) => i.status === "done").length;

/** Items grouped by phase, each with a small track over the project's range. */
export function ListView({ items, groups, today, range, onOpen }: ViewProps & { range: { start: string; end: string } }) {
  const r0 = toDay(range.start);
  const days = toDay(range.end) - r0 + 1;
  const pct = (n: number) => `${(n / days) * 100}%`;
  const todayAt = ((toDay(today) - r0 + 0.5) / days) * 100;
  return (
    <div className="overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/10">
      {groups.map((g) => {
        const members = items.filter((i) => i.group === g.id);
        return (
          <section key={g.id} aria-labelledby={`wi-g-${g.id}`} className="border-t border-foreground/8 first:border-t-0">
            <header className="flex items-center justify-between bg-foreground/[0.02] px-4 py-2.5">
              <h3 id={`wi-g-${g.id}`} className="flex items-center gap-2 text-[13px] font-semibold">
                <EmojiTile emoji={g.emoji} size={20} />
                {g.title}
              </h3>
              <span className="text-[12px] text-muted-foreground tabular-nums">
                {doneOf(members)} of {members.length} done
              </span>
            </header>
            <ul>
              {members.map((i) => {
                const st = statusOf(i, today);
                const left = toDay(i.start) - r0;
                const color = TRACK_COLOR[st.late > 0 ? "late" : i.status];
                return (
                  <li key={i.id} className="border-t border-foreground/[0.05]">
                    <button
                      type="button"
                      onClick={() => onOpen(i.id)}
                      className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-foreground/[0.02] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <EmojiTile emoji={i.emoji} size={28} className="mt-0.5" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-[14px] leading-5 font-medium">{i.title}</span>
                          <StatusBadge item={i} today={today} />
                        </span>
                        <span className="mt-0.5 flex items-center justify-between gap-2 text-[12px] text-muted-foreground">
                          <span className="truncate">
                            <span className="font-mono text-[11px]">{i.id}</span>
                            <span className="ml-2">{i.milestone ? formatDay(i.start) : formatRange(i.start, i.end)}</span>
                          </span>
                          <span className="flex max-w-[45%] min-w-0 flex-none justify-end">
                            <OwnerChip who={resolveOwner(i.owner)} muted />
                          </span>
                        </span>
                        <span aria-hidden="true" className="relative mt-1.5 block h-2 w-full">
                          {i.milestone ? (
                            <span className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[1.5px] bg-foreground" style={{ left: pct(left + 0.5) }} />
                          ) : (
                            <span className={cn("absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full", color)} style={{ left: pct(left), width: pct(lengthOf(i)) }} />
                          )}
                          <span className="absolute inset-y-0 w-px bg-foreground/70" style={{ left: `${todayAt}%` }} />
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/** A sortable table of the same items. */
export function TableView({ items, groups, today, onOpen }: ViewProps) {
  const phase = (g: string) => groups.find((x) => x.id === g)?.title ?? "";
  const columns = useMemo<DataColumn<WorkItem>[]>(
    () => [
      { id: "id", header: "ID", accessor: "id", cell: (i) => <span className="font-mono text-[12px] text-muted-foreground">{i.id}</span> },
      {
        id: "title",
        header: "Work item",
        accessor: "title",
        cell: (i) => (
          <span className="flex items-center gap-2">
            <EmojiTile emoji={i.emoji} size={24} />
            <span className="font-medium">{i.title}</span>
          </span>
        ),
      },
      { id: "phase", header: "Phase", accessor: (i) => phase(i.group) },
      { id: "status", header: "Status", accessor: (i) => statusOf(i, today).label, cell: (i) => <StatusBadge item={i} today={today} /> },
      {
        id: "owner",
        header: "Owner",
        accessor: (i) => resolveOwner(i.owner).name,
        cell: (i) => <OwnerChip who={resolveOwner(i.owner)} />,
      },
      { id: "start", header: "Start", accessor: "start", cell: (i) => formatDay(i.start) },
      { id: "due", header: "Due", accessor: "end", cell: (i) => formatDay(i.end) },
      {
        id: "days",
        header: "Days",
        align: "end",
        accessor: (i) => lengthOf(i),
        cell: (i) => <span className="tabular-nums">{i.milestone ? "-" : `${lengthOf(i)}d`}</span>,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [groups, today],
  );
  return <DataTable rows={items} columns={columns} getRowId={(i) => i.id} title="Work items" titleAs="h2" aria-label="Work items" pageSize={false} onRowClick={(i) => onOpen(i.id)} />;
}

const CHIP_TONE = { done: "bg-emerald-500/12", late: "bg-amber-500/14", progress: "bg-sky-500/12", running: "bg-sky-500/12", planned: "bg-foreground/[0.06]" } as const;
const WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** A month grid: a chip on the day an item starts, an outlined one on the day it is due. */
export function CalendarView({ items, today, onOpen, month: m0 }: Omit<ViewProps, "groups"> & { month: string }) {
  const [month, setMonth] = useState(() => {
    const d = new Date(toDay(m0) * 86_400_000);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
  });
  const cells = monthGrid(month.y, month.m);
  const title = new Date(Date.UTC(month.y, month.m, 1)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const go = (by: number) => setMonth(({ y, m }) => ({ y: y + Math.floor((m + by) / 12), m: (((m + by) % 12) + 12) % 12 }));
  const todayDay = toDay(today);
  const byStart = new Map<number, WorkItem[]>();
  const byDue = new Map<number, WorkItem[]>();
  for (const i of items) {
    byStart.set(toDay(i.start), [...(byStart.get(toDay(i.start)) ?? []), i]);
    if (!i.milestone) byDue.set(toDay(i.end), [...(byDue.get(toDay(i.end)) ?? []), i]);
  }
  return (
    <section aria-label={`Calendar, ${title}`} className="overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/10">
      <header className="flex items-center gap-2 border-b border-foreground/8 px-4 py-3">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        <span className="ml-auto flex gap-1">
          <Button variant="ghost" size="sm" aria-label="Previous month" icon={glyph("M10 3.5L5.5 8l4.5 4.5")} onClick={() => go(-1)} />
          <Button variant="ghost" size="sm" aria-label="Next month" icon={glyph("M6 3.5L10.5 8 6 12.5")} onClick={() => go(1)} />
        </span>
      </header>
      <div className="grid grid-cols-7 border-b border-foreground/8 text-[12px] text-muted-foreground">
        {WEEK.map((d) => (
          <abbr key={d} title={d} className="px-2 py-1.5 no-underline">
            {d.charAt(0)}
          </abbr>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((d, idx) => {
          const date = new Date(d * 86_400_000);
          const outside = date.getUTCMonth() !== month.m;
          const weekend = idx % 7 > 4;
          return (
            <div key={d} className={cn("flex min-h-24 min-w-0 flex-col gap-1 border-t border-l border-foreground/[0.06] p-1.5 [&:nth-child(7n+1)]:border-l-0", outside && "text-muted-foreground/60", weekend && "bg-foreground/[0.02]")}>
              <span className={cn("w-fit rounded-full px-1.5 text-[12px] tabular-nums", d === todayDay ? "bg-foreground font-semibold text-background" : !outside && "text-muted-foreground")}>{date.getUTCDate()}</span>
              {(byStart.get(d) ?? []).map((i) => {
                const st = statusOf(i, today);
                return (
                  <button
                    key={`s-${i.id}`}
                    type="button"
                    onClick={() => onOpen(i.id)}
                    className={cn("flex min-w-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-left text-[11px] leading-4 text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", CHIP_TONE[st.late > 0 ? "late" : i.status], outside && "opacity-60")}
                  >
                    <WhoAvatar who={resolveOwner(i.owner)} size={12} />
                    <span className="truncate">{i.title}</span>
                  </button>
                );
              })}
              {(byDue.get(d) ?? []).map((i) => (
                <button
                  key={`d-${i.id}`}
                  type="button"
                  onClick={() => onOpen(i.id)}
                  className="flex min-w-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-left text-[11px] leading-4 text-muted-foreground ring-1 ring-foreground/10 ring-inset focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="truncate">Due: {i.title}</span>
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}

