"use client";

/**
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan)
 * src/app/(main)/dashboard/ecommerce/_components/kpi-strip.tsx and
 * src/app/(main)/dashboard/ecommerce/_components/recent-orders-table/formatters.ts @5758ace.
 *
 * Shared pieces of the E-commerce Admin: glyphs, money and date formats, the status badges, generated product
 * thumbnails, the card frame, the period maths behind the KPIs and charts, and the CSV download.
 */
import { useSyncExternalStore, type ReactNode } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { cn } from "@/lib/some-uiux/utils";
import { DAY, FIRST_DAY, HISTORY, LOW_STOCK, NOW, SESSIONS, totalOf, type Fulfillment, type Order, type Payment, type Product, type ProductKind, type ProductStatus } from "./ecommerce-admin-data";

export const glyph = (d: string, className?: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);

export const ICON = {
  overview: "M2.5 7.5 8 3l5.5 4.5V13H2.5z",
  orders: "M3 4.5h10l-1 8H4zM5.5 4.5a2.5 2.5 0 0 1 5 0",
  products: "M8 2 13.5 5v6L8 14 2.5 11V5zM2.5 5 8 8l5.5-3M8 8v6",
  customers: "M6 7.5a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5zM2 13c.4-2.2 2-3.5 4-3.5s3.6 1.3 4 3.5M10.5 3.2a2.25 2.25 0 0 1 0 4.1M12 9.8c1 .5 1.8 1.6 2 3.2",
  revenue: "M10.5 4.5c-.5-.8-1.4-1.2-2.5-1.2-1.5 0-2.6.8-2.6 2s1 1.7 2.6 2.1 2.7 1 2.7 2.3-1.2 2.1-2.7 2.1c-1.2 0-2.2-.5-2.7-1.4M8 2v12",
  aov: "M3 3h10v10H3zM5.5 6h5M5.5 8.5h5M5.5 11h3",
  conversion: "M2.5 3h11l-4 5v4.5l-3 1.5V8z",
  plus: "M8 3v10M3 8h10",
  download: "M8 2.5V10M5 7l3 3 3-3M3 12.5h10",
  check: "M3.5 8.5l3 3 6-7",
  refund: "M5 3.5 2.5 6 5 8.5M2.5 6H10a3.5 3.5 0 0 1 0 7H6",
  card: "M2.5 4.5h11v7h-11zM2.5 7h11",
  arrowRight: "M3.5 8h9M9 4.5 12.5 8 9 11.5",
  more: "M3.5 8h.01M8 8h.01M12.5 8h.01",
  archive: "M2.5 3.5h11v3h-11zM3.5 6.5v6h9v-6M6.5 9h3",
  restore: "M3 8a5 5 0 1 0 1.5-3.5M3 2.5v2.5h2.5",
  edit: "M10 3l3 3-7.5 7.5H2.5v-3z",
  mail: "M2.5 4h11v8h-11zM2.5 4.5 8 9l5.5-4.5",
  copy: "M5.5 5.5h7v7h-7zM3.5 10.5v-7h7",
  pin: "M8 14s4.5-4 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 10 8 14 8 14zM8 8a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  truck: "M1.5 4h8v6.5h-8zM9.5 6.5h3l2 2v2h-5M4 12.5a1.25 1.25 0 1 0 0-.01M11.5 12.5a1.25 1.25 0 1 0 0-.01",
  up: "M8 12.5v-9M4.5 7 8 3.5 11.5 7",
  down: "M8 3.5v9M4.5 9 8 12.5 11.5 9",
} as const;

/* ── Formats (UTC, so the server and the browser print the same) ── */

const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const USD0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const SHORT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const TIME = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" });

export const usd = (n: number) => USD.format(n);
export const usd0 = (n: number) => USD0.format(n);
export const formatDate = (t: number) => DATE.format(t);
export const formatShort = (t: number) => SHORT.format(t);
export const formatTime = (t: number) => TIME.format(t);
export const formatDateTime = (t: number) => `${SHORT.format(t)}, ${TIME.format(t)}`;

/** "12 min ago", "3 h ago", "Yesterday", then the date. Relative to the demo's NOW. */
export function formatAgo(t: number) {
  const min = Math.max(0, Math.round((NOW - t) / 60_000));
  if (min < 60) return min <= 1 ? "Just now" : `${min} min ago`;
  if (min < 24 * 60) return `${Math.round(min / 60)} h ago`;
  const days = Math.floor((Date.UTC(2026, 11, 4) - (t - (t % DAY))) / DAY);
  return days === 1 ? "Yesterday" : formatShort(t);
}

/** The calendar day of a UTC timestamp as a local Date, for the date filter (it compares local days). */
export const localDay = (t: number) => {
  const d = new Date(t);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes());
};

