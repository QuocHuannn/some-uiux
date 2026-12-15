"use client";
/** @registry name="billing-toggle" type="ui" title="Billing Toggle" description="A monthly and yearly switch with a savings badge that rewrites itself once its period is chosen, and BillingPrice: an amount whose digits roll to the new price while the old price and the period ease in beside it." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/billing-toggle/billing-toggle.tsx via https://uiarc.dev/r/billing-toggle.json (fetched 2026-12-15).

/**
 * BillingToggle: a radio group of billing periods with one thumb that rides the glide spring to the chosen option
 * (lib useIndicator), retargeting mid-flight however fast it is toggled. A savings badge stays quiet until its period
 * is chosen, then tints and can swap to a different text ("Save 20%" → "Saving 20%"); every text it can show is laid
 * out in the same cell, so the option never changes width. BillingPrice rolls only the digits that change (lib
 * Odometer), and the struck-through old price and the period ease their width in and out, so nothing beside them jumps.
 */

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, SwapText, useIndicator } from "@/lib/some-uiux/motion";

export interface BillingToggleOption {
  value: string;
  label: string;
  /** Short savings note, e.g. "Save 20%". */
  badge?: string;
  /** The badge once this option is chosen, e.g. "Saving 20%". Defaults to `badge`. */
  activeBadge?: string;
}

export interface BillingToggleProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Default: Monthly, and Yearly with "Save 20%". */
  options?: BillingToggleOption[];
  /** Accessible name of the group. Default "Billing period". */
  label?: string;
  /** 32 or 40px tall. Default "md". */
  size?: "sm" | "md";
  /** Submits the chosen period with a form through a hidden input. */
  name?: string;
  disabled?: boolean;
  className?: string;
}

const DEFAULT_OPTIONS: BillingToggleOption[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly", badge: "Save 20%" },
];

const SIZE = {
  sm: { root: "p-0.5 text-[12.5px]", option: "h-7 px-3 has-[[data-badge]]:pr-1 pointer-coarse:h-9", badge: "h-5 px-1.5 text-[11px]" },
  md: { root: "p-1 text-[13.5px]", option: "h-8 px-3.5 has-[[data-badge]]:pr-1 pointer-coarse:h-10", badge: "h-6 px-2 text-[11.5px]" },
};

/** Text that swaps in place: every candidate sits in the same grid cell, so the box keeps the width of the longest. */
function StableSwap({ text, candidates }: { text: string; candidates: string[] }) {
  return (
    <span className="inline-grid justify-items-center">
      {[...new Set(candidates)].map((c) => (
        <span key={c} aria-hidden className="invisible col-start-1 row-start-1">
          {c}
        </span>
      ))}
      <SwapText value={text} className="col-start-1 row-start-1">
        {text}
      </SwapText>
    </span>
  );
}

/**
 * A billing period switch. Controlled (`value`) or not (`defaultValue`). Arrow keys move and select (one tab stop),
 * Home and End jump to the ends.
 */
