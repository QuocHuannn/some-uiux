"use client";
/** @registry name="email-input" type="ui" title="Email Input" description="An email field that catches a mistyped mailbox domain (gmial.con, hotmial.com, yaho.com) and structural slips (two @, a stray dot) before the confirmation mail bounces, and offers a one-tap fix that marks exactly which letters change. While the domain is still being typed it offers matching domains in a list. It never rewrites the address on its own and never blocks the form." */
/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/email-input/email-input.tsx @51b9077. */

/**
 * EmailInput: a text field in the kit's field look that reads an address back before it is used. It strips spaces as you
 * type (keeping the caret where it was), and once you pause or leave the field it checks the domain against a list:
 * a near miss shows the fix with the changed letters marked, and "Use" applies it while "Keep" leaves the address as typed.
 * A double @ or a stray dot gets its own repair. While the part after @ is being typed, a list offers the domains that
 * start with it (arrow keys, Enter or Tab to take one, Escape to close).
 *
 * Changes from the source: the kit field, list surface (useFloating, portalled, so a clipped card cannot cut it off) and
 * buttons; the warning is announced through its own polite live region as one sentence (the source made the whole notice,
 * buttons included, live); the field gets an amber ring while a warning stands and a red one for an `error` you pass;
 * every fix and the Keep button hand focus back to the field with the caret at the end; the list closes on blur without
 * eating a click; the "changed" note is a drawn check that clears after 3s; reduced motion swaps without the fade.
 */

import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ChangeEvent, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { fieldClass } from "../field-class";
import { FLOAT_SURFACE, useFloating } from "../use-floating";
import { COMMON_EMAIL_DOMAINS, completeEmailDomain, findEmailProblem, markChanges, suggestEmailDomain } from "./email-domains";

export { COMMON_EMAIL_DOMAINS, completeEmailDomain, editDistance, findEmailProblem, markChanges, suggestEmailDomain, type EmailProblem } from "./email-domains";

/** Every visible and spoken string. `{email}`, `{typed}`, `{domain}`, `{from}` and `{to}` are filled in where noted. */
export const EMAIL_INPUT_MESSAGES = {
  /** Before the marked domain in the notice. */
  didYouMean: "Did you mean",
  /** Spoken when a likely typo is found: `{typed}` → `{domain}`. */
  typoSpoken: "Possible typo in the domain {typed}. Did you mean {domain}?",
  /** Visible text of the fix button. */
  use: "Use",
  /** Accessible name of the fix button. */
  useLabel: "Use {email}",
  /** Accessible name of the button that keeps the address as typed. */
  keepLabel: "Keep it as typed",
  /** Accessible name of the list of domains. */
  suggestionsLabel: "Email domains",
  /** Shown for 3 seconds after a fix. */
  fixed: "Changed {from} to {to}",
};
export type EmailInputMessages = typeof EMAIL_INPUT_MESSAGES;

export interface EmailInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "type" | "size"> {
  /** Visible label. Default "Email". */
  label?: ReactNode;
  /** Help under the field while there is nothing to warn about. */
  hint?: ReactNode;
  /** An error you own (taken, blocked domain): red ring, shown instead of the hint and above any typo notice. */
  error?: ReactNode;
  value?: string;
  defaultValue?: string;
  /** Called with the cleaned value (spaces removed) on every change, a fix or a picked domain. */
  onValueChange?: (value: string) => void;
  /** Domains to compare against and to offer. Default `COMMON_EMAIL_DOMAINS`. */
  domains?: readonly string[];
  /** Pause in ms before a warning appears while typing; leaving the field checks at once. Default 700. */
  delay?: number;
  /** Offer matching domains in a list while the domain is typed. Default true. */
  completeDomains?: boolean;
  /** 28, 32 or 36px high (taller on touch screens). Default "md". */
  size?: "sm" | "md" | "lg";
  /** Override any string (see `EMAIL_INPUT_MESSAGES`). */
  messages?: Partial<EmailInputMessages>;
  ref?: Ref<HTMLInputElement>;
}

