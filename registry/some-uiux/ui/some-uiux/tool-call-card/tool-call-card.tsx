"use client";
/** @registry name="tool-call-card" type="ui" title="Tool call card" description="One call in detail: status and duration, input, output or error as highlighted JSON, retry." */

/**
 * ToolCallCard: one tool call. By default a single quiet row (icon, tool name, what it did, timer, status)
 * that folds open, on a muted surface, to the arguments and the result, with copy, "Show more" for long
 * results and Retry next to the error. variant="card" is the standalone view with who called whom on top.
 *
 * ToolCallGroup sums several calls up in one line ("Used 3 tools · 1 failed · 2.7s") and folds open to
 * the calls; a failure opens it, and the failed call, by itself.
 *
 * Opt-in approvals: a call marked `approval={{ state: "pending" }}` has not run yet. Its row says Needs approval,
 * explains under the title what approving it would do, and offers Deny and Approve in place; "denied" marks a call
 * the person turned down, so it never ran.
 *
 * Opt-in `sedEdits`: an in-place sed in the arguments (`sed -i 's/old/new/g' src/a.ts`) also shows as find → replace,
 * per file, above them; reading the command is adapted from assistant-ui (sed-edits.ts).
 */
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import type { Actor, Span } from "@/lib/some-uiux/types";
import { useAgentSnapshot, type AgentRun } from "@/lib/some-uiux/run";
import { CodeBlock } from "../code-block/code-block";
import { actorColors, rootAgent } from "@/lib/some-uiux/status";
import { actorIcon } from "@/lib/some-uiux/icons/actor-icon";
import { toolIcon } from "@/lib/some-uiux/icons/tool-icons";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle, usePlay } from "@/lib/some-uiux/motion";
import { sedEditsIn, type SedEdit, type Substitution } from "./sed-edits";

/* ── Pure helpers (exported for tests) ── */

export type CallStatus = "running" | "success" | "failure";

export const callStatus = (span: Pick<Span, "outcome">): CallStatus => (span.outcome === "failure" ? "failure" : span.outcome ? "success" : "running");

/**
 * Marks a call that waits on a person before running. "pending": waiting for Approve or Deny (the span has no outcome
 * yet); "denied": the person said no and the call never ran. `note` says what approving it does ("Texts the clinic
 * from your number").
 */
export interface ToolCallApproval {
  state: "pending" | "denied";
  note?: string;
}

/** What a row shows: the call's own status, or where it stands on an approval. */
type RowStatus = CallStatus | "approval" | "denied";

/** 420 -> "420ms", 2712 -> "2.7s", 74000 -> "1m 14s". */
export function formatMs(ms: number): string {
  const v = Math.max(0, ms);
  if (v < 1000) return `${Math.round(v)}ms`;
  if (v < 60_000) return `${(v / 1000).toFixed(1)}s`;
  const m = Math.floor(v / 60_000);
  return `${m}m ${Math.round((v % 60_000) / 1000)}s`;
}

export const callMs = (span: Pick<Span, "startedAt" | "endedAt">, now: number) => (span.endedAt ?? now) - span.startedAt;

export interface GroupSummary {
  count: number;
  running: number;
  failed: number;
  /** Calls waiting for Approve or Deny (with `approvals`). */
  waiting: number;
  /** Calls the person denied (with `approvals`). */
  denied: number;
  /** Wall time from the first start to the last end (or now while running). Calls that never ran do not count. */
  ms: number;
  text: string;
}

/**
 * "Used 3 tools · 1 failed · 2.7s", or "Using tools · 2 of 3 done" while something runs. With `approvals`, a call
 * waiting for a person reads "Waiting for approval · 2 of 3 done" and denied calls add "1 denied".
 */
export function groupSummary(spans: Pick<Span, "id" | "startedAt" | "endedAt" | "outcome">[], now: number, approvals?: Record<string, ToolCallApproval>): GroupSummary {
  const count = spans.length;
  const state = (s: Pick<Span, "id">) => approvals?.[s.id]?.state;
  const waiting = spans.filter((s) => state(s) === "pending").length;
  const denied = spans.filter((s) => state(s) === "denied").length;
  const ran = spans.filter((s) => !state(s));
  const running = ran.filter((s) => !s.outcome).length;
  const failed = ran.filter((s) => s.outcome === "failure").length;
  const start = Math.min(...ran.map((s) => s.startedAt));
  const end = Math.max(...ran.map((s) => s.endedAt ?? now));
  const ms = ran.length ? end - start : 0;
  const tools = `${count} ${count === 1 ? "tool" : "tools"}`;
  const settled = ran.length - running;
  const parts = running ? [`Using ${tools}`, `${settled} of ${count} done`] : waiting ? ["Waiting for approval", `${settled} of ${count} done`] : [`Used ${tools}`];
  if (failed) parts.push(`${failed} failed`);
  if (denied) parts.push(`${denied} denied`);
  if (!running && !waiting && ran.length) parts.push(formatMs(ms));
  return { count, running, failed, waiting, denied, ms, text: parts.join(" · ") };
}

