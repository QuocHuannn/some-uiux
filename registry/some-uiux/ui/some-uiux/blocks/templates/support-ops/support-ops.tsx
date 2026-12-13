"use client";
/** @registry name="template-support-ops" type="block" title="Support Ops" description="A support desk where AI agents and people share one queue, on the App Shell: KPIs for open tickets, AI resolution, first response and volume, a queue table with tabs, bulk actions and a ticket drawer to take over, hand back or resolve, an agents page with resolution rates, and retention cohorts." */

/**
 * Adapted from tremorlabs/template-overview (MIT, © 2025 Tremor Labs, Inc.) src/app/(dashboard)/{support,agents,retention}
 * @ee80d62.
 *
 * SupportOpsTemplate: three pages on the App Shell. Queue: KPI cards, status tabs and the shared queue; a row opens the
 * ticket drawer, where you take a ticket over from an agent, hand it back, change its priority, reply or resolve it.
 * Agents: resolution rate per agent and person, and a switch to stop an agent taking new tickets. Retention: monthly
 * cohorts by first ticket, and the curve for customers whose first ticket an agent resolved against a person.
 * The data is in ./support-ops-data; every change is local state, with the callbacks below to write it through.
 */
import { useMemo, useState, type MouseEvent } from "react";
import { BarChart3, Bot, Hand, Inbox, Plus, Repeat, UserCheck, Check } from "lucide-react";
import { cn } from "@/lib/some-uiux/utils";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { Progress } from "@/components/ui/some-uiux/progress";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { ToastProvider, useToast } from "@/components/ui/some-uiux/toast";
import { UserMenu } from "@/components/ui/some-uiux/user-menu";
import { COHORTS, CURVE, HANDLERS, ME, PRIORITY_LABEL, SLA_MINUTES, STATS, STATUS_LABEL, TICKETS, VOLUME, counts, duration, handlerOf, slaState, type HandlerStats, type Ticket, type TicketStatus } from "./support-ops-data";
import { CohortTable, HandlerChip, KpiCard, NewTicketSheet, PRIORITY_DOT, Ring, STATUS_TONE, SlaText, TicketDrawer, type NewTicket } from "./support-ops-parts";

export * from "./support-ops-data";

export type SupportOpsPage = "queue" | "agents" | "retention";

export interface SupportOpsTemplateProps {
  tickets?: Ticket[];
  /** The page it opens on. Default "queue". */
  defaultPage?: SupportOpsPage;
  /** Writes a ticket change (handler, status, priority) through to your backend. */
  onTicketChange?: (id: string, patch: Partial<Ticket>) => void;
  /** "page": the window scrolls and the sidebar and topbar stick. "fill": it fills its parent and the main column scrolls. Default "page". */
  layout?: "page" | "fill";
  /** For an app shown inside another page: no second main landmark. */
  embedded?: boolean;
  labelPrefix?: string;
  className?: string;
}

type Tab = TicketStatus | "all";
const TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "ai", label: "AI handling" },
  { id: "human", label: "With a person" },
  { id: "escalated", label: "Escalated" },
  { id: "resolved", label: "Resolved" },
];

export function SupportOpsTemplate(props: SupportOpsTemplateProps) {
  return (
    <ToastProvider>
      <SupportOps {...props} />
    </ToastProvider>
  );
}

