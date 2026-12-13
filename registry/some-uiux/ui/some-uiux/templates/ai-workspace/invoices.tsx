"use client";

/**
 * InvoicesTemplate: the invoices ledger of an AI workspace on the App Shell. Status tabs that count the whole ledger
 * (drafts, sent, overdue, paid, upcoming), four money stats with sparklines, and a Data Table of every invoice with
 * Customer, Status, Amount and Method filters: days late in red (darker past 60), due soon in amber, and a Calculate
 * footer where each column picks sum, average, minimum, maximum, count or unique over the filtered rows.
 */
import { useState } from "react";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { StatStrip } from "@/components/ui/some-uiux/live-metrics/live-metrics";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { cn } from "@/lib/some-uiux/utils";
import { INVOICES, TODAY, collectedIn, customer, daysBetween, daysLate, fmtDate, monthlyMoney, nextThirtyDays, outstanding, overdue, sum, usd, type Invoice, type InvoiceStatus } from "./ai-workspace-data";
import { CompanyTile, GLYPHS, WorkspaceShell, glyph, useRoute, type QuickChatConfig, type Route, type Screen } from "./ai-workspace-shell";

type Tab = "all" | InvoiceStatus;
const TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "Draft", label: "Drafts" },
  { id: "Sent", label: "Sent" },
  { id: "Overdue", label: "Overdue" },
  { id: "Paid", label: "Paid" },
  { id: "Upcoming", label: "Upcoming" },
];
const TONE: Record<InvoiceStatus, BadgeTone> = { Draft: "neutral", Upcoming: "info", Sent: "accent", Overdue: "danger", Paid: "success" };

interface Row extends Invoice {
  customerName: string;
  hue: string;
}
const ROWS: Row[] = INVOICES.map((i) => ({ ...i, customerName: customer(i.customer).name, hue: customer(i.customer).hue })).reverse();

function DueCell({ r }: { r: Row }) {
  const late = daysLate(r);
  const soon = r.status === "Sent" && daysBetween(TODAY, r.due) <= 14;
  return (
    <span className="flex flex-col whitespace-nowrap">
      <span>{fmtDate(r.due)}</span>
      {late > 0 && <span className={cn("text-[12px]", late > 60 ? "font-medium text-red-800 dark:text-red-300" : "text-red-700 dark:text-red-400")}>{late} days late</span>}
      {soon && <span className="text-[12px] text-amber-700 dark:text-amber-300">Due in {daysBetween(TODAY, r.due)} days</span>}
    </span>
  );
}

const COLUMNS: DataColumn<Row>[] = [
  { id: "id", header: "Invoice", accessor: "id", sortable: true, hideable: false, cell: (r) => <span className="font-mono text-[12.5px]">{r.id}</span> },
  {
    id: "customer",
    header: "Customer",
    label: "Customer",
    accessor: "customerName",
    sortable: true,
    variant: "select",
    cell: (r) => (
      <span className="flex items-center gap-2 whitespace-nowrap">
        <CompanyTile name={r.customerName} hue={r.hue} />
        {r.customerName}
      </span>
    ),
  },
  { id: "status", header: "Status", accessor: "status", sortable: true, variant: "select", cell: (r) => <Badge tone={TONE[r.status]} dot size="sm">{r.status}</Badge> },
  { id: "amount", header: "Amount", accessor: "amount", align: "end", sortable: true, variant: "range", formatFilter: (n) => usd(n), aggregate: "sum", formatAggregate: (v, k) => (k === "count" || k === "unique" ? String(v) : usd(Math.round(v))), cell: (r) => <span className="tabular-nums">{usd(r.amount)}</span> },
  { id: "issued", header: "Issued", accessor: "issued", sortable: true, cell: (r) => <span className="whitespace-nowrap">{fmtDate(r.issued)}</span> },
  { id: "due", header: "Due", accessor: "due", sortable: true, cell: (r) => <DueCell r={r} /> },
  { id: "contract", header: "Contract", accessor: "contract", sortable: true },
  { id: "paid", header: "Paid", accessor: (r) => r.paid ?? "", sortable: true, cell: (r) => <span className="whitespace-nowrap">{r.paid ? fmtDate(r.paid) : "-"}</span> },
  { id: "method", header: "Method", accessor: "method", sortable: true, variant: "select", cell: (r) => <span className="whitespace-nowrap">{r.method}</span> },
];

export interface InvoicesScreenProps {
  defaultTab?: Tab;
  /** Export with the rows of the tab. */
  onAction?: (action: "export" | "new", rows: Invoice[]) => void;
}

