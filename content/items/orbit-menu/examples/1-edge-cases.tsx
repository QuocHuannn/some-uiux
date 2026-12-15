"use client";

import { useState, type ReactNode } from "react";
import { OrbitMenu } from "@/components/ui/some-uiux/orbit-menu/orbit-menu";
import { OrbitGlyphs } from "../glyphs";

export const title = "Edge cases";
export const flush = true;

function Row({ title, note, children, className }: { title: string; note: string; children: ReactNode; className: string }) {
  return (
    <section className="grid gap-1">
      <h3 className="text-[13px] font-semibold">{title}</h3>
      <p className="text-[12.5px] text-muted-foreground">{note}</p>
      <div className={className}>{children}</div>
    </section>
  );
}

const LABELS: Record<string, string> = {
  archive: "Archive",
  move: "Move to another workspace",
  delete: "Delete forever",
  like: "Like",
  pin: "Pin",
  copy: "Copy text",
  link: "Copy link to reply",
  save: "Save for later",
  remove: "Remove",
};

export default function EdgeCasesExample() {
  const [last, setLast] = useState("No action run yet.");
  const run = (id: string) => setLast(`Last action: ${LABELS[id] ?? id}`);

  return (
    <div className="mx-auto grid w-full max-w-[560px] gap-6 px-3 py-6 sm:px-6">
      <Row title="Opening to the right, long confirmations" note="Near a left edge the arc opens toward the free space." className="flex items-center ps-2 py-[96px]">
        <OrbitMenu
          direction={0}
          spread={120}
          radius={88}
          label="File actions"
          announce={false}
          onAction={run}
          actions={[
            { id: "archive", label: "Archive", icon: OrbitGlyphs.archive, done: "Archived for 30 days" },
            { id: "move", label: "Move to another workspace", icon: OrbitGlyphs.folder, done: "Moved to Research" },
            { id: "delete", label: "Delete forever", icon: OrbitGlyphs.trash, done: "Deleted", tone: "danger" },
          ]}
        />
      </Row>
      <Row title="Six actions on a half circle" note="The most it is made for: a whole reply toolbar, opened from one button." className="flex justify-center pt-[136px] pb-4">
        <OrbitMenu
          spread={180}
          label="Reply actions"
          announce={false}
          onAction={run}
          actions={[
            { id: "like", label: "Like", icon: OrbitGlyphs.heart },
            { id: "pin", label: "Pin", icon: OrbitGlyphs.pin, done: "Pinned" },
            { id: "copy", label: "Copy text", icon: OrbitGlyphs.copy, done: "Copied" },
            { id: "link", label: "Copy link to reply", icon: OrbitGlyphs.link, done: "Link copied" },
            { id: "save", label: "Save for later", icon: OrbitGlyphs.download, done: "Saved" },
            { id: "remove", label: "Remove", icon: OrbitGlyphs.trash, tone: "danger", done: "Removed" },
          ]}
        />
      </Row>
      <Row title="Disabled" note="While a file uploads, its actions wait." className="flex justify-center py-2">
        <OrbitMenu disabled label="Upload actions" onAction={run} actions={[{ id: "pin", label: "Pin", icon: OrbitGlyphs.pin }]} />
      </Row>
      <p role="status" className="rounded-[10px] bg-muted px-3 py-2 text-[12.5px] text-muted-foreground">
        {last}
      </p>
    </div>
  );
}
