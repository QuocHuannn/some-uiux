import type { CSSProperties, ReactNode } from "react";
import type { ExtractDocument, ExtractEvent, ExtractSchema, SourceBox } from "@/components/ui/some-uiux/document-extract/document-extract";

/** The sample invoice every example reads, and a scripted model call that reads it. */

export const DOC: ExtractDocument = { name: "northwind-invoice-0418.pdf", pages: 1 };

export const SCHEMA: ExtractSchema = {
  fields: [
    { id: "vendor", label: "Vendor", kind: "text" },
    { id: "invoice_number", label: "Invoice number", kind: "code" },
    { id: "invoice_date", label: "Invoice date", kind: "date" },
    { id: "due_date", label: "Due date", kind: "date" },
    { id: "po_number", label: "PO number", kind: "text", required: true },
    { id: "bill_to", label: "Bill to", kind: "text" },
    {
      id: "items",
      label: "Line items",
      kind: "table",
      columns: [
        { id: "description", label: "Description", kind: "text" },
        { id: "qty", label: "Qty", kind: "text" },
        { id: "unit_price", label: "Unit price", kind: "amount" },
        { id: "total", label: "Total", kind: "amount" },
      ],
    },
    { id: "payment_terms", label: "Payment terms", kind: "text" },
    { id: "iban", label: "IBAN", kind: "id" },
    { id: "total", label: "Total due", kind: "amount", required: true },
  ],
};

const box = (x: number, y: number, w: number, h: number): SourceBox => ({ page: 1, x, y, w, h });

const ROWS = [
  { description: "Workspace seats, annual", qty: "12", unit_price: 96, total: 1152, y: 0.355 },
  { description: "Priority support", qty: "1", unit_price: 480, total: 480, y: 0.405 },
  { description: "Onboarding workshop", qty: "2", unit_price: 350, total: 700, y: 0.455 },
];

export const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException("Aborted", "AbortError"));
    const t = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });

/** The scripted model: one value at a time. `failAfter` throws once that many values were read. */
export async function* readInvoice(signal: AbortSignal, failAfter?: number): AsyncGenerator<ExtractEvent> {
  const step = 460;
  let read = 0;
  const next = async (ms = step) => {
    await sleep(ms, signal);
    if (failAfter !== undefined && read >= failAfter) throw new Error("The model stopped responding. Nothing was lost; try again.");
    read++;
  };
  await next();
  yield { path: "vendor", value: "Northwind Supply Co.", confidence: 0.99, source: box(0.07, 0.06, 0.5, 0.05) };
  await next();
  yield { path: "invoice_number", value: "INV-2026-0418", confidence: 0.98, source: box(0.62, 0.065, 0.31, 0.032) };
  await next();
  yield { path: "invoice_date", value: "2026-10-31", confidence: 0.97, source: box(0.62, 0.105, 0.31, 0.03) };
  await next();
  yield { path: "due_date", value: "2026-11-30", confidence: 0.96, source: box(0.62, 0.145, 0.31, 0.03) };
  await next();
  yield { path: "po_number", value: null, confidence: 0.4, reason: "No PO number is printed on the page. Ask the supplier, or enter it." };
  await next();
  yield { path: "bill_to", value: "Harbor & Pine Ltd, 14 Quay Street, Dunmore", confidence: 0.94, source: box(0.07, 0.2, 0.42, 0.075) };
  await next(180);
  for (const [i, r] of ROWS.entries()) {
    yield { path: `items.${i}.description`, value: r.description, confidence: 0.98, source: box(0.07, r.y, 0.4, 0.04) };
    await sleep(70, signal);
    yield { path: `items.${i}.qty`, value: r.qty, confidence: 0.98, source: box(0.5, r.y, 0.07, 0.04) };
    await sleep(70, signal);
    yield { path: `items.${i}.unit_price`, value: r.unit_price, confidence: 0.97, source: box(0.6, r.y, 0.15, 0.04) };
    await sleep(70, signal);
    yield { path: `items.${i}.total`, value: r.total, confidence: 0.97, source: box(0.78, r.y, 0.15, 0.04) };
    await sleep(70, signal);
  }
  await next(120);
  yield { path: "payment_terms", value: "Net 30", confidence: 0.95, source: box(0.07, 0.915, 0.2, 0.03) };
  await next();
  yield { path: "iban", value: "GB82 WEST 1234 5698 7654 32", confidence: 0.78, reason: "The digits are small and close together. Compare with the page.", source: box(0.07, 0.86, 0.58, 0.03) };
  await next();
  yield { path: "total", value: 2382, confidence: 0.96, source: box(0.7, 0.56, 0.23, 0.042) };
  await sleep(120, signal);
  yield { usage: { cost: 0.014 } };
}

