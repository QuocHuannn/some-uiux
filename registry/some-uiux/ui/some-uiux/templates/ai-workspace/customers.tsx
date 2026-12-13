"use client";

/**
 * CustomersTemplate: customers and leads of an AI workspace on the App Shell. Four stats over a Data Table of
 * companies (owner, location, ARR, stage, tags) with Owner and Stage filters and an ARR total, a Leads tab with score
 * and value totals, and the record of a company: Record Header with the contract and renewal as facts, its open
 * invoices (the same rows as the invoices screen), Record Timeline with a note field, and the details an agent
 * proposes in Enrichment Panel. onEnrich and onAddNote take your own calls; without them it answers from the dataset.
 */
import { useState } from "react";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { RecordHeader } from "@/components/ui/some-uiux/blocks/crm/record-header";
import { RecordTimeline } from "@/components/ui/some-uiux/blocks/crm/record-timeline";
import type { TimelineEvent } from "@/components/ui/some-uiux/blocks/crm/record-timeline-utils";
import { EnrichmentPanel } from "@/components/ui/some-uiux/blocks/crm/enrichment-panel/enrichment-panel";
import type { EnrichmentField } from "@/components/ui/some-uiux/blocks/crm/enrichment-panel/enrichment-panel-utils";
import { StatStrip } from "@/components/ui/some-uiux/live-metrics/live-metrics";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { cn } from "@/lib/some-uiux/utils";
import {
  CUSTOMERS,
  LEADS,
  TODAY,
  arr,
  contractOf,
  customer,
  daysBetween,
  daysLate,
  eventsOf,
  fmtDate,
  liveContracts,
  openInvoicesOf,
  person,
  renewalsWithin,
  stageOf,
  sum,
  usd,
  usdK,
  type Lead,
  type LeadStage,
  type Stage,
} from "./ai-workspace-data";
import { CompanyTile, GLYPHS, Initials, WorkspaceShell, glyph, useRoute, type QuickChatConfig, type Route, type Screen } from "./ai-workspace-shell";

const STAGE_TONE: Record<Stage, BadgeTone> = { Customer: "success", Renewal: "info", "At risk": "danger" };
const LEAD_TONE: Record<LeadStage, BadgeTone> = { New: "neutral", Qualified: "info", Proposal: "warning", Negotiation: "success" };

interface Row {
  id: string;
  name: string;
  hue: string;
  location: string;
  owner: string;
  employees: string;
  arr: number;
  stage: Stage;
  tags: string[];
}

const ROWS: Row[] = CUSTOMERS.map((c) => ({ id: c.id, name: c.name, hue: c.hue, location: `${c.city}, ${c.country}`, owner: person(c.owner).name, employees: c.employees, arr: contractOf(c.id)?.arr ?? 0, stage: stageOf(c.id), tags: c.tags }));

const owner = (name: string) => (
  <span className="flex items-center gap-2 whitespace-nowrap">
    <Initials name={name} />
    {name}
  </span>
);

const CUSTOMER_COLUMNS: DataColumn<Row>[] = [
  {
    id: "name",
    header: "Company",
    accessor: "name",
    sortable: true,
    hideable: false,
    cell: (r) => (
      <span className="flex items-center gap-2.5 font-medium whitespace-nowrap">
        <CompanyTile name={r.name} hue={r.hue} />
        {r.name}
      </span>
    ),
  },
  { id: "location", header: "Location", accessor: "location", sortable: true, cell: (r) => <span className="whitespace-nowrap">{r.location}</span> },
  { id: "owner", header: "Owner", accessor: "owner", sortable: true, variant: "select", cell: (r) => owner(r.owner) },
  { id: "employees", header: "Employees", accessor: "employees", sortable: true },
  { id: "arr", header: "ARR", accessor: "arr", align: "end", sortable: true, aggregate: "sum", formatAggregate: (v) => `Sum ${usd(v)}`, cell: (r) => <span className="tabular-nums">{usd(r.arr)}</span> },
  { id: "stage", header: "Stage", accessor: "stage", sortable: true, variant: "select", cell: (r) => <Badge tone={STAGE_TONE[r.stage]} dot size="sm">{r.stage}</Badge> },
  {
    id: "tags",
    header: "Tags",
    accessor: (r) => r.tags.join(", "),
    cell: (r) => (
      <span className="flex gap-1">
        {r.tags.map((t) => (
          <span key={t} className="rounded-[5px] border px-1.5 py-px text-[11.5px] whitespace-nowrap text-muted-foreground">
            {t}
          </span>
        ))}
      </span>
    ),
  },
];

