"use client";

/**
 * Adapted from tremorlabs/template-insights (MIT, © 2025 Tremor Labs, Inc.) src/app/settings/billing/page.tsx @c94ef1f.
 *
 * The Invoices view (totals and a searchable, filterable table with CSV export) and the Payment methods view
 * (cards on file and the billing contact form) of BillingTemplate.
 */
import { useState } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { Menu } from "@/components/ui/some-uiux/menu";
import { Select } from "@/components/ui/some-uiux/select";
import { SaveBar } from "@/components/ui/some-uiux/blocks/settings/settings-layout";
import { INVOICE_STATUS_LABEL, isDirty, type InvoiceStatus, type SettingsResult } from "@/components/ui/some-uiux/blocks/settings/settings-utils";
import { cn } from "@/lib/some-uiux/utils";
import { COUNTRIES, ICON, NOW, glyph, subtotalOf, taxOf, totalOf, usd, type BillingContact, type Card, type Invoice } from "./billing-data";
import { CardMark, InvoiceBadge, Panel, cardState, day, dayShort, expiry, focusRing } from "./billing-parts";

/* ── Invoices ── */

const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const csvCell = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

/** Saves the invoices as a CSV file. */
export function exportCsv(invoices: Invoice[], name = "halden-invoices.csv") {
  const head = ["Number", "Date", "Description", "Subtotal", "Tax", "Total", "Status"];
  const rows = invoices.map((i) => [i.number, iso(i.date), i.summary, (subtotalOf(i.lines) / 100).toFixed(2), (taxOf(i.lines) / 100).toFixed(2), (totalOf(i.lines) / 100).toFixed(2), INVOICE_STATUS_LABEL[i.status]]);
  const csv = [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 rounded-2xl border bg-card px-5 py-3.5 shadow-[0_1px_2px_rgb(0_0_0/0.03)] sm:grid-cols-1 sm:items-start sm:gap-y-1 sm:py-4">
      <span className="text-[13px] text-muted-foreground">{label}</span>
      <span className="col-start-2 row-span-2 row-start-1 text-[18px] leading-7 font-semibold tracking-[-0.01em] tabular-nums sm:col-start-1 sm:row-span-1 sm:row-start-2 sm:text-[22px] sm:leading-8">{value}</span>
      <span className="truncate text-[12.5px] text-muted-foreground">{note}</span>
    </div>
  );
}

const STATUS_ORDER: InvoiceStatus[] = ["open", "paid", "refunded", "void"];

