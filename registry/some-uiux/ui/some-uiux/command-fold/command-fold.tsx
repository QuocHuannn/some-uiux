"use client";
/** @registry name="command-fold" type="ui" title="Command Fold" description="A long shell one-liner laid out for review: one command per line, loops, ifs and groups indented, broken only where the shell allows, so it still runs the same. Switch back to the line as written, copy either." */
// Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/cmdfold @ec26e44: the folding is theirs (fold.ts); the block around it is an original some-uiux design.

import { useId, useMemo, useState, type ReactNode } from "react";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn } from "@/lib/some-uiux/utils";
import { fold } from "./fold";

export { fold } from "./fold";

export type CommandLayout = "folded" | "written";

export interface CommandFoldProps {
  /** The shell command as the agent wrote it. */
  command: string;
  /** Which layout shows (controlled). */
  layout?: CommandLayout;
  /** Default "folded". */
  defaultLayout?: CommandLayout;
  onLayoutChange?: (layout: CommandLayout) => void;
  /** Header text. Default "Command". */
  title?: ReactNode;
  /** One line under the header, e.g. why the agent wants to run it or the working directory. */
  description?: ReactNode;
  /** Fold anything longer than this many lines behind "Show N more lines". Off by default. */
  collapseAfter?: number;
  /** Cap the code at this height and scroll inside it. */
  maxHeight?: number | string;
  /** Controls in the footer, e.g. Approve and Deny. */
  actions?: ReactNode;
  className?: string;
}

const LAYOUTS = [
  { value: "folded", label: "Folded" },
  { value: "written", label: "As written" },
];

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** A shell command laid out one command per line for a person to read before it runs. */
export function CommandFold({ command, layout, defaultLayout = "folded", onLayoutChange, title = "Command", description, collapseAfter, maxHeight, actions, className }: CommandFoldProps) {
  const [own, setOwn] = useState<CommandLayout>(defaultLayout);
  const current = layout ?? own;
  const folded = useMemo(() => fold(command.trim()), [command]);
  const written = command.trim();
  // A command that is already one short line folds to itself: no switch to offer.
  const changes = folded !== written;
  const shown = changes && current === "folded" ? folded : written;
  const lines = shown.split("\n").length;
  const headingId = useId();

  return (
    <section data-slot="command-fold" aria-labelledby={headingId} className={cn("@container min-w-0 overflow-hidden rounded-[14px] border border-border bg-card text-card-foreground", className)}>
      <header className="flex flex-wrap items-start gap-x-3 gap-y-2 px-4 pt-3 pb-2.5">
        <div className="min-w-0 flex-[1_1_14rem]">
          <h3 id={headingId} className="flex items-center gap-2 text-[13.5px] font-medium">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4 flex-none text-muted-foreground">
              <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2" />
              <path d="m4.75 6.25 2 1.75-2 1.75M8.75 10h2.5" />
            </svg>
            {title}
          </h3>
          {description ? <p className="mt-0.5 text-[12.5px] leading-[18px] text-muted-foreground">{description}</p> : null}
        </div>
        {changes ? (
          <SegmentedControl
            aria-label="Command layout"
            size="sm"
            value={shown === folded ? "folded" : "written"}
            onValueChange={(v) => {
              setOwn(v as CommandLayout);
              onLayoutChange?.(v as CommandLayout);
            }}
            options={LAYOUTS}
          />
        ) : null}
      </header>
      <div className="px-3 pb-3">
        <CodeBlock code={shown} language="bash" label={`bash · ${plural(lines, "line")}`} collapseAfter={collapseAfter} maxHeight={maxHeight} aria-label={`${typeof title === "string" ? title : "Command"}, ${shown === folded && changes ? "folded" : "as written"}`} />
      </div>
      {actions ? <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-border px-4 py-2.5">{actions}</footer> : null}
    </section>
  );
}

export default CommandFold;