export function BillingToggle({ value, defaultValue, onValueChange, options = DEFAULT_OPTIONS, label = "Billing period", size = "md", name, disabled = false, className }: BillingToggleProps) {
  const [own, setOwn] = useState(defaultValue ?? options[0]?.value);
  const current = value ?? own;
  const index = Math.max(0, options.findIndex((o) => o.value === current));
  const selected = options[index]?.value;
  const rootRef = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const { ref: thumbRef, place } = useIndicator<HTMLSpanElement>();
  const placed = useRef(false);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const measure = (instant: boolean) => {
      const b = refs.current[index];
      if (b) place({ x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight }, instant);
    };
    measure(!placed.current);
    if (!placed.current) {
      placed.current = true;
      setReady(true);
    }
    if (!root || typeof ResizeObserver === "undefined") return;
    // A real resize (a late web font, a narrower window) puts the thumb in place at once; it never replays the glide.
    let size = `${root.offsetWidth}x${root.offsetHeight}`;
    const ro = new ResizeObserver(() => {
      const now = `${root.offsetWidth}x${root.offsetHeight}`;
      if (now === size) return;
      size = now;
      measure(true);
    });
    ro.observe(root);
    return () => ro.disconnect();
  }, [index, options, place]);

  const choose = (i: number) => {
    const o = options[i];
    if (!o || disabled) return;
    refs.current[i]?.focus();
    if (o.value === current) return;
    if (value === undefined) setOwn(o.value);
    onValueChange?.(o.value);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    const rtl = step && (e.key === "ArrowLeft" || e.key === "ArrowRight") && getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    const to = e.key === "Home" ? 0 : e.key === "End" ? options.length - 1 : step ? (i + step * rtl + options.length) % options.length : -1;
    if (to < 0) return;
    e.preventDefault();
    choose(to);
  };

  const thumbLook = "rounded-full bg-card shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent),0_1px_2px_rgb(0_0_0/0.06),0_2px_6px_rgb(0_0_0/0.04)] dark:bg-[color-mix(in_srgb,var(--foreground)_12%,var(--card))] dark:shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent),0_1px_2px_rgb(0_0_0/0.3)]";

  return (
    <div
      ref={rootRef}
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={cn("relative isolate inline-flex max-w-full items-center rounded-full bg-muted shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_6%,transparent)]", SIZE[size].root, disabled && "opacity-50", className)}
    >
      <MotionStyle />
      <span ref={thumbRef} aria-hidden style={{ opacity: ready ? 1 : 0 }} className={cn("pointer-events-none absolute top-0 left-0 -z-10 will-change-transform", thumbLook)} />
      {options.map((o, i) => {
        const on = i === index;
        const badge = on ? (o.activeBadge ?? o.badge) : o.badge;
        const candidates = [o.badge, o.activeBadge].filter((t): t is string => !!t);
        return (
          <button
            key={o.value}
            ref={(el) => void (refs.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            disabled={disabled}
            onClick={() => choose(i)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "group/opt relative inline-flex min-w-0 shrink cursor-pointer items-center rounded-full font-medium whitespace-nowrap [-webkit-tap-highlight-color:transparent]",
              "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) disabled:cursor-not-allowed motion-reduce:transition-none",
              on ? "cursor-default text-foreground" : "text-muted-foreground hover:text-foreground",
              SIZE[size].option,
              focusRing,
            )}
          >
            {/* Until the thumb is measured, the chosen option draws its own, so the server render already shows the choice. */}
            {on && !ready && <span aria-hidden className={cn("absolute inset-0 -z-10", thumbLook)} />}
            <span className="inline-flex min-w-0 items-center gap-2 transition-[scale] duration-(--su-dur-fast) ease-(--su-ease-out) group-active/opt:not-group-aria-checked/opt:scale-[.97] motion-reduce:transition-none">
              {/* Too narrow for every period and badge: labels truncate before the switch ever overflows its row. */}
              <span className="min-w-0 truncate">{o.label}</span>
              {badge && (
                <span
                  data-badge=""
                  className={cn(
                    "inline-flex flex-none items-center rounded-full font-medium tabular-nums transition-[background-color,color] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
                    on ? "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300" : "bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] text-[color-mix(in_srgb,var(--foreground)_66%,transparent)]",
                    SIZE[size].badge,
                  )}
                >
                  <StableSwap text={badge} candidates={candidates} />
                </span>
              )}
            </span>
          </button>
        );
      })}
      {name && <input type="hidden" name={name} value={selected ?? ""} disabled={disabled} />}
    </div>
  );
}

export interface BillingPriceProps {
  amount: number;
  /** Symbol before the amount. Default "$". */
  currency?: string;
  /** Text after the price, e.g. "/ mo". Swaps in place and eases its width when it changes. */
  period?: string;
  /** The previous price, struck through beside the amount while it is higher. */
  was?: number;
  /** Fraction digits. Default 0. */
  decimals?: number;
  /** Grouping marks. Default "en-US", fixed so the server and the browser print the same text. */
  locale?: string;
  size?: "md" | "lg";
  className?: string;
}

/**
 * A price that rolls to its new amount: only the digits that change turn, up for more and down for less, one place
 * after another from the right. The old price folds in and out beside it.
 */
export function BillingPrice({ amount, currency = "$", period, was, decimals = 0, locale = "en-US", size = "md", className }: BillingPriceProps) {
  const format = (n: number) => n.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const showWas = was !== undefined && was > amount;
  // A code such as "CHF" needs a space before the number; a sign such as "$" sits right against it.
  const wide = currency.length > 1;
  // The old price keeps its last text while it folds away, so it never blanks mid-exit.
  const [lastWas, setLastWas] = useState(was);
  if (showWas && was !== lastWas) setLastWas(was);
  return (
    <span className={cn("inline-flex min-w-0 flex-wrap items-end gap-x-2 gap-y-1", className)}>
      <MotionStyle />
      <span className={cn("inline-flex items-start font-semibold tracking-tight text-foreground tabular-nums", size === "lg" ? "text-[34px] leading-none" : "text-[26px] leading-none")}>
        <span className={cn("mt-[0.12em] font-medium text-muted-foreground", wide ? "mr-[0.18em] text-[0.42em]" : "mr-[0.04em] text-[0.5em]")}>{currency}</span>
        <Odometer value={amount} format={format} />
      </span>
      <span className="inline-flex items-baseline pb-[0.2em] text-[13px] whitespace-nowrap text-muted-foreground">
        <span
          aria-hidden={!showWas || undefined}
          className={cn(
            "inline-grid transition-[grid-template-columns,opacity] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
            showWas ? "grid-cols-[1fr] opacity-100" : "grid-cols-[0fr] opacity-0",
          )}
        >
          <span className="min-w-0 overflow-hidden">
            <del className="inline-block pr-1.5 tabular-nums decoration-1">
              <span className="sr-only">Was </span>
              {wide ? `${currency}\u00a0` : currency}
              {lastWas !== undefined ? format(lastWas) : ""}
            </del>
          </span>
        </span>
        {period && (
          <SwapText value={period} className="whitespace-nowrap">
            {period}
          </SwapText>
        )}
      </span>
    </span>
  );
}

export default BillingToggle;
