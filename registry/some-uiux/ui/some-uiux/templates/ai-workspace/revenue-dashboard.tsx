"use client";

/**
 * RevenueDashboardTemplate: the money screen of an AI workspace on the App Shell. Four KPI cards with sparklines (ARR
 * from the live contracts, last month's collections, the open pipeline, what is owed), collected against invoiced
 * per whole month over 3, 6 or 12 months, contracts by status and the open pipeline by source as donuts with a value
 * legend, and the pipeline funnel with the share that moved on at each step. Every number comes from the shared
 * dataset, so it agrees with the customers and invoices screens.
 */
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { FunnelChart } from "@/components/ui/some-uiux/blocks/analytics/funnel-chart";
import { Sparkline } from "@/components/ui/some-uiux/chart/sparkline";
import { MetricCard } from "@/components/ui/some-uiux/live-metrics/live-metrics";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import {
  CONTRACTS,
  INVOICES,
  LEADS,
  PIPELINE_FUNNEL,
  arr,
  collectedIn,
  customer,
  daysBetween,
  fmtDate,
  liveContracts,
  monthName,
  monthlyMoney,
  outstanding,
  overdue,
  person,
  pipelineBySource,
  renewalsWithin,
  sum,
  TODAY,
  usd,
  usdK,
  type ContractStatus,
} from "./ai-workspace-data";
import { cn } from "@/lib/some-uiux/utils";
import { CompanyTile, GLYPHS, Panel, WorkspaceShell, glyph, useRoute, type QuickChatConfig, type Route, type Screen } from "./ai-workspace-shell";

type Range = "3" | "6" | "12";
type View = "overview" | "revenue" | "renewals" | "pipeline";

const icon = (d: string) => glyph(d, "size-4");
const STATUS_COLORS: Record<ContractStatus, string> = { Active: "#2f9e6e", Expiring: "#d0892c", "Awaiting signature": "#4a7fe0", Draft: "#9ca3af", Ended: "#4b5563" };
const SOURCE_COLORS = ["#4a7fe0", "#e0763a", "#2f9e6e", "#9ca3af"];

/** ARR at the end of each of the last 12 months, from the contracts live then. */
const arrTrend = () =>
  monthlyMoney(12).map(({ month }) => sum(CONTRACTS.filter((c) => (c.status === "Active" || c.status === "Expiring" || c.status === "Ended") && c.start <= month && (!c.end || c.end >= month)).map((c) => c.arr)));
/** What was owed at the end of each of the last 8 months. */
const owedTrend = () =>
  monthlyMoney(8).map(({ month }) => {
    const end = `${month}-31`;
    return sum(INVOICES.filter((i) => i.issued <= end && i.status !== "Draft" && i.status !== "Upcoming" && (!i.paid || i.paid > end)).map((i) => i.amount));
  });
/** Open pipeline at the end of each of the last 8 weeks. */
const PIPELINE_WEEKS = [168, 172, 181, 176, 190, 186, 198, 204].map((k) => k * 1000);

/** A KPI card: the figure and a line on the left, the trend on the right at every width. */
function Kpi({ title, icon: mark, value, note, late, spark, sparkLabel }: { title: string; icon: ReactNode; value: string; note: ReactNode; late?: boolean; spark: number[]; sparkLabel: string }) {
  return (
    <MetricCard title={title} icon={mark} quiet>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <span className="text-[26px] leading-8 font-semibold tracking-[-0.015em] tabular-nums">{value}</span>
          <span className={cn("mt-1 text-[12.5px]", late ? "text-red-700 dark:text-red-400" : "text-muted-foreground")}>{note}</span>
        </div>
        <Sparkline values={spark} label={sparkLabel} smooth width={72} height={28} color="var(--color-indigo-500)" className="mb-1" />
      </div>
    </MetricCard>
  );
}

export interface RevenueDashboardScreenProps {
  defaultRange?: Range;
  onNavigate: (route: Route) => void;
}

