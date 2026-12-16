"use client";
/** @registry part-of="template-invoice-editor" */
/**
 * Pieces of the Invoice Editor template: the invoice page (edited in place while it is a draft), the details panel
 * and the send dialog. The state lives in invoice-editor.tsx.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Button } from "../../../button";
import { Checkbox } from "../../../checkbox";
import { Dialog } from "../../../dialog";
import { SegmentedControl } from "../../../segmented-control";
import { Select } from "../../../select";
import { Switch } from "../../../switch";
import { TickNumber } from "@/lib/some-uiux/motion";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { METHOD_LABEL, addDays, formatDay, formatMoney, invoiceTotals, lineAmount, type EditorInvoice, type InvoiceBusiness, type InvoiceClient, type InvoiceLine, type PaymentMethod } from "./invoice-editor-data";

export const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("shrink-0", className)}>
    <path d={d} />
  </svg>
);

export const GLYPH = {
  all: "M3 2.5h10v11H3zM5.5 5.5h5M5.5 8h5M5.5 10.5h3",
  draft: "M10.5 2.5l3 3-7.5 7.5H3v-3zM9 4l3 3",
  waiting: "M8 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM8 5.5V8.5l2 1.5",
  late: "M8 2.5l6 10.5H2zM8 6.5v3M8 11.5h.01",
  paid: "M8 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM5.75 8.5l1.5 1.5 3-3.5",
  plus: "M8 3v10M3 8h10",
  grip: "M6 4h.01M10 4h.01M6 8h.01M10 8h.01M6 12h.01M10 12h.01",
  close: "M4 4l8 8M12 4l-8 8",
  send: "M14 2 7 9M14 2l-4.5 12-2.5-5-5-2.5z",
  back: "M10 3.5 5.5 8l4.5 4.5",
  panel: "M2.5 3h11v10h-11zM10 3v10",
  search: "M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM14 14l-3.5-3.5",
  trash: "M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.5 9h6l.5-9",
  bell: "M4 11V7.5a4 4 0 0 1 8 0V11l1 1.5H3zM6.5 14h3",
  copy: "M5.5 5.5h8v8h-8zM2.5 10.5v-8h8",
  coin: "M8 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM9.75 6.25c-.3-.6-1-1-1.75-1-1 0-1.75.6-1.75 1.4 0 1.9 3.5.9 3.5 2.8 0 .8-.8 1.3-1.75 1.3-.8 0-1.5-.4-1.8-1M8 4.25v1M8 10.75v1",
};

/* ── The invoice page ── */

const fieldBase = "w-full min-w-0 rounded-[6px] bg-transparent px-1.5 py-1 text-[13px] outline-none transition-colors hover:bg-muted/70 focus-visible:bg-background focus-visible:outline-2 focus-visible:outline-ring";
const numberField = cn(fieldBase, "text-right tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none");

export interface DocumentProps {
  invoice: EditorInvoice;
  client: InvoiceClient | undefined;
  business: InvoiceBusiness;
  editable: boolean;
  onLine: (id: string, patch: Partial<InvoiceLine>) => void;
  onAddLine: () => void;
  onRemoveLine: (id: string) => void;
  onMoveLine: (id: string, to: number) => void;
  onNotes: (v: string) => void;
  /** A field to focus after the next render (line id and field), set by the parent after add, move and remove. */
  focusTarget: { line?: string; field?: "description" | "grip" | "remove"; add?: boolean } | null;
  onFocused: () => void;
}

const parseNumber = (v: string, max: number): number | null => {
  if (!v.trim()) return null;
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? Math.min(max, n) : null;
};

