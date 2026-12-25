"use client";

/**
 * Shared pieces of the Commerce App: glyphs, money and date formats, the status badges, product thumbnails (a
 * photo or a swatch of the first colourway), the card frame and the page heading every screen starts with.
 */
import type { ReactNode } from "react";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { cn, dateText, focusRing } from "@/lib/some-uiux/utils";
import type { Order, Payment, Product, ProductStatus, Segment, Stage } from "./commerce-app-data";

export const glyph = (d: string, className?: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);

export const ICON = {
  overview: "M2.5 7.5 8 3l5.5 4.5V13H2.5z",
  orders: "M3 4.5h10l-1 8H4zM5.5 4.5a2.5 2.5 0 0 1 5 0",
  products: "M5 2.5h6l1.5 5h-9zM8 7.5V12M5.5 13.5h5",
  shipping: "M1.5 4h8v6.5h-8zM9.5 6.5h3l2 2v2h-5M4 12.5a1.25 1.25 0 1 0 0-.01M11.5 12.5a1.25 1.25 0 1 0 0-.01",
  customers: "M6 7.5a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5zM2 13c.4-2.2 2-3.5 4-3.5s3.6 1.3 4 3.5M10.5 3.2a2.25 2.25 0 0 1 0 4.1M12 9.8c1 .5 1.8 1.6 2 3.2",
  settings: "M2.5 4.5h7M12.5 4.5h1M2.5 11.5h1M6.5 11.5h7M11 3v3M5 10v3",
  spark: "M8 2.5 9.2 6.8 13.5 8 9.2 9.2 8 13.5 6.8 9.2 2.5 8 6.8 6.8z",
  plus: "M8 3v10M3 8h10",
  download: "M8 2.5V10M5 7l3 3 3-3M3 12.5h10",
  print: "M4.5 6V2.5h7V6M4.5 11.5h-2v-5h11v5h-2M4.5 9.5h7v4h-7z",
  check: "M3.5 8.5l3 3 6-7",
  archive: "M2.5 3.5h11v3h-11zM3.5 6.5v6h9v-6M6.5 9h3",
  mail: "M2.5 4h11v8h-11zM2.5 4.5 8 9l5.5-4.5",
  arrowRight: "M3.5 8h9M9 4.5 12.5 8 9 11.5",
  eye: "M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8zM8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  tag: "M2.5 2.5h5l6 6-5 5-6-6zM5.25 5.25h.01",
  grid: "M2.5 2.5h4.5V7H2.5zM9 2.5h4.5V7H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9z",
  rows: "M2.5 4h11M2.5 8h11M2.5 12h11",
  undo: "M5 3.5 2.5 6 5 8.5M2.5 6H10a3.5 3.5 0 0 1 0 7H6",
  pin: "M8 14s4.5-4 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 10 8 14 8 14zM8 8a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  clock: "M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM8 4.5V8l2.5 1.5",
  more: "M3.5 8h.01M8 8h.01M12.5 8h.01",
  bell: "M4 11V7.5a4 4 0 0 1 8 0V11l1 1.5H3L4 11zM6.5 14h3",
} as const;

/* ── Formats (UTC, so the server and the browser print the same) ── */

const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const USD0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const SHORT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const STAMP = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" });

/** Cents as dollars with cents: $390.90. */
export const money = (cents: number) => USD.format(cents / 100);
/** Cents as whole dollars: $3,434. */
export const money0 = (cents: number) => USD0.format(cents / 100);
export const shortDate = (t: number | string) => SHORT.format(typeof t === "string" ? Date.parse(t) : t);
export const stamp = (t: number | string) => dateText(STAMP, typeof t === "string" ? Date.parse(t) : t);
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

export const reducedMotion = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Waits like a model call would, and rejects with an AbortError when the signal fires. */
export function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException("Aborted", "AbortError"));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
}

/* ── Badges ── */

const STAGE: Record<Stage, { label: string; tone: BadgeTone }> = {
  queued: { label: "To print", tone: "neutral" },
  printing: { label: "Printing", tone: "info" },
  packed: { label: "Packed", tone: "accent" },
  shipped: { label: "Shipped", tone: "info" },
  delivered: { label: "Delivered", tone: "success" },
  returned: { label: "Returned", tone: "danger" },
};
export const stageLabel = (s: Stage) => STAGE[s].label;

export function StageBadge({ order }: { order: Order }) {
  const s = STAGE[order.stage];
  return (
    <Badge size="sm" tone={order.damaged && order.stage === "delivered" ? "warning" : s.tone} dot>
      {order.damaged && order.stage === "delivered" ? "Damaged" : s.label}
    </Badge>
  );
}

