"use client";

/**
 * FinanceOverviewTemplate: where the money stands this morning, on the App Shell, for a person or a small studio.
 * Accounts with balances and saving goals in the sidebar, the total balance as one row of dots over 30 or 90 days
 * (the last 14 in the accent), what is left of the month's budget with the next bill and the budget split, bills and
 * fixed costs on status cards you can mark paid, daily spend as dot bars with the busiest day highlighted, and spend
 * by category as a solid donut.
 *
 * Every number and name is in the arrays at the top of the file (BALANCE_90, SPEND_30, CATEGORIES, BUDGET_PARTS,
 * BILLS, NAV, GROUPS): a fictional studio in US dollars, dated to November 29, 2026. Replace them with yours.
 */
import { useId, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { AppShell, type AppShellGroup, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { DitherBarChart } from "@/components/ui/some-uiux/dither-bar-chart/dither-bar-chart";
import { Dropdown } from "@/components/ui/some-uiux/dropdown";
import { MetricCard } from "@/components/ui/some-uiux/live-metrics/live-metrics";
import { DEFAULT_MENU } from "@/components/ui/some-uiux/live-metrics/metric-card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { UserMenu } from "@/components/ui/some-uiux/user-menu";
import { cn } from "@/lib/some-uiux/utils";

const glyph = (d: string, className?: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);
const tinted = (d: string, tone: string) => <span className={cn("grid size-4 place-items-center rounded-[4px] [&_svg]:size-3", tone)}>{glyph(d)}</span>;
const G = {
  home: "M2.5 7.5 8 3l5.5 4.5V13H2.5z",
  reports: "M3 13V8M6.3 13V4M9.7 13V6.5M13 13V9.5",
  transactions: "M3 5.5h10M10.5 3 13 5.5 10.5 8M13 10.5H3M5.5 8 3 10.5 5.5 13",
  recurring: "M3.5 1.75h9v12.5l-1.5-1-1.5 1-1.5-1-1.5 1-1.5-1-1.5 1zM6 5h4M6 7.75h4",
  account: "M2.5 4.5h11v7h-11zM2.5 7h11",
  goal: "M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  bank: "M2.5 6.5 8 3l5.5 3.5M3.5 6.5v6M6.5 6.5v6M9.5 6.5v6M12.5 6.5v6M2.5 13h11",
  pie: "M8 2a6 6 0 1 0 6 6H8zM10 1.8A6 6 0 0 1 14.2 6H10z",
  bars: "M3 13V9M6.3 13V5M9.7 13V7.5M13 13V3.5",
  export: "M8 10V2.5M5 5.5l3-3 3 3M3 10v3h10v-3",
  plus: "M8 3v10M3 8h10",
  up: "M8 12.5v-9M4.5 7 8 3.5 11.5 7",
  calendar: "M2.5 4h11v9.5h-11zM2.5 7h11M5.5 2.5v3M10.5 2.5v3",
  bell: "M4 11V7.5a4 4 0 0 1 8 0V11l1 1.5H3L4 11zM6.5 14h3",
  housing: "M2.5 7.5 8 3l5.5 4.5V13H2.5z",
  loan: "M2 10.5V6.5L4 4h6.5l2 2.5h1.5v4zM4.5 12.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM11 12.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  utilities: "M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z",
  phone: "M5 1.75h6v12.5H5zM7.25 12h1.5",
  insurance: "M8 1.75 13 3.5v4c0 3.2-2.2 5.6-5 6.75-2.8-1.15-5-3.55-5-6.75v-4z",
  software: "M2.5 3h11v8h-11zM5 14h6M8 11v3",
} as const;

/* ── Data: a fictional studio, dated to November 29, 2026. Replace with yours. ── */

const TODAY = "2026-11-29";
const OWNER = { name: "Mara Lindqvist", email: "mara@kittiwake.example" };
const usd = (n: number, cents = false) => `${n < 0 ? "-" : ""}$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })}`;
const day = (offset: number) => new Date(Date.UTC(2026, 8, 1 + offset));
const label = (d: Date, weekday = false) => d.toLocaleDateString("en-US", { ...(weekday ? { weekday: "long" } : {}), month: "short", day: "numeric", timeZone: "UTC" });

export const ACCOUNTS = [
  { id: "checking", label: "Checking", balance: 7862, tone: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  { id: "savings", label: "Savings", balance: 12410, tone: "bg-sky-500/15 text-sky-600 dark:text-sky-400" },
  { id: "card", label: "Studio card", balance: -1186, tone: "bg-orange-500/15 text-orange-600 dark:text-orange-400" },
  { id: "tax", label: "Tax reserve", balance: 5320, tone: "bg-violet-500/15 text-violet-600 dark:text-violet-400" },
];
export const GOALS = [
  { id: "lights", label: "Studio lights", progress: 0.58 },
  { id: "rainy", label: "Rainy day fund", progress: 0.44 },
];

/** Total balance across the accounts at the end of each day, Sep 1 to Nov 29 (90 days). */
export const BALANCE_90: { d: string; balance: number }[] = Array.from({ length: 90 }, (_, i) => {
  const trend = 19200 + i * 52;
  const payday = i % 30 >= 1 && i % 30 <= 4 ? 900 : 0;
  const wobble = Math.round(Math.sin(i * 1.7) * 380 + Math.cos(i * 0.6) * 260);
  return { d: label(day(i)), balance: i === 89 ? 24406 : trend + payday + wobble };
});

/** Spend per day, Oct 31 to Nov 29. */
export const SPEND_30: { d: string; spend: number }[] = [22, 31, 48, 52, 44, 61, 18, 12, 39, 47, 55, 41, 58, 20, 9, 45, 50, 63, 38, 49, 26, 14, 52, 44, 37, 198, 57, 33, 16, 41].map((spend, i) => ({ d: label(day(60 + i)), spend }));

export const BUDGET = 4800;
export const BUDGET_PARTS = [
  { label: "Fixed", value: 1240, color: "bg-foreground" },
  { label: "Everyday", value: 1126, color: "bg-sky-500" },
  { label: "Studio", value: 472, color: "bg-amber-500" },
];
export const CATEGORIES = [
  { category: "Home and rent", value: 1240 },
  { category: "Groceries", value: 596 },
  { category: "Studio and tools", value: 472 },
  { category: "Transport", value: 262 },
  { category: "Eating out", value: 168 },
  { category: "Other", value: 100 },
];

type BillKind = "housing" | "loan" | "utilities" | "phone" | "insurance" | "software";
export interface Bill {
  id: string;
  kind: BillKind;
  name: string;
  amount: number;
  due: string;
  paid?: string;
}
export const BILLS: Bill[] = [
  { id: "rent-nov", kind: "housing", name: "Rent for November", amount: 1240, due: "2026-11-01", paid: "2026-11-01" },
  { id: "van-nov", kind: "loan", name: "Van loan, payment 14 of 36", amount: 318.75, due: "2026-11-20", paid: "2026-11-20" },
  { id: "power-nov", kind: "utilities", name: "Power and water", amount: 142.18, due: "2026-11-26" },
  { id: "phone-nov", kind: "phone", name: "Two phone lines", amount: 38.5, due: "2026-11-30" },
  { id: "rent-dec", kind: "housing", name: "Rent for December", amount: 1240, due: "2026-12-01" },
  { id: "software-dec", kind: "software", name: "Design software, yearly", amount: 264, due: "2026-12-05" },
  { id: "insurance-dec", kind: "insurance", name: "Studio insurance", amount: 89.4, due: "2026-12-12" },
  { id: "van-dec", kind: "loan", name: "Van loan, payment 15 of 36", amount: 318.75, due: "2026-12-20" },
];
const KIND_LABEL: Record<BillKind, string> = { housing: "Housing", loan: "Loan", utilities: "Utilities", phone: "Phone", insurance: "Insurance", software: "Software" };

const NAV: SidebarNode[] = [
  { id: "dashboard", label: "Dashboard", href: "#/dashboard", icon: glyph(G.home) },
  { id: "reports", label: "Reports", href: "#/reports", icon: glyph(G.reports) },
  {
    id: "transactions",
    label: "Transactions",
    icon: glyph(G.transactions),
    defaultOpen: true,
    children: [
      { id: "income", label: "Income", href: "#/transactions/income", count: 12 },
      { id: "expenses", label: "Expenses", href: "#/transactions/expenses", count: 38 },
      { id: "pending", label: "Pending", href: "#/transactions/pending", count: 5 },
    ],
  },
  { id: "recurring", label: "Recurring bills", href: "#/recurring", icon: glyph(G.recurring), count: 8 },
];
const GROUPS: AppShellGroup[] = [
  { id: "accounts", label: "Accounts", labelStyle: "caps", collapsible: false, items: ACCOUNTS.map((a) => ({ id: a.id, label: a.label, href: `#/accounts/${a.id}`, icon: tinted(G.account, a.tone), mark: <span className="text-[12px] text-muted-foreground tabular-nums">{usd(a.balance)}</span> })) },
  { id: "goals", label: "Goals", labelStyle: "caps", collapsible: false, items: GOALS.map((g) => ({ id: g.id, label: g.label, href: `#/goals/${g.id}`, icon: glyph(G.goal), mark: <span className="text-[12px] text-muted-foreground tabular-nums">{Math.round(g.progress * 100)}%</span> })) },
];

/* ── Helpers ── */

/** A card with a quiet title, its own controls and the ... menu (a quiet MetricCard shows only the menu). */
function Panel({ title, icon, controls, children }: { title: string; icon: ReactNode; controls: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col rounded-2xl border bg-card p-5 text-card-foreground shadow-xs">
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className="grid size-4 flex-none place-items-center [&_svg]:size-4">
          {icon}
        </span>
        <h3 id={id} className="min-w-0 flex-1 text-[14px] font-medium text-muted-foreground">
          {title}
        </h3>
        {controls}
        <Dropdown aria-label={`${title} options`} align="end" trigger={<Button variant="ghost" size="sm" icon={glyph("M3.5 8h.01M8 8h.01M12.5 8h.01", "[stroke-width:2.4]")} aria-label="More options" />} items={DEFAULT_MENU} />
      </div>
      {children}
    </section>
  );
}

const daysFrom = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
const short = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

function billState(b: Bill): { label: string; tone: BadgeTone; note: string; noteTone?: string } {
  if (b.paid) return { label: "Paid", tone: "success", note: b.paid === TODAY ? "Paid today" : `Paid ${short(b.paid)}` };
  const left = daysFrom(TODAY, b.due);
  if (left < 0) return { label: "Overdue", tone: "danger", note: `${-left} day${left === -1 ? "" : "s"} late`, noteTone: "text-red-700 dark:text-red-400" };
  if (left <= 3) return { label: "Due soon", tone: "warning", note: left === 0 ? "Today" : `In ${left} day${left === 1 ? "" : "s"}` };
  return { label: "Scheduled", tone: "neutral", note: `In ${left} days` };
}

/* ── The page ── */

export interface FinanceOverviewTemplateProps {
  /** "page": the window scrolls and the sidebar and topbar stick. "fill": the page fills its parent and the main column scrolls. Default "page". */
  layout?: "page" | "fill";
  /** For a page shown inside another page: no second main or aside landmark. */
  embedded?: boolean;
  /** Prefixes the shell's landmark names so several previews on one page stay unique. */
  labelPrefix?: string;
  className?: string;
}

export function FinanceOverviewTemplate({ layout = "page", embedded, labelPrefix, className }: FinanceOverviewTemplateProps) {
  const [active, setActive] = useState("dashboard");
  const [range, setRange] = useState<"30" | "90">("90");
  const [period, setPeriod] = useState<"month" | "next">("month");
  const [bills, setBills] = useState(BILLS);
  const [said, setSaid] = useState("");
  const cards = useRef<Record<string, HTMLElement | null>>({});

  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href^='#']")) e.preventDefault();
  };

  const shown = range === "30" ? BALANCE_90.slice(-30) : BALANCE_90;
  const total = shown.at(-1)!.balance;
  const change = total - shown[0].balance;
  const pct = (change / shown[0].balance) * 100;
  const spent = BUDGET_PARTS.reduce((s, p) => s + p.value, 0);
  const left = BUDGET - spent;
  const daysLeft = daysFrom(TODAY, "2026-12-01");
  const open = bills.filter((b) => !b.paid).sort((a, b) => a.due.localeCompare(b.due));
  const next = open.find((b) => daysFrom(TODAY, b.due) >= 0);
  const listed = period === "month" ? bills.filter((b) => b.due.startsWith("2026-11")) : bills.filter((b) => daysFrom(TODAY, b.due) >= 0 && daysFrom(TODAY, b.due) <= 30);
  const busiest = SPEND_30.reduce((m, d, i) => (d.spend > SPEND_30[m].spend ? i : m), 0);
  const weekday = Math.round(SPEND_30.filter((_, i) => i !== busiest).reduce((s, d) => s + d.spend, 0) / (SPEND_30.length - 1));

  const markPaid = (id: string) => {
    const b = bills.find((x) => x.id === id)!;
    setBills((all) => all.map((x) => (x.id === id ? { ...x, paid: TODAY } : x)));
    setSaid(`${b.name} marked paid.`);
    requestAnimationFrame(() => cards.current[id]?.focus());
  };

  return (
    <div onClickCapture={keepHere} className={cn(layout === "fill" && "h-full min-h-0", className)}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        sidebarWidth={232}
        workspaces={[{ id: "kittiwake", name: "Kittiwake Studio", description: "Personal and studio" }]}
        workspace="kittiwake"
        nav={NAV}
        groups={GROUPS}
        active={active}
        onSelect={(n) => n.href && setActive(n.id)}
        onHome={() => setActive("dashboard")}
        sidebarFooter={
          <div className="flex flex-col gap-2 rounded-lg bg-muted/60 px-3 py-3">
            <p className="text-[13px] font-medium">November budget</p>
            <div className="h-1 overflow-hidden rounded-full bg-foreground/10">
              <div className="h-full rounded-full bg-foreground" style={{ width: `${(spent / BUDGET) * 100}%` }} />
            </div>
            <p className="text-right text-[12.5px] text-muted-foreground tabular-nums">
              {usd(spent)} of {usd(BUDGET)}
            </p>
          </div>
        }
        breadcrumb={[{ label: "Money", href: "#/dashboard" }, { label: active === "dashboard" ? "Overview" : ([...NAV, ...NAV.flatMap((n) => n.children ?? []), ...GROUPS.flatMap((g) => g.items)].find((n) => n.id === active)?.label ?? "Overview") }]}
        search={{ onOpen: () => {} }}
        notifications={
          <button type="button" aria-label="Notifications, 1 unread" className="relative grid size-8 place-items-center rounded-[9px] text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            {glyph(G.bell, "size-4")}
            <span aria-hidden="true" className="absolute top-1 right-1.5 size-2 rounded-full bg-foreground ring-2 ring-background" />
          </button>
        }
        user={<UserMenu user={OWNER} items={[{ id: "profile", label: "Profile" }, { id: "accounts", label: "Linked accounts" }]} onSignOut={() => {}} sheet="never" compact />}
      >
        <div className="flex w-full flex-col gap-6 px-4 pt-6 pb-12 sm:px-6">
          <p aria-live="polite" className="sr-only">
            {said}
          </p>
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-2">
              <h1 className="text-[20px] leading-6 font-semibold tracking-[-0.01em]">Financial overview</h1>
              <p className="max-w-[420px] text-[14px] leading-[22px] text-muted-foreground">November 2026: income, spending, the bills still due and the goals you are saving for.</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button variant="secondary" size="sm" icon={glyph(G.export)}>
                Export
              </Button>
              <Button variant="primary" size="sm" icon={glyph(G.plus)}>
                Add transaction
              </Button>
            </div>
          </header>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Panel
              title="Total balance"
              icon={glyph(G.bank, "text-orange-500")}
              controls={<SegmentedControl aria-label="Balance range" size="sm" value={range} onValueChange={(v) => setRange(v as "30" | "90")} options={[{ value: "30", label: "30 days" }, { value: "90", label: "90 days" }]} />}
            >
              <p className="mt-3 flex flex-wrap items-center gap-2.5">
                <span className="text-[30px] leading-9 tracking-[-0.015em] tabular-nums">{usd(total, true)}</span>
                <Badge tone={change >= 0 ? "success" : "danger"} shape="pill" icon={glyph(G.up)}>
                  {change >= 0 ? "+" : ""}
                  {pct.toFixed(1)}%
                </Badge>
              </p>
              <p className="text-[13.5px] text-muted-foreground">
                Across four accounts. {change >= 0 ? "Up" : "Down"} {usd(Math.abs(change))} since {shown[0].d}.
              </p>
              <ul className="mt-4 flex gap-4 text-[12.5px] text-muted-foreground">
                <li className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2 rounded-[2px] bg-orange-500" />
                  Last 14 days
                </li>
                <li className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2 rounded-[2px] bg-foreground/35" />
                  Earlier
                </li>
              </ul>
              <div className="mt-3 [&_svg_line]:hidden">
                <DitherBarChart
                  data={shown}
                  x="d"
                  series={[{ key: "balance", label: "Total balance", color: "var(--color-orange-500)" }]}
                  axes={false}
                  fill="dots"
                  dotsPerBar={1}
                  dotSize={3}
                  dotGap={range === "30" ? 5 : 2}
                  domain={[14000, 26000]}
                  highlight={[shown.length - 14, shown.length - 1]}
                  dim={0.45}
                  height={64}
                  format={(v) => usd(v)}
                  label={`Total balance per day, ${shown[0].d} to today, the last 14 days highlighted`}
                />
              </div>
              <p className="mt-2 flex justify-between text-[12.5px] text-muted-foreground">
                <span>{shown[0].d}</span>
                <span>Today</span>
              </p>
            </Panel>

            <MetricCard title="Left to spend" icon={glyph(G.pie, "text-orange-500")} quiet>
              <p className="mt-3 flex items-baseline gap-2">
                <span className="text-[30px] leading-9 tracking-[-0.015em] tabular-nums">{usd(left)}</span>
                <span className="text-[13px] text-muted-foreground">of {usd(BUDGET)}</span>
              </p>
              <p className="text-[13.5px] text-muted-foreground">
                About {usd(Math.round(left / daysLeft))} a day until Dec 1.
              </p>
              {next && (
                <p className="mt-4 flex justify-between gap-3 rounded-lg bg-muted/70 px-3 py-2.5 text-[13px]">
                  <span className="text-muted-foreground">
                    Next bill: {next.name}, {short(next.due)}
                  </span>
                  <span className="tabular-nums">{usd(next.amount, true)}</span>
                </p>
              )}
              <div className="mt-auto flex flex-col gap-2.5 pt-5">
                <div role="img" aria-label={`${BUDGET_PARTS.map((p) => `${p.label} ${usd(p.value)}`).join(", ")}, of ${usd(BUDGET)}`} className="flex h-2 overflow-hidden rounded-full bg-foreground/[0.09]">
                  {BUDGET_PARTS.map((p) => (
                    <span key={p.label} className={p.color} style={{ width: `${(p.value / BUDGET) * 100}%` }} />
                  ))}
                </div>
                <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]">
                  {BUDGET_PARTS.map((p) => (
                    <li key={p.label} className="flex items-center gap-1.5">
                      <span aria-hidden="true" className={cn("size-2 rounded-[2px]", p.color)} />
                      <span className="text-muted-foreground">{p.label}</span>
                      <span className="tabular-nums">{usd(p.value)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </MetricCard>
          </div>

          <section aria-labelledby="bills-h" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="bills-h" className="flex items-center gap-2 text-[15px] font-semibold">
                Bills and fixed costs
                <span className="rounded-[6px] bg-muted px-1.5 text-[12px] font-normal text-muted-foreground tabular-nums">{listed.length}</span>
              </h2>
              <SegmentedControl aria-label="Bills period" size="sm" value={period} onValueChange={(v) => setPeriod(v as "month" | "next")} options={[{ value: "month", label: "This month" }, { value: "next", label: "Next 30 days" }]} />
            </div>
            {period === "next" && listed.every((b) => b.paid) ? (
              <p className="rounded-xl border border-dashed px-4 py-6 text-center text-[13.5px] text-muted-foreground">Nothing is left to pay in the next 30 days.</p>
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {listed.map((b) => {
                  const s = billState(b);
                  return (
                    <li key={b.id}>
                      <article
                        ref={(el) => {
                          cards.current[b.id] = el;
                        }}
                        tabIndex={-1}
                        aria-label={`${b.name}, ${usd(b.amount, true)}, ${s.label}`}
                        className="flex h-full flex-col rounded-xl border bg-card outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div className="flex flex-col gap-1.5 p-4 pb-3">
                          <p className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 text-[11.5px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                              {glyph(G[b.kind], "size-3.5")}
                              {KIND_LABEL[b.kind]}
                            </span>
                            <Badge tone={s.tone} size="sm">
                              {s.label}
                            </Badge>
                          </p>
                          <h3 className="mt-1 text-[13.5px] text-muted-foreground">{b.name}</h3>
                          <p className="text-[20px] leading-7 tracking-[-0.01em] tabular-nums">{usd(b.amount, true)}</p>
                        </div>
                        <div className="mt-auto flex flex-wrap items-center justify-end gap-x-2 gap-y-1.5 border-t px-4 py-2.5 text-[12.5px]">
                          <span className="flex flex-1 items-center gap-1.5 whitespace-nowrap text-muted-foreground">
                            {glyph(G.calendar, "size-3.5")}
                            Due {short(b.due)}
                          </span>
                          <span className={cn("whitespace-nowrap text-muted-foreground", s.noteTone)}>{s.note}</span>
                          {!b.paid && (
                            <Button variant="secondary" size="xs" onClick={() => markPaid(b.id)} aria-label={`Mark ${b.name} paid`}>
                              Mark paid
                            </Button>
                          )}
                        </div>
                      </article>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <MetricCard title="Daily spend" icon={glyph(G.bars, "text-orange-500")} quiet>
              <p className="mt-3 flex items-baseline gap-2">
                <span className="text-[30px] leading-9 tracking-[-0.015em] tabular-nums">{usd(SPEND_30[busiest].spend)}</span>
                <span className="text-[13px] text-muted-foreground">on {label(day(60 + busiest), true)}</span>
              </p>
              <p className="text-[13.5px] text-muted-foreground">The van service. A usual day is {usd(weekday)}.</p>
              <DitherBarChart
                data={SPEND_30}
                x="d"
                series={[{ key: "spend", label: "Spend", color: "var(--color-orange-500)" }]}
                fill="dots"
                dotSize={3}
                dotGap={2}
                highlight={[busiest, busiest]}
                dim={0.45}
                height={170}
                format={(v) => usd(v)}
                label="Spend per day, last 30 days, the busiest day highlighted"
                className="mt-4"
              />
            </MetricCard>
            <MetricCard title="Spend by category" icon={glyph(G.pie, "text-orange-500")} quiet>
              <Chart
                type="donut"
                data={CATEGORIES}
                x="category"
                series={[{ key: "value", label: "Spent" }]}
                label="Spend by category, November"
                legend="values"
                format={(v) => usd(v)}
                center="total"
                centerLabel="Spent"
                thickness={0.3}
                gap={0}
                barColors={["var(--color-orange-500)", "#a8a29e", "#78716c", "#57534e", "#d6d3d1", "#44403c"]}
                height={190}
                className="mt-4"
              />
            </MetricCard>
          </div>
        </div>
      </AppShell>
    </div>
  );
}

export default FinanceOverviewTemplate;
