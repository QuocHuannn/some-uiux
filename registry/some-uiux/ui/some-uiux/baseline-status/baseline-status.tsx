"use client";
/* Adapted from goosen-x/gooseui (MIT, © 2024 GooseUI) registry/gooseui/ui/baseline-status.tsx and registry/gooseui/lib/baseline-checks.ts @2898c0d. */

/**
 * BaselineStatus: how safe a web platform feature is to use, for docs and component pages. It shows the Baseline tier
 * (widely available, newly available, limited, or no data) with the year it got there, and can test the reader's own
 * browser and say whether this one supports the feature. A pill for inline use; a card with a short explanation of
 * the tier for a docs sidebar.
 *
 * The data comes from props: nothing is fetched. The browser test is real feature detection (CSS.supports, a parsed
 * rule or an API check), never a user-agent guess, and runs after hydration so server and client agree.
 *
 * Changes from the source: our own neutral glyphs instead of the official logos, no network request, a card variant
 * with an explanation, kit status colours, the check row read through useSyncExternalStore and a smaller check table.
 */

import { useSyncExternalStore, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { CheckCircle2, MinusCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/some-uiux/utils";

export type BaselineTier = "widely" | "newly" | "limited" | "unknown";

/** How to detect a feature in the reader's browser. Use one of `css`, `selector` or `test`. */
export interface FeatureCheck {
  /** `CSS.supports(property, value)`. */
  css?: [property: string, value: string];
  /** `CSS.supports("selector(…)")`, e.g. ":has(*)". */
  selector?: string;
  /** Any other detection. Runs in the browser only. */
  test?: () => boolean;
}

/** Built-in checks for common features, keyed by their web-features id. */
export const FEATURE_CHECKS = {
  "anchor-positioning": { css: ["anchor-name", "--a"] },
  "container-queries": { css: ["container-type", "inline-size"] },
  "has": { selector: ":has(*)" },
  "nesting": {
    test: () => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(".a{.b{color:red}}");
      return (sheet.cssRules[0] as CSSStyleRule | undefined)?.cssRules?.length === 1;
    },
  },
  "popover": { test: () => "popover" in HTMLElement.prototype },
  "dialog": { test: () => typeof HTMLDialogElement === "function" && "showModal" in HTMLDialogElement.prototype },
  "view-transitions": { test: () => "startViewTransition" in document },
  "scroll-driven-animations": { css: ["animation-timeline", "scroll()"] },
  "subgrid": { css: ["grid-template-columns", "subgrid"] },
  "text-wrap-balance": { css: ["text-wrap", "balance"] },
  "color-mix": { css: ["color", "color-mix(in oklab, red, blue)"] },
  "oklch": { css: ["color", "oklch(60% 0.1 200)"] },
  "starting-style": { test: () => typeof CSSStartingStyleRule === "function" },
  "transition-behavior": { css: ["transition-behavior", "allow-discrete"] },
  "field-sizing": { css: ["field-sizing", "content"] },
  "interpolate-size": { css: ["interpolate-size", "allow-keywords"] },
  "dvh": { css: ["height", "100dvh"] },
  "resize-observer": { test: () => typeof ResizeObserver === "function" },
} satisfies Record<string, FeatureCheck>;

export type KnownFeature = keyof typeof FEATURE_CHECKS;

const TIER: Record<BaselineTier, { label: string; short: string; text: string; tile: string; explain: string }> = {
  widely: {
    label: "Widely available",
    short: "Widely available",
    text: "text-emerald-700 dark:text-emerald-400",
    tile: "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950",
    explain: "It has worked in every major browser for at least two and a half years. Safe to use without a fallback.",
  },
  newly: {
    label: "Newly available",
    short: "Newly available",
    text: "text-sky-700 dark:text-sky-400",
    tile: "bg-sky-600 text-white dark:bg-sky-500 dark:text-sky-950",
    explain: "It works in the latest version of every major browser. Older versions still in use may lack it, so keep a fallback for now.",
  },
  limited: {
    label: "Limited availability",
    short: "Limited",
    text: "text-amber-700 dark:text-amber-400",
    tile: "bg-amber-500 text-amber-950 dark:bg-amber-400",
    explain: "At least one major browser does not support it yet. Treat it as an enhancement and test the fallback.",
  },
  unknown: {
    label: "No data",
    short: "No data",
    text: "text-muted-foreground",
    tile: "bg-muted text-muted-foreground",
    explain: "There is no support data for this feature yet.",
  },
};

/** Our own tier glyphs: a double tick, a tick with a spark, a broken tick and a dash. */
function TierGlyph({ tier, className }: { tier: BaselineTier; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={cn("shrink-0", className)} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      {tier === "widely" && (
        <>
          <path d="M2.5 10.5 6 14l7.5-8" />
          <path d="M9.5 13.5 10 14l7.5-8" />
        </>
      )}
      {tier === "newly" && (
        <>
          <path d="M3 10.5 7 14.5 14.5 6.5" />
          <path d="M16 2.5v3M14.5 4h3" strokeWidth={1.6} />
        </>
      )}
      {tier === "limited" && (
        <>
          <path d="M3 10.5 6.5 14" />
          <path d="M10 10.5 15.5 5" />
        </>
      )}
      {tier === "unknown" && <path d="M5 10h10" />}
    </svg>
  );
}

const SIZE = {
  sm: { pill: "h-6 gap-1.5 px-2 text-[11.5px]", tile: "size-4 rounded-[5px] [&_svg]:size-3" },
  md: { pill: "h-7 gap-2 px-2.5 text-[12.5px]", tile: "size-[18px] rounded-md [&_svg]:size-3.5" },
} as const;

export interface BaselineStatusProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  /** The Baseline tier. */
  status: BaselineTier;
  /** When it reached that tier: a year or a short date ("Mar 2024"). Shown as "since …". */
  since?: string | number;
  /** The feature's name, shown in the card and in the browser check ("the Popover API"). */
  feature?: string;
  /** Test the reader's browser: a built-in id or your own detection. No row without it. */
  check?: KnownFeature | FeatureCheck;
  /** `pill` for inline use; `card` adds the feature name and what the tier means. */
  variant?: "pill" | "card";
  size?: keyof typeof SIZE;
  /** Pill only: just the glyph, with the label as its accessible name. */
  iconOnly?: boolean;
  /** Extra content at the bottom of the card, such as a link to the spec. */
  footer?: ReactNode;
}

