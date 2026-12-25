"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn } from "@/lib/some-uiux/utils";
import { PATTERNS, parseAmount, pickPrice, type CardBilling, type CardLayout, type CardMotion, type CardPattern, type CardPrice, type CardTone } from "./pricing-card-utils";

export * from "./pricing-card-utils";

export interface PricingCardProps {
  name: ReactNode;
  description?: ReactNode;
  /** Sits on the pattern, on its own solid chip. */
  badge?: ReactNode;
  /** One price, or one per billing option. Numbers animate when the billing changes; text like Custom shows as is. */
  price: CardPrice | Record<string, CardPrice>;
  billing?: CardBilling;
  /** Keep to about four. */
  features?: ReactNode[];
  cta?: { label: ReactNode; href?: string; onClick?: () => void };
  /** Size of the button; "lg" matches the hero's and the call to action's. Default "md". */
  ctaSize?: "md" | "lg";
  footnote?: ReactNode;
  pattern?: CardPattern;
  layout?: CardLayout;
  /** The pattern's ground. The panel with the text stays the card colour. */
  tone?: CardTone;
  /** Accent ground (default var(--primary)). */
  accent?: string;
  /** The colour the accent pattern is tinted from (default var(--primary-foreground)). */
  accentForeground?: string;
  /** hover: drifts on enter and while hovered. always: a slow loop. none: still. */
  motion?: CardMotion;
  /** Seconds per tile. */
  speed?: number;
  className?: string;
}

const KEYFRAMES = `
@keyframes su-pc-drift{from{-webkit-mask-position:0 0;mask-position:0 0}to{-webkit-mask-position:var(--pc-dx) var(--pc-dy);mask-position:var(--pc-dx) var(--pc-dy)}}
@keyframes su-pc-enter{from{-webkit-mask-position:0 0;mask-position:0 0}to{-webkit-mask-position:var(--pc-dx) var(--pc-dy);mask-position:var(--pc-dx) var(--pc-dy)}}
[data-su-pc][data-live="true"][data-motion="always"] [data-su-pc-pat]{animation:su-pc-drift calc(var(--pc-speed)*1s) linear infinite}
[data-su-pc][data-live="true"][data-motion="hover"][data-entered="true"] [data-su-pc-pat]{animation:su-pc-enter .9s cubic-bezier(.22,1,.36,1) 1 both}
[data-su-pc][data-live="true"][data-motion="hover"]:hover [data-su-pc-pat]{animation:su-pc-drift calc(var(--pc-speed)*1s) linear infinite}
@media (prefers-reduced-motion:reduce){[data-su-pc] [data-su-pc-pat]{animation:none!important}}
`;

const PILL = "rounded-full bg-[color-mix(in_srgb,var(--pc-accent)_14%,transparent)] px-1.5 text-[11px] font-medium text-[color-mix(in_srgb,var(--pc-accent)_60%,var(--foreground))]";

function Amount({ value }: { value: string | number }) {
  const p = parseAmount(value);
  if (!p) return <span>{value}</span>;
  return (
    <AnimatedNumber
      value={p.value}
      prefix={p.prefix}
      suffix={p.suffix}
      format={{ minimumFractionDigits: p.decimals, maximumFractionDigits: p.decimals, useGrouping: p.grouped }}
    />
  );
}

