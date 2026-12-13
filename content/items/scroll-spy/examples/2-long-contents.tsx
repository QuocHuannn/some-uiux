"use client";

import { useRef } from "react";
import { ScrollSpy } from "@/components/ui/some-uiux/scroll-spy/scroll-spy";

export const title = "Many sections, long titles";

const RELEASES: [version: string, title: string, body: string][] = [
  ["4.14", "Exports keep your column order", "CSV and spreadsheet exports now list columns in the order you see on screen, hidden columns left out."],
  ["4.13", "Shared views remember their filters for every member of the workspace, including guests who join later", "A view you share keeps its filters and sort. Guests see the same rows you do, minus anything their role cannot open."],
  ["4.12", "Faster search", "Search answers in under 200 ms on workspaces with a million rows, and it now matches words inside long notes."],
  ["4.11", "Undo for bulk edits", "Changing many rows at once can be undone for ten minutes, from the toast or with Ctrl+Z."],
  ["4.10", "Calendar view", "Any table with a date column can be shown as a month or week calendar. Drag a card to move its date."],
  ["4.9", "Comments on single cells", "Point a comment at one cell. The cell gets a small corner mark until the thread is resolved."],
  ["4.8", "Quieter notifications", "Mentions and assignments still notify you right away; everything else arrives as one summary per day."],
  ["4.7", "Import from a pasted table", "Paste rows copied from a spreadsheet straight into a table. Columns are matched by their header names."],
  ["4.6", "Row history", "Every row shows who changed which field and when, going back a full year."],
  ["4.5", "Locked columns", "Admins can lock a column so only they can edit it. Everyone else still sees the values."],
  ["4.4", "Keyboard navigation in grids", "Arrow keys move between cells, Enter edits, Escape cancels, and Tab leaves the grid."],
  ["4.3", "Dark theme", "The app follows your system theme, or you can pick light or dark in Settings."],
  ["4.2", "Two-step sign-in", "Turn on a second step with an authenticator app. Admins can require it for the whole workspace."],
  ["4.1", "Archive", "Archived rows leave every view but stay searchable, and come back with one click."],
];

export default function LongContentsExample() {
  const scroller = useRef<HTMLDivElement>(null);
  const items = RELEASES.map(([v, t]) => ({ id: `spy-rel-${v.replace(".", "-")}`, label: `${v} · ${t}` }));

  return (
    <div className="mx-auto w-full max-w-[760px]">
      <div className="grid overflow-hidden rounded-[12px] border border-border bg-card sm:grid-cols-[220px_minmax(0,1fr)]">
        <div className="border-b border-border px-3 py-4 [--toc-h:168px] sm:border-r sm:border-b-0 sm:py-5 sm:[--toc-h:380px]">
          <ScrollSpy title="Releases" container={scroller} items={items} maxHeight="var(--toc-h)" />
        </div>
        <div ref={scroller} role="region" aria-label="Release notes" tabIndex={0} className="h-[320px] overflow-y-auto overscroll-contain px-5 py-5 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid sm:h-[440px] sm:px-7">
          {RELEASES.map(([v, t, body], i) => (
            <section key={v} id={items[i]!.id} aria-labelledby={`${items[i]!.id}-h`} className="border-b border-border pt-5 pb-6 first:pt-0 last:border-b-0 last:pb-0">
              <p className="text-[12px] font-medium text-muted-foreground tabular-nums">Version {v}</p>
              <h2 id={`${items[i]!.id}-h`} className="mt-1 text-[15px] leading-[22px] font-semibold tracking-tight text-foreground">
                {t}
              </h2>
              <p className="mt-2 text-[13.5px] leading-[22px] text-muted-foreground">{body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