const touched = (d: string) => {
  const n = daysBetween(d, TODAY);
  return n === 0 ? "Today" : n === 1 ? "Yesterday" : n < 7 ? `${n} days ago` : "1 week ago";
};

const LEAD_COLUMNS: DataColumn<Lead>[] = [
  {
    id: "name",
    header: "Lead",
    accessor: "name",
    sortable: true,
    hideable: false,
    cell: (l) => (
      <span className="flex flex-col whitespace-nowrap">
        <span className="font-medium">{l.name}</span>
        <span className="text-[12px] text-muted-foreground">
          {l.title}, {l.company}
        </span>
      </span>
    ),
  },
  { id: "stage", header: "Stage", accessor: "stage", sortable: true, variant: "select", cell: (l) => <Badge tone={LEAD_TONE[l.stage]} dot size="sm">{l.stage}</Badge> },
  { id: "source", header: "Source", accessor: "source", sortable: true, variant: "select" },
  { id: "value", header: "Value", accessor: "value", align: "end", sortable: true, aggregate: "sum", formatAggregate: (v) => `Sum ${usd(v)}`, cell: (l) => <span className="tabular-nums">{usd(l.value)}</span> },
  { id: "score", header: "Score", accessor: "score", align: "end", sortable: true, aggregate: "avg", formatAggregate: (v) => `Average ${Math.round(v)}`, cell: (l) => <span className={cn("tabular-nums", l.score >= 70 ? "text-emerald-700 dark:text-emerald-300" : l.score < 40 && "text-muted-foreground")}>{l.score}</span> },
  { id: "owner", header: "Owner", accessor: (l) => person(l.owner).name, sortable: true, variant: "select", cell: (l) => owner(person(l.owner).name) },
  { id: "touch", header: "Last touch", accessor: "lastTouch", sortable: true, cell: (l) => <span className="whitespace-nowrap">{touched(l.lastTouch)}</span> },
];

/** What the agent proposes for a company's details: worked out from the dataset as a stand-in. */
export function proposeDetails(id: string): EnrichmentField[] {
  const c = customer(id);
  const domain = `${c.name.split(" ")[0].toLowerCase()}${c.industry === "Freight" ? "freight" : ""}.example`;
  return [
    { key: "website", label: "Website", proposed: domain, source: { label: "Company site" }, confidence: 0.94 },
    { key: "industry", label: "Industry", current: c.industry, proposed: `${c.industry} and logistics`, source: { label: "Registry filing" }, confidence: 0.71 },
    { key: "hq", label: "Headquarters", current: c.city, proposed: `${c.city}, ${c.country}`, source: { label: "Company site" }, confidence: 0.88 },
    { key: "employees", label: "Employees", current: c.employees, proposed: c.employees === "201-500" ? "310" : c.employees.split("-")[0], source: { label: "Hiring page" }, confidence: 0.42, note: "Counted from open roles; may be out of date." },
  ];
}

export interface CustomersScreenProps {
  route: Route;
  onNavigate: (route: Route) => void;
  installed: Screen[];
  onEnrich?: (customerId: string, signal: AbortSignal) => Promise<EnrichmentField[]>;
  onAddNote?: (customerId: string, text: string) => void | Promise<void>;
}

