"use client";

/**
 * SpendOverviewTemplate: the money page of an AI product on the App Shell. A sidebar with run counts, a page
 * header with Export, Share and Add budget, three KPI cards (credits left as dither bars, tokens as small bars,
 * spend as one segmented bar), tabs with a team filter and a 7 / 14 day switch, and a four-column board.
 *
 * Every number and name is in the arrays at the top of the file (NAV, BURN_14, TOKENS_14, CARDS): a fictional
 * workspace in US dollars. Replace them with yours.
 */
import { useMemo, useState, type MouseEvent, type ReactNode } from "react";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { UserMenu } from "@/components/ui/some-uiux/user-menu";
import { cn } from "@/lib/some-uiux/utils";
import { DitherBarChart } from "@/components/ui/some-uiux/dither-bar-chart/dither-bar-chart";
import { SpendBoard, type BoardCard, type BoardColumn } from "./spend-board";

const glyph = (d: string, className?: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);

/** A tinted square for the coloured sidebar rows. */
const tinted = (d: string, tone: string) => <span className={cn("grid size-4 place-items-center rounded-[4px] [&_svg]:size-3", tone)}>{glyph(d)}</span>;

/* ── Data: a fictional workspace in US dollars. Replace with yours. ── */

export const NAV: SidebarNode[] = [
  { id: "overview", label: "Overview", href: "#/overview", icon: glyph("M2.5 7.5 8 3l5.5 4.5V13H2.5z") },
  { id: "spend", label: "Spend", href: "#/spend", icon: glyph("M10.5 4.5c-.5-.8-1.4-1.2-2.5-1.2-1.5 0-2.6.8-2.6 2s1 1.7 2.6 2.1 2.7 1 2.7 2.3-1.2 2.1-2.7 2.1c-1.2 0-2.2-.5-2.7-1.4M8 2v12") },
  { id: "usage", label: "Usage", href: "#/usage", icon: glyph("M3 13V8M6.3 13V4M9.7 13V6.5M13 13V9.5") },
  {
    id: "runs",
    label: "Runs",
    icon: glyph("M4 3.5v9l8-4.5z"),
    defaultOpen: true,
    children: [
      { id: "runs-all", label: "All runs", href: "#/runs", count: 1284 },
      { id: "runs-ok", label: "Succeeded", href: "#/runs/succeeded", count: 1176 },
      { id: "runs-failed", label: "Failed", href: "#/runs/failed", count: 41 },
      { id: "runs-queued", label: "Queued", href: "#/runs/queued", count: 67 },
    ],
  },
  {
    id: "billing",
    label: "Billing",
    icon: tinted("M2.5 4.5h11v7h-11zM2.5 7h11", "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"),
    children: [
      { id: "billing-credits", label: "Credits", href: "#/billing/credits" },
      { id: "billing-invoices", label: "Invoices", href: "#/billing/invoices" },
      { id: "billing-budgets", label: "Budgets", href: "#/billing/budgets" },
    ],
  },
  { id: "workspace", label: "Workspace", href: "#/workspace", icon: tinted("M3 5h10M3 11h10M6 3.5v3M10 9.5v3", "bg-violet-500/15 text-violet-600 dark:text-violet-400") },
];

/** Credits used per day, the last 60 days (Sep 15 to Nov 13). */
export const BURN_14: { d: string; used: number }[] = [
  124, 33, 68, 144, 15, 30, 165, 43, 95, 30, 50, 36, 9, 60, 130, 34, 72, 151, 16, 31, 180, 167, 154, 141, 178, 37, 10, 64, 137, 35, 76, 158, 17, 32, 181, 48, 106, 30, 57, 38, 11, 68, 144, 37, 81, 166, 18, 33, 30, 51, 112, 31, 60, 39, 12, 72, 151, 39, 85, 173,
].map((used, i) => ({ d: new Date(Date.UTC(2026, 8, 15 + i)).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }), used }));

/** The last bar of the highlighted stretch in the credits card; the period switch sets where it starts. */
/** What the credits chart draws: a quiet day still shows its baseline dot. */
const BURN_CHART = BURN_14.map((b) => ({ ...b, used: Math.max(b.used, 22) }));

const BURN_PEAK = 26;

