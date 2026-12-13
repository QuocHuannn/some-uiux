"use client";
/** @registry name="capability-ladder" type="ui" title="Capability Ladder" description="What an agent team cannot do yet, and how far each gap got on the same four rungs: reuse, install, build, hire. Four segments and a state per gap, and the steps behind it one click away." */

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { RUNG_LABEL, STATE_WORDS, gapStatus, rungsOf, rungsText, type Gap, type GapState, type RungState } from "./ladder-utils";

export { RUNGS, RUNG_LABEL, gapStatus, rungsOf, rungsText } from "./ladder-utils";
export type { Gap, GapState, GapStatus, GapStep, Rung, RungState } from "./ladder-utils";

export interface CapabilityLadderProps {
  gaps: Gap[];
  /** The open gaps by id (controlled). */
  open?: string[];
  /** The gaps open on first render, kept by the block. Default []. */
  defaultOpen?: string[];
  /** Every open or close. */
  onOpenChange?: (open: string[]) => void;
  /** Keep at most one gap open. Default false. */
  single?: boolean;
  /** A line under an open gap's rungs, e.g. why a rung was skipped. */
  note?: (gap: Gap) => ReactNode;
  /** The heading, with the count of gaps and how many are closed. Default "Gaps in progress"; false hides the header. */
  title?: ReactNode | false;
  /** The line under the list. Default: the ladder and installs ask first; false hides it. */
  rule?: ReactNode | false;
  className?: string;
}

const DEFAULT_RULE = "Every gap climbs the same ladder: reuse what the team has, install a tool, build one, then hire a bot. Installs always ask you first.";

/* ── Icons ── */

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const Cross = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="size-3">
    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
  </svg>
);
const Dash = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="size-3">
    <path d="M4.5 8h7" />
  </svg>
);
const Clock = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3">
    <circle cx="8" cy="8" r="5.75" />
    <path d="M8 5v3.25l2 1.25" />
  </svg>
);
const Chevron = ({ open }: { open: boolean }) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", open && "rotate-180")}
  >
    <path d="M4 6l4 4 4-4" />
  </svg>
);

/** The Agent Plan step marker: spinner, check, dash, cross, a clock while it waits on you, a ringed dot while not reached. */
function Marker({ state, small }: { state: RungState; small?: boolean }) {
  const box = cn("grid shrink-0 place-items-center rounded-full", small ? "size-4" : "size-5");
  if (state === "active")
    return (
      <span className={cn(box, "text-foreground")}>
        <Spinner label="" className={small ? "size-3" : "size-3.5"} />
      </span>
    );
  if (state === "done") return <span className={cn(box, "bg-emerald-500/12 text-emerald-600 dark:bg-emerald-400/14 dark:text-emerald-400")}><Check /></span>;
  if (state === "failed") return <span className={cn(box, "bg-red-500/12 text-red-600 dark:bg-red-400/14 dark:text-red-400")}><Cross /></span>;
  if (state === "waiting") return <span className={cn(box, "bg-amber-500/12 text-amber-700 dark:bg-amber-400/14 dark:text-amber-300")}><Clock /></span>;
  if (state === "skipped") return <span className={cn(box, "text-muted-foreground/70")}><Dash /></span>;
  return (
    <span className={cn(box, "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]")}>
      <span className="size-1 rounded-full bg-muted-foreground" />
    </span>
  );
}

const GAP_MARKER: Record<GapState, RungState> = { working: "active", "needs-you": "waiting", closed: "done", stuck: "failed", queued: "pending" };

const SEGMENT: Record<RungState, string> = {
  done: "bg-emerald-500",
  skipped: "bg-muted-foreground/35",
  active: "bg-foreground",
  waiting: "bg-amber-500",
  failed: "bg-red-500",
  pending: "bg-muted",
};

const LABEL_TONE: Record<GapState, string> = {
  working: "text-muted-foreground",
  "needs-you": "text-amber-700 dark:text-amber-300",
  closed: "text-muted-foreground",
  stuck: "text-red-600 dark:text-red-400",
  queued: "text-muted-foreground",
};