function Record({ id, onNavigate, installed, onEnrich, onAddNote }: Omit<CustomersScreenProps, "route"> & { id: string }) {
  const c = customer(id);
  const k = contractOf(id);
  const open = openInvoicesOf(id);
  const [notes, setNotes] = useState<TimelineEvent[]>([]);
  const events: TimelineEvent[] = [...notes, ...eventsOf(id)];
  const invoicesLinked = installed.includes("invoices");
  return (
    <div className="flex w-full flex-col gap-5 px-4 pt-5 pb-12 sm:px-6">
      <a href="#/customers" onClick={() => onNavigate({ screen: "customers", view: "customers" })} className="flex items-center gap-1 self-start text-[13px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
        {glyph(GLYPHS.back, "size-3.5")}
        All customers
      </a>
      <RecordHeader
        kind="company"
        name={c.name}
        line={`${c.industry} · ${c.city}, ${c.country}`}
        stage={{ label: stageOf(id), tone: STAGE_TONE[stageOf(id)] }}
        owner={{ name: person(c.owner).name, src: person(c.owner).face }}
        tags={c.tags}
        email={c.contact.email}
        phone="+46 31 555 0142"
        facts={[
          { label: "ARR", value: usd(k?.arr ?? 0) },
          { label: "Contract", value: k ? `${k.id}${k.status === "Expiring" ? " · Expiring in 60 days" : ""}` : "-" },
          { label: "Renews", value: k ? fmtDate(k.renews) : "-" },
          { label: "Customer since", value: String(c.since) },
          { label: "Contact", value: `${c.contact.name}, ${c.contact.role}` },
        ]}
        className="rounded-2xl border bg-card p-5"
      />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-5">
          <section aria-labelledby="open-invoices" className="rounded-2xl border bg-card">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <h2 id="open-invoices" className="text-[14px] font-semibold">
                Open invoices
              </h2>
              <span className="text-[13px] text-muted-foreground tabular-nums">{usd(sum(open.map((i) => i.amount)))}</span>
            </div>
            {open.length === 0 ? (
              <p className="px-4 py-5 text-[13px] text-muted-foreground">Nothing is open. Every invoice is paid.</p>
            ) : (
              <ul className="divide-y">
                {open.map((i) => (
                  <li key={i.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-2.5 text-[13px] sm:grid-cols-[110px_1fr_auto_90px]">
                    {invoicesLinked ? (
                      <a href="#/invoices" onClick={() => onNavigate({ screen: "invoices" })} className="font-mono text-[12.5px] hover:underline">
                        {i.id}
                      </a>
                    ) : (
                      <span className="font-mono text-[12.5px]">{i.id}</span>
                    )}
                    <span className="text-muted-foreground">{i.status === "Overdue" ? `Issued ${fmtDate(i.issued)}` : `Due ${fmtDate(i.due)}`}</span>
                    <span className={cn("max-sm:col-span-2 max-sm:col-start-2 max-sm:row-start-2", i.status === "Overdue" ? "text-red-700 dark:text-red-400" : "text-muted-foreground")}>
                      {i.status === "Overdue" ? `${daysLate(i)} days late` : "Sent"}
                    </span>
                    <span className="text-right tabular-nums">{usd(i.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <RecordTimeline
            title="Activity"
            events={events}
            today={TODAY}
            avatarFor={(name) => (name === person(c.owner).name ? person(c.owner).face : undefined)}
            onAddNote={async (text) => {
              await onAddNote?.(id, text);
              setNotes((n) => [{ id: `n${Date.now()}`, kind: "note", at: new Date(`${TODAY}T12:00:00Z`).toISOString(), title: text, author: "Priya Raman" }, ...n]);
            }}
            className="rounded-2xl border bg-card p-4"
          />
        </div>
        <EnrichmentPanel
          key={id}
          title="Company details"
          subject={c.name}
          onEnrich={(signal) => {
            if (onEnrich) return onEnrich(id, signal);
            const { promise, resolve, reject } = Promise.withResolvers<EnrichmentField[]>();
            const t = setTimeout(() => resolve(proposeDetails(id)), 1200);
            signal.addEventListener("abort", () => {
              clearTimeout(t);
              reject(new DOMException("Aborted", "AbortError"));
            });
            return promise;
          }}
          className="self-start"
        />
      </div>
    </div>
  );
}

export function CustomersScreen({ route, onNavigate, installed, onEnrich, onAddNote }: CustomersScreenProps) {
  if (route.view === "record" && route.id) return <Record id={route.id} onNavigate={onNavigate} installed={installed} onEnrich={onEnrich} onAddNote={onAddNote} />;
  const leads = route.view === "leads";
  const live = liveContracts();
  const renewals = renewalsWithin(60);
  const atRisk = CUSTOMERS.filter((c) => stageOf(c.id) === "At risk");
  return (
    <div className="flex w-full flex-col gap-5 px-4 pt-6 pb-12 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-[21px] leading-7 font-semibold tracking-[-0.01em]">{leads ? "Leads" : "Customers"}</h1>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" icon={glyph(GLYPHS.export)}>
            Export
          </Button>
          <Button variant="primary" size="sm" icon={glyph(GLYPHS.plus)}>
            {leads ? "Add lead" : "Add customer"}
          </Button>
        </div>
      </header>
      <Tabs value={leads ? "leads" : "customers"} onValueChange={(v) => onNavigate({ screen: "customers", view: v })}>
        <TabsList aria-label="Customers and leads">
          <TabsTrigger value="customers" badge={CUSTOMERS.length}>
            Customers
          </TabsTrigger>
          <TabsTrigger value="leads" badge={LEADS.length}>
            Leads
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <StatStrip
        label="Customer numbers"
        className="grid-cols-1 sm:grid-cols-2"
        stats={[
          { label: "Customers", value: CUSTOMERS.length, note: `${new Set(live.map((c) => c.customer)).size} with a live contract` },
          { label: "Annual recurring revenue", value: usdK(arr()), note: "From live contracts", spark: [812, 846, 870, 905, 931, 962, 990, 1019.5], sparkLabel: "ARR in thousands, last 8 months" },
          { label: "Renewals in 60 days", value: renewals.length, note: renewals.map((k) => customer(k.customer).name).join(", ") },
          { label: "At risk", value: <span className="text-red-700 dark:text-red-400">{atRisk.length}</span>, note: "Late invoices, no reply in 21 days", tone: "negative" },
        ]}
      />
      {leads ? (
        <DataTable rows={LEADS} columns={LEAD_COLUMNS} getRowId={(l) => l.id} aria-label="Leads" noun={["lead", "leads"]} filterBar footer="static" defaultSort={[{ id: "score", desc: true }]} pageSize={25} />
      ) : (
        <DataTable
          rows={ROWS}
          columns={CUSTOMER_COLUMNS}
          getRowId={(r) => r.id}
          aria-label="Customers"
          noun={["row", "rows"]}
          selectable
          filterBar
          footer="static"
          defaultSort={[{ id: "arr", desc: true }]}
          pageSize={false}
          maxHeight={640}
          onRowClick={(r) => onNavigate({ screen: "customers", view: "record", id: r.id })}
          getRowLabel={(r) => r.name}
        />
      )}
    </div>
  );
}

export const customersQuick = (route?: Route): QuickChatConfig => {
  const c = route?.view === "record" && route.id ? customer(route.id) : undefined;
  return {
    agent: "ada",
    context: c ? `Looking at ${c.name} · ${usd(contractOf(c.id)?.arr ?? 0)} ARR` : `Looking at Customers · ${CUSTOMERS.length} customers, ${LEADS.length} leads`,
    suggestions: c ? [`What should I say to ${c.contact.name.split(" ")[0]}?`, "Is anything late?"] : ["Which leads are closest to signing?", "Who is at risk?"],
    answer: (q) => {
      if (c) {
        const open = openInvoicesOf(c.id);
        return { text: `${c.name}: ${open.length} open invoice${open.length === 1 ? "" : "s"}, ${usd(sum(open.map((i) => i.amount)))} [1]. ${c.contact.name} last wrote about the seat count for 2027; nobody has replied [2].`, sources: [{ title: "Open invoices", site: "Invoices" }, { title: "Activity", site: "Customers" }] };
      }
      if (/lead|sign/i.test(q)) {
        const top = [...LEADS].sort((a, b) => b.score - a.score).slice(0, 2);
        return { text: top.map((l) => `- **${l.name}** at ${l.company}, ${l.stage.toLowerCase()}, ${usd(l.value)}, score ${l.score} [1]`).join("\n"), sources: [{ title: "Leads", site: "Customers" }] };
      }
      const risk = CUSTOMERS.filter((x) => stageOf(x.id) === "At risk");
      return { text: `${risk.map((x) => x.name).join(" and ")}: late invoices and no reply in 21 days [1].`, sources: [{ title: "At risk", site: "Customers" }] };
    },
  };
};

export interface CustomersTemplateProps {
  /** "customers" (default), "leads", or "record" with `defaultCustomer`. */
  defaultView?: "customers" | "leads" | "record";
  defaultCustomer?: string;
  onEnrich?: CustomersScreenProps["onEnrich"];
  onAddNote?: CustomersScreenProps["onAddNote"];
  installed?: Screen[];
  layout?: "page" | "fill";
  embedded?: boolean;
  labelPrefix?: string;
  className?: string;
}

export function CustomersTemplate({ defaultView = "customers", defaultCustomer = "kestrel-freight", onEnrich, onAddNote, installed = ["customers"], layout = "page", embedded, labelPrefix, className }: CustomersTemplateProps) {
  const [route, navigate] = useRoute({ screen: "customers", view: defaultView, id: defaultView === "record" ? defaultCustomer : undefined }, installed);
  return (
    <WorkspaceShell route={route} installed={installed} onNavigate={navigate} crumb={route.view === "record" && route.id ? customer(route.id).name : route.view === "leads" ? "Leads" : undefined} quick={customersQuick(route)} layout={layout} embedded={embedded} labelPrefix={labelPrefix} className={className}>
      <CustomersScreen route={route} onNavigate={navigate} installed={installed} onEnrich={onEnrich} onAddNote={onAddNote} />
    </WorkspaceShell>
  );
}

export default CustomersTemplate;
