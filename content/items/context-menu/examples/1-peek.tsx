"use client";

import { useRef, useState } from "react";
import { ContextMenu } from "@/components/ui/some-uiux/context-menu/context-menu";
import type { MenuSection } from "@/components/ui/some-uiux/menu";

export const title = "Peek";

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Voice memos from a field recordist's week. Invented titles and lengths. */
const MEMOS = [
  { id: "m1", title: "Rain on the boathouse roof", length: "2:41", when: "Mon, 06:12", wave: [3, 6, 4, 8, 5, 9, 6, 4, 7, 5, 3, 6, 8, 4] },
  { id: "m2", title: "Market stalls closing up", length: "0:58", when: "Wed, 19:40", wave: [5, 3, 7, 4, 9, 6, 8, 3, 5, 7, 4, 6, 3, 5] },
  { id: "m3", title: "Ferry horn across the bay, recorded from the pier at low tide", length: "1:17", when: "Fri, 07:03", wave: [2, 4, 9, 9, 7, 4, 3, 2, 5, 8, 6, 3, 2, 4] },
];

const sections: MenuSection[] = [
  {
    id: "play",
    items: [
      { id: "next", label: "Play next", icon: <svg {...svg}><path d="M4.5 3.5v9l7-4.5z" /></svg> },
      { id: "rename", label: "Rename", icon: <svg {...svg}><path d="m10.5 2.5 3 3-7.5 7.5H3v-3z" /></svg> },
      { id: "copy", label: "Copy link", icon: <svg {...svg}><path d="M6.5 9.5 9.5 6.5M7 4.5l1-1a2.8 2.8 0 0 1 4 4l-1 1M9 11.5l-1 1a2.8 2.8 0 0 1-4-4l1-1" /></svg> },
    ],
  },
  { id: "danger", items: [{ id: "delete", label: "Delete memo", danger: true, icon: <svg {...svg}><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" /></svg> }] },
];

export default function ContextMenuPeekExample() {
  const [memos, setMemos] = useState(MEMOS);
  const [note, setNote] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const rows = useRef(new Map<string, HTMLDivElement>());

  const act = (id: string, action: string) => {
    const memo = memos.find((m) => m.id === id);
    if (!memo) return;
    if (action !== "delete") return setNote(`${action === "next" ? "Up next" : action === "rename" ? "Renaming" : "Link copied"}: ${memo.title}`);
    const at = memos.indexOf(memo);
    const rest = memos.filter((m) => m.id !== id);
    setMemos(rest);
    setNote(`Deleted ${memo.title}`);
    // The row that had focus is gone: hand focus to the memo now in its place, else the list heading.
    const next = rest[Math.min(at, rest.length - 1)];
    requestAnimationFrame(() => (next ? rows.current.get(next.id) : heading.current)?.focus());
  };

  return (
    <div className="mx-auto grid w-full max-w-[400px] grid-cols-1 gap-3 px-4 py-6">
      <h3 ref={heading} tabIndex={-1} className="text-[13px] font-semibold outline-none">
        Field memos <span className="font-normal text-muted-foreground">· {memos.length}</span>
      </h3>
      <div className="grid grid-cols-1 gap-2">
        {memos.map((m) => (
          <ContextMenu key={m.id} peek aria-label={`Actions for ${m.title}`} items={sections} onSelect={(item) => act(m.id, item.id)}>
            <div
              ref={(el) => {
                if (el) rows.current.set(m.id, el);
                else rows.current.delete(m.id);
              }}
              tabIndex={0}
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span aria-hidden="true" className="flex h-8 shrink-0 items-center gap-[2px]">
                {m.wave.map((h, i) => (
                  <span key={i} className="w-[3px] rounded-full bg-chart-1/70" style={{ height: h * 3 }} />
                ))}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-medium">{m.title}</span>
                <span className="block text-[12px] text-muted-foreground tabular-nums">
                  {m.length} · {m.when}
                </span>
              </span>
            </div>
          </ContextMenu>
        ))}
        {memos.length === 0 && <p className="rounded-xl border border-dashed border-border p-4 text-center text-[13px] text-muted-foreground">No memos left.</p>}
      </div>
      <p className="min-h-5 text-[12.5px] text-pretty text-muted-foreground">
        {!note && "Long press a memo, right-click it, or focus it and press Shift+F10."}
        <span role="status">{note}</span>
      </p>
    </div>
  );
}
