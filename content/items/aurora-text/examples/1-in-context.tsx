"use client";

import { AuroraText } from "@/components/ui/some-uiux/aurora-text/aurora-text";

export const title = "In a pricing header";
export const flush = true;

export default function AuroraTextInContext() {
  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-8 px-6 py-12 sm:grid-cols-[1.4fr_1fr] sm:items-end">
      <div>
        <p className="text-[12.5px] font-medium tracking-wide text-muted-foreground uppercase">Pricing</p>
        <h3 className="mt-2 text-balance text-[30px] leading-[1.1] font-semibold tracking-[-0.02em] text-foreground sm:text-[36px]">
          Pay for <AuroraText motion="hover">tokens</AuroraText>, not seats
        </h3>
        <p className="mt-3 max-w-[40ch] text-[14px] leading-relaxed text-muted-foreground">Every plan includes unlimited members. You are billed for what your agents use, to the cent.</p>
      </div>
      <div className="rounded-xl border border-border bg-card p-5">
        <p className="text-[13px] text-muted-foreground">Median cost per finished task</p>
        <p className="mt-1 text-[40px] leading-none font-semibold tracking-[-0.03em] tabular-nums">
          <AuroraText colors={["var(--su-brand, var(--chart-1))", "color-mix(in oklab, var(--chart-3) 55%, var(--foreground))"]} speed={14}>
            $0.18
          </AuroraText>
        </p>
        <p className="mt-2 text-[12.5px] text-muted-foreground">Across 41,200 runs in November</p>
      </div>
    </div>
  );
}