/** One offer on a hairline card, with an optional drawn pattern around, above or framing a solid panel. */
export function PricingCard({
  name,
  description,
  badge,
  price,
  billing,
  features,
  cta,
  ctaSize = "md",
  footnote,
  pattern = "zigzag",
  layout = "plain",
  tone = "plain",
  accent = "var(--primary)",
  accentForeground = "var(--primary-foreground)",
  motion = "hover",
  speed = 3,
  className,
}: PricingCardProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [entered, setEntered] = useState(false);
  const [own, setOwn] = useState<string>();
  const bill = billing?.value ?? own ?? billing?.defaultValue ?? billing?.options[0]?.value;
  const p = PATTERNS[pattern];
  const shown = pickPrice(price, bill);
  const patterned = layout !== "plain";

  useEffect(() => {
    const el = root.current;
    if (!el || !patterned || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => {
      setLive(e.isIntersecting);
      if (e.isIntersecting) setEntered(true);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [patterned]);

  const ground =
    tone === "accent" ? accent : tone === "inverted" ? "var(--foreground)" : "color-mix(in srgb, var(--foreground) 10%, var(--card))";
  const ink = tone === "accent" ? `color-mix(in srgb, ${accentForeground} 24%, transparent)` : tone === "inverted" ? "color-mix(in srgb, var(--background) 24%, transparent)" : "color-mix(in srgb, var(--foreground) 18%, transparent)";

  const Pattern = patterned ? (
    <div aria-hidden="true" className={cn("pointer-events-none absolute", layout === "band" ? "inset-x-0 top-0 h-12" : "inset-0")} style={{ background: ground }}>
      <div
        data-su-pc-pat=""
        className="absolute inset-0"
        style={{ background: ink, WebkitMaskImage: p.mask, maskImage: p.mask, WebkitMaskSize: `${p.w}px ${p.h}px`, maskSize: `${p.w}px ${p.h}px` }}
      />
    </div>
  ) : null;

  const chip = badge != null && (
    <span className="inline-flex h-6 items-center rounded-full border border-border bg-card px-2.5 text-[12px] font-medium text-foreground [border-color:color-mix(in_srgb,var(--foreground)_9%,transparent)]">{badge}</span>
  );
  const chipOnPattern = chip && (layout === "full" || layout === "band");

  const cardCta = cta && (cta.href ? (
    <a href={cta.href} onClick={cta.onClick} className={buttonClass("primary", ctaSize, false, "w-full")}>
      {cta.label}
    </a>
  ) : (
    <Button size={ctaSize} onClick={cta.onClick} className="w-full">
      {cta.label}
    </Button>
  ));

  const body = (
    <div className="flex flex-col gap-6">
      {chip && !chipOnPattern && <div className="-mb-1 flex">{chip}</div>}
      <header className="flex flex-col gap-1.5">
        <h3 id={id} className="font-heading text-[16px] font-semibold tracking-tight">
          {name}
        </h3>
        {description != null && <p className="text-[14px] leading-relaxed text-muted-foreground">{description}</p>}
      </header>
      {billing && bill !== undefined && (
        <SegmentedControl
          aria-label="Billing period"
          size="sm"
          className="self-start"
          value={bill}
          onValueChange={(v) => {
            if (billing.value === undefined) setOwn(v);
            billing.onValueChange?.(v);
          }}
          options={billing.options.map((o) => ({
            value: o.value,
            label: (
              <span className="inline-flex items-center gap-1.5">
                {o.label}
                {o.badge != null && <span className={PILL}>{o.badge}</span>}
              </span>
            ),
          }))}
        />
      )}
      <div aria-live="polite">
        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-[44px] leading-none font-semibold tracking-[-0.035em] tabular-nums">
            <Amount value={shown.amount} />
          </span>
          {shown.was != null && (
            <span className="text-[16px] text-muted-foreground tabular-nums line-through">
              <span className="sr-only">was </span>
              {shown.was}
            </span>
          )}
          {shown.per != null && <span className="text-[14px] text-muted-foreground">{shown.per}</span>}
        </p>
        {shown.note != null && <p className="mt-2 text-[13px] text-muted-foreground">{shown.note}</p>}
      </div>
      {cardCta}
      {features && features.length > 0 && (
        <ul className="flex flex-col gap-3 border-t pt-5 text-[14px] [border-color:color-mix(in_srgb,var(--foreground)_9%,transparent)]">
          {features.map((f, i) => (
            <li key={i} className="flex gap-2.5 leading-snug">
              <svg viewBox="0 0 16 16" aria-hidden="true" className="mt-0.5 size-4 flex-none text-[color-mix(in_srgb,var(--pc-accent)_80%,var(--foreground))]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3.5 8.5l3 3 6-7" />
              </svg>
              <span className="min-w-0">{f}</span>
            </li>
          ))}
        </ul>
      )}
      {footnote != null && <p className="-mt-2 text-[13px] text-muted-foreground">{footnote}</p>}
    </div>
  );

  const outer =
    layout === "full" ? (badge != null ? "p-6 pt-16" : "p-6") : layout === "frame" ? "p-2.5" : layout === "band" ? "pt-12" : "";
  const panel =
    layout === "plain" ? "p-6" : layout === "band" ? "relative bg-card p-6" : "relative rounded-xl bg-card p-6";

  return (
    <div
      ref={root}
      data-su-pc=""
      data-motion={motion}
      data-live={live && motion !== "none"}
      data-entered={entered}
      role="group"
      aria-labelledby={id}
      className={cn("relative w-full max-w-[380px] rounded-2xl text-card-foreground", className)}
      style={{ "--pc-mask": p.mask, "--pc-dx": `${p.dx}px`, "--pc-dy": `${p.dy}px`, "--pc-speed": speed, "--pc-accent": accent } as CSSProperties}
    >
      <style>{KEYFRAMES}</style>
      <div className={cn("relative overflow-hidden rounded-2xl border bg-card [border-color:color-mix(in_srgb,var(--foreground)_9%,transparent)]", outer)}>
        {Pattern}
        {chipOnPattern && <div className={cn("absolute left-6", layout === "band" ? "top-3" : "top-5")}>{chip}</div>}
        <div className={panel}>{body}</div>
      </div>
    </div>
  );
}

export default PricingCard;
