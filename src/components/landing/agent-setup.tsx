"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { CopyGlyph } from "./icons";
import { FOCUS } from "./section";
import { useHero } from "./stage/hero-motion";
import { useCopy } from "./use-copy";

/**
 * What to hand over, for the site in the window: a prompt for a coding agent, the same thing as a shell command, or the
 * agent skills. One Copy button, the hero's main action. A real tablist (arrow keys, Home and End move between tabs and
 * select; one tab stop), and the box keeps its height whichever tab or site is chosen, so nothing below it moves.
 */
export function AgentSetup({ skills, llms, skillsUrl }: { skills: number; llms: string; skillsUrl: string }) {
  const { sites, at, hold, stay } = useHero();
  const site = sites[at];
  const options = [
    {
      id: "prompt",
      label: "Prompt",
      what: "prompt" as const,
      text: `Build my ${site.ask} from the some-uiux ${site.title} template. If this project has no components.json, set up shadcn/ui first. Run npx shadcn@latest add ${site.url}, read ${site.guide} for how to use it, then ask me for my copy, photos and colours. Find more parts in ${llms}`,
      hint: "For Claude Code, Cursor, Codex or any agent.",
    },
    { id: "command", label: "Command", what: "command" as const, text: `npx shadcn@latest add ${site.url}`, hint: "Copies the source into a shadcn/ui project." },
    ...(skills > 0 ? [{ id: "skills", label: "Agent skills", what: "command" as const, text: `npx shadcn@latest add ${skillsUrl}`, hint: `${skills} skills that teach your agent the kit.` }] : []),
  ];
  const [tab, setTab] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();
  const current = options[tab];
  const { source, state, copy, said } = useCopy(current.what);

  const pick = (i: number) => {
    const n = (i + options.length) % options.length;
    setTab(n);
    tabs.current[n]?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") pick(tab + 1);
    else if (e.key === "ArrowLeft") pick(tab - 1);
    else if (e.key === "Home") pick(0);
    else if (e.key === "End") pick(options.length - 1);
    else return;
    e.preventDefault();
  };

  return (
    // A press in here means this site is the one: what is being read, selected or copied never changes after it.
    <div {...hold} onPointerDown={stay} className="w-full min-w-0 rounded-[18px] border bg-card/90 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_18px_40px_-28px_rgb(0_0_0/0.3)]">
      <div role="tablist" aria-label="Ways to start" onKeyDown={onKey} className="flex gap-1 px-2 pt-2">
        {options.map((o, i) => (
          <button
            key={o.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${o.id}`}
            aria-selected={i === tab}
            aria-controls={`${base}-panel`}
            tabIndex={i === tab ? 0 : -1}
            onClick={() => setTab(i)}
            className={cn(
              "h-8 flex-none cursor-pointer rounded-[10px] px-3 text-[13px] font-medium whitespace-nowrap transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-11",
              i === tab ? "bg-foreground/[0.07] text-foreground" : "text-muted-foreground hover:text-foreground",
              FOCUS,
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${current.id}`} className="px-4 pt-2 pb-3">
        <p className="h-[66px] overflow-hidden text-[13.5px] leading-[22px] sm:h-[88px]">
          {/* Three or four lines; all of it is copied, read out and selectable. */}
          <code ref={source} className={cn("line-clamp-3 wrap-anywhere sm:line-clamp-4", current.what === "prompt" ? "font-sans" : "font-mono text-[13px]")}>
            {current.text}
          </code>
        </p>
        <div className="mt-2.5 flex items-center justify-between gap-3">
          <span className="min-w-0 text-[12.5px] leading-4 text-muted-foreground">{current.hint}</span>
          <button
            type="button"
            onClick={() => {
              stay();
              void copy(current.text);
            }}
            className={cn(
              "inline-flex h-10 flex-none cursor-pointer items-center gap-2 rounded-full bg-foreground px-4.5 text-[14px] font-medium text-background shadow-[0_10px_26px_-12px_color-mix(in_oklab,var(--su-accent,#7c6cff)_80%,transparent)] transition-transform duration-(--su-dur) ease-(--su-ease-out) active:scale-[0.98] pointer-coarse:h-11",
              FOCUS,
            )}
          >
            <CopyGlyph copied={state === "copied"} className="size-4" />
            {/* Both labels share a cell, so the button keeps its width. */}
            <span className="grid text-left">
              <span className={cn("[grid-area:1/1]", state === "copied" && "invisible")}>Copy {current.what}</span>
              <span aria-hidden={state !== "copied"} className={cn("[grid-area:1/1]", state !== "copied" && "invisible")}>
                Copied
              </span>
            </span>
          </button>
        </div>
        {state === "blocked" && <p className="mt-2 text-[12.5px] text-muted-foreground">{said}</p>}
        <span aria-live="polite" className="sr-only">
          {said}
        </span>
      </div>
    </div>
  );
}
