"use client";

import { InvoicePleat } from "@/components/ui/some-uiux/invoice-pleat/invoice-pleat";

export const title = "Invoice Pleat";
export const flush = true;

/** A ceramics studio member's last three bills. Our own studio, lines and amounts. */
const INVOICES = [
  {
    number: "RC-2412",
    month: "December",
    date: "1 Dec 2026",
    status: "due" as const,
    total: "$118.00",
    lines: [
      { label: "Kiln firings × 3", amount: "$54.00" },
      { label: "Stoneware clay, 10 kg", amount: "$32.00" },
      { label: "Shelf rental", amount: "$32.00" },
    ],
  },
  {
    number: "RC-2411",
    month: "November",
    date: "1 Nov 2026",
    status: "paid" as const,
    total: "$86.50",
    lines: [
      { label: "Kiln firings × 2", amount: "$36.00" },
      { label: "Glaze lab session", amount: "$18.50" },
      { label: "Shelf rental", amount: "$32.00" },
    ],
  },
  {
    number: "RC-2410",
    month: "October",
    date: "1 Oct 2026",
    status: "paid" as const,
    total: "$64.00",
    lines: [
      { label: "Wheel hours × 4", amount: "$40.00" },
      { label: "Shelf rental, member rate", amount: "$24.00" },
    ],
  },
];

const file = (inv: (typeof INVOICES)[number]) =>
  `data:text/plain;charset=utf-8,${encodeURIComponent([`Riverside Clay Studio`, `Invoice ${inv.number}, ${inv.date}`, ...inv.lines.map((l) => `${l.label}: ${l.amount}`), `Total: ${inv.total}`].join("\n"))}`;

export default function InvoicePleatExample() {
  return (
    <div className="mx-auto grid w-full max-w-[420px] gap-3 px-4 py-10">
      <section className="rounded-xl border border-border bg-card p-3 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <div className="flex items-baseline justify-between gap-3 px-2.5 pb-2 pt-1">
          <h3 className="text-[15px] font-semibold tracking-tight">Studio bills</h3>
          <span className="text-[12px] text-muted-foreground">Member since 2024</span>
        </div>
        <ul className="grid gap-0.5">
          {INVOICES.map((inv) => (
            <li key={inv.number}>
              <InvoicePleat number={inv.number} issuer="Riverside Clay Studio" date={inv.date} lines={inv.lines} total={inv.total} status={inv.status} downloadHref={file(inv)} downloadName={`${inv.number}.txt`}>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-medium">{inv.month}</span>
                  <span className="flex items-baseline gap-2 text-muted-foreground">
                    <span className="tabular-nums text-foreground">{inv.total}</span>
                    <span className={inv.status === "due" ? "text-[12px] text-amber-700 dark:text-amber-400" : "text-[12px]"}>{inv.status === "due" ? "Due 15 Dec" : "Paid"}</span>
                  </span>
                </span>
              </InvoicePleat>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