const SIZE = {
  sm: "h-7 rounded-[min(8px,calc(var(--radius,1rem)*99))] px-2.5 text-[12.5px] pointer-coarse:h-9",
  md: "h-8 px-3 pointer-coarse:h-10",
  lg: "h-9 rounded-[min(10px,calc(var(--radius,1rem)*99))] px-3.5 text-sm pointer-coarse:h-11",
} as const;

/** A standing warning: amber ring, firmer while typing in it. Not invalid: the address may well be right. */
const WARN_RING =
  "data-warning:not-focus-visible:shadow-[0_0_0_1px_rgb(217_119_6/0.55),0_0_0_4px_rgb(245_158_11/0.12)] data-warning:focus-visible:shadow-[0_0_0_1.5px_rgb(217_119_6/0.9),0_0_0_4px_rgb(245_158_11/0.25)]";
const WARN_INK = "text-amber-800 dark:text-amber-200";
const FIX_BUTTON = cn(
  "inline-flex h-7 flex-none cursor-pointer items-center gap-1 rounded-[min(7px,calc(var(--radius,1rem)*99))] px-2 text-[12px] font-medium pointer-coarse:h-8",
  "bg-card text-foreground shadow-[0_0_0_1px_rgb(217_119_6/0.35),0_1px_2px_rgb(0_0_0/0.05)] transition-[background-color] duration-(--su-dur-fast) hover:bg-amber-500/10 dark:bg-[color-mix(in_srgb,var(--muted)_55%,var(--card))] dark:shadow-[0_0_0_1px_rgb(251_191_36/0.3)]",
  focusRing,
);

const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (m, k: string) => values[k] ?? m);

const WarnGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-1 size-3.5 flex-none text-amber-600 dark:text-amber-400">
    <path d="M8 2.2l6 10.6H2z" />
    <path d="M8 6.6v2.6M8 11v.05" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="mt-0.5 size-3.5 flex-none" data-su-m="draw">
    <circle cx="8" cy="8" r="7" className="su-m-ring origin-center fill-emerald-600 [transform-box:fill-box] dark:fill-emerald-500" />
    <path className="su-m-stroke stroke-white dark:stroke-emerald-950" pathLength={1} d="M5 8.3 7 10.2l4-4.3" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Close = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="size-3.5">
    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
  </svg>
);

/** The suggested domain as one word, the letters the fix adds or moves marked. */
function MarkedDomain({ typed, next }: { typed: string; next: string }) {
  return (
    <span aria-hidden="true" className="font-medium whitespace-nowrap text-foreground">
      @
      {markChanges(typed, next).map((c, i) =>
        c.changed ? (
          <mark key={i} className="rounded-[3px] bg-amber-400/35 px-px font-semibold text-inherit dark:bg-amber-400/25">
            {c.char}
          </mark>
        ) : (
          <span key={i}>{c.char}</span>
        ),
      )}
      ?
    </span>
  );
}

