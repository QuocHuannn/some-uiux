"use client";
/**
 * Shared parts of the answer cards (option list, question flow, parameter slider, preferences panel, comparison,
 * recommendation, order summary, item carousel, research report, schedule and image generation): the card chrome,
 * the submit lifecycle (idle, pending, submitted, error), focus that lands on the card when its controls go away,
 * and the small glyphs. Every card that installs it writes the same file.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type ReactNode, type SVGProps } from "react";
import { cn } from "@/lib/some-uiux/utils";

/** The card surface every answer card shares. `@container/answer` lets a card lay itself out by its own width. */
export const answerCardClass = "@container/answer relative w-full min-w-0 rounded-2xl border bg-card p-4 text-[13.5px] text-card-foreground shadow-xs outline-none";

/** Readable text for a rejected submit. */
export function errorText(e: unknown): string {
  if (e instanceof Error && e.message) return e.message;
  if (typeof e === "string" && e) return e;
  return "That did not go through. Try again.";
}

const isThenable = (v: unknown): v is PromiseLike<unknown> => typeof v === "object" && v !== null && "then" in v && typeof v.then === "function";

export interface AnswerSubmit<A extends unknown[]> {
  /** The answer is in: the card shows its receipt. */
  done: boolean;
  /** onSubmit returned a promise that has not settled yet. */
  pending: boolean;
  /** The message of the last rejected submit, cleared by the next try. */
  error: string | null;
  /** Hands the answer in. Ignored while pending, when done or when disabled. Resolves true when it went through. */
  submit: (...args: A) => Promise<boolean>;
  clearError: () => void;
}

/**
 * The submit lifecycle of a card. `submitted` makes it controlled; otherwise the card marks itself done once onSubmit
 * returns, or once its promise resolves. A rejected promise keeps the card open and shows the error. A second submit
 * while one is pending is dropped, so a double click sends once.
 */
export function useAnswerSubmit<A extends unknown[]>({
  submitted,
  defaultSubmitted = false,
  onSubmit,
  disabled = false,
}: {
  submitted?: boolean;
  defaultSubmitted?: boolean;
  onSubmit?: (...args: A) => unknown;
  disabled?: boolean;
}): AnswerSubmit<A> {
  const [ownDone, setOwnDone] = useState(defaultSubmitted);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const done = submitted ?? ownDone;
  const busy = useRef(false);
  const alive = useRef(true);
  const latest = useRef({ onSubmit, controlled: submitted !== undefined, done, disabled });
  // In a layout effect: by the time a card on screen shows its receipt, a second click is already dropped.
  useLayoutEffect(() => {
    latest.current = { onSubmit, controlled: submitted !== undefined, done, disabled };
  });
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const submit = useCallback(async (...args: A) => {
    const l = latest.current;
    if (busy.current || l.done || l.disabled) return false;
    busy.current = true;
    setError(null);
    try {
      const out = l.onSubmit?.(...args);
      if (isThenable(out)) {
        setPending(true);
        await out;
      }
      if (alive.current && !latest.current.controlled) setOwnDone(true);
      return true;
    } catch (e) {
      if (alive.current) setError(errorText(e));
      return false;
    } finally {
      busy.current = false;
      if (alive.current) setPending(false);
    }
  }, []);
  const clearError = useCallback(() => setError(null), []);
  return { done, pending, error, submit, clearError };
}

/**
 * Keeps keyboard focus on the card when the control that had it goes away: removed (the submit button turns into a
 * receipt, a step changes) or disabled (the choices lock while a send is pending). Spread `focusProps` on the card
 * root, give it `ref` and tabIndex -1.
 */
export function useKeepFocus<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const last = useRef<HTMLElement | null>(null);
  const rescue = useCallback(() => {
    const root = ref.current;
    const doc = root?.ownerDocument;
    if (root && doc && (doc.activeElement === doc.body || doc.activeElement === null)) root.focus({ preventScroll: true });
  }, []);
  // A removed element may never fire blur: check after each commit.
  useLayoutEffect(() => {
    const el = last.current;
    if (!el || el.isConnected) return;
    last.current = null;
    rescue();
  });
  const focusProps = {
    onFocusCapture: (e: FocusEvent<T>) => {
      last.current = e.target as HTMLElement;
    },
    onBlurCapture: (e: FocusEvent<T>) => {
      const next = e.relatedTarget as Node | null;
      if (next && e.currentTarget.contains(next)) return;
      const target = e.target as HTMLElement;
      last.current = null;
      // The browser drops focus to the page when the focused control is disabled or removed. Take it back once the
      // blur has settled, unless the person moved focus somewhere on purpose.
      if (!target.isConnected || target.matches(":disabled")) setTimeout(rescue, 0);
    },
  };
  return { ref, focusProps };
}