/* ── Badges: tone and words, never colour alone ── */

export const PAYMENT_TONE = { Paid: "success", Pending: "warning", Refunded: "neutral" } as const satisfies Record<Payment, string>;
export const FULFILLMENT_TONE = { Fulfilled: "success", Unfulfilled: "warning" } as const satisfies Record<Fulfillment, string>;
export const STATUS_TONE = { Active: "success", Draft: "neutral", Archived: "neutral" } as const satisfies Record<ProductStatus, string>;

export const PaymentBadge = ({ value }: { value: Payment }) => (
  <Badge tone={PAYMENT_TONE[value]} dot>
    {value}
  </Badge>
);
export const FulfillmentBadge = ({ value }: { value: Fulfillment }) => (
  <Badge tone={FULFILLMENT_TONE[value]} variant={value === "Fulfilled" ? "soft" : "outline"} dot>
    {value}
  </Badge>
);
export const StatusBadge = ({ value }: { value: ProductStatus }) => (
  <Badge tone={STATUS_TONE[value]} variant={value === "Archived" ? "outline" : "soft"}>
    {value}
  </Badge>
);

export type StockLevel = "out" | "low" | "ok";
export const stockLevel = (stock: number): StockLevel => (stock <= 0 ? "out" : stock <= LOW_STOCK ? "low" : "ok");

/** The stock count, with a Low or Out badge when it needs attention. */
export function StockCell({ stock }: { stock: number }) {
  const level = stockLevel(stock);
  return (
    <span className="inline-flex items-center justify-end gap-2">
      {level !== "ok" && (
        <Badge tone={level === "out" ? "danger" : "warning"} size="sm">
          {level === "out" ? "Out" : "Low"}
        </Badge>
      )}
      <span className={cn("tabular-nums", level === "out" && "text-muted-foreground")}>{stock.toLocaleString("en-US")}</span>
    </span>
  );
}

/* ── Product thumbnails: a tinted tile with a line drawing, generated, no photos ── */

const KIND_PATH: Record<ProductKind, string> = {
  mug: "M6 8h9v7a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3zM15 10h1.5a2 2 0 0 1 0 4H15M8.5 5.5c0-1 1-1 1-2M12 5.5c0-1 1-1 1-2",
  tote: "M6 9h12l-1 10H7zM9 9V7.5a3 3 0 0 1 6 0V9",
  pourover: "M6 6h12l-4 6h-4zM9.5 12v1.5h5V12M7 13.5h10l-1 5H8z",
  backpack: "M7 9a5 5 0 0 1 10 0v10H7zM10 4.5h4M9 13h6v3H9z",
  candle: "M6 11h4v8H6zM14 9h4v10h-4zM8 11V9M16 9V7M8 7.5c-.6-.6-.3-1.4 0-2 .3.6.6 1.4 0 2zM16 5.5c-.6-.6-.3-1.4 0-2 .3.6.6 1.4 0 2z",
  throw: "M5 7h14v4H5zM5 11h14v3H5zM5 14h14v4H5zM8 7v11M16 7v11",
  notebook: "M7 4.5h10v15H7zM10 4.5v15M12.5 8h2.5M12.5 10.5h2.5",
  pen: "M15.5 4.5l4 4-9 9H6.5v-4zM13.5 6.5l4 4",
  tee: "M9 5l-4 2.5 1.5 3L8 10v9h8v-9l1.5.5 1.5-3L15 5c-.5 1.2-1.6 2-3 2s-2.5-.8-3-2z",
  beanie: "M5.5 15a6.5 6.5 0 0 1 13 0zM5 15h14v3H5zM12 5.5v-1.5",
  carafe: "M10 4h4v3l2.5 4v7.5a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V11L10 7zM8 13h8",
  board: "M4 9h13v6H4zM17 11h3v2h-3M7 12h7",
  scarf: "M8 4h8v6l-2 2v8h-3v-7l-3-3zM11 16h3",
  mat: "M4 8h16v9H4zM7 11h10",
  planter: "M6 11h12l-1.5 8h-9zM5 11h14M12 11V7M12 7c-2 0-3-1.5-3-3 2 0 3 1.5 3 3zM12 7c2 0 3-1.5 3-3-2 0-3 1.5-3 3z",
  apron: "M8 5h8v4l2 1v9H6v-9l2-1zM9.5 13h5M10 5a2 2 0 0 0 4 0",
};