export function EmailInput({
  label = "Email",
  hint,
  error,
  value,
  defaultValue = "",
  onValueChange,
  domains = COMMON_EMAIL_DOMAINS,
  delay = 700,
  completeDomains = true,
  size = "md",
  messages,
  id,
  className,
  disabled,
  onBlur,
  onFocus,
  onKeyDown,
  ref,
  "aria-describedby": describedBy,
  ...props
}: EmailInputProps) {
  const say = { ...EMAIL_INPUT_MESSAGES, ...messages };
  const [inner, setInner] = useState(defaultValue);
  const email = value ?? inner;
  const [settled, setSettled] = useState(email);
  const [focused, setFocused] = useState(false);
  const [closedFor, setClosedFor] = useState<string>();
  const [active, setActive] = useState(-1);
  const [fixed, setFixed] = useState<{ from: string; to: string; n: number }>();
  const [dismissed, setDismissed] = useState<string>();
  const inputRef = useRef<HTMLInputElement>(null);
  const caretRef = useRef<number | null>(null);
  const autoId = useId();
  const inputId = id ?? autoId;
  const noticeId = `${inputId}-notice`;
  const listId = `${inputId}-domains`;

  useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);

  // Warnings wait for a pause in typing, so the field does not nag mid-word.
  useEffect(() => {
    if (settled === email) return;
    const t = window.setTimeout(() => setSettled(email), delay);
    return () => window.clearTimeout(t);
  }, [email, settled, delay]);

  // Put the caret back after a value we rewrote (spaces stripped, a fix applied).
  useLayoutEffect(() => {
    const at = caretRef.current;
    if (at === null) return;
    caretRef.current = null;
    inputRef.current?.setSelectionRange(at, at);
  });

  useEffect(() => {
    if (!fixed) return;
    const t = window.setTimeout(() => setFixed(undefined), 3000);
    return () => window.clearTimeout(t);
  }, [fixed]);

  const update = (next: string) => {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const raw = input.value;
    const clean = raw.replace(/\s+/g, "");
    if (clean !== raw) {
      // React puts the cleaned value back once this event is done (with or without a re-render, when only a space was
      // typed); a microtask then puts the caret where it was, minus the spaces before it.
      const at = raw.slice(0, input.selectionStart ?? raw.length).replace(/\s+/g, "").length;
      queueMicrotask(() => input.isConnected && input.setSelectionRange(at, at));
    }
    setActive(-1);
    setFixed(undefined);
    update(clean);
  };

  /** Applies a repair, checks it at once and gives the field back its focus with the caret at the end. */
  const apply = (next: string, from?: string, to?: string) => {
    update(next);
    setSettled(next);
    setClosedFor(next);
    setActive(-1);
    caretRef.current = next.length;
    if (from && to) setFixed((f) => ({ from, to, n: (f?.n ?? 0) + 1 }));
    inputRef.current?.focus();
  };

  const completions = completeDomains && focused && !disabled && closedFor !== email ? completeEmailDomain(email, domains) : [];
  const open = completions.length > 0;
  const local = email.slice(0, email.lastIndexOf("@") + 1);
  const { triggerRef, floatingRef, style, portalHost } = useFloating<HTMLInputElement, HTMLUListElement>({ open, side: "bottom", align: "start", offset: 6 });

  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (!open || event.defaultPrevented) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      // Cycles through the options and back to none, so Enter can still submit the form.
      const slots = completions.length + 1;
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((i) => ((((i + 1 + step) % slots) + slots) % slots) - 1);
    } else if ((event.key === "Enter" || event.key === "Tab") && active >= 0 && completions[active]) {
      event.preventDefault();
      apply(`${local}${completions[active]}`);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setClosedFor(email);
      setActive(-1);
    }
  };

  const ready = settled === email;
  const problem = ready ? findEmailProblem(email) : null;
  const typedDomain = email.slice(email.lastIndexOf("@") + 1);
  const suggestion = ready && !problem ? suggestEmailDomain(email, domains) : null;
  const fixedEmail = suggestion ? `${local}${suggestion}` : "";
  const showSuggestion = !!suggestion && fixedEmail !== dismissed && !open;
  const warning = !!problem || showSuggestion;
  const showFixed = !!fixed && !warning;
  const spoken = problem ? problem.message : showSuggestion && suggestion ? fill(say.typoSpoken, { typed: typedDomain, domain: suggestion }) : "";

  return (
    <div data-slot="email-input" data-state={error ? "error" : warning ? "warning" : showFixed ? "fixed" : "idle"} className={cn("grid w-full min-w-0 gap-1.5", className)}>
      <MotionStyle />
      <label htmlFor={inputId} className="w-fit text-[13px] font-medium">
        {label}
      </label>
      <input
        ref={(node) => {
          inputRef.current = node;
          triggerRef.current = node;
        }}
        id={inputId}
        type="text"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        role={completeDomains ? "combobox" : undefined}
        aria-autocomplete={completeDomains ? "list" : undefined}
        aria-expanded={completeDomains ? open : undefined}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={cn(noticeId, describedBy) || undefined}
        data-warning={warning && !error ? "" : undefined}
        disabled={disabled}
        value={email}
        onChange={onChange}
        onKeyDown={onKey}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          setSettled(email);
          setActive(-1);
          onBlur?.(event);
        }}
        className={cn(fieldClass, SIZE[size], WARN_RING)}
        {...props}
      />
      {open &&
        portalHost &&
        createPortal(
          <ul
            ref={floatingRef}
            id={listId}
            role="listbox"
            aria-label={say.suggestionsLabel}
            style={style}
            className={cn(FLOAT_SURFACE, "z-50 max-w-[calc(100vw-16px)] min-w-56 overflow-auto p-1 text-[13px]")}
          >
            {completions.map((domain, index) => (
              <li
                key={domain}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                // Keep focus in the field: the click picks, the blur never fires.
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => apply(`${local}${domain}`)}
                onPointerMove={() => setActive(index)}
                className="flex cursor-pointer items-center truncate rounded-[min(7px,calc(var(--radius,1rem)*99))] px-2.5 py-1.5 aria-selected:bg-muted pointer-coarse:py-2.5"
              >
                <span className="truncate text-muted-foreground">{local}</span>
                <span className="font-medium">{domain.slice(0, typedDomain.length)}</span>
                <span className="text-muted-foreground">{domain.slice(typedDomain.length)}</span>
              </li>
            ))}
          </ul>,
          portalHost,
        )}
      <span role="status" className="sr-only">
        {spoken || (showFixed && fixed ? fill(say.fixed, { from: fixed.from, to: fixed.to }) : "")}
      </span>
      {/* A plain line stands where FormField puts its own, so the two line up side by side. */}
      <div id={noticeId} className="grid min-h-7 content-start gap-1 text-[12px] leading-[18px]">
        {error && <p className="text-red-600 dark:text-red-400">{error}</p>}
        {warning ? (
          <div data-su-m="arrive" className={cn("flex min-w-0 items-start gap-2 leading-snug", WARN_INK)}>
            <WarnGlyph />
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
              {problem ? (
                <>
                  <span className="min-w-0 flex-1 basis-40 py-1">{problem.message}</span>
                  {problem.fix && (
                    <button type="button" onClick={() => problem.fix && apply(problem.fix, email, problem.fix)} className={FIX_BUTTON}>
                      {problem.fixLabel}
                    </button>
                  )}
                </>
              ) : suggestion ? (
                <>
                  <span className="sr-only">{fill(say.typoSpoken, { typed: typedDomain, domain: suggestion })}</span>
                  <span aria-hidden="true" className="min-w-0 flex-1 basis-40 py-1">
                    {say.didYouMean} <MarkedDomain typed={typedDomain} next={suggestion} />
                  </span>
                  <span className="flex flex-none items-center gap-1">
                    <button type="button" onClick={() => apply(fixedEmail, `@${typedDomain}`, `@${suggestion}`)} aria-label={fill(say.useLabel, { email: fixedEmail })} className={FIX_BUTTON}>
                      {say.use}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDismissed(fixedEmail);
                        caretRef.current = email.length;
                        inputRef.current?.focus();
                      }}
                      aria-label={say.keepLabel}
                      title={say.keepLabel}
                      className={cn("grid size-7 cursor-pointer place-items-center rounded-[min(7px,calc(var(--radius,1rem)*99))] text-muted-foreground transition-colors duration-(--su-dur-fast) hover:bg-muted hover:text-foreground pointer-coarse:size-8", focusRing)}
                    >
                      <Close />
                    </button>
                  </span>
                </>
              ) : null}
            </div>
          </div>
        ) : showFixed && fixed ? (
          <p key={fixed.n} data-su-m="arrive" className="flex min-w-0 items-start gap-2 text-emerald-700 dark:text-emerald-400">
            <Check />
            <span className="min-w-0 [overflow-wrap:anywhere]">{fill(say.fixed, { from: fixed.from, to: fixed.to })}</span>
          </p>
        ) : hint && !error ? (
          <p className="text-muted-foreground">{hint}</p>
        ) : null}
      </div>
    </div>
  );
}

export default EmailInput;
