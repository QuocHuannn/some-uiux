"use client";
/** @registry name="comparison-card" type="ui" title="Comparison Card" description="Two to four options an agent compares in its reply, side by side in a real table: features as rows, a check or a dash where a value is yes or no, the recommended option marked with the reason, and a Choose button per option that sends the pick and leaves a receipt." */
// Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/comparison-card.tsx @37792a4.

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { cn } from "@/lib/some-uiux/utils";
import { AnswerCardFooter, AnswerCardHeader, CheckGlyph, FooterNote, LiveNote, MinusGlyph, ReceiptNote, SparkGlyph, SubmitError, answerCardClass, useAnswerSubmit, useKeepFocus } from "@/lib/some-uiux/answer-card";

export interface ComparisonOption {
  id: string;
  name: string;
  /** A short line under the name: a price, a size. */
  headline?: string;
  disabled?: boolean;
}

export interface ComparisonRow {
  id: string;
  label: string;
  /** By option id. true draws a check, false or null a dash; text is shown as is. */
  values: Record<string, string | boolean | null | undefined>;
}

export interface ComparisonCardProps {
  options: ComparisonOption[];
  rows: ComparisonRow[];
  title?: ReactNode;
  description?: ReactNode;
  /** The option the agent recommends: marked in its column, with `reason` under the table. */
  recommendedId?: string;
  reason?: ReactNode;
  /** The chosen option id. Controlled; with `submitted` it renders the receipt of a past turn. */
  value?: string;
  defaultValue?: string;
  submitted?: boolean;
  defaultSubmitted?: boolean;
  /** Sends the pick. A promise keeps that button busy; a rejection keeps the card open with the reason. */
  onSubmit?: (id: string) => void | Promise<unknown>;
  /** Default "Choose". */
  chooseLabel?: string;
  /** Receipt text before the name. Default "Chose". */
  submittedLabel?: string;
  disabled?: boolean;
  /** Default "No longer taking answers". */
  disabledNote?: ReactNode;
  className?: string;
}

function Cell({ v }: { v: string | boolean | null | undefined }) {
  if (v === true)
    return (
      <>
        <CheckGlyph className="size-4 text-emerald-600 dark:text-emerald-400" />
        <span className="sr-only">Yes</span>
      </>
    );
  if (v === false || v === null || v === undefined || v === "")
    return (
      <>
        <MinusGlyph className="size-4 text-muted-foreground/70" />
        <span className="sr-only">No</span>
      </>
    );
  return <span className="break-words">{v}</span>;
}

/**
 * Options compared as a table: one column per option, a row per feature, the recommended column tinted and labelled.
 * Each column ends in a Choose button. Choosing sends the pick at once (a promise keeps that button busy and the
 * others off), and the receipt keeps the table with the chosen column marked. On a narrow card the table scrolls
 * sideways inside the card with the feature names pinned.
 */