export function InvoicesScreen({ defaultTab = "all", onAction }: InvoicesScreenProps) {
  const [tab, setTab] = useState<Tab>(defaultTab);
  const rows = tab === "all" ? ROWS : ROWS.filter((r) => r.status === tab);
  const owed = outstanding();
  const late = overdue();
  const next = nextThirtyDays();
  const nov = INVOICES.filter((i) => i.paid?.startsWith("2026-11"));
  const avgDays = Math.round(sum(nov.map((i) => daysBetween(i.issued, i.paid!))) / Math.max(1, nov.length));
  const months = monthlyMoney(8);

  return (
    <div className="flex w-full flex-col gap-5 px-4 pt-6 pb-12 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-[21px] leading-7 font-semibold tracking-[-0.01em]">Invoices</h1>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" icon={glyph(GLYPHS.export)} onClick={() => onAction?.("export", rows)}>
            Export
          </Button>
          <Button variant="primary" size="sm" icon={glyph(GLYPHS.plus)} onClick={() => onAction?.("new", [])}>
            New invoice
          </Button>
        </div>
      </header>
      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList aria-label="Invoice status">
          {TABS.map((t) => (
            <TabsTrigger key={t.id} value={t.id} badge={t.id === "all" ? INVOICES.length : INVOICES.filter((i) => i.status === t.id).length}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <StatStrip
        label="Invoice totals"
        stats={[
          { label: "Outstanding", value: usd(sum(owed.map((i) => i.amount))), note: `${owed.length} invoices waiting`, spark: months.map((m) => m.invoiced), sparkLabel: "Invoiced, last 8 months" },
          { label: "Overdue", value: <span className="text-red-700 dark:text-red-400">{usd(sum(late.map((i) => i.amount)))}</span>, note: `${late.length} invoices · oldest ${Math.max(...late.map(daysLate))} days`, tone: "negative" },
          { label: "Collected this month", value: usd(collectedIn("2026-11")), note: `Paid in ${avgDays} days on average`, spark: months.map((m) => m.collected), sparkLabel: "Collected, last 8 months" },
          { label: "Next 30 days", value: usd(sum(next.map((i) => i.amount))), note: `${next.length} invoices go out` },
        ]}
      />
      <DataTable
        key={tab}
        rows={rows}
        columns={COLUMNS}
        getRowId={(r) => r.id}
        aria-label={`Invoices, ${TABS.find((t) => t.id === tab)!.label}`}
        noun={["invoice", "invoices"]}
        selectable
        filterBar
        footer="calculate"
        pageSize={25}
        getRowLabel={(r) => r.id}
      />
    </div>
  );
}

export const invoicesQuick = (): QuickChatConfig => {
  const late = [...overdue()].sort((a, b) => daysLate(b) - daysLate(a));
  return {
    agent: "basil",
    context: `Looking at Invoices · ${late.length} overdue, ${usd(sum(late.map((i) => i.amount)))}`,
    suggestions: ["Chase the oldest late invoice", "How fast do customers pay?"],
    answer: (q) =>
      /fast|pay\b|days/i.test(q)
        ? { text: `November invoices were paid in about ${Math.round(sum(INVOICES.filter((i) => i.paid?.startsWith("2026-11")).map((i) => daysBetween(i.issued, i.paid!))) / Math.max(1, INVOICES.filter((i) => i.paid?.startsWith("2026-11")).length))} days on average [1].`, sources: [{ title: "Paid this month", site: "Invoices" }] }
        : { text: `${late[0].id} from ${customer(late[0].customer).name}, ${usd(late[0].amount)}, is ${daysLate(late[0])} days late [1]. I drafted a reminder to ${customer(late[0].customer).contact.name}; it waits in Mailroom for you to send [2].`, sources: [{ title: late[0].id, site: "Invoices" }, { title: "Drafts", site: "Mailroom" }] },
  };
};

export interface InvoicesTemplateProps {
  /** The status tab to open on. Default "all". */
  defaultTab?: Tab;
  onAction?: InvoicesScreenProps["onAction"];
  installed?: Screen[];
  layout?: "page" | "fill";
  embedded?: boolean;
  labelPrefix?: string;
  className?: string;
}

export function InvoicesTemplate({ defaultTab, onAction, installed = ["invoices"], layout = "page", embedded, labelPrefix, className }: InvoicesTemplateProps) {
  const [route, navigate] = useRoute({ screen: "invoices" } as Route, installed);
  return (
    <WorkspaceShell route={route} installed={installed} onNavigate={navigate} quick={invoicesQuick()} layout={layout} embedded={embedded} labelPrefix={labelPrefix} className={className}>
      <InvoicesScreen defaultTab={defaultTab} onAction={onAction} />
    </WorkspaceShell>
  );
}

export default InvoicesTemplate;
