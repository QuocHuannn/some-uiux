"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FilterGrid, type FilterGridFilter } from "@/components/ui/some-uiux/filter-grid/filter-grid";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Filter Grid";
export const flush = true;

type Shelf = "garden" | "kitchen" | "repair" | "outdoors";

interface Tool {
  id: string;
  name: string;
  shelf: Shelf;
  back?: string;
}

const TOOLS: Tool[] = [
  { id: "t1", name: "Hedge shears", shelf: "garden" },
  { id: "t2", name: "Pasta roller", shelf: "kitchen", back: "Back Friday" },
  { id: "t3", name: "Cordless drill", shelf: "repair" },
  { id: "t4", name: "Two-person tent", shelf: "outdoors" },
  { id: "t5", name: "Bulb planter", shelf: "garden" },
  { id: "t6", name: "Stud finder", shelf: "repair" },
  { id: "t7", name: "Dehydrator", shelf: "kitchen" },
  { id: "t8", name: "Camp stove", shelf: "outdoors", back: "Back Sunday" },
  { id: "t9", name: "Pressure canner, 21 quart, with spare gasket", shelf: "kitchen" },
  { id: "t10", name: "Wheelbarrow", shelf: "garden", back: "Back Tuesday" },
  { id: "t11", name: "Tile cutter", shelf: "repair" },
  { id: "t12", name: "Snowshoes", shelf: "outdoors" },
];
const MORE: Tool[] = [
  { id: "t13", name: "Loppers", shelf: "garden" },
  { id: "t14", name: "Ice cream maker", shelf: "kitchen" },
  { id: "t15", name: "Sewing machine", shelf: "repair", back: "Back Monday" },
  { id: "t16", name: "Trekking poles", shelf: "outdoors" },
  { id: "t17", name: "Soil tester", shelf: "garden" },
  { id: "t18", name: "Glue gun", shelf: "repair" },
];

const SHELF_TINT: Record<Shelf, string> = {
  garden: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  kitchen: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  repair: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  outdoors: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
};

const filtersFor = (held: string[]): FilterGridFilter<Tool>[] => [
  { id: "all", label: "All", match: () => true },
  { id: "garden", label: "Garden", match: (t) => t.shelf === "garden" },
  { id: "kitchen", label: "Kitchen", match: (t) => t.shelf === "kitchen" },
  { id: "repair", label: "Repair", match: (t) => t.shelf === "repair" },
  { id: "outdoors", label: "Outdoors", match: (t) => t.shelf === "outdoors" },
  { id: "now", label: "On the shelf now", match: (t) => !t.back && !held.includes(t.id) },
  { id: "bikes", label: "Bikes", match: () => false },
];

const SETS = [
  { value: "12", label: "12 tools" },
  { value: "18", label: "18 tools" },
];

export default function FilterGridExample() {
  const [set, setSet] = useState("12");
  const [held, setHeld] = useState<string[]>([]);
  const tools = set === "18" ? [...TOOLS, ...MORE] : TOOLS;
  // A held tool leaves the shelf, so under "On the shelf now" holding a card takes it out of the grid.
  const filters = useMemo(() => filtersFor(held), [held]);
  return (
    <div className="mx-auto grid w-full max-w-[640px] gap-3 px-4 py-8">
      <p className="text-[13px] font-medium">Neighbourhood tool library</p>
      <FilterGrid
        label="Shelf"
        items={tools}
        filters={filters}
        getKey={(t) => t.id}
        minColumnWidth={150}
        empty="No bikes yet. The repair café is fixing two for spring."
        renderItem={(t) => {
          const mine = held.includes(t.id);
          return (
            <div className="flex h-full flex-col gap-2">
              <span aria-hidden="true" className={`grid size-7 place-items-center rounded-lg text-[12px] font-semibold ${SHELF_TINT[t.shelf]}`}>
                {t.name[0]}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium leading-snug [overflow-wrap:anywhere]">{t.name}</p>
                <p className="text-[12px] text-muted-foreground">{t.back ?? (mine ? "Held for you" : "On the shelf")}</p>
              </div>
              {!t.back && (
                <Button size="xs" variant={mine ? "secondary" : "ghost"} className="-ml-1.5 self-start" aria-pressed={mine} aria-label={`Hold ${t.name}`} onClick={() => setHeld((h) => (mine ? h.filter((x) => x !== t.id) : [...h, t.id]))}>
                  {mine ? "Held" : "Hold"}
                </Button>
              )}
            </div>
          );
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Library">
            <SegmentedControl aria-label="Library" size="sm" options={SETS} value={set} onValueChange={setSet} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
