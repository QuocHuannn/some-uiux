"use client";
/** @registry name="bulk-scope-confirm" type="ui" title="Bulk Scope Confirm" description="Says exactly what a bulk action will touch before it runs: this page or everything matching (starting on the smaller scope), the count in one plain sentence, the risky subsets named (“including 12 you don’t own”), a breakdown and the first few items. If more items start matching while it is open, Confirm locks until the new count is accepted." */
/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/bulk-scope-confirm/bulk-scope-confirm.tsx @51b9077. */

/**
 * BulkScopeConfirm: the step between "select all" and the action, for the moment a person thinks they are archiving the
 * 25 rows they can see but the filter matches 1,251. It opens on "This page", reads the scope back as a sentence with the
 * risky subsets named, rolls the count when the scope changes, shows a breakdown with a bar per subset and the first five
 * items, and labels Confirm with the verb and the exact count. When the "all matching" count changes underneath (new
 * items arrive), Confirm locks: pressing it explains why and moves focus to "Use new count", which hands focus back to
 * Confirm once accepted. A failing `onConfirm` keeps the panel open with the reason.
 *
 * Changes from the source: the kit SegmentedControl, Button and card, a rolling count (Odometer), risky numbers in the
 * sentence marked in amber, the locked Confirm explaining itself (focus plus one shake) instead of silently doing
 * nothing, a focus handoff when the drift notice unmounts, an empty scope state, a failure message, and polite
 * announcements of the sentence only (not the whole panel).
 */

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, usePlay } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { SegmentedControl } from "../segmented-control";

export type BulkScope = "page" | "all";

export interface ScopeDetails {
  /** How many items this scope touches. */
  count: number;
  /** Labels of the first items; up to five are listed. */
  sample: string[];
  /** Subsets by label, phrased to follow a number ("you don’t own", "shared with customers"). `risky` ones are named in the sentence. */
  breakdown?: { label: string; count: number; risky?: boolean }[];
}

/** "Archive 1,251 tickets, including 12 you don’t own and 3 shared with customers" */
export function describeScope(action: string, details: ScopeDetails, noun: readonly [string, string], locale = "en-US"): string {
  const number = new Intl.NumberFormat(locale);
  const risky = (details.breakdown ?? []).filter((item) => item.risky && item.count > 0);
  const list = new Intl.ListFormat(locale, { type: "conjunction" }).format(risky.map((item) => `${number.format(item.count)} ${item.label}`));
  return `${action} ${number.format(details.count)} ${details.count === 1 ? noun[0] : noun[1]}${risky.length ? `, including ${list}` : ""}`;
}

export interface BulkScopeConfirmProps {
  /** The verb, e.g. "Archive". */
  action: string;
  /** Only what is selected on the current page. */
  page: ScopeDetails;
  /** Everything matching the current filter, across pages. */
  all: ScopeDetails;
  /** Singular and plural noun. Default ["item", "items"]. */
  noun?: readonly [string, string];
  scope?: BulkScope;
  /** Default "page", the smaller scope. */
  defaultScope?: BulkScope;
  onScopeChange?: (scope: BulkScope) => void;
  /**
   * Runs with the confirmed scope and the count the person saw on Confirm. Pass the count to your server so it can refuse
   * when the set no longer matches. Return a promise to show progress; a rejection shows `errorText` and keeps the panel.
   */
  onConfirm: (scope: BulkScope, count: number) => unknown;
  /** Shows Cancel. */
  onCancel?: () => void;
  /** "danger" for destructive verbs (red Confirm), "neutral" otherwise. Default "danger". */
  tone?: "danger" | "neutral";
  /** Heading above the scope switch. */
  title?: ReactNode;
  pageLabel?: string;
  allLabel?: string;
  cancelLabel?: string;
  pendingLabel?: string;
  acknowledgeLabel?: string;
  /** When the "all" count changed while open; `grew` is false when it fell. */
  driftText?: (from: string, to: string, grew: boolean) => string;
  /** Explains a press on the locked Confirm. */
  lockedText?: string;
  /** When the scope holds nothing. */
  emptyText?: (noun: string) => string;
  errorText?: string;
  /** Polite announcement of the sentence when the scope changes. Turn off when many sit on one page. Default true. */
  announce?: boolean;
  /** BCP 47 locale for numbers. Default "en-US", so the server and the browser print the same digits. */
  locale?: string;
  className?: string;
}