/** One placed line of the page: a box in percent of the page, its text vertically centred. */
function Cell({ x, y, w, h, className, style, children }: { x: number; y: number; w: number; h: number; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <div className={className} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, display: "flex", alignItems: "center", whiteSpace: "nowrap", ...style }}>
      {children}
    </div>
  );
}

/** The invoice, as plain HTML sized with container units, so no PDF library is needed. */
export function InvoicePage() {
  const MUTED = "text-[2.8cqw] text-neutral-500";
  return (
    <div className="absolute inset-0 text-[3.2cqw] text-neutral-800">
      <Cell x={7} y={6} w={50} h={5} className="text-[4.4cqw] font-medium tracking-tight">
        Northwind Supply Co.
      </Cell>
      <Cell x={7} y={10.8} w={50} h={3} className={MUTED}>
        12 Foundry Lane, Brookfield
      </Cell>
      <Cell x={62} y={3} w={31} h={3} className={`${MUTED} tracking-[0.18em]`}>
        INVOICE
      </Cell>
      <Cell x={62} y={6.5} w={31} h={3.2}>
        INV-2026-0418
      </Cell>
      <Cell x={62} y={10.5} w={31} h={3}>
        31 Oct 2026
      </Cell>
      <Cell x={62} y={14.5} w={31} h={3}>
        30 Nov 2026
      </Cell>
      <Cell x={7} y={17.5} w={20} h={3} className={MUTED}>
        Bill to
      </Cell>
      <Cell x={7} y={20} w={42} h={7.5} className="!block leading-[1.45] !whitespace-normal">
        Harbor &amp; Pine Ltd
        <br />
        14 Quay Street, Dunmore
      </Cell>
      <div className="absolute inset-x-[7%] top-[31%] border-b border-neutral-300" />
      <Cell x={7} y={31.5} w={30} h={3} className={MUTED}>
        Description
      </Cell>
      <Cell x={50} y={31.5} w={7} h={3} className={MUTED}>
        Qty
      </Cell>
      <Cell x={60} y={31.5} w={15} h={3} className={MUTED}>
        Unit price
      </Cell>
      <Cell x={78} y={31.5} w={15} h={3} className={`${MUTED} justify-end`}>
        Total
      </Cell>
      {ROWS.map((r) => {
        const y = r.y * 100;
        return (
          <div key={r.description} className="contents">
            <Cell x={7} y={y} w={40} h={4}>
              {r.description}
            </Cell>
            <Cell x={50} y={y} w={7} h={4}>
              {r.qty}
            </Cell>
            <Cell x={60} y={y} w={15} h={4} className="justify-end">
              ${r.unit_price.toFixed(2)}
            </Cell>
            <Cell x={78} y={y} w={15} h={4} className="justify-end">
              ${r.total.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </Cell>
          </div>
        );
      })}
      <div className="absolute inset-x-[7%] top-[51%] border-b border-neutral-300" />
      <Cell x={52} y={56.8} w={17} h={3} className={MUTED}>
        Total due
      </Cell>
      <Cell x={70} y={56} w={23} h={4.2} className="justify-end text-[3.8cqw] font-medium">
        $2,382.00
      </Cell>
      <Cell x={7} y={83} w={30} h={3} className={MUTED}>
        Pay by transfer
      </Cell>
      <Cell x={7} y={86} w={58} h={3} className="font-mono">
        GB82 WEST 1234 5698 7654 32
      </Cell>
      <Cell x={7} y={91.5} w={20} h={3}>
        Net 30
      </Cell>
    </div>
  );
}
