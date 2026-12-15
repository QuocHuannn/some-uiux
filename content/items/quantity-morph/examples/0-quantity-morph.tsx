"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { QuantityMorph, type QuantityMorphSize } from "@/components/ui/some-uiux/quantity-morph/quantity-morph";
import { Odometer } from "@/lib/some-uiux/motion";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Quantity Morph";

const ITEMS = [
  { id: "ripple", name: "Ripple table lamp", detail: "Ivory, medium", price: 89, max: 10 },
  { id: "dune", name: "Dune pendant", detail: "Sand, a small batch this week", price: 124, max: 3 },
  { id: "moth", name: "Moth wall sconce", detail: "Glacier, plug-in cord", price: 64, max: 10 },
  { id: "globe-bulb", name: "Globe bulb", detail: "Warm 2700K, dimmable", price: 12, max: 10 },
];

const money = (n: number) => `$${n.toLocaleString("en-US")}`;

export default function QuantityMorphExample() {
  const [cart, setCart] = useState<Record<string, number>>({ ripple: 1 });
  const [size, setSize] = useState<QuantityMorphSize>("md");
  const [state, setState] = useState("default");
  const count = ITEMS.reduce((n, i) => n + (cart[i.id] ?? 0), 0);
  const total = ITEMS.reduce((n, i) => n + (cart[i.id] ?? 0) * i.price, 0);

  return (
    <>
      <div className="mx-auto w-full max-w-[440px] px-3 py-8 sm:px-4">
        <div className="rounded-2xl border border-border bg-card shadow-xs">
          <div className="flex items-baseline justify-between gap-3 px-5 pt-5 pb-2">
            <p className="text-[15px] font-semibold tracking-tight">Studio lighting</p>
            <p className="text-[12.5px] text-muted-foreground">Ships Thursday</p>
          </div>
          <ul className="px-2">
            {ITEMS.map((item) => (
              <li key={item.id} className="flex items-center gap-3 border-b border-border/70 px-3 py-3 last:border-b-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/demo/commerce-app/${item.id}.webp`} alt="" width={52} height={52} className="size-13 flex-none rounded-xl bg-muted object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium">{item.name}</p>
                  <p className="truncate text-[12.5px] text-muted-foreground">{item.detail}</p>
                  <p className="text-[12.5px] text-muted-foreground tabular-nums">{money(item.price)}</p>
                </div>
                <QuantityMorph
                  name={item.name}
                  max={item.max}
                  size={size}
                  disabled={state === "disabled"}
                  value={cart[item.id] ?? 0}
                  onValueChange={(next) => setCart((c) => ({ ...c, [item.id]: next }))}
                  limitMessage={(reason, limit) => (reason === "max" ? (limit < 10 ? `Only ${limit} left this week` : `Limit ${limit} per order`) : `Minimum ${limit}`)}
                />
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-4">
            <p className="text-[12.5px] text-muted-foreground" aria-live="polite">
              {count === 0 ? "Your bag is empty" : `${count} ${count === 1 ? "item" : "items"}`}
            </p>
            <p className="text-[15px] font-semibold">
              <Odometer value={total} format={money} />
            </p>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={(v) => setSize(v as QuantityMorphSize)}
              options={[
                { value: "sm", label: "Small" },
                { value: "md", label: "Medium" },
              ]}
            />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl
              aria-label="State"
              size="sm"
              value={state}
              onValueChange={setState}
              options={[
                { value: "default", label: "Default" },
                { value: "disabled", label: "Disabled" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