/** Tokens per day in millions, the last 30 days; the last 12 take the accent. */
export const TOKENS_14: number[] = [2.6, 1.8, 3.2, 5.6, 4.4, 3.2, 5.6, 1.4, 2.7, 5.6, 4.4, 6.5, 5.4, 4.1, 2.3, 1.5, 3.9, 6.3, 5.1, 7.5, 6.3, 1.1, 2.4, 6.3, 5, 7.2, 6, 8.4, 2, 1.1];

const TEAMS = ["Platform", "Growth", "Support", "Research", "Finance"] as const;

const COLUMNS: BoardColumn[] = [
  { id: "running", title: "Running jobs", dot: "bg-sky-500", addable: false },
  { id: "review", title: "Needs review", dot: "bg-amber-500" },
  { id: "goals", title: "Budget goals", dot: "bg-foreground" },
  { id: "invoices", title: "Invoices", dot: "bg-emerald-500" },
];

export const CARDS: BoardCard[] = [
  { id: "c1", column: "running", team: "Platform", title: "Nightly eval sweep", status: { text: "Running", tone: "info" }, progress: { value: 0.62, bar: "bg-sky-500" }, amount: "$41.20", meta: "62% done", foot: "Started 12 min ago" },
  { id: "c2", column: "running", team: "Growth", title: "Catalog tagging", status: { text: "Running", tone: "info" }, progress: { value: 0.34, bar: "bg-sky-500" }, amount: "$18.75", meta: "34% done", foot: "Started 5 min ago" },
  { id: "c3", column: "running", team: "Support", title: "Support reply drafts", status: { text: "Running", tone: "info" }, progress: { value: 0.88, bar: "bg-sky-500" }, amount: "$9.10", meta: "88% done", foot: "Started 21 min ago" },
  { id: "c4", column: "review", team: "Research", title: "Research ran 41% over its daily pace", status: { text: "Over pace", tone: "warning" }, amount: "+$212.40", meta: "vs forecast", foot: "Review by Nov 17", alert: true },
  { id: "c5", column: "review", team: "Platform", title: "Retry storm on contract summaries", status: { text: "Failed", tone: "danger" }, amount: "$64.00", meta: "1,240 retries", foot: "Stopped 2 h ago", alert: true },
  { id: "c6", column: "review", team: "Growth", title: "Growth asks to raise its cap", status: { text: "Request", tone: "neutral" }, amount: "$900 cap", meta: "from $700", foot: "Asked Nov 13" },
  { id: "c7", column: "goals", team: "Support", title: "Support, November", status: { text: "Near cap", tone: "warning" }, progress: { value: 640 / 800, bar: "bg-amber-500" }, amount: "$640", meta: "of $800", foot: "Resets Dec 1", alert: true },
  { id: "c8", column: "goals", team: "Platform", title: "Platform, November", status: { text: "On track", tone: "success" }, progress: { value: 1120 / 1600, bar: "bg-emerald-500" }, amount: "$1,120", meta: "of $1,600", foot: "Resets Dec 1" },
  { id: "c9", column: "goals", team: "Growth", title: "Growth, November", status: { text: "Over budget", tone: "danger" }, progress: { value: 1, bar: "bg-red-500" }, amount: "$940", meta: "of $900", foot: "Resets Dec 1", alert: true },
  { id: "c10", column: "invoices", team: "Finance", code: "INV-1104", title: "October, usage and seats", status: { text: "Paid", tone: "success" }, amount: "$1,842.00", foot: "Paid Nov 3" },
  { id: "c11", column: "invoices", team: "Finance", code: "INV-1109", title: "November, first half", status: { text: "Due", tone: "warning" }, amount: "$2,310.00", foot: "Due Nov 20" },
  { id: "c12", column: "invoices", team: "Finance", code: "INV-1088", title: "Extra credits pack", status: { text: "Overdue", tone: "danger" }, amount: "$786.50", foot: "6 days overdue", alert: true },
];

const SPEND = { total: 1580, budget: 2400, parts: [
  { label: "Model calls", value: 938, color: "bg-foreground" },
  { label: "Tools", value: 412, color: "bg-sky-500" },
  { label: "Storage", value: 230, color: "bg-amber-500" },
] };

