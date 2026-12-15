"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { QuantityMorph } from "@/components/ui/some-uiux/quantity-morph/quantity-morph";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Checkout review and pack sizes";

interface Line {
  id: string;
  name: string;
  each: number;
  min: number;
  max: number;
  step: number;
  unit: string;
}

const LINES: Line[] = [
  { id: "cord", name: "Braided cord, 3 m", each: 18, min: 1, max: 6, step: 1, unit: "" },
  { id: "bulbs", name: "Globe bulbs, sold in pairs", each: 6, min: 2, max: 12, step: 2, unit: " bulbs" },
  { id: "shade", name: "Linen spare shade", each: 32, min: 1, max: 4, step: 1, unit: "" },
];

const START: Record<string, number> = { cord: 2, bulbs: 4, shade: 1 };

export default function QuantityMorphCheckout() {
  const [qty, setQty] = useState(START);
  const [removable, setRemovable] = useState("off");
  const [hint, setHint] = useState("");
  const lines = LINES.filter((l) => (qty[l.id] ?? 0) > 0);
  const total = lines.reduce((n, l) => n + (qty[l.id] ?? 0) * l.each, 0);

  return (
    <>
      <div className="mx-auto w-full max-w-[420px] px-3 py-8 sm:px-4">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
          <p className="text-[15px] font-semibold tracking-tight">Review your order</p>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">{removable === "off" ? "Remove lines from your bag, not here." : "Lower a line to zero to remove it."}</p>
          <ul className="mt-3 grid gap-1">
            {LINES.map((l) => (
              <li key={l.id} className="flex items-center gap-3 py-1.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium">{l.name}</p>
                  <p className="text-[12.5px] text-muted-foreground tabular-nums">
                    ${l.each} each{l.step > 1 ? `, packs of ${l.step}` : ""}
                  </p>
                </div>
                <QuantityMorph
                  size="sm"
                  name={l.name}
                  min={l.min}
                  max={l.max}
                  step={l.step}
                  removable={removable === "on"}
                  value={qty[l.id] ?? 0}
                  onValueChange={(next) => setQty((q) => ({ ...q, [l.id]: next }))}
                  onRefuse={(reason) => setHint(reason === "max" ? "Need more than that? Bulk orders are quoted separately." : "To take a line out, remove it from your bag.")}
                  limitMessage={(reason, limit) => (reason === "max" ? `Up to ${limit}${l.unit} per order` : `At least ${limit}${l.unit}`)}
                />
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
            <p className="text-[13.5px] font-semibold tabular-nums">Total ${total}</p>
            <Button variant="secondary" size="sm" onClick={() => setQty(START)}>
              Reset
            </Button>
          </div>
          <p className="text-[12px] text-muted-foreground not-empty:mt-2" aria-live="polite">
            {hint}
          </p>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Removable">
            <SegmentedControl
              aria-label="Removable"
              size="sm"
              value={removable}
              onValueChange={setRemovable}
              options={[
                { value: "off", label: "Off" },
                { value: "on", label: "On" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