/** Text to copy: strings as they are, everything else as pretty JSON. */
export const copyText = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v, null, 2));

/** The shell command in a call's input: the input itself when it is a string, else its `command` or `cmd` string. */
export function commandOf(input: unknown): string | undefined {
  if (typeof input === "string") return input;
  if (typeof input !== "object" || input === null) return undefined;
  const { command, cmd } = input as { command?: unknown; cmd?: unknown };
  return typeof command === "string" ? command : typeof cmd === "string" ? cmd : undefined;
}

/** A substitution's flags in words, for screen readers: "every match", "any case", "match 2". */
export function flagWords(flags: string): string {
  const words: string[] = [];
  if (flags.includes("g")) words.push("every match");
  if (/[iI]/.test(flags)) words.push("any case");
  const nth = /\d+/.exec(flags)?.[0];
  if (nth) words.push(`match ${nth}`);
  return words.join(", ");
}

/* ── Bits ── */

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Spinner = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-3.5 animate-spin [animation-duration:1s] motion-reduce:animate-none">
    <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity=".25" strokeWidth="1.8" />
    <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
const Check = () => (
  <svg {...S} strokeWidth={1.9} className="size-3.5">
    <path d="m3.5 8.5 3 3 6-7" pathLength={1} className="su-m-stroke" />
  </svg>
);
const Cross = () => (
  <svg {...S} className="size-3.5">
    <circle cx="8" cy="8" r="6" />
    <path d="m6 6 4 4m0-4-4 4" pathLength={1} className="su-m-stroke" />
  </svg>
);
const Chevron = ({ open }: { open: boolean }) => (
  <svg {...S} className={cn("size-3.5 flex-none text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-inout) motion-reduce:transition-none", open && "rotate-90")}>
    <path d="m6 4 4 4-4 4" />
  </svg>
);
const Shield = () => (
  <svg {...S} className="size-3.5">
    <path d="M8 1.8 3 3.6v4.1c0 3 2.1 5.4 5 6.5 2.9-1.1 5-3.5 5-6.5V3.6L8 1.8Z" />
    <path d="M8 5.2v3.2M8 10.6v.1" />
  </svg>
);
const Ban = () => (
  <svg {...S} className="size-3.5">
    <circle cx="8" cy="8" r="6" />
    <path d="m3.8 12.2 8.4-8.4" />
  </svg>
);
const Wrench = () => (
  <svg {...S}>
    <path d="M10.2 2.6a3.2 3.2 0 0 0-3.9 4.1L2.6 10.4a1.4 1.4 0 0 0 2 2l3.7-3.7a3.2 3.2 0 0 0 4.1-3.9l-1.9 1.9-1.6-.4-.4-1.6 1.7-2.1Z" />
  </svg>
);

/**
 * The status glyph. Only a real change plays (su-motion): a call that finishes draws its check, a call that fails
 * shakes once and draws the X. First render, the running clock and re-renders with the same status stay still.
 */
function StatusMark({ status }: { status: RowStatus }) {
  const play = usePlay(status, (_, next) => (next === "success" ? "draw" : next === "failure" ? "shake" : undefined));
  if (status === "approval")
    return (
      <span key={status} className="flex flex-none items-center gap-1 text-[12.5px] text-amber-700 dark:text-amber-400">
        <span className="flex" aria-hidden="true">
          <Shield />
        </span>
        <span className="hidden min-[440px]:inline">Needs approval</span>
        <span className="sr-only min-[440px]:hidden">Needs approval</span>
      </span>
    );
  if (status === "denied")
    return (
      <span key={status} className="flex flex-none items-center gap-1 text-[12.5px] text-muted-foreground">
        <span className="flex" aria-hidden="true">
          <Ban />
        </span>
        Denied
      </span>
    );
  if (status === "running")
    return (
      <span key={status} className="flex flex-none text-[color:var(--su-accent,var(--primary))]" role="img" aria-label="Running">
        <Spinner />
      </span>
    );
  if (status === "success")
    return (
      <span key={status} data-su-m={play} className="flex flex-none text-emerald-600 dark:text-emerald-400" role="img" aria-label="Done">
        <Check />
      </span>
    );
  return (
    <span key={status} className="flex flex-none items-center gap-1 text-[12.5px] text-muted-foreground">
      <span data-su-m={play} className="flex text-red-600 dark:text-red-400" aria-hidden="true">
        <Cross />
      </span>
      Failed
    </span>
  );
}