type View = "summary" | "budget" | "runs" | "alerts";
const VIEWS: { id: View; label: string; columns: string[] }[] = [
  { id: "summary", label: "Summary", columns: ["running", "review", "goals", "invoices"] },
  { id: "budget", label: "Budget board", columns: ["goals", "invoices"] },
  { id: "runs", label: "Runs", columns: ["running", "review"] },
  { id: "alerts", label: "Alerts", columns: ["running", "review", "goals", "invoices"] },
];

/* ── Pieces ── */

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

function KpiCard({ icon, title, hint, children }: { icon: ReactNode; title: string; hint: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex min-w-0 flex-col rounded-2xl border bg-card p-4 pb-3.5 shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
      <header className="relative -top-px flex items-center gap-2">
        <span className="grid size-4 place-items-center [&_svg]:size-4">{icon}</span>
        <h2 className="flex-1 truncate text-[14px] text-muted-foreground">{title}</h2>
        <p className="sr-only">{hint}</p>
        <Menu
          aria-label={`${title} actions`}
          align="end"
          trigger={
            <button type="button" aria-label={`${title} actions`} className="grid size-7 place-items-center rounded-[8px] text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50">
              {glyph("M3.5 8h.01M8 8h.01M12.5 8h.01", "size-4 [stroke-width:2.4]")}
            </button>
          }
          items={[
            { id: "details", label: "View details" },
            { id: "export", label: "Export CSV" },
          ]}
          onSelect={() => {}}
        />
      </header>
      {children}
    </section>
  );
}

function Figure({ value, format, of }: { value: number; format: (n: number) => string; of: string }) {
  return (
    <p className="mt-2.5 flex items-baseline gap-2">
      <AnimatedNumber value={value} format={format} className="text-[28px] leading-9 tracking-[-0.01em] tabular-nums" />
      <span className="text-[13px] text-muted-foreground">{of}</span>
    </p>
  );
}

/** Tokens per day as thin bars; the period's days take the accent, easing in from the grey of the days before. */
function TokenBars({ data }: { data: number[] }) {
  const max = Math.max(...data);
  const from = data.length - 12;
  return (
    <div role="img" aria-label="Tokens per day, last 30 days, the last 12 highlighted" className="mt-auto flex h-[70px] items-end justify-between gap-1 pt-3">
      {data.map((v, i) => {
        const t = Math.min(1, Math.max(0, (i - from + 1) / 4));
        return <span key={i} className="w-[3px] rounded-[1px]" style={{ height: `${(v / max) * 100}%`, background: `color-mix(in srgb, var(--color-sky-500) ${t * 100}%, color-mix(in srgb, var(--foreground) 35%, var(--card)))` }} />;
      })}
    </div>
  );
}

const Bell = () => (
  <button type="button" aria-label="Notifications, 1 unread" className="relative grid size-8 place-items-center rounded-[9px] text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
    {glyph("M4 11V7.5a4 4 0 0 1 8 0V11l1 1.5H3L4 11zM6.5 14h3", "size-4")}
    <span aria-hidden="true" className="absolute top-1 right-1.5 size-2 rounded-full bg-foreground ring-2 ring-background" />
  </button>
);

/* ── The page ── */

export interface SpendOverviewTemplateProps {
  /** "page": the window scrolls and the sidebar and topbar stick. "fill": the page fills its parent and the main column scrolls. Default "page". */
  layout?: "page" | "fill";
  /** For a page shown inside another page: no second main or aside landmark. */
  embedded?: boolean;
  /** Prefixes the shell's landmark names so several previews on one page stay unique. */
  labelPrefix?: string;
  className?: string;
}

