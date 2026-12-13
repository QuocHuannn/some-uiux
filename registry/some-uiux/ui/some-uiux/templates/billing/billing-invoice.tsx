"use client";

/**
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan)
 * src/app/(main)/dashboard/invoice/_components/invoice-paper.tsx and print-invoice.tsx @5758ace.
 *
 * One invoice as a page: who bills whom, the lines, subtotal, tax and total, how it was paid. Download saves the
 * invoice as a standalone HTML file; Print opens the browser's print dialog for the invoice alone, where
 * "Save as PDF" makes a PDF.
 */
import { Button } from "@/components/ui/some-uiux/button";
import { cn } from "@/lib/some-uiux/utils";
import { ICON, SELLER, TAX_LABEL, glyph, subtotalOf, taxOf, totalOf, usd, type BillingContact, type Invoice } from "./billing-data";
import { InvoiceBadge, Totals, day, lineTotals } from "./billing-parts";

const addressOf = (c: BillingContact) => [c.company, c.line1, c.line2, `${c.city} ${c.postal}`.trim(), c.country].filter(Boolean);

function payment(inv: Invoice): { label: string; lines: string[] } {
  if (inv.status === "paid") return { label: "Paid with", lines: [`Card ending in ${inv.paidWith}`, `Paid ${day(inv.paidAt ?? inv.date)}`] };
  if (inv.status === "refunded") return { label: "Refunded to", lines: [`Card ending in ${inv.paidWith}`, "The full amount went back to the card."] };
  if (inv.status === "void") return { label: "Payment", lines: ["Voided. Nothing to pay."] };
  return { label: "Payment due", lines: [`Due ${day(inv.due)}`, "Charged to your default card when you pay."] };
}

/* ── Download and print ── */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** The invoice as a standalone, print-ready HTML document. */
export function invoiceHtml(inv: Invoice, contact: BillingContact): string {
  const pay = payment(inv);
  const rows = inv.lines
    .map((l) => `<tr><td>${esc(l.description)}${l.detail ? `<div class="m">${esc(l.detail)}</div>` : ""}</td><td class="r">${l.qty}</td><td class="r">${usd(l.unit)}</td><td class="r">${usd(l.qty * l.unit)}</td></tr>`)
    .join("");
  const settled = inv.status === "paid" || inv.status === "refunded";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(inv.number)}</title><style>