export function RevenueDashboardScreen({ defaultRange = "12", onNavigate }: RevenueDashboardScreenProps) {
  const [range, setRange] = useState<Range>(defaultRange);
  const [view, setView] = useState<View>("overview");
  const live = liveContracts();
  const money = monthlyMoney(Number(range));
  const last = monthlyMoney(2);
  const owed = outstanding();
  const late = overdue();
  const renewals = renewalsWithin(60);
  const negotiating = LEADS.filter((l) => l.stage === "Negotiation").length;
  const statuses: ContractStatus[] = ["Active", "Expiring", "Awaiting signature", "Draft", "Ended"];
  const byStatus = statuses.map((s) => ({ status: s === "Expiring" ? "Expiring in 60 days" : s, n: CONTRACTS.filter((c) => c.status === s).length }));
  const bySource = pipelineBySource();
  const pipeline = sum(bySource.map((s) => s.value));
  const show = (v: View) => view === "overview" || view === v;

  return (
    <div className="flex w-full flex-col gap-5 px-4 pt-6 pb-12 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="font-heading text-[21px] leading-7 font-semibold tracking-[-0.01em]">Dashboard</h1>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" icon={glyph(GLYPHS.pencil)}>
            Edit cards
          </Button>
          <Button variant="primary" size="sm" icon={glyph(GLYPHS.plus)}>
            Add card
          </Button>
        </div>
      </header>
      <Tabs value={view} onValueChange={(v) => setView(v as View)}>
        <TabsList aria-label="Dashboard views">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="renewals" badge={renewals.length}>
            Renewals
          </TabsTrigger>
          <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
        </TabsList>
      </Tabs>

      {view !== "renewals" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi title="Annual recurring revenue" icon={icon(GLYPHS.bank)} value={usdK(arr())} note={`${live.length} live contracts, ${new Set(live.map((c) => c.customer)).size} customers`} spark={arrTrend()} sparkLabel="ARR, last 12 months" />
          <Kpi title={`Collected in ${last[1].label}`} icon={icon(GLYPHS.check)} value={usd(collectedIn(last[1].month))} note={`${usd(collectedIn(last[0].month))} the month before`} spark={monthlyMoney(8).map((m) => m.collected)} sparkLabel="Collected, last 8 months" />
          <Kpi title="Open pipeline" icon={icon(GLYPHS.target)} value={usdK(pipeline)} note={`${LEADS.length} leads, ${negotiating} in negotiation`} spark={PIPELINE_WEEKS} sparkLabel="Open pipeline, last 8 weeks" />
          <Kpi title="Owed to you" icon={icon(GLYPHS.receipt)} value={usd(sum(owed.map((i) => i.amount)))} note={`${usd(sum(late.map((i) => i.amount)))} late`} late spark={owedTrend()} sparkLabel="Owed, last 8 months" />
        </div>
      )}

      {view === "renewals" ? (
        <section aria-labelledby="renewals-h" className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
          <h2 id="renewals-h" className="font-heading text-[15px] font-semibold">
            Contracts that renew in the next 60 days
          </h2>
          <ul className="divide-y">
            {renewals.map((k) => {
              const c = customer(k.customer);
              return (
                <li key={k.id} className="flex flex-wrap items-center gap-3 py-3">
                  <CompanyTile name={c.name} hue={c.hue} />
                  <button type="button" onClick={() => onNavigate({ screen: "customers", view: "record", id: c.id })} className="min-w-0 flex-1 text-left text-[14px] font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                    {c.name}
                  </button>
                  <span className="text-[13px] text-muted-foreground">
                    {k.id} · {person(c.owner).name}
                  </span>
                  <span className="text-[13px] tabular-nums">{usd(k.arr)} a year</span>
                  <span className="w-[150px] text-right text-[13px] text-amber-700 tabular-nums dark:text-amber-300">
                    {fmtDate(k.renews)}, in {daysBetween(TODAY, k.renews)} days
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : (
        <>
          {show("revenue") && (
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
              <Panel
                title="Collected vs invoiced"
                icon={icon(GLYPHS.monitor)}
                controls={<SegmentedControl aria-label="Range" size="sm" value={range} onValueChange={(v) => setRange(v as Range)} options={[{ value: "3", label: "3M" }, { value: "6", label: "6M" }, { value: "12", label: "12M" }]} />}
              >
                <Chart
                  type="line"
                  data={money}
                  x="label"
                  series={[
                    { key: "collected", label: "Collected", color: "#3b74d6" },
                    { key: "invoiced", label: "Invoiced", color: "#e0763a", dashed: true },
                  ]}
                  label={`Collected and invoiced per month, ${monthName(money[0].month)} to ${monthName(money.at(-1)!.month)}`}
                  format={(v) => `$${Math.round(v / 1000)}k`}
                  formatX={(x) => x}
                  height={240}
                  className="mt-4"
                />
              </Panel>
              <MetricCard title="Contracts by status" icon={icon(GLYPHS.receipt)} quiet>
                <Chart type="donut" data={byStatus} x="status" series={[{ key: "n", label: "Contracts" }]} label="Contracts by status" legend="values" center="total" centerLabel="Contracts" barColors={statuses.map((s) => STATUS_COLORS[s])} height={180} className="mt-4" />
              </MetricCard>
            </div>
          )}
          {show("pipeline") && (
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              <MetricCard title="Pipeline funnel, this year" icon={icon(GLYPHS.funnel)} quiet>
                <FunnelChart steps={PIPELINE_FUNNEL} note="step" layout="row" unit="leads" className="mt-4" />
              </MetricCard>
              <MetricCard title="Open pipeline by source" icon={icon(GLYPHS.target)} quiet>
                <Chart
                  type="donut"
                  data={bySource}
                  x="source"
                  series={[{ key: "value", label: "Open pipeline" }]}
                  label="Open pipeline by source"
                  legend="values"
                  format={usdK}
                  center={
                    <span className="flex flex-col items-center">
                      <span className="text-[17px] font-semibold tabular-nums">{usdK(pipeline)}</span>
                      <span className="text-[11.5px] text-muted-foreground">Open pipeline</span>
                    </span>
                  }
                  barColors={SOURCE_COLORS}
                  height={180}
                  className="mt-4"
                />
              </MetricCard>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export const dashboardQuick = (): QuickChatConfig => {
  const m = monthlyMoney(2);
  const late = overdue();
  const lateCustomers = new Set(late.map((i) => i.customer));
  return {
    agent: "basil",
    context: `Looking at Dashboard · ${usdK(arr())} ARR, ${usd(sum(late.map((i) => i.amount)))} late`,
    suggestions: [`Why did collections drop in ${m[1].label}?`, "Which renewals should I worry about?"],
    answer: (q) =>
      /renew/i.test(q)
        ? { text: renewalsWithin(60).map((k) => `- **${customer(k.customer).name}** renews ${fmtDate(k.renews)} at ${usd(k.arr)} [1]`).join("\n"), sources: [{ title: "Contracts expiring in 60 days", site: "Dashboard" }] }
        : {
            text: `${usd(m[1].collected)} came in during ${m[1].label} against ${usd(m[1].invoiced)} invoiced [1]. The gap is ${late.length} late invoices from ${lateCustomers.size} customers: ${[...lateCustomers].map((id) => customer(id).name).join(", ")} [2].`,
            sources: [
              { title: "Collected vs invoiced", site: "Dashboard" },
              { title: "Overdue invoices", site: "Invoices" },
            ],
          },
  };
};

export interface RevenueDashboardTemplateProps {
  /** Months in the line chart. Default "12". */
  defaultRange?: Range;
  installed?: Screen[];
  layout?: "page" | "fill";
  embedded?: boolean;
  labelPrefix?: string;
  className?: string;
}

export function RevenueDashboardTemplate({ defaultRange, installed = ["dashboard"], layout = "page", embedded, labelPrefix, className }: RevenueDashboardTemplateProps) {
  const [route, navigate] = useRoute({ screen: "dashboard" }, installed);
  return (
    <WorkspaceShell route={route} installed={installed} onNavigate={navigate} quick={dashboardQuick()} layout={layout} embedded={embedded} labelPrefix={labelPrefix} className={className}>
      <RevenueDashboardScreen defaultRange={defaultRange} onNavigate={navigate} />
    </WorkspaceShell>
  );
}

export default RevenueDashboardTemplate;
