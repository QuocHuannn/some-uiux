"use client";

import { useState } from "react";
import { ResizableColumns, type ResizableColumn } from "@/components/ui/some-uiux/resizable";

export const title = "Linked columns";
export const flush = true;

const DRAFTS = [
  {
    id: "short",
    title: "Short",
    description: "Two sentences, straight to the fix.",
    body: "Yes. Open Exports, pick the paused file and press Resume; it carries on from row 41,200.",
    words: 18,
  },
  {
    id: "warm",
    title: "Warm",
    description: "Thanks the customer first, then helps.",
    body: "Thanks for flagging this, Odile. Your export is safe: it paused when the session timed out. Open Exports, choose the paused file and press Resume, and it picks up where it stopped.",
    words: 33,
  },
  {
    id: "formal",
    title: "Formal",
    description: "For an account with a support contract.",
    body: "The export was paused after the session expired at 14:06. No rows were lost. It can be resumed from the Exports page, and it will continue from the last saved row.",
    words: 31,
  },
  {
    id: "steps",
    title: "Steps",
    description: "A numbered list the customer can follow.",
    steps: ["Open Exports in the sidebar.", "Select the file marked Paused.", "Press Resume and keep the tab open."],
    words: 21,
  },
];

const columns: ResizableColumn[] = DRAFTS.map((d) => ({
  id: d.id,
  title: d.title,
  description: d.description,
  content: (
    <div className="grid gap-3">
      {d.steps ? (
        <ol className="grid list-decimal gap-1.5 ps-4 text-[13px] leading-5 text-foreground/90">
          {d.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      ) : (
        <p className="text-[13px] leading-5 text-foreground/90">{d.body}</p>
      )}
      <p className="border-t border-border pt-2 text-xs tabular-nums text-muted-foreground">{d.words} words</p>
    </div>
  ),
}));

const SIZES = [168, 208, 248, 288];

export default function LinkedColumnsExample() {
  const [width, setWidth] = useState(208);
  return (
    <div className="flex flex-col items-start gap-3 px-4 py-10">
      <ResizableColumns label="Reply drafts" columns={columns} sizes={SIZES} width={width} onWidthChange={setWidth} />
      <p className="text-[12.6px] text-muted-foreground">
        Every column is {width}px wide. Drag any divider, or focus one and press Left or Right.
      </p>
    </div>
  );
}