body{font:14px/1.5 system-ui,sans-serif;color:#111;margin:48px auto;max-width:720px;padding:0 24px}
h1{font-size:28px;letter-spacing:.08em;text-transform:uppercase;margin:0}
.g{display:grid;grid-template-columns:1fr 1fr;gap:32px;margin:32px 0}.m{color:#666;font-size:12px}
table{width:100%;border-collapse:collapse;margin-top:24px}th{text-align:left;background:#f2f2f2;padding:8px;font-size:12px;text-transform:uppercase}
td{padding:10px 8px;border-bottom:1px solid #ddd;vertical-align:top}.r{text-align:right}
.t{margin-left:auto;width:280px;margin-top:16px}.t div{display:flex;justify-content:space-between;padding:3px 0}.b{border-top:2px solid #111;font-weight:600;margin-top:6px;padding-top:8px!important}
</style></head><body>
<div style="display:flex;justify-content:space-between;align-items:flex-start"><div><strong>${esc(SELLER.name)}</strong>${SELLER.lines.map((l) => `<div class="m">${esc(l)}</div>`).join("")}</div><h1>Invoice</h1></div>
<div class="g"><div><div class="m">Invoice number</div>${esc(inv.number)}<div class="m" style="margin-top:8px">Issued</div>${day(inv.date)}</div><div><div class="m">${esc(pay.label)}</div>${pay.lines.map(esc).join("<br>")}</div></div>
<div class="g"><div><div class="m">Billed to</div>${addressOf(contact).map(esc).join("<br>")}<br>${esc(contact.email)}${contact.taxId ? `<br>Tax ID ${esc(contact.taxId)}` : ""}</div><div><div class="m">Status</div>${esc(inv.status[0].toUpperCase() + inv.status.slice(1))}</div></div>
<table><thead><tr><th>Description</th><th class="r">Qty</th><th class="r">Unit price</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
<div class="t"><div><span>Subtotal</span><span>${usd(subtotalOf(inv.lines))}</span></div><div><span>${TAX_LABEL}</span><span>${usd(taxOf(inv.lines))}</span></div>
<div class="b"><span>Total</span><span>${usd(totalOf(inv.lines))}</span></div><div><span>${inv.status === "refunded" ? "Refunded" : "Amount paid"}</span><span>${usd(settled ? totalOf(inv.lines) : 0)}</span></div>
<div><span>Amount due</span><span>${usd(inv.status === "open" ? totalOf(inv.lines) : 0)}</span></div></div>
<p class="m" style="margin-top:48px">Questions about this invoice? Write to ${esc(SELLER.email)}.</p>
</body></html>`;
}

export function downloadInvoice(inv: Invoice, contact: BillingContact) {
  const url = URL.createObjectURL(new Blob([invoiceHtml(inv, contact)], { type: "text/html" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${inv.number}.html`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Prints the invoice alone from a hidden frame, so the app around it never reaches the paper. */
export function printInvoice(inv: Invoice, contact: BillingContact) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.style.cssText = "position:fixed;width:0;height:0;border:0;opacity:0;pointer-events:none";
  frame.srcdoc = invoiceHtml(inv, contact);
  frame.onload = () => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 1000);
  };
  document.body.append(frame);
}

/* ── The page ── */

export function InvoiceDetail({
  invoice: inv,
  contact,
  paying,
  onBack,
  onDownload,
  onPrint,
  onEmail,
  onPay,
  headingRef,
}: {
  invoice: Invoice;
  contact: BillingContact;
  paying: boolean;
  onBack: () => void;
  onDownload: () => void;
  onPrint: () => void;
  onEmail: () => void;
  onPay: () => void;
  headingRef: (el: HTMLHeadingElement | null) => void;
}) {
  const pay = payment(inv);
  const total = totalOf(inv.lines);
  const settled = inv.status === "paid" || inv.status === "refunded";
  return (
    <div className="flex w-full max-w-[960px] flex-col gap-5">
      <div>
        <Button variant="ghost" size="sm" icon={glyph(ICON.back)} onClick={onBack} className="-ml-2">
          Invoices
        </Button>
      </div>
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 ref={headingRef} tabIndex={-1} className="text-[19px] leading-6 font-semibold tracking-[-0.01em] outline-none">
              {inv.number}
            </h1>
            <InvoiceBadge status={inv.status} />
          </div>
          <p className="text-[14px] text-muted-foreground">{`${inv.summary}, ${usd(total)}, issued ${day(inv.date)}.`}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" icon={glyph(ICON.mail)} onClick={onEmail} disabled={inv.status === "void"}>
            Email receipt
          </Button>
          <Button variant="secondary" size="sm" icon={glyph(ICON.print)} onClick={onPrint}>
            Print
          </Button>
          <Button variant="secondary" size="sm" icon={glyph(ICON.download)} onClick={onDownload} aria-label={`Download ${inv.number} as an HTML file`}>
            Download
          </Button>
          {inv.status === "open" && (
            <Button variant="primary" size="sm" loading={paying} onClick={onPay} className="order-first w-full sm:order-none sm:w-auto">
              {paying ? "Paying" : `Pay ${usd(total)}`}
            </Button>
          )}
        </div>
      </header>

      <article aria-label={`Invoice ${inv.number}`} className="flex flex-col gap-8 rounded-2xl border bg-card px-5 py-6 text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.03)] sm:px-8 sm:py-8 lg:px-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-foreground text-[15px] font-semibold text-background">
              F
            </span>
            <div className="flex flex-col text-[13px]">
              <span className="font-semibold">{SELLER.name}</span>
              {SELLER.lines.map((l) => (
                <span key={l} className="text-muted-foreground">
                  {l}
                </span>
              ))}
            </div>
          </div>
          <h2 className="text-[22px] leading-8 font-semibold tracking-[0.08em] uppercase">Invoice</h2>
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 text-[13px] sm:grid-cols-4">
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground">Invoice number</dt>
            <dd className="font-mono text-[12.5px]">{inv.number}</dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground">Issued</dt>
            <dd className="tabular-nums">{day(inv.date)}</dd>
          </div>
          <div className="col-span-2 flex flex-col gap-0.5 sm:col-span-1">
            <dt className="text-muted-foreground">Billed to</dt>
            <dd className="break-words">
              {addressOf(contact).map((l) => (
                <span key={l} className="block">
                  {l}
                </span>
              ))}
              <span className="block text-muted-foreground">{contact.email}</span>
              {contact.taxId && <span className="block text-muted-foreground">{`Tax ID ${contact.taxId}`}</span>}
            </dd>
          </div>
          <div className="col-span-2 flex flex-col gap-0.5 sm:col-span-1">
            <dt className="text-muted-foreground">{pay.label}</dt>
            <dd>
              {pay.lines.map((l, i) => (
                <span key={l} className={cn("block", i > 0 && "text-muted-foreground")}>
                  {l}
                </span>
              ))}
            </dd>
          </div>
        </dl>

        <div className="flex flex-col">
          <table className="w-full border-separate border-spacing-0 text-[13px]">
            <caption className="sr-only">Invoice lines</caption>
            <thead>
              <tr className="text-[12px] text-muted-foreground">
                <th scope="col" className="border-b pb-2 text-left font-medium">
                  Description
                </th>
                <th scope="col" className="hidden w-16 border-b pb-2 text-right font-medium sm:table-cell">
                  Qty
                </th>
                <th scope="col" className="hidden w-28 border-b pb-2 text-right font-medium sm:table-cell">
                  Unit price
                </th>
                <th scope="col" className="w-28 border-b pb-2 text-right font-medium">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {inv.lines.map((l) => (
                <tr key={l.description} className="align-top">
                  <td className="border-b py-3 pr-4">
                    <span className="block">{l.description}</span>
                    {l.detail && <span className="block text-[12px] text-muted-foreground">{l.detail}</span>}
                    <span className="block text-[12px] text-muted-foreground tabular-nums sm:hidden">{`${l.qty} × ${usd(l.unit)}`}</span>
                  </td>
                  <td className="hidden border-b py-3 text-right tabular-nums sm:table-cell">{l.qty}</td>
                  <td className="hidden border-b py-3 text-right tabular-nums sm:table-cell">{usd(l.unit)}</td>
                  <td className="border-b py-3 text-right tabular-nums">{usd(l.qty * l.unit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Totals
            className="mt-4 w-full self-end sm:w-72"
            rows={[
              ...lineTotals(inv.lines),
              { label: inv.status === "refunded" ? "Refunded" : "Amount paid", value: usd(settled ? total : 0) },
              { label: "Amount due", value: usd(inv.status === "open" ? total : 0), strong: inv.status === "open" },
            ]}
          />
        </div>

        <footer className="border-t pt-4 text-[12.5px] text-muted-foreground">{`Questions about this invoice? Write to ${SELLER.email}.`}</footer>
      </article>
    </div>
  );
}
