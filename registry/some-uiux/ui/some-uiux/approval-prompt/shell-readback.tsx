"use client";
/** @registry part-of="approval-prompt" */
import { useId, useMemo } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { readShell, type ShellLevel } from "./shell-reading";

export interface ShellReadbackProps {
  /** The command, as it would be typed in a shell. It is only read, never run. */
  command: string;
  /** The words around the steps, for another tone. The steps themselves are in English. */
  labels?: Partial<ShellReadbackLabels>;
  className?: string;
}

export interface ShellReadbackLabels {
  title: string;
  /** The mark when a step destroys something, sends something out or runs code nobody has read. */
  danger: string;
  /** The mark when part of the command was not understood. */
  unknown: string;
  /** Under the steps. */
  note: string;
}

export const SHELL_READBACK_LABELS: ShellReadbackLabels = {
  title: "In plain words",
  danger: "Look closely",
  unknown: "Not fully understood",
  note: "Worked out from the text of the command. Nothing was run to check it.",
};

const ICON: Record<ShellLevel, { d: string; tone: string }> = {
  reads: { d: "M1.75 8S4 3.75 8 3.75 14.25 8 14.25 8 12 12.25 8 12.25 1.75 8 1.75 8ZM8 9.75a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5Z", tone: "text-muted-foreground" },
  changes: { d: "m10.5 3 2.5 2.5-7.25 7.25-3.25.75.75-3.25L10.5 3Z", tone: "text-muted-foreground" },
  danger: { d: "M8 2.25 14.25 13.5H1.75L8 2.25ZM8 6.5v3M8 11.5v.01", tone: "text-red-600 dark:text-red-400" },
  unknown: { d: "M8 14.25a6.25 6.25 0 1 0 0-12.5 6.25 6.25 0 0 0 0 12.5ZM6.25 6.25a1.75 1.75 0 1 1 2.6 1.5c-.6.35-.85.7-.85 1.25M8 11.25v.01", tone: "text-amber-700 dark:text-amber-400" },
};

const Icon = ({ level }: { level: ShellLevel }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("mt-[2.5px] size-3.5 flex-none", ICON[level].tone)}>
    <path d={ICON[level].d} />
  </svg>
);

/**
 * What a shell command would do, one line per step, in the order they run. Steps that destroy, send out or run unseen code
 * are marked, and so is every part the reader does not understand. It never says a command is safe: no mark means only
 * that nothing on the list matched.
 */
export function ShellReadback({ command, labels: labelsProp, className }: ShellReadbackProps) {
  const labels = { ...SHELL_READBACK_LABELS, ...labelsProp };
  const titleId = useId();
  const { steps, level, complete } = useMemo(() => readShell(command), [command]);
  return (
    <section aria-labelledby={titleId} data-level={level} className={cn("mx-4 mb-3.5 grid gap-2 text-[13px] leading-5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h4 id={titleId} className="text-[12px] font-medium text-muted-foreground">
          {labels.title}
        </h4>
        <span className="flex flex-wrap gap-1.5 text-[11.5px] font-medium">
          {level === "danger" && <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-red-700 dark:text-red-300">{labels.danger}</span>}
          {!complete && <span className="rounded-full bg-amber-500/12 px-2 py-0.5 text-amber-800 dark:text-amber-300">{labels.unknown}</span>}
        </span>
      </div>
      <ol className="grid gap-1.5">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-2">
            <Icon level={s.level} />
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {s.level === "danger" && <span className="sr-only">{labels.danger}: </span>}
              {s.says}
              {s.unread && <span className="block text-[12.5px] text-amber-800 dark:text-amber-300">{s.unread}</span>}
            </span>
          </li>
        ))}
      </ol>
      <p className="text-[12px] text-muted-foreground">{labels.note}</p>
    </section>
  );
}

export default ShellReadback;
