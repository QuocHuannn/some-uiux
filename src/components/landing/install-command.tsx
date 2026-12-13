"use client";

import { useEffect, useRef, useState } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";

/**
 * The install command as text, with one copy button (one tab stop). A command too long for its box is cut in the
 * middle, so its end (the item's file, the part that differs between commands) stays readable:
 * `npx shadcn@latest add https://some…/r/agent-plan.json`. The text is all there for selection and screen readers;
 * the button always copies all of it, and "Copied" is announced politely.
 */
export function InstallCommand({ command, className }: { command: string; className?: string }) {
  // The tail kept whole: the last two path segments ("/r/agent-plan.json"), or the whole command without a path.
  const cut = command.lastIndexOf("/", command.lastIndexOf("/") - 1);
  const head = cut > 0 ? command.slice(0, cut) : "";
  const tail = cut > 0 ? command.slice(cut) : command;
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await writeClipboard(command);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: the command stays selectable */
    }
  };
  return (
    <div className={cn("flex h-11 w-full max-w-xl min-w-0 items-center gap-2 rounded-[12px] border bg-card pr-1 pl-3.5 font-mono text-[13px]", className)}>
      <span aria-hidden="true" className="text-muted-foreground select-none">
        $
      </span>
      <code title={command} className="flex min-w-0 flex-1 whitespace-nowrap">
        <span className="min-w-0 truncate">{head}</span>
        <span className="flex-none">{tail}</span>
      </code>
      <button
        type="button"
        onClick={copy}
        aria-label="Copy install command"
        className={cn("grid size-9 flex-none cursor-pointer place-items-center rounded-[9px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground", focusRing)}
      >
        {copied ? (
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
            <path d="m3.5 8.5 3 3 6-7" />
          </svg>
        ) : (
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true" className="size-4">
            <rect x="5.25" y="5.25" width="8" height="8" rx="1.75" />
            <path d="M10.75 5.25v-1.5a1.5 1.5 0 0 0-1.5-1.5h-5a1.5 1.5 0 0 0-1.5 1.5v5a1.5 1.5 0 0 0 1.5 1.5h1.5" />
          </svg>
        )}
      </button>
      <span aria-live="polite" className="sr-only">
        {copied ? "Copied to clipboard" : ""}
      </span>
    </div>
  );
}
