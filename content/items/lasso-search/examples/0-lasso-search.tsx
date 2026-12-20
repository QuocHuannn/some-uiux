"use client";

import { useState } from "react";
import { Hammer, PaintRoller, Ruler, Scissors, Wrench, Drill } from "lucide-react";
import { LassoSearch, LassoTarget } from "@/components/ui/some-uiux/lasso-search/lasso-search";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Lasso Search";
export const flush = true;

/** A workshop pegboard. Our own stock list: names, bins and prices are invented. */
const TOOLS = [
  { id: "hammer", name: "Claw hammer", note: "450 g head, ash handle", bin: "Bin A2", price: 24, Icon: Hammer, tone: "bg-chart-4/15 text-chart-4" },
  { id: "wrench", name: "Adjustable wrench", note: "Opens to 30 mm", bin: "Bin A5", price: 19, Icon: Wrench, tone: "bg-chart-1/15 text-chart-1" },
  { id: "drill", name: "Cordless drill", note: "Two batteries, 13 mm chuck", bin: "Shelf C", price: 129, Icon: Drill, tone: "bg-chart-3/15 text-chart-3" },
  { id: "rule", name: "Folding rule", note: "2 m, metric marks", bin: "Bin B1", price: 9, Icon: Ruler, tone: "bg-chart-3/15 text-chart-3" },
  { id: "shears", name: "Tin snips", note: "Straight cut, 250 mm", bin: "Bin B4", price: 17, Icon: Scissors, tone: "bg-chart-4/15 text-chart-4" },
  { id: "roller", name: "Paint roller", note: "230 mm frame, two sleeves", bin: "Aisle 6", price: 14, Icon: PaintRoller, tone: "bg-chart-1/15 text-chart-1" },
] as const;

const byId = new Map<string, (typeof TOOLS)[number]>(TOOLS.map((t) => [t.id, t]));

function Result({ values, done }: { values: string[]; done: () => void }) {
  const [listed, setListed] = useState(false);
  const picked = values.map((v) => byId.get(v)!).filter(Boolean);
  const total = picked.reduce((s, t) => s + t.price, 0);
  return (
    <div className="grid gap-3">
      <ul className="grid gap-2">
        {picked.map(({ id, name, note, bin, price, Icon, tone }) => (
          <li key={id} className="flex items-center gap-3">
            <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${tone}`}>
              <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-semibold">{name}</span>
              <span className="block truncate text-[12px] text-muted-foreground">
                {note} · {bin}
              </span>
            </span>
            <span className="text-[13px] font-medium tabular-nums">${price}</span>
          </li>
        ))}
      </ul>
      {picked.length > 1 && (
        <p className="flex justify-between border-t border-border pt-2 text-[12.5px] text-muted-foreground">
          <span>{picked.length} tools</span>
          <span className="font-medium text-foreground tabular-nums">${total}</span>
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setListed(true)}
          aria-disabled={listed}
          className="h-9 flex-1 rounded-full bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 aria-disabled:bg-muted aria-disabled:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {listed ? "On your list" : "Add to list"}
        </button>
        <button
          type="button"
          onClick={done}
          className="h-9 rounded-full border border-border px-4 text-[13px] font-medium transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Done
        </button>
      </div>
      <span role="status" className="sr-only">
        {listed ? "Added to your list." : ""}
      </span>
    </div>
  );
}

export default function LassoSearchExample() {
  const [mode, setMode] = useState("one");
  return (
    <>
      <div className="px-4 py-8 sm:px-8">
        <LassoSearch
          key={mode}
          multiple={mode === "several"}
          hint={mode === "several" ? "Loop around a few tools" : "Draw a loop around a tool"}
          renderResult={(values, done) => <Result values={values} done={done} />}
          className="mx-auto w-full max-w-[440px]"
        >
          <div className="px-5 pt-5 pb-16">
            <p className="text-[12px] font-medium tracking-wide text-muted-foreground uppercase">Workshop wall</p>
            <p className="mt-0.5 text-[15px] font-semibold">What is this one called?</p>
            <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-muted/60 p-3 [background-image:radial-gradient(color-mix(in_oklab,var(--foreground)_14%,transparent)_1.2px,transparent_1.3px)] [background-size:14px_14px]">
              {TOOLS.map(({ id, name, Icon, tone }) => (
                <LassoTarget key={id} value={id} label={name} className="aspect-square">
                  <div className={`grid size-full place-items-center rounded-xl border border-border bg-card shadow-xs ${tone.split(" ")[1]}`}>
                    <Icon aria-hidden="true" className="size-9 sm:size-10" strokeWidth={1.5} />
                  </div>
                </LassoTarget>
              ))}
            </div>
          </div>
        </LassoSearch>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Catch">
            <SegmentedControl
              aria-label="Catch"
              size="sm"
              value={mode}
              onValueChange={setMode}
              options={[
                { value: "one", label: "One" },
                { value: "several", label: "Several" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