function SupportOps({ tickets: initial = TICKETS, defaultPage = "queue", onTicketChange, layout = "page", embedded, labelPrefix, className }: SupportOpsTemplateProps) {
  const toast = useToast();
  const [page, setPage] = useState<SupportOpsPage>(defaultPage);
  const [tickets, setTickets] = useState(initial);
  const [tab, setTab] = useState<Tab>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createKey, setCreateKey] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [stats, setStats] = useState(STATS);
  const [show, setShow] = useState<"percent" | "customers">("percent");
  const [cohort, setCohort] = useState<string | null>(COHORTS[3]?.month ?? null);

  const c = useMemo(() => counts(tickets), [tickets]);
  const open = tickets.filter((t) => t.status !== "resolved");
  const rows = useMemo(() => (tab === "all" ? tickets : tickets.filter((t) => t.status === tab)), [tickets, tab]);
  const current = tickets.find((t) => t.id === openId) ?? null;

  const nav: SidebarNode[] = [
    { id: "queue", label: "Queue", icon: <Inbox />, count: open.length },
    { id: "agents", label: "Agents", icon: <Bot /> },
    { id: "retention", label: "Retention", icon: <BarChart3 /> },
  ];
  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href^='#']")) e.preventDefault();
  };

  const update = (id: string, patch: Partial<Ticket>, note?: string) => {
    setTickets((all) => all.map((t) => (t.id === id ? { ...t, ...patch, messages: note ? [...t.messages, { from: "note", ago: 0, text: note }] : t.messages } : t)));
    onTicketChange?.(id, patch);
    if (note) toast({ title: note, description: id });
  };

  /** Applies a change to every selected ticket; the change may depend on the ticket (an escalated ticket stays escalated when a person takes it). */
  const bulk = (ids: string[], change: (t: Ticket) => Partial<Ticket>, title: string) => {
    const patches = new Map(tickets.filter((t) => ids.includes(t.id)).map((t) => [t.id, change(t)]));
    setTickets((all) => all.map((t) => (patches.has(t.id) ? { ...t, ...patches.get(t.id) } : t)));
    patches.forEach((patch, id) => onTicketChange?.(id, patch));
    setSelected([]);
    toast({ title, description: `${ids.length} ${ids.length === 1 ? "ticket" : "tickets"}` });
  };

  const reply = (id: string, text: string) => {
    const t = tickets.find((x) => x.id === id);
    const takeOver = t && handlerOf(t.handler)?.kind === "agent";
    setTickets((all) => all.map((x) => (x.id === id ? { ...x, handler: takeOver ? ME : x.handler, status: takeOver ? "human" : x.status, messages: [...x.messages, { from: "person", by: takeOver ? ME : x.handler, ago: 0, text }] } : x)));
    if (takeOver) onTicketChange?.(id, { handler: ME, status: "human" });
    toast({ title: "Reply sent", description: takeOver ? "You took the ticket over from the agent." : `To ${t?.customer.name}.`, tone: "success" });
  };

  const create = (n: NewTicket) => {
    const id = `SUP-${4822 + tickets.length - initial.length}`;
    const ticket: Ticket = {
      id,
      subject: n.subject,
      customer: { name: n.name, email: n.email, plan: "Team" },
      channel: n.channel,
      priority: n.priority,
      status: n.aiFirst ? "ai" : "human",
      handler: n.aiFirst ? "ag-triage" : ME,
      age: 0,
      sla: SLA_MINUTES[n.priority],
      summary: n.aiFirst ? "New ticket. The Triage agent is reading it and will answer or hand it over." : "New ticket, assigned to you.",
      confidence: n.aiFirst ? 0.6 : 0,
      messages: [{ from: "customer", ago: 0, text: n.body.trim() || n.subject }],
    };
    setTickets((all) => [ticket, ...all]);
    setCreating(false);
    setTab("all");
    toast({ title: `${id} created`, description: n.aiFirst ? "The Triage agent has it." : "Assigned to you.", tone: "success", action: { label: "Open", onClick: () => (setOpenId(id), setDrawer(true)) } });
  };

  const openTicket = (t: Ticket) => {
    setOpenId(t.id);
    setDrawer(true);
  };

  const columns: DataColumn<Ticket>[] = [
    {
      id: "subject",
      header: "Ticket",
      accessor: (t) => `${t.subject} ${t.id} ${t.customer.name}`,
      sortable: true,
      compare: (a, b) => a.subject.localeCompare(b.subject),
      hideable: false,
      cell: (t) => (
        <button type="button" onClick={(e) => (e.stopPropagation(), openTicket(t))} className="flex max-w-[300px] flex-col items-start rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
          <span className="w-full truncate font-medium">{t.subject}</span>
          <span className="w-full truncate text-[12px] text-muted-foreground">
            {t.id} · {t.customer.name}
          </span>
        </button>
      ),
    },
    {
      id: "status",
      header: "Status",
      accessor: (t) => STATUS_LABEL[t.status],
      sortable: true,
      cell: (t) => (
        <Badge tone={STATUS_TONE[t.status]} dot>
          {STATUS_LABEL[t.status]}
        </Badge>
      ),
    },
    { id: "handler", header: "Handler", accessor: (t) => handlerOf(t.handler)?.name ?? "", sortable: true, cell: (t) => <HandlerChip id={t.handler} /> },
    {
      id: "priority",
      header: "Priority",
      accessor: (t) => ["urgent", "high", "medium", "low"].indexOf(t.priority),
      sortable: true,
      cell: (t) => (
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className={cn("size-2 rounded-full", PRIORITY_DOT[t.priority])} />
          {PRIORITY_LABEL[t.priority]}
        </span>
      ),
    },
    { id: "channel", header: "Channel", accessor: "channel", sortable: true, defaultHidden: false },
    { id: "sla", header: "SLA", accessor: (t) => (t.status === "resolved" ? 1e9 : t.sla - t.age), sortable: true, align: "end", cell: (t) => <SlaText ticket={t} /> },
  ];

  const breached = open.filter((t) => slaState(t) === "breached").length;
  const aiResolved = 0.68;

  const queue = (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard title="Open tickets">
          <p className="mt-1.5 text-[28px] font-semibold leading-9 tabular-nums tracking-[-0.01em]">{open.length}</p>
          <Progress
            aria-label="Open tickets by status"
            size="md"
            valueLabel="none"
            max={Math.max(1, open.length)}
            segments={[
              { value: c.ai, color: "var(--chart-1)", label: "AI handling" },
              { value: c.human, color: "var(--color-sky-500)", label: "With a person" },
              { value: c.escalated, color: "var(--color-amber-500)", label: "Escalated" },
            ]}
            className="mt-3"
          />
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]">
            {[
              ["AI handling", c.ai, "bg-[color:var(--chart-1)]"],
              ["With a person", c.human, "bg-sky-500"],
              ["Escalated", c.escalated, "bg-amber-500"],
            ].map(([label, n, dot]) => (
              <li key={label as string} className="flex items-center gap-1.5">
                <span aria-hidden="true" className={cn("size-2 rounded-full", dot as string)} />
                <span className="text-muted-foreground">{label}</span>
                <span className="tabular-nums">{n}</span>
              </li>
            ))}
          </ul>
        </KpiCard>
        <KpiCard title="Resolved by AI agents">
          <div className="mt-2 flex items-center gap-4">
            <Ring value={aiResolved} label={`${Math.round(aiResolved * 100)}% resolved by AI agents this week`} />
            <div className="flex min-w-0 flex-col gap-1 text-[12.5px]">
              <span className="text-muted-foreground">this week, without a person</span>
              <Badge tone="success" size="sm" className="self-start">
                +4 pts on last week
              </Badge>
            </div>
          </div>
        </KpiCard>
        <KpiCard title="First response, median">
          <dl className="mt-2 grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-0.5">
              <dt className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
                <Bot aria-hidden="true" className="size-3.5" />
                AI agents
              </dt>
              <dd className="text-[24px] font-semibold tabular-nums">8 s</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
                <UserCheck aria-hidden="true" className="size-3.5" />
                People
              </dt>
              <dd className="text-[24px] font-semibold tabular-nums">14 min</dd>
            </div>
          </dl>
          <p className={cn("mt-auto pt-2 text-[12.5px]", breached ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>{breached ? `${breached} open ${breached === 1 ? "ticket is" : "tickets are"} past the SLA` : "Every open ticket is within the SLA"}</p>
        </KpiCard>
        <KpiCard title="Tickets per hour">
          <p className="mt-1 flex items-baseline gap-2">
            <span className="text-[24px] font-semibold tabular-nums">573</span>
            <span className="text-[12.5px] text-muted-foreground">today · 504 yesterday</span>
          </p>
          <div className="mt-auto pt-2">
            <Chart
              type="line"
              bare
              height={64}
              legend={false}
              data={VOLUME}
              x="h"
              series={[
                { key: "Today", label: "Today", color: "var(--chart-1)" },
                { key: "Yesterday", label: "Yesterday", color: "var(--chart-2)", dashed: true },
              ]}
              label="Tickets opened per hour, today against yesterday"
              curve="smooth"
            />
          </div>
        </KpiCard>
      </div>

      <div className="flex flex-col gap-3">
        <div className="shadow-[inset_0_-1px_0_var(--border)]">
          <Tabs value={tab} onValueChange={(v) => (setTab(v as Tab), setSelected([]))} variant="underline">
            <TabsList aria-label="Tickets by status" flush>
              {TABS.map((t) => (
                <TabsTrigger key={t.id} value={t.id} badge={<Badge size="sm" shape="pill">{c[t.id]}</Badge>}>
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
        <DataTable
          aria-label={`${TABS.find((t) => t.id === tab)?.label} tickets`}
          rows={rows}
          columns={columns}
          getRowId={(t) => t.id}
          onRowClick={openTicket}
          selectable
          selected={selected}
          onSelectedChange={setSelected}
          bulkNoun={["ticket", "tickets"]}
          bulkActions={({ ids }) => (
            <>
              <Button variant="secondary" size="sm" icon={<Hand />} onClick={() => bulk(ids, (t) => ({ handler: ME, status: t.status === "escalated" || t.status === "resolved" ? t.status : "human" }), "Assigned to you")}>
                Assign to me
              </Button>
              <Button variant="secondary" size="sm" icon={<Repeat />} onClick={() => bulk(ids, () => ({ handler: "ag-triage", status: "ai" }), "Handed to the Triage agent")}>
                Hand to agent
              </Button>
              <Button variant="secondary" size="sm" icon={<Check />} onClick={() => bulk(ids, () => ({ status: "resolved" }), "Resolved")}>
                Resolve
              </Button>
            </>
          )}
          pageSize={8}
          pageSizes={[8, 16, 32]}
          defaultSort={[{ id: "sla", desc: false }]}
          empty={<span className="text-muted-foreground">No tickets here.</span>}
        />
      </div>
    </div>
  );

  const agentRows = stats.map((s) => ({ ...s, h: handlerOf(s.id)! }));
  type AgentRow = HandlerStats & { h: (typeof HANDLERS)[number] };
  const agentColumns: DataColumn<AgentRow>[] = [
    {
      id: "name",
      header: "Name",
      accessor: (r) => r.h.name,
      sortable: true,
      hideable: false,
      cell: (r) => (
        <span className="flex flex-col">
          <HandlerChip id={r.id} />
          <span className="pl-8 text-[12px] text-muted-foreground">{r.h.role}</span>
        </span>
      ),
    },
    { id: "tickets", header: "Tickets", accessor: "tickets", sortable: true, align: "end", cell: (r) => r.tickets.toLocaleString("en-US") },
    {
      id: "resolved",
      header: "Resolved",
      accessor: "resolved",
      sortable: true,
      cell: (r) => (
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-20 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_9%,transparent)]" aria-hidden="true">
            <span className="block h-full rounded-full" style={{ width: `${r.resolved * 100}%`, background: r.h.kind === "agent" ? "var(--chart-1)" : "var(--color-sky-500)" }} />
          </span>
          <span className="tabular-nums">{Math.round(r.resolved * 100)}%</span>
        </span>
      ),
    },
    { id: "handle", header: "Median handle", accessor: "handleMin", sortable: true, align: "end", cell: (r) => duration(r.handleMin) },
    { id: "csat", header: "CSAT", accessor: "csat", sortable: true, align: "end", cell: (r) => r.csat.toFixed(1) },
    { id: "handoff", header: "Handed on", accessor: "handoff", sortable: true, align: "end", cell: (r) => `${Math.round(r.handoff * 100)}%` },
    {
      id: "active",
      header: "Taking tickets",
      accessor: (r) => (r.active ? 1 : 0),
      sortable: true,
      cell: (r) => (
        <span onClick={(e) => e.stopPropagation()} className="inline-flex">
          <Switch
            checked={r.active}
            aria-label={`${r.h.name} takes new tickets`}
            onCheckedChange={(active) => {
              setStats((all) => all.map((x) => (x.id === r.id ? { ...x, active } : x)));
              toast({ title: active ? `${r.h.name} takes new tickets` : `${r.h.name} is paused`, description: active ? undefined : "Open tickets stay with them; new ones skip them." });
            }}
          />
        </span>
      ),
    },
  ];
  const agentsOnly = stats.filter((s) => handlerOf(s.id)?.kind === "agent");
  const peopleOnly = stats.filter((s) => handlerOf(s.id)?.kind === "person");
  const avg = (xs: HandlerStats[]) => xs.reduce((n, s) => n + s.resolved * s.tickets, 0) / Math.max(1, xs.reduce((n, s) => n + s.tickets, 0));

  const agents = (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_1.4fr]">
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              ["AI agents resolve", agentsOnly, "var(--chart-1)"],
              ["People resolve", peopleOnly, "var(--color-sky-500)"],
            ] as const
          ).map(([title, group, color]) => {
            const rate = avg(group);
            const handle = group.reduce((n, s) => n + s.handleMin * s.tickets, 0) / Math.max(1, group.reduce((n, s) => n + s.tickets, 0));
            const csat = group.reduce((n, s) => n + s.csat * s.tickets, 0) / Math.max(1, group.reduce((n, s) => n + s.tickets, 0));
            return (
              <KpiCard key={title} title={title}>
                <p className="mt-1.5 text-[28px] font-semibold tabular-nums">{Math.round(rate * 100)}%</p>
                <p className="text-[12.5px] text-muted-foreground">{group.reduce((n, s) => n + s.tickets, 0).toLocaleString("en-US")} tickets this week</p>
                <div className="mt-auto flex flex-col gap-2.5 pt-4">
                  <Progress aria-label={`${title}: ${Math.round(rate * 100)}%`} value={rate * 100} size="sm" valueLabel="none" segments={[{ value: rate * 100, color }]} />
                  <dl className="grid grid-cols-2 gap-2 text-[12.5px]">
                    <div>
                      <dt className="text-muted-foreground">Handle time</dt>
                      <dd className="tabular-nums">{duration(handle)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">CSAT</dt>
                      <dd className="tabular-nums">{csat.toFixed(1)} of 5</dd>
                    </div>
                  </dl>
                </div>
              </KpiCard>
            );
          })}
        </div>
        <KpiCard title="Resolution rate by handler">
          <div className="mt-2">
            <Chart type="bar" height={132} legend={false} data={agentRows.map((r) => ({ n: r.h.name.split(" ")[0]!, v: Math.round(r.resolved * 100) }))} x="n" series={[{ key: "v", label: "Resolved", color: "var(--chart-1)" }]} format={(v) => `${v}%`} domain={[0, 100]} label="Share of tickets each handler resolved this week" />
          </div>
        </KpiCard>
      </div>
      <DataTable aria-label="Agents and people" rows={agentRows} columns={agentColumns} getRowId={(r) => r.id} pageSize={false} maxHeight={520} defaultSort={[{ id: "tickets", desc: true }]} />
    </div>
  );

  const pick = COHORTS.find((x) => x.month === cohort);
  const retention = (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose text-[13.5px] leading-[21px] text-muted-foreground">Customers who are still active N months after their first ticket, by the month of that ticket.</p>
        <SegmentedControl aria-label="Show" size="sm" value={show} onValueChange={(v) => setShow(v as typeof show)} options={[{ value: "percent", label: "Percent" }, { value: "customers", label: "Customers" }]} />
      </div>
      <CohortTable cohorts={COHORTS} show={show} selected={cohort} onSelect={(m) => setCohort((x) => (x === m ? null : m))} />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.4fr_1fr]">
        <KpiCard title="Retention by who resolved the first ticket">
          <div className="mt-2">
            <Chart
              type="line"
              height={180}
              data={CURVE}
              x="m"
              series={[
                { key: "AI agent", label: "AI agent", color: "var(--chart-1)" },
                { key: "Person", label: "Person", color: "var(--color-sky-500)" },
              ]}
              format={(v) => `${v}%`}
              domain={[60, 100]}
              label="Average retention by month since first ticket, AI agent against person"
              curve="smooth"
            />
          </div>
        </KpiCard>
        <KpiCard title={pick ? `${pick.month} cohort` : "Cohort"}>
          {pick ? (
            <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
              <div className="flex flex-col gap-0.5">
                <dt className="text-[12px] text-muted-foreground">New customers</dt>
                <dd className="text-[20px] font-semibold tabular-nums">{pick.customers}</dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-[12px] text-muted-foreground">Still active</dt>
                <dd className="text-[20px] font-semibold tabular-nums">{Math.round(pick.retained[pick.retained.length - 1]! * 100)}%</dd>
              </div>
              <div className="col-span-2 flex flex-col gap-1.5">
                <dt className="text-[12px] text-muted-foreground">First ticket resolved by an AI agent</dt>
                <dd>
                  <Progress aria-label={`First ticket resolved by an AI agent, ${pick.month}`} value={pick.aiFirst * 100} size="sm" valueLabel="right" format={(v) => `${Math.round(v)}%`} />
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-2 text-[13px] text-muted-foreground">Pick a cohort in the table to see it here.</p>
          )}
        </KpiCard>
      </div>
    </div>
  );

  const titles: Record<SupportOpsPage, [string, string]> = {
    queue: ["Support queue", `AI agents and people share one queue. ${c.ai} tickets are with an agent, ${c.human + c.escalated} with a person.`],
    agents: ["Agents", "How each agent and person did this week. Pause an agent to stop it taking new tickets."],
    retention: ["Retention", "Whether customers stay after they contact support, and whether an agent's answer makes a difference."],
  };

  return (
    <div onClickCapture={keepHere} className={cn(layout === "fill" && "h-full", className)}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        sidebarWidth={232}
        workspaces={[{ id: "fernhill", name: "Fernhill Support", description: "Team · 4 people, 3 agents" }]}
        workspace="fernhill"
        nav={nav}
        active={page}
        onSelect={(n) => setPage(n.id as SupportOpsPage)}
        onHome={() => setPage("queue")}
        breadcrumb={[{ label: "Support", href: "#/queue" }, { label: titles[page][0] }]}
        sidebarFooter={
          <div className="flex flex-col gap-2 rounded-lg bg-muted/60 px-3 py-2.5 text-[12.5px]">
            <p className="font-medium">Agents on duty</p>
            <ul className="flex flex-col gap-1.5">
              {stats
                .filter((s) => handlerOf(s.id)?.kind === "agent")
                .map((s) => (
                  <li key={s.id} className="flex items-center gap-2">
                    <span aria-hidden="true" className={cn("size-1.5 rounded-full", s.active ? "bg-emerald-500" : "bg-muted-foreground/50")} />
                    <span className="flex-1 truncate">{handlerOf(s.id)?.name}</span>
                    <span className="text-muted-foreground">{s.active ? "On" : "Paused"}</span>
                  </li>
                ))}
            </ul>
          </div>
        }
        user={
          <UserMenu
            user={{ name: "Noor Haddad", email: "noor@fernhill.example.com" }}
            items={[{ id: "with-people", label: "Tickets with a person" }]}
            onSelect={() => (setPage("queue"), setTab("human"), setSelected([]))}
            onSignOut={() => toast({ title: "You stay signed in", description: "Signing out is turned off in this demo." })}
            sheet="never"
          />
        }
      >
        <div className="flex w-full flex-col gap-6 px-4 pb-10 pt-6 sm:px-6">
          <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
            <div className="flex min-w-0 flex-col gap-1.5">
              <h1 className="text-[22px] font-semibold leading-7 tracking-[-0.01em]">{titles[page][0]}</h1>
              <p className="max-w-prose text-[14px] leading-[22px] text-muted-foreground">{titles[page][1]}</p>
            </div>
            {page === "queue" && (
              <Button
                variant="primary"
                icon={<Plus />}
                onClick={() => {
                  setCreateKey((k) => k + 1);
                  setCreating(true);
                }}
              >
                New ticket
              </Button>
            )}
          </header>
          {page === "queue" ? queue : page === "agents" ? agents : retention}
        </div>
      </AppShell>
      <TicketDrawer ticket={current} open={drawer} onOpenChange={setDrawer} onUpdate={update} onReply={reply} me={ME} />
      <NewTicketSheet key={createKey} open={creating} onOpenChange={setCreating} onCreate={create} />
    </div>
  );
}

export default SupportOpsTemplate;