const PAY: Record<Payment, { label: string; tone: BadgeTone }> = {
  paid: { label: "Paid", tone: "success" },
  pending: { label: "Pending", tone: "warning" },
  partial: { label: "Part refunded", tone: "neutral" },
  refunded: { label: "Refunded", tone: "neutral" },
};
export const paymentLabel = (p: Payment) => PAY[p].label;

export function PaymentBadge({ payment }: { payment: Payment }) {
  return (
    <Badge size="sm" tone={PAY[payment].tone} dot>
      {PAY[payment].label}
    </Badge>
  );
}

const STATUS: Record<ProductStatus, BadgeTone> = { active: "success", draft: "neutral", archived: "warning" };
export const statusLabel = (s: ProductStatus) => s[0].toUpperCase() + s.slice(1);

export function StatusBadge({ status }: { status: ProductStatus }) {
  return (
    <Badge size="sm" tone={STATUS[status]} dot>
      {statusLabel(status)}
    </Badge>
  );
}

const SEGMENT: Record<Segment, BadgeTone> = { Repeat: "success", New: "info", "At risk": "danger", Wholesale: "accent" };

export function SegmentBadge({ segment }: { segment: Segment }) {
  return (
    <Badge size="sm" tone={SEGMENT[segment]} dot>
      {segment}
    </Badge>
  );
}

/* ── Thumbnails ── */

/** A product photo, or its first colourway as a swatch when there is none. Decorative: the name sits next to it. */
export function Thumb({ product, images, size = 32, fill, className }: { product: Product | undefined; images?: Record<string, string>; size?: number; fill?: boolean; className?: string }) {
  const src = product?.image ? images?.[product.image] : undefined;
  const style = fill ? undefined : { width: size, height: size };
  const box = cn(fill && "aspect-square w-full rounded-xl", className);
  if (src)
    // eslint-disable-next-line @next/next/no-img-element -- a plain img keeps the template free of next/image
    return <img src={src} alt="" width={size} height={size} loading="lazy" style={style} className={cn("shrink-0 rounded-[8px] border border-border/60 bg-muted object-cover", box)} />;
  const hex = product?.colours[0]?.hex ?? "#ddd";
  return (
    <span aria-hidden="true" style={{ ...style, background: `radial-gradient(circle at 35% 30%, color-mix(in srgb, ${hex} 55%, white), ${hex})` }} className={cn("block shrink-0 rounded-[8px] border border-border/60", box)} />
  );
}

/** Up to three thumbnails stacked, then the count of lines. */
export function ThumbStack({ order, products, images }: { order: Order; products: Map<string, Product>; images?: Record<string, string> }) {
  const shown = order.lines.slice(0, 3);
  const units = order.lines.reduce((s, l) => s + l.qty, 0);
  return (
    <span className="flex items-center gap-1.5">
      <span className="flex">
        {shown.map((l, i) => (
          <Thumb key={l.product} product={products.get(l.product)} images={images} size={22} className={cn("ring-2 ring-card", i > 0 && "-ml-2")} />
        ))}
      </span>
      <span className="text-[12.5px] text-muted-foreground tabular-nums">{units}</span>
    </span>
  );
}

/* ── Frames ── */

export function Panel({ title, action, children, className, bodyClassName, id }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string; id?: string }) {
  return (
    <section aria-labelledby={title ? id : undefined} className={cn("min-w-0 rounded-2xl border bg-card text-card-foreground shadow-xs", className)}>
      {title && (
        <header className="flex min-h-12 items-center justify-between gap-3 border-b px-4 py-2.5">
          <h2 id={id} className="text-[14px] font-medium">
            {title}
          </h2>
          {action}
        </header>
      )}
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

export function PageHead({ title, badge, description, actions, meta }: { title: ReactNode; badge?: ReactNode; description?: ReactNode; actions?: ReactNode; meta?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[19px] leading-6 font-semibold tracking-[-0.01em]">{title}</h1>
          {badge}
        </div>
        {description && <p className="text-[14px] leading-[22px] text-muted-foreground">{description}</p>}
        {meta}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** A link to another screen of the app, as a plain text link. */
export function RouteLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} className={cn("rounded-[4px] font-medium underline-offset-4 hover:underline", focusRing, className)}>
      {children}
    </a>
  );
}

/** The agent at work: a soft line with a dot that breathes (still with reduced motion). */
export function Thinking({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-2 text-[13.5px] text-muted-foreground">
      <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-[var(--su-accent,#6366f1)] motion-reduce:animate-none" />
      {children}
    </p>
  );
}

/** Starts a CSV download of rows. */
export function downloadCsv(name: string, rows: (string | number)[][]) {
  const text = rows.map((r) => r.map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : String(c))).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
