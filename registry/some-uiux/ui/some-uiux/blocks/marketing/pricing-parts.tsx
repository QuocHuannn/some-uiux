"use client";

import type { ReactNode } from "react";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { cn } from "@/lib/some-uiux/utils";
import { type PlanCta, type PlanPrice, type PlanSeats } from "./pricing-plans-utils";

/** Hairline colour used by every pricing divider. */
export const HAIRLINE = "[border-color:color-mix(in_srgb,var(--foreground)_8%,transparent)]";

/** `accent` sets one CSS variable that the edge, glow, checks and badges read. */
export function accentStyle(accent: string) {
  return { "--su-pricing-accent": accent } as React.CSSProperties;
}

export function Check({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3.5 flex-none", className)} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}

export function Dash({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3.5 flex-none", className)} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M5 8h6" />
    </svg>
  );
}

/** A small "i" that explains a feature or row on hover and focus. */
export function InfoTip({ content, className }: { content: ReactNode; className?: string }) {
  return (
    <Tooltip content={content} className="inline-flex">
      <button
        type="button"
        aria-label="More about this"
        className={cn("inline-grid size-4 place-items-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring", className)}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
          <circle cx="8" cy="8" r="6" />
          <path d="M8 7.2v3.3" />
          <path d="M8 5.2v.1" />
        </svg>
      </button>
    </Tooltip>
  );
}

/** A pill that sits in a head or switch, tinted by the accent. */
export function AccentPill({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "rounded-full bg-[color-mix(in_srgb,var(--su-pricing-accent)_14%,transparent)] px-1.5 text-[11px] font-medium text-[color-mix(in_srgb,var(--su-pricing-accent)_60%,var(--foreground))]",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** The big price, the struck-through old price, the period and the note under it. */
export function PriceBlock({ price, size = "md" }: { price: PlanPrice; size?: "md" | "lg" }) {
  return (
    <div aria-live="polite">
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className={cn("font-semibold tracking-[-0.035em] tabular-nums", size === "lg" ? "text-[44px] @[400px]:text-[48px]" : "text-[40px]")}>{price.amount}</span>
        {price.was != null && (
          <span className="text-[16px] text-muted-foreground tabular-nums line-through decoration-[color-mix(in_srgb,var(--foreground)_40%,transparent)]">
            <span className="sr-only">was </span>
            {price.was}
          </span>
        )}
        {price.per != null && <span className="text-[13px] text-muted-foreground">{price.per}</span>}
      </p>
      {price.seats && <SeatMeter seats={price.seats} />}
      {price.note != null && <p className="mt-2 text-[12.5px] leading-snug text-muted-foreground">{price.note}</p>}
    </div>
  );
}

/** Limited seats as one segment each: claimed in the accent, held pale, the rest empty, with the count left. */
export function SeatMeter({ seats }: { seats: PlanSeats }) {
  const total = Math.max(1, Math.round(seats.total));
  const claimed = Math.min(total, Math.max(0, Math.round(seats.claimed)));
  const held = Math.min(total - claimed, Math.max(0, Math.round(seats.held ?? 0)));
  const left = total - claimed - held;
  const noun = seats.noun ?? "seats";
  return (
    <div className="mt-4">
      <div
        role="meter"
        aria-label={noun}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={claimed + held}
        aria-valuetext={`${left} of ${total} ${noun} left, ${claimed} claimed`}
        className="flex h-1.5 gap-[3px]"
      >
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              "min-w-0 flex-1 rounded-full transition-colors duration-(--su-dur-slow) ease-(--su-ease-out)",
              i < claimed ? "bg-[color:var(--su-pricing-accent,#6366f1)]" : i < claimed + held ? "bg-[color-mix(in_srgb,var(--su-pricing-accent,#6366f1)_40%,transparent)]" : "bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)]",
            )}
          />
        ))}
      </div>
      <p aria-hidden="true" className="mt-2 flex items-baseline justify-between gap-3 text-[12.5px] tabular-nums">
        <span className="font-medium text-foreground">
          {left} of {total} {noun} left
        </span>
        <span className="text-muted-foreground">{claimed} claimed</span>
      </p>
    </div>
  );
}

/** The plan button: a link with `href`, a button with `onClick`, or the same button without an action. */
export function PlanButton({ cta, featured, size = "md", className }: { cta: PlanCta; featured?: boolean; size?: "sm" | "md" | "lg"; className?: string }) {
  const variant = cta.variant ?? (featured ? "primary" : "secondary");
  if (cta.disabled) {
    return (
      <Button variant="secondary" size={size} disabled className={cn("w-full", className)}>
        {cta.label}
      </Button>
    );
  }
  if (cta.href) {
    return (
      <a href={cta.href} onClick={cta.onClick} className={buttonClass(variant, size, false, cn("w-full", className))}>
        {cta.label}
      </a>
    );
  }
  return (
    <Button variant={variant} size={size} onClick={cta.onClick} className={cn("w-full", className)}>
      {cta.label}
    </Button>
  );
}