const noSubscription = () => () => {};

export function BaselineStatus({ status, since, feature, check, variant = "pill", size = "md", iconOnly = false, footer, className, ...rest }: BaselineStatusProps) {
  const tier = TIER[status];
  const detect = typeof check === "string" ? (FEATURE_CHECKS[check] as FeatureCheck) : check;
  // null on the server and during hydration; true/false once the browser has been tested.
  const supported = useSyncExternalStore(
    noSubscription,
    () => {
      if (!detect) return null;
      try {
        if (detect.test) return detect.test();
        if (detect.css) return CSS.supports(...detect.css);
        return detect.selector ? CSS.supports(`selector(${detect.selector})`) : null;
      } catch {
        return false;
      }
    },
    () => null,
  );
  const label = `Baseline: ${tier.label}${since && status !== "limited" && status !== "unknown" ? ` since ${since}` : ""}`;
  const name = feature ?? "this feature";

  const checkRow = detect ? (
    <p className={cn("flex items-center gap-1.5 text-[12.5px]", supported === null && "invisible")} aria-hidden={supported === null || undefined}>
      {supported ? <CheckCircle2 aria-hidden="true" className="size-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" /> : supported === false ? <XCircle aria-hidden="true" className="size-3.5 shrink-0 text-red-600 dark:text-red-400" /> : <MinusCircle aria-hidden="true" className="size-3.5 shrink-0" />}
      <span className="text-muted-foreground">
        {supported ? "Your browser supports" : "Your browser does not support"} <span className="font-medium text-foreground">{name}</span>
      </span>
    </p>
  ) : null;

  if (variant === "card") {
    return (
      <div data-slot="baseline-status" data-status={status} className={cn("grid w-full max-w-sm gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground", className)} {...rest}>
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className={cn("grid size-9 shrink-0 place-items-center rounded-lg [&_svg]:size-5", tier.tile)}>
            <TierGlyph tier={status} />
          </span>
          <div className="min-w-0">
            {feature && <p className="text-[12px] font-medium text-muted-foreground">{feature}</p>}
            <p className={cn("text-[14px] font-semibold leading-5", tier.text)}>
              <span className="sr-only">Baseline: </span>
              {tier.label}
              {since && status !== "limited" && status !== "unknown" && <span className="font-normal text-muted-foreground"> since {since}</span>}
            </p>
          </div>
        </div>
        <p className="text-[13px] leading-5 text-muted-foreground">{tier.explain}</p>
        {checkRow}
        {footer}
      </div>
    );
  }

  const pill = (
    <span
      role={iconOnly ? "img" : undefined}
      aria-label={iconOnly ? label : undefined}
      title={iconOnly ? label : undefined}
      className={cn("inline-flex shrink-0 items-center rounded-full border border-border bg-background font-medium", iconOnly ? "p-1" : SIZE[size].pill)}
    >
      <span aria-hidden="true" className={cn("grid place-items-center", SIZE[size].tile, tier.tile)}>
        <TierGlyph tier={status} />
      </span>
      {!iconOnly && (
        <span className="whitespace-nowrap">
          <span className="sr-only">Baseline: </span>
          <span className={tier.text}>{tier.short}</span>
          {since && status !== "limited" && status !== "unknown" && (
            <span className="font-normal text-muted-foreground">
              <span aria-hidden="true"> · </span>
              <span className="sr-only"> since </span>
              {since}
            </span>
          )}
        </span>
      )}
    </span>
  );

  return (
    <div data-slot="baseline-status" data-status={status} className={cn("inline-flex flex-wrap items-center gap-x-3 gap-y-1.5", className)} {...rest}>
      {pill}
      {checkRow}
    </div>
  );
}

export default BaselineStatus;
