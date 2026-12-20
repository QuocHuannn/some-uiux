"use client";

import { StampMark, type StampTone } from "@/components/ui/some-uiux/stamp/stamp";

export const title = "Marks in a list";

const ROWS: { id: string; client: string; amount: string; mark: string; tone: StampTone; when: string }[] = [
  { id: "INV-0418", client: "Harbour Lane Bakery", amount: "$ 1,240.00", mark: "Paid", tone: "success", when: "02 DEC" },
  { id: "INV-0419", client: "Okonkwo & Daughters", amount: "$ 860.50", mark: "Overdue", tone: "warning", when: "14 DEC" },
  { id: "INV-0420", client: "Teal Kite Studio", amount: "$ 3,100.00", mark: "Void", tone: "danger", when: "16 DEC" },
  { id: "INV-0421", client: "Mesa Verde Cycles", amount: "$ 418.25", mark: "Paid", tone: "success", when: "19 DEC" },
];

export default function MarksInAListExample() {
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-14">
      <section aria-labelledby="inv-title" className="w-full max-w-lg rounded-xl border border-border bg-card shadow-xs">
        <h3 id="inv-title" className="border-b border-border px-4 py-3 text-[14px] font-medium">
          December invoices
        </h3>
        <ul className="divide-y divide-border">
          {ROWS.map((r) => (
            <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto_5rem] items-center gap-3 px-4 py-3 text-[13px]">
              <span className="min-w-0">
                <span className="block font-medium text-pretty">{r.client}</span>
                <span className="font-mono text-[11.5px] text-muted-foreground">{r.id}</span>
              </span>
              <span className="font-mono tabular-nums">{r.amount}</span>
              <span className="flex justify-center">
                <StampMark size="sm" label={r.mark} tone={r.tone} detail={r.when} tilt={r.id.endsWith("0") ? 4 : -6} />
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
