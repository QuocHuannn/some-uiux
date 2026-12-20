"use client";

import { useId } from "react";
import { Handwriting } from "@/components/ui/some-uiux/handwriting/handwriting";

export const title = "Sign-off";

const LINES = [
  { name: "Linen tea towels, set of 3", qty: 1, price: "€24.00" },
  { name: "Stoneware mug, oat glaze", qty: 2, price: "€36.00" },
  { name: "Beeswax candle", qty: 1, price: "€9.50" },
];

export default function SignOffExample() {
  const headingId = useId();
  return (
    <div className="grid place-items-center px-4 py-8">
      <article aria-labelledby={headingId} className="w-full max-w-[380px] rounded-xl border border-border bg-card p-5 shadow-xs">
        <p className="text-[12px] font-medium tracking-wide text-muted-foreground uppercase">Order 2207 · packed today</p>
        <h3 id={headingId} className="mt-1 text-[16px] font-semibold tracking-tight">
          Your parcel is on its way
        </h3>
        <ul className="mt-4 divide-y divide-border border-y border-border text-[13.5px]">
          {LINES.map((l) => (
            <li key={l.name} className="flex items-baseline justify-between gap-3 py-2">
              <span className="min-w-0">
                {l.name} <span className="text-muted-foreground tabular-nums">× {l.qty}</span>
              </span>
              <span className="tabular-nums">{l.price}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[13.5px] leading-[22px] text-muted-foreground">Every order is packed by hand in our back room. The mugs are wrapped twice.</p>
        <div className="mt-3 flex items-end justify-between gap-3">
          <Handwriting word="thanks" text="Thanks, from Noor" className="h-11 text-primary" strokeWidth={6} />
          <span className="pb-1 text-[12.5px] text-muted-foreground">Noor, at the studio</span>
        </div>
      </article>
    </div>
  );
}