const WARN = "text-amber-700 dark:text-amber-300";

export function BulkScopeConfirm({
  action,
  page,
  all,
  noun = ["item", "items"],
  scope: scopeProp,
  defaultScope = "page",
  onScopeChange,
  onConfirm,
  onCancel,
  tone = "danger",
  title,
  pageLabel = "This page",
  allLabel = "All matching",
  cancelLabel = "Cancel",
  pendingLabel = "Working…",
  acknowledgeLabel = "Use new count",
  driftText = (from, to, grew) => `The match ${grew ? "grew" : "shrank"} from ${from} to ${to} while this was open.`,
  lockedText = "The count changed. Check the new number first.",
  emptyText = (n) => `No ${n} in this scope.`,
  errorText = "That didn’t go through. Nothing changed, so you can try again.",
  announce = true,
  locale = "en-US",
  className,
}: BulkScopeConfirmProps) {
  const [ownScope, setOwnScope] = useState<BulkScope>(defaultScope);
  const scope = scopeProp ?? ownScope;
  const [acknowledged, setAcknowledged] = useState(all.count);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [nudge, setNudge] = useState(0);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const ackRef = useRef<HTMLButtonElement>(null);
  const ackFocused = useRef(false);
  const id = useId();
  const shake = usePlay(nudge, (prev, next) => (next > prev ? "shake" : undefined));

  const number = new Intl.NumberFormat(locale);
  const fmt = (n: number) => number.format(n);
  const details = scope === "page" ? page : all;
  const drifted = scope === "all" && all.count !== acknowledged;
  const empty = details.count === 0;
  const word = details.count === 1 ? noun[0] : noun[1];
  const shown = details.sample.slice(0, 5);
  const more = details.count - shown.length;
  const risky = (details.breakdown ?? []).filter((item) => item.risky && item.count > 0);
  const sentence = empty ? emptyText(noun[1]) : `${describeScope(action, details, noun, locale)}.`;

  // The drift notice goes away once accepted (or once the count falls back): if its button had focus, Confirm takes it.
  useLayoutEffect(() => {
    if (drifted || !ackFocused.current) return;
    ackFocused.current = false;
    confirmRef.current?.focus();
  }, [drifted]);

  const setScope = (next: string) => {
    // An earlier failure was about the other scope.
    setFailed(false);
    if (scopeProp === undefined) setOwnScope(next as BulkScope);
    onScopeChange?.(next as BulkScope);
  };

  const confirm = async () => {
    if (pending) return;
    if (drifted) {
      setNudge((n) => n + 1);
      ackRef.current?.focus();
      return;
    }
    if (empty) return;
    setPending(true);
    setFailed(false);
    try {
      await onConfirm(scope, details.count);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  };

  return (
    <section
      data-slot="bulk-scope-confirm"
      data-scope={scope}
      data-state={pending ? "pending" : drifted ? "drifted" : empty ? "empty" : "ready"}
      aria-labelledby={`${id}-sentence`}
      className={cn("grid w-full max-w-md gap-4 rounded-xl border border-border bg-card p-4 text-[13.5px] text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-5", className)}
    >
      <MotionStyle />
      {title && <h3 className="text-[13px] font-medium text-muted-foreground">{title}</h3>}
      <SegmentedControl
        aria-label={`Which ${noun[1]}`}
        value={scope}
        onValueChange={setScope}
        disabled={pending}
        className="grid w-full"
        options={[
          { value: "page", label: <>{pageLabel}<span className="font-normal tabular-nums">{fmt(page.count)}</span></> },
          { value: "all", label: <>{allLabel}<span className="font-normal tabular-nums">{fmt(all.count)}</span></> },
        ]}
      />

      <div className="grid gap-1.5">
        <p id={`${id}-sentence`} className="text-[17px] leading-snug font-semibold tracking-[-0.01em] text-balance">
          <span className="sr-only">{sentence}</span>
          <span aria-hidden="true">
            {empty ? (
              sentence
            ) : (
              <>
                {action} <Odometer value={details.count} format={fmt} /> {word}
                {risky.length > 0 && (
                  <>
                    , including{" "}
                    {risky.map((item, i) => (
                      <span key={item.label}>
                        {i > 0 && (i === risky.length - 1 ? " and " : ", ")}
                        <span className={WARN}>
                          {fmt(item.count)} {item.label}
                        </span>
                      </span>
                    ))}
                  </>
                )}
                .
              </>
            )}
          </span>
        </p>
        {announce && (
          <span role="status" className="sr-only">
            {sentence}
          </span>
        )}
      </div>

      {!empty && !!details.breakdown?.length && (
        <ul aria-label="Breakdown" className="grid gap-2">
          {details.breakdown.map((item) => {
            const share = details.count ? item.count / details.count : 0;
            const flagged = item.risky && item.count > 0;
            return (
              <li key={item.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
                <span className={cn("min-w-0 truncate text-[13px]", flagged && cn("font-medium", WARN))}>
                  {flagged && (
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mr-1.5 -mt-0.5 inline size-3.5">
                      <path d="M8 2.2l6 10.6H2z" />
                      <path d="M8 6.6v2.6M8 11v.05" />
                    </svg>
                  )}
                  <span className="tabular-nums">{fmt(item.count)}</span> {item.label}
                </span>
                <span className="text-[12px] text-muted-foreground tabular-nums">{share > 0 && share < 0.01 ? "<1" : Math.round(share * 100)}%</span>
                <span aria-hidden="true" className="col-span-2 h-1 overflow-hidden rounded-full bg-muted">
                  <span
                    className={cn("block h-full origin-left rounded-full transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", flagged ? "bg-amber-500 dark:bg-amber-400" : "bg-[color-mix(in_srgb,var(--foreground)_28%,transparent)]")}
                    style={{ transform: `scaleX(${item.count ? Math.max(0.02, share) : 0})` }}
                  />
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {!empty && shown.length > 0 && (
        <div className="rounded-[10px] bg-[color-mix(in_srgb,var(--muted)_55%,transparent)] px-3 py-2.5">
          <ul aria-label={`First ${shown.length} ${shown.length === 1 ? noun[0] : noun[1]}`} className="grid gap-1 text-[13px] text-muted-foreground">
            {shown.map((label, index) => (
              <li key={`${index}-${label}`} className="truncate">
                {label}
              </li>
            ))}
          </ul>
          {more > 0 && <p className="mt-1.5 text-[12px] font-medium text-foreground">and {fmt(more)} more</p>}
        </div>
      )}

      {drifted && (
        <div
          id={`${id}-drift`}
          role="alert"
          className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[10px] border border-amber-500/35 bg-amber-500/[0.07] px-3 py-2.5 dark:border-amber-400/30 dark:bg-amber-400/[0.08]"
        >
          {/* Only the words shake (keyed per press), so the button keeps its node and its focus. */}
          <p key={nudge} data-su-m={shake} className={cn("min-w-0 flex-1 basis-52 text-[13px] leading-snug", WARN)}>
            {driftText(fmt(acknowledged), fmt(all.count), all.count > acknowledged)}
            {nudge > 0 && <span className="block text-[12px] opacity-90">{lockedText}</span>}
          </p>
          <Button
            ref={ackRef}
            size="sm"
            variant="secondary"
            onFocus={() => (ackFocused.current = true)}
            onBlur={() => (ackFocused.current = false)}
            onClick={() => {
              setAcknowledged(all.count);
              // The next drift is news again: no "locked" line until Confirm is pressed on it.
              setNudge(0);
            }}
          >
            {acknowledgeLabel}
          </Button>
        </div>
      )}

      {failed && (
        <p role="alert" className="flex items-start gap-1.5 text-[12.5px] text-red-600 dark:text-red-400">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="mt-0.5 size-3.5 flex-none">
            <circle cx="8" cy="8" r="6.25" />
            <path d="M8 5v3.5M8 10.9v.1" />
          </svg>
          {errorText}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button variant="secondary" disabled={pending} onClick={onCancel}>
            {cancelLabel}
          </Button>
        )}
        <Button
          ref={confirmRef}
          variant={tone === "danger" ? "destructive" : "primary"}
          loading={pending}
          aria-disabled={drifted || empty || undefined}
          aria-describedby={drifted ? `${id}-drift` : undefined}
          onClick={() => void confirm()}
          className={cn("tabular-nums", (drifted || empty) && "opacity-55")}
        >
          {pending ? pendingLabel : empty ? `${action} ${noun[1]}` : `${action} ${fmt(details.count)} ${word}`}
        </Button>
      </div>
    </section>
  );
}

export default BulkScopeConfirm;