/** Title, optional eyebrow and description, and something on the right (a badge, a count). */
export function AnswerCardHeader({ id, eyebrow, title, description, aside, className }: { id?: string; eyebrow?: ReactNode; title?: ReactNode; description?: ReactNode; aside?: ReactNode; className?: string }) {
  if (!eyebrow && !title && !description && !aside) return null;
  return (
    <div className={cn("mb-3 flex items-start justify-between gap-3", className)}>
      <div className="flex min-w-0 flex-col gap-1">
        {eyebrow ? <span className="text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase">{eyebrow}</span> : null}
        {title ? (
          <h3 id={id} className="text-[14.5px] leading-snug font-semibold tracking-tight text-pretty text-foreground">
            {title}
          </h3>
        ) : null}
        {description ? <p className="text-[13px] leading-relaxed text-pretty text-muted-foreground">{description}</p> : null}
      </div>
      {aside ? <div className="flex shrink-0 items-center gap-2">{aside}</div> : null}
    </div>
  );
}

/** The action row at the bottom of a card, under a hairline. */
export function AnswerCardFooter({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mt-4 flex min-h-8 flex-wrap items-center justify-end gap-x-2 gap-y-2 border-t pt-3", className)}>{children}</div>;
}

/** Muted text at the start of the footer: a count, a hint. Takes the free space so the buttons sit right. */
export function FooterNote({ children, className }: { children?: ReactNode; className?: string }) {
  return <span className={cn("mr-auto min-w-0 text-[12.5px] leading-snug text-muted-foreground", className)}>{children}</span>;
}

/** The receipt line: a check and what was sent. */
export function ReceiptNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("mr-auto flex min-w-0 items-start gap-1.5 text-[12.5px] leading-snug text-muted-foreground", className)}>
      <CheckGlyph className="mt-px size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
      <span className="min-w-0">{children}</span>
    </span>
  );
}

/** A rejected submit, read out at once. */
export function SubmitError({ message, className }: { message: string | null; className?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className={cn("mt-3 flex items-start gap-1.5 text-[12.5px] leading-snug text-red-700 dark:text-red-400", className)}>
      <CrossGlyph className="mt-px size-3.5 shrink-0" />
      <span className="min-w-0 break-words">{message}</span>
    </p>
  );
}

/** A polite live region that is always mounted, so a change of its text is read. */
export function LiveNote({ children }: { children?: ReactNode }) {
  return (
    <span role="status" aria-live="polite" className="sr-only">
      {children}
    </span>
  );
}

type GlyphProps = Omit<SVGProps<SVGSVGElement>, "children">;
function glyph(paths: string[], strokeWidth = 1.7) {
  return function Glyph({ className, ...rest }: GlyphProps) {
    return (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={cn("size-4", className)} {...rest}>
        {paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    );
  };
}

export const CheckGlyph = glyph(["M3.5 8.5l3 3 6-7"], 1.8);
export const CrossGlyph = glyph(["M4.5 4.5l7 7M11.5 4.5l-7 7"]);
export const MinusGlyph = glyph(["M4 8h8"]);
export const ChevronGlyph = glyph(["M6 4l4 4-4 4"]);
export const BackGlyph = glyph(["M10 4L6 8l4 4"]);
export const RedoGlyph = glyph(["M13 8a5 5 0 1 1-1.5-3.6M13 2.5v3h-3"], 1.5);
export const ResetGlyph = glyph(["M3 8a5 5 0 1 0 1.5-3.6M3 2.5v3h3"], 1.5);
export const ClockGlyph = glyph(["M8 4.5V8l2.2 1.4", "M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12z"], 1.5);
export const SparkGlyph = glyph(["M8 2l1.3 3.7L13 7l-3.7 1.3L8 12l-1.3-3.7L3 7l3.7-1.3z"], 1.4);
export const ExternalGlyph = glyph(["M9 3h4v4", "M13 3L7.5 8.5", "M11.5 9.5V12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1h2.5"], 1.5);
export const DownloadGlyph = glyph(["M8 2.5v8M4.5 7.5L8 11l3.5-3.5M3 13.5h10"], 1.5);
export const StopGlyph = function StopGlyph({ className, ...rest }: GlyphProps) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false" className={cn("size-4", className)} {...rest}>
      <rect x="4" y="4" width="8" height="8" rx="1.5" />
    </svg>
  );
};

/**
 * Formats money. `currency` is an ISO code such as "USD" or "EUR". The locale defaults to "en-US", not the runtime's:
 * the server and the browser can disagree on their default, which breaks hydration. Pass the reader's locale yourself.
 */
export function formatMoney(amount: number, currency = "USD", locale = "en-US"): string {
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/** "Alpha", "Alpha and Beta", "Alpha, Beta and Gamma". */
export function joinWords(words: readonly string[]): string {
  if (words.length <= 1) return words[0] ?? "";
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}
