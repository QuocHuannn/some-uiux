"use client";

import { useState } from "react";
import { StretchNumber } from "@/components/ui/some-uiux/stretch-number/stretch-number";

export const title = "Stretch Number";
export const flush = true;

const GOAL = 12000;
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export default function StretchNumberExample() {
  const [amount, setAmount] = useState(480);
  const months = amount > 0 ? Math.ceil(GOAL / amount) : 0;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const time = [years && `${years} ${years === 1 ? "year" : "years"}`, rest && `${rest} ${rest === 1 ? "month" : "months"}`].filter(Boolean).join(" and ");
  return (
    <div className="mx-auto w-full max-w-2xl px-3 py-8 sm:px-6">
      <div className="rounded-3xl border bg-card p-5 sm:p-8">
        <StretchNumber label="Put aside every month" value={amount} onValueChange={setAmount} min={20} max={1200} step={10} format={{ style: "currency", currency: "USD" }} />
        <p className="mt-6 border-t pt-5 text-[15px] leading-relaxed text-pretty text-muted-foreground">
          The van costs {usd.format(GOAL)}. At this pace it is yours in <strong className="font-semibold text-foreground tabular-nums">{time}</strong>.
        </p>
      </div>
    </div>
  );
}
