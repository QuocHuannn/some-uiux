"use client";
/** @registry name="guardrail-notice" type="ui" title="Guardrail Notice" description="The in-chat notice for a guardrail that blocked, trimmed, changed or warned about a request: the rule, why, what triggered it, requests that would pass, and Ask for a review." */
/* Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/guardrail-notice.tsx @37792a4. */

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { cn, focusRing } from "@/lib/some-uiux/utils";

/** What the guardrail did: refused the request, removed part of it, changed it, or let it through with a warning. */
export type GuardrailAction = "blocked" | "redacted" | "modified" | "warned";

export interface GuardrailCategory {
  /** What matched, in plain words: "Personal data", "Medical advice". */
  label: string;
  /** Where or why: "A phone number in the second line". */
  detail?: string;
  severity?: "low" | "medium" | "high";
}

export interface GuardrailPolicy {
  label: string;
  /** A page that explains the policy. */
  href?: string;
}

export interface GuardrailNoticeProps {
  action?: GuardrailAction;
  title: ReactNode;
  /** Why, in a sentence or two. Say what is still possible, not only what is not. */
  explanation?: ReactNode;
  /** The rule that fired. A string, or { label, href } for a link to it. */
  policy?: string | GuardrailPolicy;
  /** What triggered it, behind a disclosure. */
  categories?: GuardrailCategory[];
  /** Requests that would pass, as one-click suggestions. */
  alternatives?: string[];
  /** A suggestion was picked; put it in the composer or send it. */
  onPick?: (alternative: string) => void;
  /** Adds "Ask for a review". Return a promise to show the request being sent; reject to offer it again. */
  onRequestReview?: () => void | Promise<void>;
  /** Start with "What triggered this" open. */
  defaultDetailsOpen?: boolean;
  className?: string;
}

const EYEBROW: Record<GuardrailAction, string> = {
  blocked: "Blocked by policy",
  redacted: "Partly removed",
  modified: "Changed to meet policy",
  warned: "Allowed with a warning",
};
const TILE: Record<GuardrailAction, string> = {
  blocked: "bg-red-500/12 text-red-700 dark:text-red-300",
  redacted: "bg-amber-500/14 text-amber-800 dark:text-amber-300",
  modified: "bg-sky-500/12 text-sky-700 dark:text-sky-300",
  warned: "bg-amber-500/14 text-amber-800 dark:text-amber-300",
};
const EYEBROW_INK: Record<GuardrailAction, string> = {
  blocked: "text-red-700 dark:text-red-300",
  redacted: "text-amber-800 dark:text-amber-300",
  modified: "text-sky-700 dark:text-sky-300",
  warned: "text-amber-800 dark:text-amber-300",
};
const SEVERITY: Record<NonNullable<GuardrailCategory["severity"]>, { label: string; cls: string; bars: number }> = {
  low: { label: "Low", cls: "text-muted-foreground", bars: 1 },
  medium: { label: "Medium", cls: "text-amber-800 dark:text-amber-300", bars: 2 },
  high: { label: "High", cls: "text-red-700 dark:text-red-300", bars: 3 },
};

function ShieldGlyph({ action }: { action: GuardrailAction }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-4">
      <path d="M8 1.75 2.75 3.5v4.1c0 3.05 2.2 5.55 5.25 6.65 3.05-1.1 5.25-3.6 5.25-6.65V3.5L8 1.75Z" />
      {action === "blocked" && <path d="m6 6 4 4M10 6l-4 4" />}
      {action === "redacted" && <path d="M5.5 8h5" />}
      {action === "modified" && <path d="m5.75 8.25 1.5 1.5 3-3.25" />}
      {action === "warned" && <path d="M8 5.25v3M8 10.6v.01" />}
    </svg>
  );
}

