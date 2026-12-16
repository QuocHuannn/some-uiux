"use client";

import { useState } from "react";
import { SheetStack, StackedSheet, StackedSheetTrigger, useSheetStack, type SheetStackMode } from "@/components/ui/some-uiux/sheet-stack/sheet-stack";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Sheet Stack";
export const flush = true;

type Drink = { id: string; name: string; price: number; note: string };
const DRINKS: Drink[] = [
  { id: "flat", name: "Flat white", price: 3.4, note: "Double shot, small cup" },
  { id: "filter", name: "Filter of the week", price: 2.6, note: "Washed, from the hills above Huila" },
  { id: "cortado", name: "Cortado", price: 3.1, note: "Equal parts coffee and milk" },
];
const BAKES = ["Cardamom bun", "Rye and fennel loaf, slice", "Pear tart"];
const MILKS = ["Whole", "Oat", "Soy", "No milk"];
const euro = (n: number) => `€${n.toFixed(2)}`;
const ROW = cn("flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left text-[14px] transition-colors hover:bg-muted", focusRing);

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3.5 10.5 8 6 12.5" />
    </svg>
  );
}

function Sheets({ onAdd }: { onAdd: (line: string, price: number) => void }) {
  const { close } = useSheetStack();
  const [drink, setDrink] = useState<Drink>(DRINKS[0]!);
  const [milk, setMilk] = useState("Whole");
  const [shots, setShots] = useState(1);
  const total = drink.price + (shots - 1) * 0.6;
  return (
    <>
      <StackedSheet id="menu" title="Add to table 7" description="Pick a section.">
        <ul className="flex flex-col">
          <li>
            <StackedSheetTrigger sheet="coffee" className={ROW}>
              Coffee <Chevron />
            </StackedSheetTrigger>
          </li>
          <li>
            <StackedSheetTrigger sheet="bakes" className={ROW}>
              From the oven <Chevron />
            </StackedSheetTrigger>
          </li>
        </ul>
      </StackedSheet>
      <StackedSheet id="coffee" title="Coffee">
        <ul className="flex flex-col">
          {DRINKS.map((d) => (
            <li key={d.id}>
              <StackedSheetTrigger sheet="drink" onClick={() => setDrink(d)} className={ROW}>
                <span className="min-w-0">
                  <span className="block font-medium">{d.name}</span>
                  <span className="block truncate text-[12.5px] text-muted-foreground">{d.note}</span>
                </span>
                <span className="flex items-center gap-2 tabular-nums">
                  {euro(d.price)} <Chevron />
                </span>
              </StackedSheetTrigger>
            </li>
          ))}
        </ul>
      </StackedSheet>
      <StackedSheet id="bakes" title="From the oven" backLabel="Oven">
        <ul className="flex flex-col">
          {BAKES.map((b) => (
            <li key={b}>
              <button
                type="button"
                className={ROW}
                onClick={() => {
                  onAdd(b, 2.9);
                  close();
                }}
              >
                {b} <span className="tabular-nums">{euro(2.9)}</span>
              </button>
            </li>
          ))}
        </ul>
      </StackedSheet>
      <StackedSheet
        id="drink"
        title={drink.name}
        description={drink.note}
        footer={
          <Button
            className="w-full"
            onClick={() => {
              onAdd(`${drink.name}, ${milk.toLowerCase()}${shots > 1 ? `, ${shots} shots` : ""}`, total);
              close();
            }}
          >
            Add · {euro(total)}
          </Button>
        }
      >
        <div className="flex flex-col gap-1">
          <StackedSheetTrigger sheet="milk" className={ROW}>
            Milk
            <span className="flex items-center gap-2 text-muted-foreground">
              {milk} <Chevron />
            </span>
          </StackedSheetTrigger>
          <div className="flex items-center justify-between gap-3 px-3 py-2 text-[14px]">
            Shots
            <SegmentedControl
              aria-label="Shots"
              size="sm"
              value={String(shots)}
              onValueChange={(v) => setShots(Number(v))}
              options={[
                { value: "1", label: "1" },
                { value: "2", label: "2" },
                { value: "3", label: "3" },
              ]}
            />
          </div>
        </div>
      </StackedSheet>
      <StackedSheet id="milk" title="Milk">
        <ul className="flex flex-col">
          {MILKS.map((m) => (
            <li key={m}>
              <MilkRow label={m} selected={m === milk} onPick={() => setMilk(m)} />
            </li>
          ))}
        </ul>
      </StackedSheet>
    </>
  );
}

function MilkRow({ label, selected, onPick }: { label: string; selected: boolean; onPick: () => void }) {
  const { pop } = useSheetStack();
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={ROW}
      onClick={() => {
        onPick();
        pop();
      }}
    >
      {label}
      {selected && (
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 text-foreground" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3.5 8.5 3 3 6-7" />
        </svg>
      )}
    </button>
  );
}

export default function SheetStackExample() {
  const [mode, setMode] = useState<SheetStackMode>("auto");
  const [order, setOrder] = useState<{ line: string; price: number }[]>([{ line: "Sparkling water", price: 2 }]);
  return (
    <>
      <div className="px-3 py-6 sm:px-6">
        <div className="relative mx-auto h-[560px] w-full max-w-[44rem] overflow-hidden rounded-2xl border bg-muted/40">
          <SheetStack mode={mode} contained>
            <div className="flex h-full flex-col items-center justify-center gap-4 p-6">
              <div className="w-full max-w-xs rounded-2xl border bg-card p-4">
                <p className="text-[12px] tracking-wide text-muted-foreground uppercase">Table 7 · 3 guests</p>
                <ul aria-label="Order" className="mt-2 flex flex-col gap-1.5 text-[14px]">
                  {order.map((o, i) => (
                    <li key={i} className="flex justify-between gap-3">
                      <span className="min-w-0 truncate">{o.line}</span>
                      <span className="tabular-nums">{euro(o.price)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 flex justify-between border-t pt-2 text-[14px] font-medium">
                  Total <span className="tabular-nums">{euro(order.reduce((a, o) => a + o.price, 0))}</span>
                </p>
              </div>
              <StackedSheetTrigger sheet="menu" className={cn("inline-flex h-9 items-center rounded-full bg-primary px-4 text-[14px] font-medium text-primary-foreground", focusRing)}>
                Add items
              </StackedSheetTrigger>
            </div>
            <Sheets onAdd={(line, price) => setOrder((o) => [...o, { line, price }])} />
          </SheetStack>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Shape">
            <SegmentedControl
              aria-label="Shape"
              size="sm"
              value={mode}
              onValueChange={(v) => setMode(v as SheetStackMode)}
              options={[
                { value: "auto", label: "Fit width" },
                { value: "sheet", label: "Bottom" },
                { value: "dialog", label: "Centred" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