/** What an agent team cannot do yet: each gap on the four rungs reuse, install, build, hire, with its steps one click away. */
export function CapabilityLadder({ gaps, open: openProp, defaultOpen = [], onOpenChange, single = false, note, title = "Gaps in progress", rule = DEFAULT_RULE, className }: CapabilityLadderProps) {
  const uid = useId();
  const [kept, setKept] = useState<string[]>(defaultOpen);
  const raw = openProp ?? kept;
  // With `single`, only the first open gap stays open (a list that was opened before the switch folds to one).
  const open = single ? raw.slice(0, 1) : raw;
  const closed = gaps.filter((g) => gapStatus(g).state === "closed").length;

  const toggle = (id: string) => {
    const next = open.includes(id) ? open.filter((o) => o !== id) : single ? [id] : [...open, id];
    if (openProp === undefined) setKept(next);
    onOpenChange?.(next);
  };

  return (
    <section className={cn("@container flex flex-col gap-3", className)}>
      <MotionStyle />
      {title !== false && (
        <div className="flex items-baseline gap-3">
          <h3 className="min-w-0 flex-1 text-[15px] font-semibold text-foreground">{title}</h3>
          <p className="shrink-0 text-[12.5px] text-muted-foreground tabular-nums">
            {gaps.length} {gaps.length === 1 ? "gap" : "gaps"} · {closed} closed
          </p>
        </div>
      )}
      <ul className="overflow-hidden rounded-[16px] border border-border bg-card">
        {gaps.map((gap) => {
          const status = gapStatus(gap);
          const rungs = rungsOf(gap);
          const isOpen = open.includes(gap.id);
          const panel = `${uid}-${gap.id}`;
          const extra = note?.(gap);
          return (
            <li key={gap.id} className="border-b border-border last:border-b-0">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panel}
                onClick={() => toggle(gap.id)}
                className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid pointer-coarse:min-h-11"
              >
                <Marker state={GAP_MARKER[status.state]} />
                <span className="flex min-w-0 flex-1 flex-col items-start gap-1 @md:flex-row @md:items-center @md:gap-3">
                  <span className="min-w-0 flex-1 self-stretch text-[14px] font-medium text-foreground @md:self-auto">{gap.title}</span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="flex items-center gap-[3px]" aria-hidden="true">
                      {rungs.map((s) => (
                        <span key={s.rung} className={cn("h-1 w-3.5 rounded-full transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", SEGMENT[s.state])} />
                      ))}
                    </span>
                    <span className={cn("text-[12.5px] @md:w-[120px]", LABEL_TONE[status.state])}>{status.label}</span>
                  </span>
                </span>
                <span className="sr-only">. {rungsText(gap)}</span>
                <Chevron open={isOpen} />
              </button>
              <Fold open={isOpen}>
                <div id={panel} className="px-4 pt-0.5 pb-3.5">
                  <ol className="rounded-xl bg-muted/50 px-3.5 py-1.5 dark:bg-muted/40">
                    {rungs.map((s, i) => {
                      const loud = s.state === "active" || s.state === "waiting";
                      return (
                        <li key={s.rung} className="relative flex items-center gap-3 py-2">
                          {i < rungs.length - 1 && <span aria-hidden="true" className="absolute top-[calc(50%+11px)] bottom-[calc(11px-50%)] left-2 w-px bg-border" />}
                          <Marker state={s.state} small />
                          <span className={cn("min-w-0 flex-1 text-[13px]", loud ? "text-foreground" : "text-muted-foreground")}>
                            {s.text ?? (s.state === "pending" ? "Not reached" : null)}
                            <span className="sr-only">, {STATE_WORDS[s.state]}</span>
                          </span>
                          <span className={cn("shrink-0 font-mono text-[11.5px]", s.state === "pending" ? "text-muted-foreground" : "text-foreground/70")}>{RUNG_LABEL[s.rung]}</span>
                        </li>
                      );
                    })}
                  </ol>
                  {extra != null && extra !== false && <p className="px-0.5 pt-2.5 text-[12px] text-muted-foreground">{extra}</p>}
                </div>
              </Fold>
            </li>
          );
        })}
      </ul>
      {rule !== false && <p className="text-[12.5px] leading-[19px] text-muted-foreground">{rule}</p>}
    </section>
  );
}

export default CapabilityLadder;
