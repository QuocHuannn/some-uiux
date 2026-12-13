"use client";

/**
 * ExpenseAppTemplate: a spending app on the App Shell, built from the six expense blocks. Home puts the month
 * against the budget with today's pace, the insight that matters most and recent activity; then Activity,
 * Budgets, Insights with a cited Ask, Subscriptions, a trip report to approve and Scan a receipt. A sidebar on a
 * desktop, a bottom tab bar with a scan button on a phone.
 *
 * The data is in expense-app-data.tsx: a fictional studio in US dollars with one lunch in dong.
 */
import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu } from "@/components/ui/some-uiux/menu";
import { cn } from "@/lib/some-uiux/utils";
import { CategoryBudget } from "@/components/ui/some-uiux/blocks/expense/category-budget";
import { ExpenseReport } from "@/components/ui/some-uiux/blocks/expense/expense-report";
import { Glyph } from "@/components/ui/some-uiux/blocks/expense/expense-insight-parts";
import { money0 } from "@/components/ui/some-uiux/blocks/expense/expense-insight-utils";
import { ReceiptCapture } from "@/components/ui/some-uiux/blocks/expense/receipt-capture";
import { SpendInsights } from "@/components/ui/some-uiux/blocks/expense/spend-insights";
import { Subscriptions } from "@/components/ui/some-uiux/blocks/expense/subscriptions";
import { TransactionsList, type Transaction } from "@/components/ui/some-uiux/blocks/expense/transactions-list";
import { ask, BUDGET, INSIGHTS, read, RECENT, REPORT, SAMPLES, SUBSCRIPTIONS, SUGGESTION, SUGGESTIONS, THREAD, TODAY, TRANSACTIONS } from "./expense-app-data";

export type ExpenseView = "spend" | "activity" | "budgets" | "insights" | "subscriptions" | "reports" | "scan";

const NAV: { id: ExpenseView; label: string; glyph: string; count?: number }[] = [
  { id: "spend", label: "Spend", glyph: "card" },
  { id: "activity", label: "Activity", glyph: "receipt" },
  { id: "budgets", label: "Budgets", glyph: "tag" },
  { id: "insights", label: "Insights", glyph: "sparkle", count: INSIGHTS.length },
  { id: "subscriptions", label: "Subscriptions", glyph: "repeat" },
  { id: "reports", label: "Reports", glyph: "send", count: 1 },
  { id: "scan", label: "Scan a receipt", glyph: "camera" },
];

const MORE: ExpenseView[] = ["insights", "subscriptions", "reports"];