/** A product's thumbnail: its chart colour as a soft tile and a drawing of the thing in the same hue. */
export function ProductThumb({ product, size = 36, className }: { product: Pick<Product, "kind" | "tint">; size?: number; className?: string }) {
  const c = `var(--chart-${product.tint})`;
  return (
    <span
      aria-hidden="true"
      className={cn("grid flex-none place-items-center rounded-[10px] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_6%,transparent)]", className)}
      style={{ width: size, height: size, background: `color-mix(in oklab, ${c} 16%, var(--card))`, color: `color-mix(in oklab, ${c} 78%, var(--foreground))` }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" style={{ width: size * 0.66, height: size * 0.66 }}>
        <path d={KIND_PATH[product.kind]} />
      </svg>
    </span>
  );
}

/* ── Frames ── */

/** The card every panel of the template sits in: a title row with an optional action, then the content. */
export function Panel({ title, description, action, children, className, bodyClassName }: { title: ReactNode; description?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={cn("flex min-w-0 flex-col rounded-2xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.03)]", className)}>
      <header className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-3.5 pb-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="truncate text-[14px] font-semibold tracking-tight">{title}</h2>
          {description && <p className="text-[12.5px] text-muted-foreground">{description}</p>}
        </div>
        {action}
      </header>
      <div className={cn("flex min-h-0 flex-1 flex-col", bodyClassName)}>{children}</div>
    </section>
  );
}

/** A page heading with the actions on the right; they wrap under the title on a phone. */
export function PageHeader({ title, description, children }: { title: string; description: ReactNode; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="flex min-w-0 flex-col gap-1.5">
        <h1 className="text-[19px] leading-6 font-semibold tracking-[-0.01em]">{title}</h1>
        <p className="text-[13.5px] leading-5 text-muted-foreground">{description}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

/* ── Period maths ── */

export type Period = 7 | 30 | 90;
export const PERIODS: { value: Period; label: string }[] = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
];

export type Totals = {
  revenue: number;
  orders: number;
  aov: number;
  conversion: number;
}

export interface PeriodStats {
  now: Totals;
  prev: Totals;
  /** One point per day (7 and 30 days) or per week (90 days), oldest first. */
  series: (Totals & { x: string })[];
  /** Units and revenue per product in the period. */
  byProduct: Map<string, { units: number; revenue: number }>;
}

const dayIndex = (t: number) => Math.floor((t - FIRST_DAY) / DAY);

/** Revenue counts orders that were not refunded. Orders and conversion count every order placed. */
export function periodStats(orders: Order[], days: Period): PeriodStats {
  const end = HISTORY;
  const from = end - days;
  const perDay = Array.from({ length: HISTORY }, () => ({ revenue: 0, orders: 0, kept: 0 }));
  const byProduct = new Map<string, { units: number; revenue: number }>();
  for (const o of orders) {
    const i = dayIndex(o.placed);
    if (i < 0 || i >= HISTORY) continue;
    const slot = perDay[i];
    slot.orders++;
    if (o.payment === "Refunded") continue;
    slot.revenue += totalOf(o);
    slot.kept++;
    if (i >= from)
      for (const li of o.items) {
        const p = byProduct.get(li.productId) ?? { units: 0, revenue: 0 };
        p.units += li.qty;
        p.revenue += li.qty * li.price;
        byProduct.set(li.productId, p);
      }
  }
  const sum = (a: number, b: number): Totals => {
    let revenue = 0;
    let count = 0;
    let kept = 0;
    let visits = 0;
    for (let i = a; i < b; i++) {
      revenue += perDay[i].revenue;
      count += perDay[i].orders;
      kept += perDay[i].kept;
      visits += SESSIONS[i];
    }
    return { revenue: Math.round(revenue * 100) / 100, orders: count, aov: kept ? revenue / kept : 0, conversion: visits ? count / visits : 0 };
  };
  const step = days === 90 ? 7 : 1;
  const series: PeriodStats["series"] = [];
  // Weeks are counted back from today, so the last point is always the current week.
  for (let b = end; b > from; b -= step) {
    const a = Math.max(from, b - step);
    series.unshift({ x: formatShort(FIRST_DAY + a * DAY), ...sum(a, b) });
  }
  return { now: sum(from, end), prev: sum(from - days, from), series, byProduct };
}

/** Change from `prev` to `now` as a share (0.12 is +12%), or null without a base. */
export const change = (now: number, prev: number) => (prev ? (now - prev) / prev : null);

/* ── CSV ── */

/** Downloads rows as a CSV file through a temporary link. */
export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const text = rows.map((r) => r.map((v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/* ── Width ── */

const COMPACT = "(max-width: 767.98px)";
const subscribeCompact = (cb: () => void) => {
  const mq = window.matchMedia(COMPACT);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
/** True below 768px, where the App Shell turns its sidebar into a sheet. False on the server. */
export function useCompact() {
  return useSyncExternalStore(subscribeCompact, () => window.matchMedia(COMPACT).matches, () => false);
}