/** Ticks once a second while `on` (the running time shows whole seconds); a fixed `now` wins (tests, screenshots). */
function useClock(on: boolean, fixed?: number): number | null {
  const [t, setT] = useState<number | null>(null);
  useEffect(() => {
    if (!on || fixed !== undefined) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- resyncs the clock the moment it starts; Date.now cannot run during render
    setT(Date.now());
    const id = setInterval(() => setT(Date.now()), 1000);
    return () => clearInterval(id);
  }, [on, fixed]);
  return fixed ?? t;
}

/** A labelled value on the detail surface: a flush Code Block (JSON colours, copy, fold past `max` px worth of lines). */
function Block({ label, value, max, waiting }: { label: string; value: unknown; max: number; waiting?: string }) {
  if (value === undefined) {
    return (
      <div className="min-w-0">
        <div className="flex h-6 items-center text-[12px] font-medium text-muted-foreground">{label}</div>
        <p className="text-[12.5px] text-muted-foreground">{waiting ?? "Nothing"}</p>
      </div>
    );
  }
  return (
    <CodeBlock
      flush
      code={copyText(value)}
      language={typeof value === "string" ? undefined : "json"}
      label={label}
      wrapToggle={false}
      collapseAfter={Math.max(4, Math.floor(max / 20))}
      className="min-w-0 [&_figcaption]:min-h-6 [&_figcaption]:border-b-0 [&_figcaption]:py-0 [&_figcaption]:pr-0 [&_figcaption]:pl-0 [&_figcaption_span]:text-[12px] [&_figcaption_button]:h-6 [&_figcaption_button]:px-1.5 [&_pre]:py-0! [&_pre]:leading-[1.6]! [&_[data-line]]:min-h-[1.6em]! [&_[data-line]]:px-0!"
    />
  );
}

function SubstitutionRow({ sub }: { sub: Substitution }) {
  const removes = sub.replace === "";
  // Isolated, so a bidi control character in the command cannot reorder the arrow, the other side or the flags.
  const chip = "rounded-[3px] px-1 whitespace-pre-wrap [overflow-wrap:anywhere] [box-decoration-break:clone] [unicode-bidi:isolate]";
  return (
    <li className="min-w-0 font-mono text-[12.5px] leading-5">
      <span className="sr-only">{removes ? "Delete " : "Replace "}</span>
      <del className={cn(chip, "bg-red-500/[0.1] text-red-700 decoration-red-700/45 dark:bg-red-400/[0.12] dark:text-red-400 dark:decoration-red-400/45")}>{sub.find}</del>
      {!removes && (
        <>
          <span aria-hidden="true" className="px-1.5 text-muted-foreground">
            →
          </span>
          <span className="sr-only"> with </span>
          <ins className={cn(chip, "bg-emerald-500/[0.12] text-emerald-700 no-underline dark:bg-emerald-400/[0.14] dark:text-emerald-400")}>{sub.replace}</ins>
        </>
      )}
      {sub.flags && (
        <span className="ml-1.5 text-[11px] text-muted-foreground">
          <span aria-hidden="true">{sub.flags}</span>
          <span className="sr-only">, {flagWords(sub.flags)}</span>
        </span>
      )}
    </li>
  );
}