export function SpendOverviewTemplate({ layout = "page", embedded, labelPrefix, className }: SpendOverviewTemplateProps) {
  const [active, setActive] = useState("spend");
  const [view, setView] = useState<View>("summary");
  const [days, setDays] = useState<"7" | "14">("14");
  const [teams, setTeams] = useState<string[]>([]);
  const [cards, setCards] = useState(CARDS);

  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href^='#']")) e.preventDefault();
  };

  const visible = useMemo(() => cards.filter((c) => teams.length === 0 || teams.includes(c.team)), [cards, teams]);
  const inView = (v: View) => {
    const cols = VIEWS.find((x) => x.id === v)!.columns;
    return visible.filter((c) => cols.includes(c.column) && (v !== "alerts" || c.alert));
  };
  const current = VIEWS.find((v) => v.id === view)!;
  const credits = { left: 3420, total: 5000 };
  const span = Number(days);

  const teamItems: MenuItem[] = TEAMS.map((t) => ({ id: t, label: t, kind: "checkbox", checked: teams.includes(t), keepOpen: true }));
  const node = NAV.flatMap((n) => [n, ...(n.children ?? [])]).find((n) => n.id === active);

  return (
    <div onClickCapture={keepHere} className={cn(layout === "fill" && "h-full min-h-0", className)}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        sidebarWidth={220}
        workspaces={[{ id: "larkhill", name: "Larkhill", description: "Team · 12 members" }]}
        workspace="larkhill"
        nav={NAV}
        active={active}
        onSelect={(n) => n.href && setActive(n.id)}
        onHome={() => setActive("spend")}
        sidebarFooter={
          <div className="flex flex-col gap-2 rounded-lg bg-muted/60 px-3 py-3">
            <p className="text-[13.5px] font-medium">Credits used</p>
            <div className="h-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)]">
              <div className="h-full w-[31.6%] rounded-full bg-foreground" />
            </div>
            <p className="text-right text-[12.5px] text-muted-foreground tabular-nums">$1,580 / $5,000</p>
            <a href="#/billing/credits" className="text-[13px] font-medium hover:underline">
              Buy more credits
            </a>
          </div>
        }
        breadcrumb={[{ label: "Workspace", href: "#/overview" }, { label: node?.label ?? "Spend" }]}
        search={{ onOpen: () => {} }}
        notifications={<Bell />}
        user={<UserMenu user={{ name: "Noor Haddad", email: "noor@larkhill.example" }} items={[{ id: "profile", label: "Profile" }, { id: "billing", label: "Billing" }]} onSignOut={() => {}} sheet="never" />}
      >
        <div className="flex w-full flex-col gap-6 px-5 pt-6 pb-10">
          <header className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-[9px]">
              <h1 className="relative top-px text-[19px] leading-5 font-semibold tracking-[-0.01em]">Spend</h1>
              <p className="text-[14px] leading-[22px] text-muted-foreground">Credits, tokens and budgets for Larkhill, November 2026.</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <div className="mr-1 hidden items-center lg:flex" aria-label="Shared with 5 people" role="group">
                {["Noor Haddad", "Ben Kaur", "Chen Ng"].map((n) => (
                  <Avatar key={n} label={n} size="sm" shape="circle" ring className="-ml-1.5 first:ml-0" />
                ))}
                <span className="-ml-1.5 grid size-6 place-items-center rounded-full bg-muted text-[11px] text-muted-foreground ring-2 ring-background">+2</span>
              </div>
              <Button variant="secondary" size="sm" icon={glyph("M8 10V2.5M5 5.5l3-3 3 3M3 10v3h10v-3")}>Export</Button>
              <Button variant="secondary" size="sm" icon={glyph("M11.5 5.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM4.5 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM11.5 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM5.8 7.3l4.4-2.1M5.8 8.7l4.4 2.1")}>Share</Button>
              <Button variant="primary" size="sm" icon={glyph("M8 3v10M3 8h10")}>Add budget</Button>
            </div>
          </header>

          <div className="mt-[9px] grid grid-cols-1 gap-3 lg:grid-cols-3">
            <KpiCard icon={glyph("M8 2 13.5 5v6L8 14 2.5 11V5zM2.5 5 8 8l5.5-3M8 8v6", "text-amber-500")} title="Credits left" hint="Credits are spent by model calls and tools. The bars are credits used each day.">
              <Figure value={credits.left} format={(n) => Math.round(n).toLocaleString("en-US")} of={`of ${credits.total.toLocaleString("en-US")}`} />
              <p className="mt-px text-[14px] text-muted-foreground">About 19 days at today&apos;s pace.</p>
              <div className="mt-auto pt-[17px] [&_svg_line]:hidden">
                <DitherBarChart
                  data={BURN_CHART}
                  x="d"
                  series={[{ key: "used", label: "Credits used", color: "var(--color-amber-500)" }]}
                  axes={false}
                  fill="dots"
                  dotsPerBar={1}
                  dotSize={3}
                  dotGap={2}
                  track={0}
                  highlight={[BURN_PEAK - span + 1, BURN_PEAK]}
                  height={30}
                  label={`Credits used per day, last 60 days, the last ${span} highlighted`}
                />
              </div>
            </KpiCard>
            <KpiCard icon={glyph("M3 3h10v10H3zM5.5 6h5M8 6v5", "text-sky-500")} title="Tokens this month" hint="Input and output tokens across every model and tool call this month.">
              <p className="mt-2 flex h-[35px] items-center gap-2">
                <span className="text-[28px] leading-9 tracking-[-0.01em] tabular-nums">184.2M</span>
                <Badge tone="success" size="md" shape="pill" icon={glyph("M8 12.5v-9M4.5 7 8 3.5 11.5 7")} className="h-[18px] gap-1 px-2 text-[12.5px]">
                  <AnimatedNumber value={12.4} format={(n) => `+${n.toFixed(1)}%`} />
                </Badge>
              </p>
              <p className="text-[14px] text-muted-foreground">Up from 163.9M last month.</p>
              <TokenBars data={TOKENS_14} />
            </KpiCard>
            <KpiCard icon={glyph("M2.5 4.5h11v7h-11zM2.5 7h11", "text-emerald-500")} title="Spend" hint="Model calls, tools and storage against the budget you set for November.">
              <Figure value={SPEND.total} format={(n) => usd(Math.round(n))} of={`of ${usd(SPEND.budget)} budget`} />
              <p className="text-[14px] text-muted-foreground">66% used, 16 days left in the month.</p>
              <div className="mt-auto flex flex-col gap-2.5 pt-3">
                <div className="flex h-2 overflow-hidden rounded-full bg-foreground/[0.09]" role="img" aria-label={SPEND.parts.map((p) => `${p.label} ${usd(p.value)}`).join(", ")}>
                  {SPEND.parts.map((p) => (
                    <span key={p.label} className={p.color} style={{ width: `${(p.value / SPEND.budget) * 100}%` }} />
                  ))}
                </div>
                <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px]">
                  {SPEND.parts.map((p) => (
                    <li key={p.label} className="flex items-center gap-1.5">
                      <span aria-hidden="true" className={cn("size-2 rounded-full", p.color)} />
                      <span className="text-muted-foreground">{p.label}</span>
                      <span className="tabular-nums">{usd(p.value)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </KpiCard>
          </div>

          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3 shadow-[inset_0_-1px_0_var(--border)]">
              <Tabs value={view} onValueChange={(v) => setView(v as View)} variant="underline">
                <TabsList aria-label="Board views" flush>
                  {VIEWS.map((v) => (
                    <TabsTrigger key={v.id} value={v.id} badge={v.id === "summary" ? undefined : <Badge size="sm" shape="pill">{inView(v.id).length}</Badge>}>
                      {v.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
              <div className="flex items-center gap-2 pb-1.5">
                <Menu
                  aria-label="Filter by team"
                  align="end"
                  items={teamItems}
                  onSelect={(item) => setTeams((t) => (t.includes(item.id) ? t.filter((x) => x !== item.id) : [...t, item.id]))}
                  trigger={
                    <button type="button" className="flex h-7 items-center gap-1.5 rounded-[8px] border border-dashed px-3 text-[12.5px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50">
                      {glyph("M8 3.5v9M3.5 8h9", "size-3.5")}
                      Team
                      {teams.length > 0 && (
                        <Badge size="sm" tone="info">
                          {teams.length === 1 ? teams[0] : `${teams.length} teams`}
                        </Badge>
                      )}
                    </button>
                  }
                />
                <SegmentedControl aria-label="Period" size="sm" value={days} onValueChange={(v) => setDays(v as "7" | "14")} options={[{ value: "7", label: "7 days" }, { value: "14", label: "14 days" }]} />
              </div>
            </div>
            <SpendBoard
              label={`${current.label} board`}
              columns={COLUMNS.filter((c) => current.columns.includes(c.id))}
              cards={inView(view)}
              onCardsChange={(next) => setCards((all) => [...all.filter((c) => !next.some((n) => n.id === c.id) && !inView(view).some((n) => n.id === c.id)), ...next])}
              onAdd={(column, title) =>
                setCards((all) => [...all, { id: `new-${all.length + 1}`, column, team: teams[0] ?? "Platform", title, status: { text: "New", tone: "neutral" }, amount: "$0.00", foot: "Added just now", alert: view === "alerts" }])
              }
            />
          </div>
        </div>
      </AppShell>
    </div>
  );
}
