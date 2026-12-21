"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { InstallCommand } from "./install-command";

export interface AgentSetupOption {
  id: string;
  /** The tab's name: "Teach your agent". */
  label: string;
  /** What the copy button copies: a shell command, or a prompt for a coding agent (`prompt`). */
  text: string;
  prompt?: boolean;
  /** One short line under the box: what it does. */
  hint: string;
}

/**
 * Three ways in, one copy button each: the agent skills, one item's command, or a prompt to paste into a coding agent.
 * A real tablist (arrow keys, Home and End move between tabs and select; one tab stop), and the box keeps its height
 * whichever tab is chosen, so nothing below it moves.
 */
export function AgentSetup({ options, className }: { options: AgentSetupOption[]; className?: string }) {
  const [at, setAt] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();
  const current = options[at];
  const pick = (i: number) => {
    const n = (i + options.length) % options.length;
    setAt(n);
    tabs.current[n]?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") pick(at + 1);
    else if (e.key === "ArrowLeft") pick(at - 1);
    else if (e.key === "Home") pick(0);
    else if (e.key === "End") pick(options.length - 1);
    else return;
    e.preventDefault();
  };
  if (!current) return null;
  return (
    <div className={cn("w-full min-w-0", className)}>
      <div role="tablist" aria-label="Ways to start" onKeyDown={onKey} className="-ml-1 flex max-w-full gap-1 overflow-x-auto pb-1 [scrollbar-width:none]">
        {options.map((o, i) => (
          <button
            key={o.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${o.id}`}
            aria-selected={i === at}
            aria-controls={`${base}-panel`}
            tabIndex={i === at ? 0 : -1}
            onClick={() => setAt(i)}
            className={cn(
              "h-8 flex-none cursor-pointer rounded-full px-3 text-[13px] font-medium whitespace-nowrap transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-11",
              i === at ? "bg-foreground/[0.07] text-foreground" : "text-muted-foreground hover:text-foreground",
              focusRing,
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${current.id}`} className="mt-1.5">
        <InstallCommand
          key={current.id}
          command={current.text}
          prompt={current.prompt}
          className="max-w-none bg-card/80 lg:text-[12px] xl:text-[12.5px]"
        />
        <p className="mt-2 truncate text-[13px] text-[color-mix(in_oklab,var(--muted-foreground)_80%,var(--foreground))]">{current.hint}</p>
      </div>
    </div>
  );
}