export function InvoiceDocument({ invoice, client, business, editable, onLine, onAddLine, onRemoveLine, onMoveLine, onNotes, focusTarget, onFocused }: DocumentProps) {
  const id = useId();
  const [raw, setRaw] = useState<Record<string, string>>({});
  const [drag, setDrag] = useState<string | null>(null);
  const rowsRef = useRef<HTMLOListElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const dragEnd = useRef<(() => void) | null>(null);
  useEffect(() => () => dragEnd.current?.(), []);
  const totals = invoiceTotals(invoice);
  const due = addDays(invoice.issued, invoice.terms);

  useEffect(() => {
    if (!focusTarget) return;
    if (focusTarget.add) addRef.current?.focus();
    else if (focusTarget.line) rowsRef.current?.querySelector<HTMLElement>(`[data-line="${CSS.escape(focusTarget.line)}"] [data-field="${focusTarget.field ?? "description"}"]`)?.focus();
    onFocused();
  }, [focusTarget, onFocused]);

  const lineKeys = (e: ReactKeyboardEvent, l: InvoiceLine, i: number) => {
    if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    onMoveLine(l.id, i + (e.key === "ArrowUp" ? -1 : 1));
  };

  // Pointer reorder from the grip: the line follows the pointer over the midpoints of the other rows.
  const startDrag = (e: ReactPointerEvent<HTMLButtonElement>, lineId: string) => {
    if (e.button !== 0) return;
    const list = rowsRef.current;
    if (!list) return;
    setDrag(lineId);
    const onMove = (ev: PointerEvent) => {
      const rows = Array.from(list.querySelectorAll<HTMLElement>("[data-line]"));
      const from = rows.findIndex((r) => r.dataset.line === lineId);
      let to = rows.findIndex((r) => {
        const b = r.getBoundingClientRect();
        return ev.clientY < b.top + b.height / 2;
      });
      if (to === -1) to = rows.length - 1;
      else if (to > from) to -= 1;
      if (to !== from) onMoveLine(lineId, to);
    };
    // On the window: reordering moves the grip in the DOM, which would drop a pointer capture.
    e.preventDefault();
    const end = () => {
      dragEnd.current = null;
      setDrag(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    dragEnd.current = end;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const num = (l: InvoiceLine, field: "quantity" | "unitPrice", label: string, max: number) => {
    const key = `${l.id}:${field}`;
    const typed = raw[key];
    return (
      <div className="min-w-0">
        <span className="block px-1.5 text-right text-[10.5px] text-muted-foreground @min-[600px]:hidden" aria-hidden="true">
          {field === "quantity" ? "Qty" : "Unit price"}
        </span>
      <input
        type="text"
        inputMode="decimal"
        aria-label={label}
        value={typed ?? (field === "unitPrice" ? l.unitPrice.toFixed(2) : String(l.quantity))}
        aria-invalid={(typed !== undefined && typed.trim() !== "" && parseNumber(typed, max) === null) || undefined}
        onChange={(e) => {
          const v = e.target.value;
          const n = parseNumber(v, max);
          // Hours and tonnes come in parts, so both fields keep two decimals; a value over the cap shows the cap, so
          // the field never disagrees with the amount.
          const kept = n === null ? null : Math.round(n * 100) / 100;
          setRaw((r) => ({ ...r, [key]: kept !== null && Number(v.replace(",", ".")) > max ? String(kept) : v }));
          if (kept !== null) onLine(l.id, { [field]: kept });
        }}
        onBlur={() =>
          setRaw((r) => {
            const rest = { ...r };
            delete rest[key];
            return rest;
          })
        }
        className={numberField}
      />
      </div>
    );
  };

  return (
    <article aria-label={`Invoice ${invoice.number}`} className="mx-auto w-full max-w-[52rem] rounded-[14px] border border-border bg-card px-4 py-5 shadow-[0_1px_3px_rgb(0_0_0/0.05)] @min-[480px]:px-6 @min-[480px]:py-7 @min-[720px]:px-9 @min-[720px]:py-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-emerald-700 text-white dark:bg-emerald-600" aria-hidden="true">
            <svg viewBox="0 0 16 16" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
              <path d="M8 14V7M8 9.5c-2.5 0-4-1.6-4-4 2.4 0 4 1.5 4 4zM8 7.5c0-2.6 1.5-4.3 4-4.5 0 2.6-1.5 4.3-4 4.5z" />
            </svg>
          </span>
          <div className="text-[12.5px] leading-snug">
            <p className="text-[14px] font-semibold">{business.name}</p>
            <p className="text-muted-foreground">{business.address[0]}</p>
            <p className="text-muted-foreground">{business.address[1]}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[24px] leading-none font-semibold tracking-tight">Invoice</p>
          <p className="mt-1.5 text-[12.5px] text-muted-foreground tabular-nums">{invoice.number}</p>
        </div>
      </header>

      <div className="mt-7 grid gap-5 text-[12.5px] @min-[480px]:grid-cols-[1fr_auto_auto] @min-[480px]:gap-8">
        <div>
          <p className="text-muted-foreground">For</p>
          <p className="mt-1 font-medium">{client?.name ?? "No client yet"}</p>
          {client && (
            <>
              <p>{client.contact}</p>
              <p className="text-muted-foreground">{client.address[0]}</p>
              <p className="text-muted-foreground">{client.address[1]}</p>
            </>
          )}
        </div>
        <div>
          <p className="text-muted-foreground">Date</p>
          <p className="mt-1 tabular-nums">{formatDay(invoice.issued)}</p>
          <p className="mt-3 text-muted-foreground">Pay by</p>
          <p className="mt-1 tabular-nums">{formatDay(due)}</p>
          <p className="text-muted-foreground">{invoice.terms ? `${invoice.terms} days` : "On receipt"}</p>
        </div>
        <div className="@min-[480px]:text-right">
          <p className="text-muted-foreground">{invoice.status === "paid" ? "Amount paid" : "Amount due"}</p>
          <p className="mt-1 text-[22px] font-semibold tracking-tight">
            <TickNumber value={totals.total} format={formatMoney} />
          </p>
        </div>
      </div>

      <div className="mt-7">
        <div className="grid grid-cols-[1fr_4rem_5.5rem_6rem] gap-x-2 border-b border-border pb-2 text-[11.5px] text-muted-foreground @max-[600px]:hidden" aria-hidden="true">
          <span className={cn(editable && "pl-7")}>Work and materials</span>
          <span className="text-right">Qty</span>
          <span className="text-right">Unit price</span>
          <span className={cn("text-right", editable && "pr-8")}>Amount</span>
        </div>
        <ol ref={rowsRef} aria-label="Lines" className="divide-y divide-border/70">
          {invoice.lines.map((l, i) => {
            const n = i + 1;
            return (
              <li key={l.id} data-line={l.id} className={cn("relative py-1.5 transition-shadow", drag === l.id && "z-10 rounded-[10px] bg-card shadow-[0_8px_24px_rgb(0_0_0/0.14)]")} onKeyDown={(e) => editable && lineKeys(e, l, i)}>
                {editable ? (
                  <div className="grid grid-cols-[1.5rem_1fr_4rem_5.5rem_6rem_1.75rem] items-center gap-x-2 @max-[600px]:grid-cols-[1.5rem_1fr_1fr_1fr_1.75rem] @max-[600px]:gap-y-1">
                    <button
                      type="button"
                      data-field="grip"
                      aria-label={`Move line ${n}: ${l.description || "untitled"}. Up and Down arrows`}
                      onPointerDown={(e) => startDrag(e, l.id)}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                          e.preventDefault();
                          onMoveLine(l.id, i + (e.key === "ArrowUp" ? -1 : 1));
                        }
                      }}
                      className={cn("grid h-7 w-6 cursor-grab touch-none place-items-center rounded-[6px] text-muted-foreground hover:bg-muted active:cursor-grabbing @max-[600px]:row-span-2", focusRing)}
                    >
                      {glyph(GLYPH.grip)}
                    </button>
                    <input
                      data-field="description"
                      aria-label={`Line ${n} description`}
                      aria-invalid={!l.description.trim() || undefined}
                      value={l.description}
                      placeholder="What was done"
                      onChange={(e) => onLine(l.id, { description: e.target.value })}
                      className={cn(fieldBase, "@max-[600px]:col-span-3", !l.description.trim() && "bg-amber-500/10")}
                    />
                    {num(l, "quantity", `Line ${n} quantity`, 999)}
                    {num(l, "unitPrice", `Line ${n} unit price`, 100000)}
                    <span className="min-w-0 px-1.5 text-right text-[13px] tabular-nums">
                      <span className="block text-[10.5px] text-muted-foreground @min-[600px]:hidden" aria-hidden="true">
                        Amount
                      </span>
                      <TickNumber value={lineAmount(l)} format={formatMoney} />
                    </span>
                    <button type="button" data-field="remove" aria-label={`Remove line ${n}`} onClick={() => onRemoveLine(l.id)} className={cn("grid size-7 place-items-center rounded-[6px] text-muted-foreground hover:bg-muted hover:text-foreground @max-[600px]:col-start-5 @max-[600px]:row-start-1", focusRing)}>
                      {glyph(GLYPH.close, "size-3.5")}
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-[1fr_4rem_5.5rem_6rem] gap-x-2 py-1 text-[13px] @max-[600px]:grid-cols-[1fr_auto] @max-[600px]:gap-y-0.5">
                    <span className="@max-[600px]:col-span-2">{l.description}</span>
                    <span className="text-right tabular-nums @max-[600px]:col-span-2 @max-[600px]:text-left @max-[600px]:text-[12px] @max-[600px]:text-muted-foreground">
                      {l.quantity}
                      <span className="@min-[600px]:hidden">
                        {" "}× {formatMoney(l.unitPrice)} = {formatMoney(lineAmount(l))}
                      </span>
                    </span>
                    <span className="text-right tabular-nums @max-[600px]:hidden">{formatMoney(l.unitPrice)}</span>
                    <span className="text-right tabular-nums @max-[600px]:hidden">{formatMoney(lineAmount(l))}</span>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        {editable && (
          <Button ref={addRef} variant="ghost" size="sm" icon={glyph(GLYPH.plus)} onClick={onAddLine} className="mt-1.5">
            Add a line
          </Button>
        )}
        {invoice.lines.length === 0 && <p className="py-3 text-[12.5px] text-muted-foreground">No lines yet.</p>}
      </div>

      <div className="mt-6 grid gap-6 @min-[480px]:grid-cols-[1fr_15rem]">
        <div className="@max-[480px]:order-2">
          {editable ? (
            <>
              <label htmlFor={`${id}-notes`} className="text-[12px] text-muted-foreground">
                Note to the client
              </label>
              <textarea id={`${id}-notes`} value={invoice.notes} onChange={(e) => onNotes(e.target.value)} rows={3} placeholder="Anything they should know" className={cn(fieldBase, "mt-1 resize-none border border-border/70 leading-relaxed")} />
            </>
          ) : invoice.notes ? (
            <>
              <p className="text-[12px] text-muted-foreground">Note</p>
              <p className="mt-1 text-[12.5px] leading-relaxed">{invoice.notes}</p>
            </>
          ) : null}
        </div>
        <dl className="space-y-1.5 text-[13px]">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Before VAT</dt>
            <dd className="tabular-nums">
              <TickNumber value={totals.subtotal} format={formatMoney} />
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">VAT at {invoice.vat}%</dt>
            <dd className="tabular-nums">
              <TickNumber value={totals.tax} format={formatMoney} />
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-border pt-2 text-[14px] font-semibold">
            <dt>To pay</dt>
            <dd className="tabular-nums">
              <TickNumber value={totals.total} format={formatMoney} />
            </dd>
          </div>
        </dl>
      </div>

      <footer className="mt-8 border-t border-dashed border-border pt-4 text-[11.5px] leading-relaxed text-muted-foreground">
        <p>Ways to pay: {invoice.methods.length ? invoice.methods.map((m) => METHOD_LABEL[m]).join(", ") : "ask us"}.</p>
        {invoice.methods.includes("bank") && <p className="tabular-nums">{business.bank}. Please quote {invoice.number}.</p>}
        <p>Questions: {business.email}</p>
      </footer>
    </article>
  );
}

/* ── Details panel ── */

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-border/70 px-4 py-3.5 first:border-t-0">
      <h3 className="mb-2 text-[12px] font-medium text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

export interface PanelProps {
  invoice: EditorInvoice;
  clients: InvoiceClient[];
  editable: boolean;
  onPatch: (patch: Partial<EditorInvoice>, say: string) => void;
}

export function DetailsPanel({ invoice, clients, editable, onPatch }: PanelProps) {
  const id = useId();
  const client = clients.find((c) => c.id === invoice.client);
  return (
    <div className="text-[13px]">
      <Section title="Client">
        <label htmlFor={`${id}-client`} className="sr-only">
          Client
        </label>
        <Select
          id={`${id}-client`}
          size="sm"
          value={invoice.client}
          disabled={!editable}
          onChange={(e) => onPatch({ client: e.target.value }, `Client set to ${clients.find((c) => c.id === e.target.value)?.name ?? ""}.`)}
          options={clients.map((c) => ({ value: c.id, label: c.name }))}
        />
        {client && <p className="mt-1.5 truncate text-[12px] text-muted-foreground">{client.email}</p>}
      </Section>
      <Section title="Time to pay">
        <SegmentedControl
          size="sm"
          aria-label="Time to pay"
          disabled={!editable}
          value={String(invoice.terms)}
          onValueChange={(v) => onPatch({ terms: Number(v) }, Number(v) ? `Due ${v} days after the invoice date.` : "Due on receipt.")}
          className="w-full"
          options={[
            { value: "0", label: "Now" },
            { value: "14", label: "14 days" },
            { value: "30", label: "30 days" },
            { value: "60", label: "60 days" },
          ]}
        />
      </Section>
      <Section title="VAT">
        <SegmentedControl
          size="sm"
          aria-label="VAT rate"
          disabled={!editable}
          value={String(invoice.vat)}
          onValueChange={(v) => onPatch({ vat: Number(v) }, `VAT set to ${v}%.`)}
          className="w-full"
          options={[
            { value: "0", label: "Zero" },
            { value: "5", label: "5%" },
            { value: "20", label: "20%" },
          ]}
        />
      </Section>
      <Section title="Ways to pay">
        <ul className="space-y-2.5">
          {(["bank", "card", "debit"] as PaymentMethod[]).map((m) => {
            const on = invoice.methods.includes(m);
            return (
              <li key={m} className="flex items-center justify-between gap-3">
                <span>
                  <span className="block text-[12.5px]">{METHOD_LABEL[m]}</span>
                  <span className="block text-[11.5px] text-muted-foreground">{m === "bank" ? "No fee, slowest" : m === "card" ? "Pay link in the email, 1.5% fee" : "For clients billed every month"}</span>
                </span>
                <Switch
                  checked={on}
                  disabled={!editable}
                  aria-label={METHOD_LABEL[m]}
                  onCheckedChange={(v) => onPatch({ methods: v ? [...invoice.methods, m] : invoice.methods.filter((x) => x !== m) }, `${METHOD_LABEL[m]} ${v ? "offered" : "removed"}.`)}
                />
              </li>
            );
          })}
        </ul>
      </Section>
      <Section title="When it runs late">
        <div className="flex items-center justify-between gap-3">
          <span>
            <span className="block text-[12.5px]">Email a nudge</span>
            <span className="block text-[11.5px] text-muted-foreground">On the due day, then a week later</span>
          </span>
          <Switch checked={invoice.reminders} disabled={invoice.status === "paid"} aria-label="Email a nudge when it runs late" onCheckedChange={(v) => onPatch({ reminders: v }, v ? "Late nudges on." : "Late nudges off.")} />
        </div>
      </Section>
      <Section title="History">
        <ol className="space-y-2">
          {[...invoice.activity].reverse().map((a) => (
            <li key={a.id} className="grid grid-cols-[0.5rem_1fr] gap-2 text-[12.5px]">
              <span className="mt-1.5 size-1.5 rounded-full bg-muted-foreground/50" aria-hidden="true" />
              <span>
                {a.text}
                <span className="block text-[11.5px] text-muted-foreground">{a.at}</span>
              </span>
            </li>
          ))}
        </ol>
      </Section>
    </div>
  );
}

/* ── Send dialog ── */

export interface SendDetails {
  to: string;
  message: string;
  attachPdf: boolean;
  payLink: boolean;
}

export function SendDialog({ open, onOpenChange, invoice, client, total, onSend, problem, from }: { from: string; open: boolean; onOpenChange: (o: boolean) => void; invoice: EditorInvoice; client: InvoiceClient | undefined; total: number; onSend: (d: SendDetails) => Promise<void>; problem: string | null }) {
  const id = useId();
  const [to, setTo] = useState(client?.email ?? "");
  const [message, setMessage] = useState(() => `Hello ${client?.contact.split(" ")[0] ?? "there"},\n\nHere is invoice ${invoice.number} for ${formatMoney(total)}. Thank you for your custom.\n\n${from}`);
  const [attachPdf, setAttachPdf] = useState(true);
  const [payLink, setPayLink] = useState(invoice.methods.includes("card"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const badAddress = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to.trim());
  const blocked = problem ?? (badAddress ? "Enter an email address." : null);
  const send = async () => {
    setTouched(true);
    if (blocked || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onSend({ to: to.trim(), message, attachPdf, payLink });
    } catch {
      setError("It did not send. Check the address and try again.");
      setBusy(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !busy && onOpenChange(o)}
      title={`Send ${invoice.number}`}
      description={`${formatMoney(total)} to ${client?.name ?? "the client"}`}
      sheet
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={send} loading={busy} icon={glyph(GLYPH.send)} aria-disabled={!!problem || undefined}>
            Send now
          </Button>
        </>
      }
    >
      <div
        className="space-y-3 pb-2"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            void send();
          }
        }}
      >
        <div>
          <label htmlFor={`${id}-to`} className="text-[12.5px] font-medium">
            To
          </label>
          <input
            id={`${id}-to`}
            type="email"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={(touched && badAddress) || undefined}
            aria-describedby={touched && badAddress ? `${id}-to-error` : undefined}
            className="mt-1 h-8 w-full rounded-[9px] border border-border bg-background px-3 text-[13px] outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring aria-invalid:border-red-500/70"
          />
          {touched && badAddress && (
            <p id={`${id}-to-error`} className="mt-1 text-[12px] text-red-600 dark:text-red-400">
              Enter an email address.
            </p>
          )}
        </div>
        <div>
          <label htmlFor={`${id}-msg`} className="text-[12.5px] font-medium">
            Message
          </label>
          <textarea id={`${id}-msg`} value={message} onChange={(e) => setMessage(e.target.value)} rows={5} className="mt-1 w-full resize-none rounded-[9px] border border-border bg-background px-3 py-2 text-[13px] leading-relaxed outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring" />
        </div>
        <Checkbox label="Attach the invoice as a PDF" checked={attachPdf} onChange={(e) => setAttachPdf(e.target.checked)} />
        <Checkbox label="Include a link to pay by card" checked={payLink} disabled={!invoice.methods.includes("card")} description={invoice.methods.includes("card") ? undefined : "Turn on Card under Ways to pay first."} onChange={(e) => setPayLink(e.target.checked)} />
        {(problem || error) && (
          <p role="alert" className="text-[12.5px] text-red-600 dark:text-red-400">
            {error ?? problem}
          </p>
        )}
        <p className="text-[11.5px] text-muted-foreground">⌘ or Ctrl + Enter sends.</p>
      </div>
    </Dialog>
  );
}
