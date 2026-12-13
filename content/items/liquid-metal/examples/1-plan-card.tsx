"use client";

import { LiquidMetal } from "@/components/ui/some-uiux/liquid-metal/liquid-metal";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Plan card";

export default function PlanCardExample() {
  return (
    <div className="flex justify-center py-6">
      <article className="grid w-full max-w-md gap-4 rounded-xl border bg-card p-5 shadow-sm sm:grid-cols-[auto_1fr] sm:items-center">
        <LiquidMetal shape="diamond" scale={0.85} repetition={3} className="size-24 rounded-lg bg-zinc-950" colorBack="#09090b" />
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[16px] font-semibold">Scale plan</h3>
            <Badge tone="success" dot>
              Active
            </Badge>
          </div>
          <p className="text-[13px] leading-snug text-muted-foreground">40 seats, 2 M agent steps a month. Renews on 14 Jan 2027.</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm">Manage plan</Button>
            <Button size="sm" variant="secondary">
              Invoices
            </Button>
          </div>
        </div>
      </article>
    </div>
  );
}