export function ComparisonCard({
  options,
  rows,
  title,
  description,
  recommendedId,
  reason,
  value,
  defaultValue,
  submitted,
  defaultSubmitted,
  onSubmit,
  chooseLabel = "Choose",
  submittedLabel = "Chose",
  disabled = false,
  disabledNote = "No longer taking answers",
  className,
}: ComparisonCardProps) {
  const uid = useId();
  const [own, setOwn] = useState<string | undefined>(defaultValue);
  const chosenId = value ?? own;
  const [trying, setTrying] = useState<string | null>(null);
  const { done, pending, error, submit } = useAnswerSubmit<[string]>({
    submitted,
    defaultSubmitted,
    onSubmit: (id) => {
      if (value === undefined) setOwn(id);
      return onSubmit?.(id);
    },
    disabled,
  });
  const { ref, focusProps } = useKeepFocus<HTMLElement>();
  const chosen = options.find((o) => o.id === chosenId);
  const recommended = options.find((o) => o.id === recommendedId);
  const tint = (id: string) => (done ? id === chosenId : id === recommendedId);
  const tintClass = "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_4%,transparent)]";
  // The table scrolls sideways on a narrow card: then the scroller takes a Tab stop so the keyboard can scroll it.
  const scroller = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  const [atEnd, setAtEnd] = useState(true);
  const measure = () => {
    const el = scroller.current;
    if (!el) return;
    setScrolls(el.scrollWidth > el.clientWidth + 1);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 2);
  };
  const measureRef = useRef(measure);
  measureRef.current = measure;
  useEffect(() => {
    const el = scroller.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measureRef.current());
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, []);

  const choose = async (id: string) => {
    setTrying(id);
    const ok = await submit(id);
    if (!ok && value === undefined) setOwn(defaultValue);
    setTrying(null);
  };

  return (
    <section
      ref={ref}
      tabIndex={-1}
      {...focusProps}
      data-slot="comparison-card"
      data-state={done ? "submitted" : pending ? "pending" : disabled ? "disabled" : "idle"}
      aria-labelledby={title ? `${uid}-t` : undefined}
      aria-label={title ? undefined : "Comparison"}
      aria-busy={pending || undefined}
      className={cn(answerCardClass, "max-w-2xl", className)}
    >
      <AnswerCardHeader id={`${uid}-t`} title={title} description={description} />
      <div className="relative">
      <div
        ref={scroller}
        tabIndex={scrolls ? 0 : undefined}
        role={scrolls ? "region" : undefined}
        aria-label={scrolls ? "Comparison table, scrolls sideways" : undefined}
        onScroll={measure}
        className={cn("su-scroll relative -mx-4 overflow-x-auto px-4", scrolls && "rounded-md focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring")}
      >
        <table className="w-full min-w-max border-separate border-spacing-0 text-left text-[13px] @lg/answer:min-w-0">
          <caption className="sr-only">{typeof title === "string" ? title : "Comparison"}</caption>
          <thead>
            <tr>
              <td className="sticky left-0 z-10 bg-card" />
              {options.map((o) => (
                <th key={o.id} scope="col" className={cn("min-w-28 rounded-t-xl px-3 pt-3 pb-2.5 align-bottom font-normal", tint(o.id) && tintClass)}>
                  <span className="flex flex-col items-start gap-1">
                    {done && o.id === chosenId ? (
                      <span className="inline-flex h-5 items-center gap-1 rounded-[5px] bg-emerald-500/12 px-1.5 text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                        <CheckGlyph className="size-3" />
                        Chosen
                      </span>
                    ) : !done && o.id === recommendedId ? (
                      <span className="inline-flex h-5 items-center gap-1 rounded-[5px] bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_10%,transparent)] px-1.5 text-[11px] font-medium text-foreground">
                        <SparkGlyph className="size-3" />
                        Recommended
                      </span>
                    ) : (
                      <span aria-hidden="true" className="hidden h-5 @lg/answer:block" />
                    )}
                    <span className="text-[14px] leading-snug font-semibold text-foreground">{o.name}</span>
                    {o.headline ? <span className="text-[12.5px] leading-snug text-muted-foreground tabular-nums">{o.headline}</span> : null}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr key={r.id}>
                <th scope="row" className="sticky left-0 z-10 max-w-40 border-t bg-card py-2.5 pr-3 align-top text-[12.5px] leading-snug font-normal text-muted-foreground">
                  {r.label}
                </th>
                {options.map((o) => (
                  <td key={o.id} className={cn("border-t px-3 py-2.5 align-top leading-snug text-foreground", tint(o.id) && tintClass, (done || disabled) && ri === rows.length - 1 && "rounded-b-xl")}>
                    <span className="flex min-h-5 items-center">
                      <Cell v={r.values[o.id]} />
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {!done && !disabled ? (
            <tfoot>
              <tr>
                <td className="sticky left-0 z-10 border-t bg-card" />
                {options.map((o) => (
                  <td key={o.id} className={cn("rounded-b-xl border-t px-3 pt-3 pb-3", tint(o.id) && tintClass)}>
                    <Button
                      size="sm"
                      variant={o.id === recommendedId ? "primary" : "secondary"}
                      aria-label={`${chooseLabel} ${o.name}`}
                      loading={pending && trying === o.id}
                      disabled={o.disabled || (pending && trying !== o.id)}
                      onClick={() => void choose(o.id)}
                    >
                      {chooseLabel}
                    </Button>
                  </td>
                ))}
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
      {/* More columns to the right: an edge fade over the table and a line under it. */}
      {scrolls && !atEnd ? <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 -right-4 w-12 bg-linear-to-l from-card to-transparent" /> : null}
      </div>
      {scrolls && !atEnd ? (
        <p aria-hidden="true" className="mt-2 text-right text-[12px] text-muted-foreground">
          Scroll sideways for more options →
        </p>
      ) : null}
      {recommended && reason && !done ? (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-muted/50 px-3 py-2.5 text-[13px] leading-relaxed text-pretty text-muted-foreground">
          <SparkGlyph className="mt-0.5 size-3.5 shrink-0 text-foreground" />
          <span>
            <span className="font-medium text-foreground">Why {recommended.name}: </span>
            {reason}
          </span>
        </p>
      ) : null}
      <SubmitError message={done || disabled ? null : error} />
      {done || disabled ? (
        <AnswerCardFooter>{done ? <ReceiptNote>{chosen ? `${submittedLabel} ${chosen.name}` : submittedLabel}</ReceiptNote> : <FooterNote>{disabledNote}</FooterNote>}</AnswerCardFooter>
      ) : null}
      <LiveNote>{done && chosen ? `${submittedLabel} ${chosen.name}` : pending ? "Sending" : ""}</LiveNote>
    </section>
  );
}

export default ComparisonCard;
