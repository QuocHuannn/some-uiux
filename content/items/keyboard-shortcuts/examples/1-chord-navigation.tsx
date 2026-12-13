"use client";

import { useRef, useState } from "react";
import { ShortcutHint, ShortcutKeys, useShortcuts, type Shortcut } from "@/components/ui/some-uiux/keyboard-shortcuts/keyboard-shortcuts";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "G-then-key navigation";

const PAGES = [
  { key: "i", label: "Inbox", path: "/inbox" },
  { key: "p", label: "Projects", path: "/projects" },
  { key: "c", label: "Calendar", path: "/calendar" },
  { key: "s", label: "Settings", path: "/settings" },
] as const;

export default function ChordNavigationExample() {
  const [page, setPage] = useState<string>("/inbox");
  const [last, setLast] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const note = useRef<HTMLTextAreaElement>(null);

  const shortcuts: Shortcut[] = [
    ...PAGES.map((p) => ({
      keys: `g ${p.key}`,
      description: p.label,
      handler: () => {
        setPage(p.path);
        setLast(`g ${p.key}`);
        setStatus("");
      },
    })),
    {
      keys: "n",
      description: "New item",
      handler: () => {
        setLast("n");
        setStatus("Would open a new item.");
      },
    },
    {
      keys: "/",
      description: "Write a note",
      handler: () => {
        setLast("/");
        note.current?.focus();
      },
    },
    {
      keys: "mod+enter",
      description: "Save the note",
      inFields: true,
      handler: () => {
        setLast("mod+enter");
        setStatus(note.current?.value.trim() ? "Note saved." : "Nothing to save yet.");
      },
    },
  ];
  const { pending } = useShortcuts(shortcuts);

  return (
    <div className="mx-auto w-full max-w-[640px]">
      <div className="overflow-hidden rounded-[12px] border border-border bg-card">
        <div className="grid sm:grid-cols-[176px_minmax(0,1fr)]">
          <nav aria-label="Workspace" className="border-b border-border p-2 sm:border-r sm:border-b-0">
            <ul className="m-0 grid list-none grid-cols-2 gap-0.5 p-0 sm:grid-cols-1">
              {PAGES.map((p) => {
                const current = page === p.path;
                return (
                  <li key={p.path}>
                    <button
                      type="button"
                      aria-current={current ? "page" : undefined}
                      onClick={() => {
                        setPage(p.path);
                        setStatus("");
                      }}
                      className={cn(
                        "flex h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-[8px] px-2.5 text-left text-[13px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                        focusRing,
                        current ? "bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] font-medium text-foreground" : "text-muted-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] hover:text-foreground",
                      )}
                    >
                      <span className="truncate">{p.label}</span>
                      <ShortcutKeys keys={`g ${p.key}`} size="sm" className="max-sm:hidden" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="min-w-0 p-4 sm:p-5">
            <p className="text-[12px] text-muted-foreground">Would go to</p>
            <p aria-live="polite" className="mt-0.5 font-mono text-[14px] font-medium text-foreground">
              {page}
            </p>
            <p className="mt-3 flex min-h-5 flex-wrap items-center gap-x-1.5 gap-y-1 text-[12.5px] text-muted-foreground">
              Last shortcut: {last ? <ShortcutKeys keys={last} size="sm" /> : <span>none yet</span>}
            </p>
            <label htmlFor="ks-note" className="mt-5 mb-1.5 block text-[13px] font-medium text-foreground">
              Note
            </label>
            <Textarea id="ks-note" ref={note} rows={3} placeholder="Type g, i, n or ? here. They stay letters." aria-describedby="ks-note-hint" />
            <p id="ks-note-hint" className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[12px] text-muted-foreground">
              <ShortcutKeys keys="mod+enter" size="sm" /> saves the note, even while you type in it.
            </p>
            <p aria-live="polite" className="mt-2 min-h-5 text-[12.5px] text-foreground">
              {status}
            </p>
          </div>
        </div>
        <div className="grid min-h-12 items-center border-t border-border bg-muted/30 px-3 py-2 max-sm:min-h-[68px]">
          <p className={cn("col-start-1 row-start-1 flex flex-wrap items-center gap-1.5 text-[12.5px] text-muted-foreground transition-opacity duration-(--su-dur-fast) motion-reduce:transition-none", pending && "opacity-0")} aria-hidden={!!pending}>
            Press <ShortcutKeys keys="g" size="sm" /> then a letter, <ShortcutKeys keys="n" size="sm" /> for a new item, <ShortcutKeys keys="/" size="sm" /> to write.
          </p>
          <ShortcutHint pending={pending} className="col-start-1 row-start-1 min-w-0" />
        </div>
      </div>
    </div>
  );
}