export function InvoicesView({
  invoices,
  next,
  onOpen,
  onDownload,
  onExported,
}: {
  invoices: Invoice[];
  next: { date: number; total: number } | null;
  onOpen: (id: string) => void;
  onDownload: (inv: Invoice) => void;
  onExported: (count: number) => void;
}) {
  const year = new Date(NOW).getUTCFullYear();
  const paid = invoices.filter((i) => i.status === "paid" && new Date(i.date).getUTCFullYear() === year);
  const open = invoices.filter((i) => i.status === "open");
  const columns: DataColumn<Invoice>[] = [
    {
      id: "number",
      header: "Invoice",
      accessor: "number",
      sortable: true,
      width: 128,
      cell: (i) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen(i.id);
          }}
          className={cn("-mx-1 rounded-[5px] px-1 font-mono text-[12.5px] font-medium whitespace-nowrap underline-offset-[3px] hover:underline", focusRing)}
        >
          {i.number}
        </button>
      ),
    },
    { id: "summary", header: "Description", accessor: "summary", cell: (i) => <span className="block min-w-40 truncate">{i.summary}</span> },
    { id: "date", header: "Date", accessor: "date", sortable: true, searchable: false, width: 128, cell: (i) => <span className="whitespace-nowrap tabular-nums">{day(i.date)}</span> },
    { id: "amount", header: "Amount", accessor: (i) => totalOf(i.lines), align: "end", sortable: true, width: 120, cell: (i) => <span className="tabular-nums">{usd(totalOf(i.lines))}</span> },
    {
      id: "status",
      header: "Status",
      accessor: "status",
      width: 120,
      searchable: false,
      variant: "select",
      options: STATUS_ORDER.map((s) => ({ value: s, label: INVOICE_STATUS_LABEL[s] })),
      cell: (i) => <InvoiceBadge status={i.status} />,
    },
    {
      id: "actions",
      header: <span className="sr-only">Download</span>,
      label: "Download",
      align: "end",
      width: 64,
      searchable: false,
      cell: (i) => (
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Download ${i.number}`}
          icon={glyph(ICON.download)}
          onClick={(e) => {
            e.stopPropagation();
            onDownload(i);
          }}
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label={`Paid in ${year}`} value={usd(paid.reduce((s, i) => s + totalOf(i.lines), 0))} note={`${paid.length} invoices`} />
        <Stat label="Open" value={usd(open.reduce((s, i) => s + totalOf(i.lines), 0))} note={open.length ? `${open.length} ${open.length === 1 ? "invoice" : "invoices"}, next due ${dayShort(Math.min(...open.map((i) => i.due)))}` : "Nothing to pay"} />
        <Stat label="Next charge" value={usd(next?.total ?? 0)} note={next ? `Estimated for ${day(next.date)}` : "Nothing scheduled"} />
      </div>
      <DataTable
        title="All invoices"
        titleAs="h2"
        rows={invoices}
        columns={columns}
        getRowId={(i) => i.id}
        defaultSort={[{ id: "date", desc: true }]}
        filterBar
        controls={false}
        pageSize={10}
        pageSizes={[10, 25]}
        selectable
        bulkNoun={["invoice", "invoices"]}
        bulkActions={({ rows, clear }) => (
          <Button
            size="sm"
            variant="secondary"
            icon={glyph(ICON.export)}
            onClick={() => {
              exportCsv(rows, "halden-invoices-selected.csv");
              onExported(rows.length);
              clear();
            }}
          >
            Export CSV
          </Button>
        )}
        toolbar={
          <Button
            size="sm"
            variant="secondary"
            icon={glyph(ICON.export)}
            onClick={() => {
              exportCsv(invoices);
              onExported(invoices.length);
            }}
          >
            Export CSV
          </Button>
        }
        onRowClick={(i) => onOpen(i.id)}
        empty={<Empty size="sm" icon={glyph(ICON.invoices)} title="No invoices match" description="Try another search or clear the status filter." />}
      />
    </div>
  );
}

/* ── Payment methods ── */

export function CardsPanel({ cards, defaultId, onAdd, onReplace, onMakeDefault, onRemove }: { cards: Card[]; defaultId: string; onAdd: () => void; onReplace: () => void; onMakeDefault: (id: string) => void; onRemove: (id: string) => void }) {
  return (
    <Panel
      title="Cards"
      description="The default card pays every new invoice. Expired cards can't be charged."
      actions={
        <Button size="sm" variant="secondary" icon={glyph(ICON.plus)} onClick={onAdd}>
          Add card
        </Button>
      }
      bodyClassName="px-0 pt-2 pb-1"
    >
      <ul className="flex flex-col divide-y border-t" aria-label="Cards on file">
        {cards.map((c) => {
          const state = cardState(c);
          const isDefault = c.id === defaultId;
          return (
            <li key={c.id} className="flex items-center gap-3 px-5 py-3">
              <CardMark />
              <div className="flex min-w-0 flex-1 flex-col text-[13px]">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-medium">{`Card ending in ${c.last4}`}</span>
                  {isDefault && (
                    <Badge size="sm" tone="info">
                      Default
                    </Badge>
                  )}
                  {state === "expired" && (
                    <Badge size="sm" tone="danger">
                      Expired
                    </Badge>
                  )}
                  {state === "soon" && (
                    <Badge size="sm" tone="warning">
                      Expires soon
                    </Badge>
                  )}
                </span>
                <span className="truncate text-[12.5px] text-muted-foreground">{`${c.holder} · ${state === "expired" ? "Expired" : "Expires"} ${expiry(c)}`}</span>
              </div>
              <Menu
                aria-label={`Card ending in ${c.last4}`}
                align="end"
                trigger={<Button variant="ghost" size="sm" aria-label={`Actions for the card ending in ${c.last4}`} icon={glyph(ICON.more, "[stroke-width:2.4]")} />}
                items={[
                  isDefault ? { id: "replace", label: "Replace card", description: "Add a new card as the default" } : { id: "default", label: "Make default", disabled: state === "expired", description: state === "expired" ? "This card has expired" : undefined },
                  { id: "remove", label: "Remove card", danger: true, disabled: isDefault, description: isDefault ? "Make another card default first" : undefined },
                ]}
                onSelect={(item) => (item.id === "replace" ? onReplace() : item.id === "default" ? onMakeDefault(c.id) : onRemove(c.id))}
              />
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type ContactErrors = Partial<Record<keyof BillingContact, string>>;
export function contactErrors(c: BillingContact): ContactErrors {
  const e: ContactErrors = {};
  if (!EMAIL.test(c.email.trim())) e.email = "Enter an email address like name@company.com.";
  if (!c.company.trim()) e.company = "Enter the name that goes on invoices.";
  if (!c.line1.trim()) e.line1 = "Enter the street address.";
  if (!c.city.trim()) e.city = "Enter the city.";
  if (!c.postal.trim()) e.postal = "Enter the postal code.";
  return e;
}

export function ContactForm({ contact, onSave }: { contact: BillingContact; onSave: (c: BillingContact) => void }) {
  const [draft, setDraft] = useState(contact);
  const [tried, setTried] = useState(false);
  const [result, setResult] = useState<SettingsResult | null>(null);
  const dirty = isDirty(contact, draft);
  const errors = tried ? contactErrors(draft) : {};
  const set = (k: keyof BillingContact, v: string) => {
    setDraft((d) => ({ ...d, [k]: v }));
    setResult(null);
  };
  const save = () => {
    setTried(true);
    const errs = contactErrors(draft);
    const first = (Object.keys(errs) as (keyof BillingContact)[])[0];
    if (first) {
      setResult({ ok: false, error: "Fix the fields marked in red, then save again." });
      document.getElementById(`billing-${first}`)?.focus();
      return;
    }
    const clean = Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, v.trim()])) as BillingContact;
    setDraft(clean);
    onSave(clean);
    setResult({ ok: true, message: "Billing details saved. New invoices use them." });
    setTried(false);
  };
  const field = (k: keyof BillingContact, label: string, opts: { required?: boolean; optional?: boolean; hint?: string; auto?: string; type?: string; className?: string } = {}) => (
    <Field id={`billing-${k}`} label={label} required={opts.required} optional={opts.optional} hint={errors[k] ? undefined : opts.hint} error={errors[k]} className={opts.className}>
      <Input id={`billing-${k}`} type={opts.type} autoComplete={opts.auto} value={draft[k]} onChange={(e) => set(k, e.target.value)} />
    </Field>
  );
  return (
    <Panel
      title="Billing contact"
      description="Who receives invoices and receipts, and the address printed on them."
      footer={
        <SaveBar
          dirty={dirty}
          result={result}
          hint="Changes apply to new invoices."
          onSave={save}
          onDiscard={() => {
            setDraft(contact);
            setTried(false);
            setResult(null);
          }}
        />
      }
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="grid gap-x-4 gap-y-4 sm:grid-cols-2"
      >
        {field("email", "Billing email", { required: true, type: "email", auto: "email", hint: "Invoices and receipts go here.", className: "sm:col-span-2" })}
        {field("company", "Company name", { required: true, auto: "organization" })}
        {field("taxId", "Tax ID", { optional: true, hint: "Shown on invoices when set." })}
        {field("line1", "Address", { required: true, auto: "address-line1" })}
        {field("line2", "Apartment, suite", { optional: true, auto: "address-line2" })}
        {field("city", "City and state", { required: true, auto: "address-level2" })}
        {field("postal", "Postal code", { required: true, auto: "postal-code" })}
        <Field id="billing-country" label="Country" required className="sm:col-span-2">
          <Select id="billing-country" autoComplete="country-name" options={COUNTRIES} value={draft.country} onChange={(e) => set("country", e.target.value)} className="sm:max-w-72" />
        </Field>
        <button type="submit" hidden tabIndex={-1} aria-hidden="true" />
      </form>
    </Panel>
  );
}