/** An in-chat notice that a guardrail stepped in: what happened, which rule, why, and what to try instead. */
export function GuardrailNotice({ action = "blocked", title, explanation, policy, categories, alternatives, onPick, onRequestReview, defaultDetailsOpen = false, className }: GuardrailNoticeProps) {
  const [details, setDetails] = useState(defaultDetailsOpen);
  const [review, setReview] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const id = useId();
  const pol: GuardrailPolicy | undefined = typeof policy === "string" ? { label: policy } : policy;
  const polHref = pol?.href ? safeHref(pol.href) : undefined;
  // The review button is replaced by its receipt; if it had focus, the receipt takes it.
  const sentRef = useRef<HTMLSpanElement>(null);
  const reviewHadFocus = useRef(false);
  useEffect(() => {
    if (review === "sent" && reviewHadFocus.current) sentRef.current?.focus({ preventScroll: true });
  }, [review]);

  const requestReview = async () => {
    if (!onRequestReview || review === "sending" || review === "sent") return;
    setReview("sending");
    reviewHadFocus.current = false;
    try {
      await onRequestReview();
      if (!mounted.current) return;
      reviewHadFocus.current = document.activeElement?.closest('[data-slot="guardrail-review"]') != null;
      setReview("sent");
    } catch {
      if (mounted.current) setReview("failed");
    }
  };

  const hasFooter = Boolean(categories?.length || onRequestReview);

  return (
    <section aria-labelledby={`${id}-title`} data-slot="guardrail-notice" data-action={action} className={cn("w-full max-w-md overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xs", className)}>
      <div className="flex items-start gap-3 px-4 pb-3 pt-3.5">
        <span className={cn("grid size-8 flex-none place-items-center rounded-lg", TILE[action])}>
          <ShieldGlyph action={action} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <p className={cn("text-[12px] font-medium", EYEBROW_INK[action])}>{EYEBROW[action]}</p>
            {pol &&
              (polHref ? (
                <a href={polHref} className={cn("max-w-full truncate rounded-[4px] font-mono text-[11px] text-muted-foreground underline decoration-border underline-offset-[3px] hover:text-foreground", focusRing)}>
                  {pol.label}
                </a>
              ) : (
                <span className="max-w-full truncate font-mono text-[11px] text-muted-foreground">{pol.label}</span>
              ))}
          </div>
          <h3 id={`${id}-title`} className="mt-0.5 text-[15px] leading-snug font-semibold">
            {title}
          </h3>
          {explanation && <p className="mt-1 text-[13.5px] leading-relaxed text-muted-foreground">{explanation}</p>}
        </div>
      </div>

      {alternatives && alternatives.length > 0 && (
        <div className="px-4 pb-3">
          <p id={`${id}-alt`} className="mb-1 text-[12px] text-muted-foreground">
            Try instead
          </p>
          <ul aria-labelledby={`${id}-alt`} className="-mx-2 grid gap-0.5">
            {alternatives.map((alt) => (
              <li key={alt}>
                {onPick ? (
                  <button
                    type="button"
                    onClick={() => onPick(alt)}
                    className={cn(
                      "group flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-[13.5px] leading-snug text-foreground/85 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground pointer-coarse:py-2.5",
                      focusRing,
                    )}
                  >
                    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mt-[3px] size-3.5 flex-none text-muted-foreground transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) group-hover:translate-x-0.5 motion-reduce:transition-none">
                      <path d="M3 8h9.5M9 4.5 12.5 8 9 11.5" />
                    </svg>
                    <span className="min-w-0 flex-1">{alt}</span>
                  </button>
                ) : (
                  <span className="flex items-start gap-2 px-2 py-1.5 text-[13.5px] leading-snug text-foreground/85">
                    <span aria-hidden="true" className="mt-[9px] size-1 flex-none rounded-full bg-muted-foreground/60" />
                    {alt}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {hasFooter && (
        <div className="border-t bg-muted/30">
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 px-4 py-1.5">
            {categories && categories.length > 0 ? (
              <button
                type="button"
                aria-expanded={details}
                aria-controls={`${id}-details`}
                onClick={() => setDetails((d) => !d)}
                className={cn("-ml-1.5 inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[12.5px] text-muted-foreground hover:text-foreground pointer-coarse:h-9", focusRing)}
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={cn("size-3.5 transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", details && "rotate-90")}>
                  <path d="m6 4 4 4-4 4" />
                </svg>
                What triggered this
              </button>
            ) : (
              <span />
            )}
            {onRequestReview &&
              (review === "sent" ? (
                <span ref={sentRef} tabIndex={-1} role="status" className={cn("inline-flex h-7 items-center gap-1.5 rounded-md text-[12.5px] font-medium text-emerald-700 dark:text-emerald-300", focusRing)}>
                  <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3">
                    <path d="M2.5 6.5l2.5 2.5 4.5-5.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Review requested
                </span>
              ) : (
                <span className="inline-flex items-center gap-2">
                  {review === "failed" && (
                    <span role="status" className="text-[12px] text-red-700 dark:text-red-300">
                      Could not send. Try again.
                    </span>
                  )}
                  <Button data-slot="guardrail-review" variant="secondary" size="sm" loading={review === "sending"} onClick={requestReview}>
                    Ask for a review
                  </Button>
                </span>
              ))}
          </div>
          {categories && categories.length > 0 && (
            <div id={`${id}-details`} hidden={!details} className="border-t px-4 py-3">
              <ul className="grid gap-2.5">
                {categories.map((c) => {
                  const sev = c.severity ? SEVERITY[c.severity] : null;
                  return (
                    <li key={c.label} className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium">{c.label}</p>
                        {c.detail && <p className="mt-0.5 text-[12.5px] leading-snug text-muted-foreground">{c.detail}</p>}
                      </div>
                      {sev && (
                        <span className={cn("inline-flex flex-none items-center gap-1.5 pt-0.5 text-[12px]", sev.cls)}>
                          <span aria-hidden="true" className="flex items-end gap-px">
                            {[0, 1, 2].map((i) => (
                              <span key={i} className={cn("w-[3px] rounded-[1px]", i === 0 ? "h-1.5" : i === 1 ? "h-2" : "h-2.5", i < sev.bars ? "bg-current" : "bg-current opacity-25")} />
                            ))}
                          </span>
                          {sev.label}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default GuardrailNotice;
