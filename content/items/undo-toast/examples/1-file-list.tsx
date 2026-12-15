"use client";

import { useRef, useState } from "react";
import { UndoToast, type UndoToastHandle } from "@/components/ui/some-uiux/undo-toast/undo-toast";
import { buttonClass } from "@/components/ui/some-uiux/button";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "File list";

interface FileRow {
  id: string;
  name: string;
  size: string;
  done?: boolean;
}

const FILES: FileRow[] = [
  { id: "f1", name: "brand-guidelines-v4.pdf", size: "8.2 MB" },
  { id: "f2", name: "launch-checklist.md", size: "14 KB" },
  { id: "f3", name: "pricing-experiments.csv", size: "312 KB" },
  { id: "f4", name: "onboarding-flow-recording.mp4", size: "184 MB" },
  { id: "f5", name: "roadmap-q1.key", size: "21 MB" },
];

export default function FileListExample() {
  const [files, setFiles] = useState(FILES);
  const [picked, setPicked] = useState<string[]>([]);
  const [log, setLog] = useState<string[]>([]);
  const list = useRef<UndoToastHandle>(null);

  return (
    <div className="mx-auto w-full max-w-[540px] p-4 sm:p-6">
    <div className="rounded-[18px] bg-card p-2 shadow-[0_0_0_1px_var(--border)]">
      <div className="flex items-center justify-between gap-2 px-2 pt-1 pb-2">
        <p className="text-[13px] text-muted-foreground tabular-nums">{picked.length ? `${picked.length} selected` : `${files.length} files`}</p>
        <button
          type="button"
          className={buttonClass("secondary", "sm")}
          disabled={picked.length === 0}
          onClick={() => {
            picked.forEach((id) => list.current?.remove(id, "delete"));
            setPicked([]);
          }}
        >
          Delete selected
        </button>
      </div>
      <UndoToast
        ref={list}
        label="Files"
        items={files}
        onItemsChange={setFiles}
        getKey={(f) => f.id}
        noun={["file", "files"]}
        actions={{ delete: { label: "Delete", done: "deleted" } }}
        duration={5000}
        onCommit={(entries) => setLog((l) => [`Deleted ${entries.map((e) => e.item.name).join(", ")}`, ...l].slice(0, 3))}
        style={{ paddingBottom: 72 }}
        empty={<p className="px-3 py-6 text-center text-[12.5px] text-muted-foreground">No files left in this folder.</p>}
        renderItem={(f, { remove }) => {
          const on = picked.includes(f.id);
          return (
            <div className="flex min-w-0 items-center gap-3 rounded-[10px] px-2 py-2 hover:bg-muted/60">
              <input
                type="checkbox"
                aria-label={`Select ${f.name}`}
                checked={on}
                onChange={() => setPicked((p) => (on ? p.filter((x) => x !== f.id) : [...p, f.id]))}
                className="size-4 flex-none accent-[var(--su-accent,var(--primary))] [color-scheme:light] dark:[color-scheme:dark]"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-medium">{f.name}</span>
                <span className="block text-[12px] text-muted-foreground tabular-nums">{f.size}</span>
              </span>
              <button type="button" onClick={() => remove("delete")} className={cn("h-7 flex-none rounded-lg px-2 text-[12.5px] text-muted-foreground hover:bg-background hover:text-foreground", focusRing)}>
                Delete
              </button>
            </div>
          );
        }}
      />
      <div className="border-t border-border px-2 pt-2 pb-1" aria-live="polite">
        <p className="truncate text-[12px] text-muted-foreground">{log[0] ?? "Deletes are sent when the undo window closes."}</p>
      </div>
    </div>
    </div>
  );
}