/** The in-place sed edits of a call, per sed: its files, then each find → replace. */
function SedEdits({ edits, pending }: { edits: SedEdit[]; pending: boolean }) {
  return (
    <div className="min-w-0">
      <div className="flex h-6 items-center text-[12px] font-medium text-muted-foreground">{pending ? "Would find and replace" : "Find and replace"}</div>
      <ul className="flex flex-col gap-2.5">
        {edits.map((edit, i) => (
          <li key={i} className="flex min-w-0 flex-col gap-1">
            {edit.files.length > 0 && (
              <p className="font-mono text-[12px] leading-5 text-muted-foreground [overflow-wrap:anywhere]">
                <span className="sr-only">In </span>
                {edit.files.join(" ")}
              </p>
            )}
            <ul className="flex flex-col gap-1">
              {edit.substitutions.map((sub, k) => (
                <SubstitutionRow key={k} sub={sub} />
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── ToolCallCard ── */

export interface ToolCallCardProps {
  /** The span to show. Or pass `run` + `spanId` to follow it live. */
  span?: Span;
  run?: AgentRun;
  spanId?: string;
  /** Used for names and icons when no run is given. */
  actors?: Actor[];
  /** "line" (default): one quiet row that folds open, for chat threads and lists. "card": standalone, with who called whom. */
  variant?: "line" | "card";
  /** Tool name in mono. Default: the called actor's label. */
  name?: string;
  /** 16px icon. Default: the tool's logo, else a wrench. */
  icon?: ReactNode;
  /** Open state (controlled). */
  open?: boolean;
  /** First open state. Default: open when the call failed (line), always open (card). */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Shows Retry next to the error on failed calls. */
  onRetry?: (span: Span) => void;
  /** Arguments and result taller than this (px) are capped with "Show more". Default 220. */
  maxHeight?: number;
  /** Fixes the clock (tests, screenshots). */
  now?: number;
  /** Opt-in: the call waits for a person ("pending": Deny and Approve in the row) or was turned down ("denied"). */
  approval?: ToolCallApproval;
  /**
   * Deny or Approve on a pending call. Approved: start the call (end the span when it finishes) and drop its
   * approval. Denied: set its approval to { state: "denied" }.
   */
  onDecision?: (span: Span, decision: "approved" | "denied") => void;
  /**
   * Opt-in: an in-place sed in the arguments (the input string, or its `command` or `cmd`) also shows as find → replace,
   * per file, above them. Not shown when the call failed or was denied, since the files did not change.
   */
  sedEdits?: boolean;
  className?: string;
}

/** Inside a ToolCallGroup: rows run edge to edge on hairlines. */
const InGroup = createContext(false);

/**
 * Shared columns: the tool name gets a fixed width so every summary, and the open detail, starts at the same x.
 * Row: 12px padding + 16px icon + 8px gap + name + 8px gap. Phones drop the name column (the icon and title keep it).
 */
const COLS = "[--tc-name:6.5rem] sm:[--tc-name:8.5rem] [--tc-surface:color-mix(in_srgb,var(--muted)_55%,var(--card))]";
const INDENT = "pl-9 sm:pl-[calc(44px+var(--tc-name))]";

/**
 * The approval strip of a pending call: what approving it does, then Deny and Approve. Both buttons leave with the
 * strip, so a press first moves focus to `home` (the row's own button, or the card) and says the choice out loud.
 */
function ApprovalBar({ note, name, live, onDecide, home, className }: { note?: string; name: string; live: boolean; onDecide: (decision: "approved" | "denied") => void; home: () => HTMLElement | null; className?: string }) {
  const decide = (decision: "approved" | "denied") => {
    if (!live) return;
    home()?.focus({ preventScroll: true });
    onDecide(decision);
  };
  const btn = "inline-flex h-7 items-center justify-center rounded-md px-2.5 text-[12.5px] font-medium transition-[background-color,transform] duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.97] motion-reduce:active:scale-100";
  return (
    // While it folds away after a decision it is inert: nothing in it can be pressed or focused twice.
    <div inert={!live} className={cn("flex flex-wrap items-center gap-x-3 gap-y-2", className)}>
      {note && <p className="min-w-0 flex-[1_1_14rem] text-[12.5px] leading-5 text-muted-foreground [overflow-wrap:anywhere]">{note}</p>}
      <div className="ml-auto flex flex-none items-center gap-1.5">
        <button type="button" aria-label={`Deny: ${name}`} onClick={() => decide("denied")} className={cn(btn, "border border-border bg-card text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted", focusRing)}>
          Deny
        </button>
        <button type="button" aria-label={`Approve: ${name}`} onClick={() => decide("approved")} className={cn(btn, "bg-primary text-primary-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary/90", focusRing)}>
          Approve
        </button>
      </div>
    </div>
  );
}

/** One tool call: a row that folds open to arguments, result and error, or a standalone card. */
export function ToolCallCard({
  span: spanProp,
  run,
  spanId,
  actors: actorsProp,
  variant = "line",
  name,
  icon,
  open: openProp,
  defaultOpen,
  onOpenChange,
  onRetry,
  maxHeight = 220,
  now: nowProp,
  approval,
  onDecision,
  sedEdits = false,
  className,
}: ToolCallCardProps) {
  const grouped = useContext(InGroup);
  const snap = useAgentSnapshot(run);
  const span = spanProp ?? snap?.spans.find((s) => s.id === spanId);
  const actors = snap?.actors ?? actorsProp ?? [];
  const status: RowStatus = !span ? "running" : approval?.state === "pending" ? "approval" : approval?.state === "denied" ? "denied" : callStatus(span);
  const now = useClock(!!span && status === "running", nowProp);
  const card = variant === "card";
  const [own, setOwn] = useState<boolean | null>(defaultOpen ?? null);
  const panelId = useId();
  const homeRef = useRef<HTMLElement | null>(null);
  // Said once per press: the strip leaves with the decision, so the row tells a screen reader what happened.
  const [said, setSaid] = useState("");
  // The strip keeps its last note while it folds away after the approval is dropped.
  const [note, setNote] = useState(approval?.note);
  if (approval?.note && approval.note !== note) setNote(approval.note);
  // A card that ever asked keeps tabIndex -1, so focus handed to it on a decision stays when the approval is dropped.
  // Cards without approvals stay out of click focus, as before.
  const [asked, setAsked] = useState(Boolean(approval));
  if (approval && !asked) setAsked(true);
  // Read once per command, not on every tick of a running call's clock.
  const command = span && sedEdits && status !== "failure" && status !== "denied" ? commandOf(span.input) : undefined;
  const edits = useMemo(() => (command ? sedEditsIn(command) : []), [command]);

  if (!span) {
    return (
      <div className={cn("rounded-xl border border-border border-dashed bg-card px-4 py-6 text-center text-[13px] text-muted-foreground", className)}>
        Select a call to see its details.
      </div>
    );
  }

  const failed = status === "failure";
  const asking = status === "approval";
  const unrun = asking || status === "denied";
  // Uncontrolled and untouched: failures open by themselves (cards are always open).
  const open = openProp ?? own ?? (card || failed);
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setOwn(v);
    onOpenChange?.(v);
  };
  const to = actors.find((a) => a.id === span.to);
  const toolName = name ?? to?.label ?? span.to;
  const mark = icon ?? (to ? actorIcon(to) : toolIcon(toolName)) ?? <Wrench />;
  const elapsed = callMs(span, now ?? span.startedAt);
  // Running: whole seconds, so one render a second is enough. Finished: the exact time. Blank until the clock mounts.
  // A call that has not run (waiting for approval, or denied) has no time.
  const time = unrun ? "" : span.endedAt === undefined && now === null ? "" : span.endedAt === undefined && elapsed >= 1000 && elapsed < 60_000 ? `${Math.floor(elapsed / 1000)}s` : formatMs(elapsed);
  const what = span.summary ?? toolName;
  const bar = (
    <ApprovalBar
      note={note}
      name={what}
      live={asking}
      home={() => homeRef.current}
      onDecide={(decision) => {
        setSaid(`${decision === "approved" ? "Approved" : "Denied"}: ${what}`);
        onDecision?.(span, decision);
      }}
      className={card ? "border-t px-4 py-3" : cn("pr-3 pb-2.5", INDENT)}
    />
  );
  const live = (
    <span aria-live="polite" className="sr-only">
      {said}
    </span>
  );

  const detail = (
    <div className="flex flex-col gap-3">
      {failed && (
        <p role="alert" className="text-[13px] leading-5 text-foreground [overflow-wrap:anywhere]">
          {span.error ?? "The call failed."}
          {onRetry && (
            <>
              {" "}
              <button
                type="button"
                onClick={() => onRetry(span)}
                aria-label={`Retry ${toolName}`}
                className={cn("inline-block rounded-sm font-medium text-[color:var(--su-accent,var(--primary))] underline-offset-2 transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.97] [@media(hover:hover)_and_(pointer:fine)]:hover:underline", focusRing)}
              >
                Retry
              </button>
            </>
          )}
        </p>
      )}
      {edits.length > 0 && <SedEdits edits={edits} pending={asking} />}
      {span.input !== undefined && <Block label="Arguments" value={span.input} max={maxHeight} />}
      {(span.output !== undefined || !failed) && (
        <Block label="Result" value={span.output} max={maxHeight} waiting={asking ? "Runs once you approve it" : status === "denied" ? "Not run: the call was denied" : status === "running" ? "Waiting for the result…" : "No result"} />
      )}
    </div>
  );

  if (!card) {
    return (
      <div className={cn("min-w-0", COLS, className)} data-status={status}>
        <MotionStyle />
        <button
          ref={(el) => {
            homeRef.current = el;
          }}
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls={panelId}
          className={cn(
            "flex w-full min-w-0 items-center gap-2 px-3 py-2 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted/50",
            !grouped && (open ? "rounded-t-lg" : "rounded-lg"),
            open && "bg-[var(--tc-surface)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--tc-surface)]",
            grouped ? "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70" : focusRing,
          )}
        >
          <span aria-hidden="true" className="grid size-4 flex-none place-items-center text-[11px] font-semibold text-muted-foreground [&>*]:size-full [&_svg]:size-full">
            {mark}
          </span>
          <span className="hidden w-[var(--tc-name)] flex-none truncate font-mono sm:block text-[12.5px] text-muted-foreground" title={toolName}>
            {toolName}
          </span>
          <span className={cn("min-w-0 flex-1 truncate text-[13px]", status === "denied" ? "text-muted-foreground" : "text-foreground")} title={span.summary ? `${toolName}: ${span.summary}` : toolName}>
            {what}
          </span>
          {!unrun && <span className="flex-none text-[12.5px] text-muted-foreground tabular-nums">{time}</span>}
          <StatusMark status={status} />
        </button>
        <Fold open={asking}>{bar}</Fold>
        {asked && live}
        <Fold open={open}>
          <div id={panelId} className={cn("bg-[var(--tc-surface)] pt-1 pr-3 pb-3", INDENT, !grouped && "rounded-b-lg")}>
            {detail}
          </div>
        </Fold>
      </div>
    );
  }

  /* Standalone card: who called whom on top, then the same detail. */
  const colors = actorColors(actors);
  const root = rootAgent(actors);
  const from = actors.find((a) => a.id === span.from);
  const who = (a: Actor | undefined, id: string) => (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <span
        aria-hidden="true"
        style={{ ["--hue" as string]: colors.get(id) ?? "var(--muted-foreground)" }}
        className="grid size-6 flex-none place-items-center rounded-md bg-muted/60 text-[11px] font-semibold text-[var(--hue)]"
      >
        <span className="grid size-[70%] place-items-center [&>svg]:size-full">{a ? actorIcon(a, a === root) : "?"}</span>
      </span>
      <span className="truncate font-medium">{a?.label ?? id}</span>
    </span>
  );
  return (
    <article
      className={cn(
        "overflow-hidden rounded-2xl border bg-card text-card-foreground",
        "shadow-[0_1px_2px_rgb(0_0_0/0.04),inset_0_1px_0_color-mix(in_srgb,white_4%,transparent)]",
        COLS,
        className,
      )}
      aria-label={`Call from ${from?.label ?? span.from} to ${to?.label ?? span.to}`}
      data-status={status}
      ref={(el) => {
        homeRef.current = el;
      }}
      tabIndex={asked ? -1 : undefined}
    >
      <MotionStyle />
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 pt-3.5 pb-3">
        <div className="flex min-w-0 flex-1 items-center gap-2 text-[14px]">
          {who(from, span.from)}
          <span className="flex-none text-muted-foreground" aria-label="to">
            →
          </span>
          {who(to, span.to)}
        </div>
        <span className="flex flex-none items-center gap-2 text-[12.5px] text-muted-foreground tabular-nums">
          {time}
          <StatusMark status={status} />
        </span>
        {span.summary && <p className="basis-full line-clamp-2 text-[13px] leading-snug text-foreground [overflow-wrap:anywhere]">{span.summary}</p>}
      </header>
      <Fold open={asking}>{bar}</Fold>
      {asked && live}
      <div className="border-t bg-[var(--tc-surface)] px-4 pt-2.5 pb-4">{detail}</div>
    </article>
  );
}

/* ── ToolCallGroup ── */

export interface ToolCallGroupProps {
  /** The calls, in order. Or pass `run` (+ `spanIds`) to follow them live. */
  spans?: Span[];
  run?: AgentRun;
  /** Which spans of the run; default: all of them. */
  spanIds?: string[];
  actors?: Actor[];
  /** Header while nothing runs. Default: "Used N tools · 1 failed · 2.7s". */
  label?: ReactNode;
  open?: boolean;
  /** Default: closed, or open when a call failed. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onRetry?: (span: Span) => void;
  maxHeight?: number;
  now?: number;
  /** Opt-in approvals by span id: "pending" rows show Deny and Approve, "denied" rows say the call never ran. */
  approvals?: Record<string, ToolCallApproval>;
  onDecision?: (span: Span, decision: "approved" | "denied") => void;
  /** Opt-in: each row shows an in-place sed in its arguments as find → replace (see ToolCallCard). */
  sedEdits?: boolean;
  className?: string;
}

/** Several calls summed up in one line; folds open to one row per call. The only container. */
export function ToolCallGroup({
  spans: spansProp,
  run,
  spanIds,
  actors: actorsProp,
  label,
  open: openProp,
  defaultOpen,
  onOpenChange,
  onRetry,
  maxHeight,
  now: nowProp,
  approvals,
  onDecision,
  sedEdits,
  className,
}: ToolCallGroupProps) {
  const snap = useAgentSnapshot(run);
  const all = spansProp ?? snap?.spans ?? [];
  const spans = spanIds ? all.filter((s) => spanIds.includes(s.id)) : all;
  const actors = snap?.actors ?? actorsProp ?? [];
  const anyRunning = spans.some((s) => !s.outcome && !approvals?.[s.id]);
  const now = useClock(anyRunning, nowProp);
  // Before the clock mounts only running spans lack an end, and the running summary does not show a duration.
  const sum = groupSummary(spans, now ?? 0, approvals);
  const [own, setOwn] = useState<boolean | null>(defaultOpen ?? null);
  // Untouched: a pending approval unfolds the group, which stays unfolded after the choice (focus sits on that row by
  // then); a failure unfolds it while it lasts.
  if (own === null && openProp === undefined && sum.waiting > 0) setOwn(true);
  const open = openProp ?? own ?? sum.failed > 0;
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setOwn(v);
    onOpenChange?.(v);
  };
  const panelId = useId();
  if (!spans.length) return null;
  const status: RowStatus = sum.running ? "running" : sum.waiting ? "approval" : sum.failed ? "failure" : "success";
  const [head, ...rest] = sum.text.split(" · ");

  return (
    <div
      className={cn(
        "min-w-0 overflow-hidden rounded-2xl border border-border bg-card text-card-foreground",
        "shadow-[0_1px_2px_rgb(0_0_0/0.04),inset_0_1px_0_color-mix(in_srgb,white_4%,transparent)]",
        className,
      )}
      data-status={status}
    >
      <MotionStyle />
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={panelId}
        className={cn(
          "flex w-full min-w-0 items-center gap-2 px-3 py-2 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted/50",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70",
        )}
      >
        <span className="min-w-0 flex-1 truncate text-[13px] tabular-nums">
          {sum.running || !label ? (
            <>
              <span className="font-medium">{head}</span>
              {rest.map((part) => (
                <span key={part} className={"text-muted-foreground"}>
                  <span className="text-muted-foreground"> · </span>
                  {part}
                </span>
              ))}
            </>
          ) : (
            label
          )}
        </span>
        {sum.running > 0 ? (
          <span className="flex text-[color:var(--su-accent,var(--primary))]" role="img" aria-label="Running">
            <Spinner />
          </span>
        ) : (
          sum.waiting > 0 && (
            <span className="flex text-amber-700 dark:text-amber-400" role="img" aria-label="Needs approval">
              <Shield />
            </span>
          )
        )}
        <Chevron open={open} />
      </button>
      <span aria-live="polite" className="sr-only">
        {sum.running || sum.waiting ? "" : sum.text}
      </span>
      <Fold open={open}>
        <div id={panelId} className="divide-y border-t">
          <InGroup.Provider value={true}>
            {spans.map((s) => (
              <ToolCallCard key={s.id} span={s} actors={actors} onRetry={onRetry} maxHeight={maxHeight} now={nowProp} approval={approvals?.[s.id]} onDecision={onDecision} sedEdits={sedEdits} />
            ))}
          </InGroup.Provider>
        </div>
      </Fold>
    </div>
  );
}

export default ToolCallCard;