function useBelow(px: number) {
  const [below, setBelow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${px - 0.02}px)`);
    const on = () => setBelow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [px]);
  return below;
}

const total = BUDGET.lines.reduce((s, l) => s + l.spent, 0);
const limit = BUDGET.lines.reduce((s, l) => s + l.limit, 0);
const paceRatio = BUDGET.day / BUDGET.days;

/** A bar with today's pace marker. */
function PaceBar({ ratio, className, tone = "bg-amber-500" }: { ratio: number; className?: string; tone?: string }) {
  return (
    <div className={cn("relative h-2 rounded-full bg-muted", className)} role="img" aria-label={`${Math.round(ratio * 100)}% spent, pace ${Math.round(paceRatio * 100)}%`}>
      <div className={cn("h-full rounded-full", tone)} style={{ width: `${Math.min(1, ratio) * 100}%` }} />
      <span aria-hidden="true" className="absolute top-1/2 h-4 w-0.5 -translate-x-full -translate-y-1/2 rounded-full bg-foreground" style={{ left: `${paceRatio * 100}%` }} />
    </div>
  );
}

function MonthCard({ onBudgets }: { onBudgets: () => void }) {
  const ahead = total - limit * paceRatio;
  return (
    <section aria-label="This month" className="flex items-end gap-6 rounded-2xl border bg-card p-5">
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-[13px] text-muted-foreground">
          Spent in {BUDGET.period} · day {BUDGET.day} of {BUDGET.days}
        </p>
        <p className="mt-4 flex items-baseline gap-2">
          <AnimatedNumber value={total} format={(n) => money0(Math.round(n))} className="text-[34px] leading-10 font-semibold tracking-[-0.02em] tabular-nums" />
          <span className="text-[14px] text-muted-foreground">of {money0(limit)}</span>
        </p>
        <PaceBar ratio={total / limit} className="mt-4" />
        <div className="mt-2.5 flex items-center justify-between gap-3">
          {ahead > 0 ? (
            <Badge tone="warning" size="sm">
              {money0(Math.round(ahead))} over pace
            </Badge>
          ) : (
            <Badge tone="success" size="sm">
              On pace
            </Badge>
          )}
          <span className="text-[12px] text-muted-foreground tabular-nums">{money0(limit - total)} left</span>
        </div>
      </div>
      <Button variant="secondary" iconRight={<Glyph name="chevron" className="size-4" />} onClick={onBudgets} className="hidden lg:inline-flex">
        See budgets
      </Button>
    </section>
  );
}

function Alert({ onOpen }: { onOpen: () => void }) {
  const first = INSIGHTS[0]!;
  return (
    <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 rounded-2xl bg-red-500/[0.07] p-3.5 dark:bg-red-500/[0.125] text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/60">
      <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-red-500/15 text-red-600 dark:text-red-400">
        <Glyph name="alert" className="size-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13.5px] font-semibold">{first.title}</span>
        <span className="block text-[12.5px] text-muted-foreground">{first.body}</span>
      </span>
      <Glyph name="chevron" className="size-4 shrink-0 text-muted-foreground" />
    </button>
  );
}

function SidebarMeter() {
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-muted/60 px-3 py-2.5">
      <p className="flex items-baseline justify-between text-[12.5px] text-muted-foreground">
        <span>{BUDGET.period}</span>
        <span className="text-[13px] font-medium text-foreground tabular-nums">
          {money0(total)} / {money0(limit)}
        </span>
      </p>
      <PaceBar ratio={total / limit} className="h-1.5" />
    </div>
  );
}

function TabBar({ view, onView, absolute }: { view: ExpenseView; onView: (v: ExpenseView) => void; absolute: boolean }) {
  /** Tabs sit at fixed shares of the bar width, the scan button in the middle. */
  const at = (offset: number, node: ReactNode) => (
    <div key={offset} className="absolute top-0 -translate-x-1/2" style={{ left: `${50 + offset}%` }}>
      {node}
    </div>
  );
  const tab = (id: ExpenseView, label: string, glyph: string) => (
    <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => onView(id)} className={cn("flex flex-col items-center gap-1 pt-[13px] text-[11px] outline-none focus-visible:ring-2 focus-visible:ring-ring/60", view === id ? "font-semibold text-foreground" : "text-muted-foreground")}>
      <Glyph name={glyph} className="size-[18px]" />
      {label}
    </button>
  );
  return (
    <nav aria-label="Tabs" className={cn("inset-x-0 bottom-0 z-20 h-[65px] border-t bg-background/85 backdrop-blur-md", absolute ? "absolute" : "fixed")}>
      {at(-44.4, tab("spend", "Spend", "card"))}
      {at(-21.9, tab("activity", "Activity", "receipt"))}
      {at(0, <button type="button" aria-label="Scan a receipt" aria-current={view === "scan" ? "page" : undefined} onClick={() => onView("scan")} className="-mt-px grid size-14 place-items-center rounded-full bg-foreground text-background outline-none focus-visible:ring-2 focus-visible:ring-ring/60">
        <Glyph name="camera" className="size-5" />
      </button>)}
      {at(21.9, tab("budgets", "Budgets", "tag"))}
      {at(44.4, <Menu
        aria-label="More"
        align="end"
        side="top"
        items={MORE.map((id) => ({ id, label: NAV.find((n) => n.id === id)!.label, trailing: NAV.find((n) => n.id === id)!.count }))}
        onSelect={(item) => onView(item.id as ExpenseView)}
        trigger={
          <button type="button" className={cn("flex flex-col items-center gap-1 pt-[13px] text-[11px] outline-none focus-visible:ring-2 focus-visible:ring-ring/60", MORE.includes(view) ? "font-semibold text-foreground" : "text-muted-foreground")}>
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className="size-[18px]">
              <circle cx="3" cy="8" r="1.1" />
              <circle cx="8" cy="8" r="1.1" />
              <circle cx="13" cy="8" r="1.1" />
            </svg>
            More
          </button>
        }
      />)}
    </nav>
  );
}

export interface ExpenseAppTemplateProps {
  /** "page": the window scrolls and the sidebar sticks. "fill": the app fills its parent and the main column scrolls. Default "page". */
  layout?: "page" | "fill";
  /** For an app shown inside another page: no second main landmark. */
  embedded?: boolean;
  /** Prefixes the navigation labels so several previews on one page stay unique. */
  labelPrefix?: string;
  /** The screen it opens on. Default "spend". */
  defaultView?: ExpenseView;
  className?: string;
}

export function ExpenseAppTemplate({ layout = "page", embedded, labelPrefix, defaultView = "spend", className }: ExpenseAppTemplateProps) {
  const [view, setView] = useState<ExpenseView>(defaultView);
  const [transactions, setTransactions] = useState<Transaction[]>(TRANSACTIONS);
  const [lines, setLines] = useState(BUDGET.lines);
  const phone = useBelow(768);

  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href^='#']")) e.preventDefault();
  };
  const go = (v: ExpenseView) => {
    setView(v);
    if (typeof document !== "undefined") document.querySelector("[data-expense-scroll]")?.scrollTo?.({ top: 0 });
  };

  const nodes: SidebarNode[] = NAV.map((n) => ({ id: n.id, label: n.label, href: `#/${n.id}`, count: n.count, icon: <Glyph name={n.glyph} /> }));
  const label = NAV.find((n) => n.id === view)!.label;
  const recategorize = (ids: string[], category: string) => setTransactions((all) => all.map((t) => (ids.includes(t.id) ? { ...t, category } : t)));
  const list = (items: Transaction[], title?: string) => <TransactionsList transactions={items} today={TODAY} title={title} onRecategorize={recategorize} onAttachReceipt={() => go("scan")} onAdd={() => go("scan")} />;
  const recentIds = new Set(RECENT.map((t) => t.id));
  const budget = <CategoryBudget lines={lines} day={BUDGET.day} days={BUDGET.days} periodLabel={BUDGET.period} onLimitChange={(category, c) => setLines((ls) => ls.map((l) => (l.category === category ? { ...l, limit: c.limit, alertAt: c.alertAt, rollover: c.rollover } : l)))} />;

  let body: ReactNode;
  if (view === "spend")
    body = (
      <div className="flex flex-col gap-4">
        <MonthCard onBudgets={() => go("budgets")} />
        <Alert onOpen={() => go("insights")} />
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
          <div className="[&_section>header_h2]:text-[15px]">{list(transactions.filter((t) => recentIds.has(t.id)), "Recent")}</div>
          <div className="hidden lg:block">{budget}</div>
        </div>
      </div>
    );
  else if (view === "activity") body = list(transactions);
  else if (view === "budgets") body = budget;
  else if (view === "insights") body = <SpendInsights insights={INSIGHTS} today={TODAY} ask={ask} suggestions={SUGGESTIONS} defaultThread={THREAD} onAction={() => undefined} />;
  else if (view === "subscriptions") body = <Subscriptions subscriptions={SUBSCRIPTIONS} today={TODAY} defaultReminders={["brightdesk"]} onKeep={() => undefined} onCancel={() => undefined} />;
  else if (view === "reports") body = <ExpenseReport report={REPORT} view="manager" suggestion={SUGGESTION} onComment={() => undefined} />;
  else
    body = (
      <ReceiptCapture
        read={read}
        fields={["merchant", "date", "total", "fee", "category", "account"]}
        samples={SAMPLES}
        onSave={async () => {
          await new Promise((r) => setTimeout(r, 700));
          setTransactions((all) => [{ id: `scan-${all.length}`, merchant: "Bếp Lá Saigon", date: TODAY, amount: -49.3, original: { amount: -1250000, currency: "VND" }, category: "meals", account: "Card 4821", receipt: true }, ...all]);
          go("activity");
        }}
      />
    );

  return (
    <div onClickCapture={keepHere} className={cn(layout === "fill" ? "relative h-full" : "relative", className)}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        sidebarWidth={220}
        nav={nodes}
        active={view}
        onSelect={(n) => go(n.id as ExpenseView)}
        onHome={() => go("spend")}
        sidebarFooter={<SidebarMeter />}
        breadcrumb={[{ label: "Studio", href: "#/spend" }, { label }]}
      >
        <div data-expense-scroll="" className={cn("mx-auto w-full max-w-6xl px-6 pt-4", phone ? "pb-28" : "pb-8")}>
          {body}
        </div>
      </AppShell>
      {phone && <TabBar view={view} onView={go} absolute={layout === "fill"} />}
    </div>
  );
}
