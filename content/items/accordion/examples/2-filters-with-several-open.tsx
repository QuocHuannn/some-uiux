"use client";

import { useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/some-uiux/accordion";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { CheckboxGroup } from "@/components/ui/some-uiux/checkbox";

export const title = "Filters with several open";
export const flush = true;

const FILTERS = [
  { id: "light", name: "Light", options: ["Full sun", "Part shade", "Shade"] },
  { id: "height", name: "Height", options: ["Under 30 cm", "30 to 80 cm", "Over 80 cm"] },
  { id: "flowers", name: "In flower", options: ["Spring", "Summer", "Autumn"] },
] as const;
type FilterId = (typeof FILTERS)[number]["id"];
type Picks = Record<FilterId, string[]>;

const PLANTS: ({ name: string; price: number } & Record<FilterId, string>)[] = [
  { name: "Lavender ‘Hidcote’", price: 6.5, light: "Full sun", height: "30 to 80 cm", flowers: "Summer" },
  { name: "Lungwort", price: 5.25, light: "Shade", height: "Under 30 cm", flowers: "Spring" },
  { name: "Japanese anemone", price: 8, light: "Part shade", height: "Over 80 cm", flowers: "Autumn" },
  { name: "Creeping thyme", price: 4.5, light: "Full sun", height: "Under 30 cm", flowers: "Summer" },
  { name: "Foxglove", price: 5.75, light: "Part shade", height: "Over 80 cm", flowers: "Summer" },
  { name: "Barrenwort", price: 7.25, light: "Shade", height: "Under 30 cm", flowers: "Spring" },
  { name: "Stonecrop", price: 6.75, light: "Full sun", height: "30 to 80 cm", flowers: "Autumn" },
  { name: "Lady’s mantle", price: 5.5, light: "Part shade", height: "30 to 80 cm", flowers: "Summer" },
];
const NONE: Picks = { light: [], height: [], flowers: [] };

export default function FiltersWithSeveralOpenExample() {
  const [picks, setPicks] = useState<Picks>({ ...NONE, light: ["Part shade", "Shade"] });
  const chosen = Object.values(picks).flat().length;
  // Within one filter any choice will do; across filters all of them must hold.
  const found = PLANTS.filter((p) => FILTERS.every((f) => !picks[f.id].length || picks[f.id].includes(p[f.id])));

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-6 p-3 sm:grid-cols-[13rem_minmax(0,1fr)] sm:py-8">
      <div>
        <div className="flex h-8 items-center justify-between">
          <h3 className="text-[13.5px] font-semibold">Filters</h3>
          {/* Stays in place with nothing to clear, so pressing it does not throw keyboard focus away. */}
          <Button variant="ghost" size="sm" aria-disabled={!chosen || undefined} onClick={() => setPicks(NONE)} className="-mr-3 aria-disabled:cursor-not-allowed aria-disabled:opacity-50">
            Clear all
          </Button>
        </div>
        <Accordion type="multiple" defaultValue={["light", "height"]} className="border-t">
          {FILTERS.map((f) => (
            <AccordionItem key={f.id} value={f.id}>
              <AccordionTrigger className="py-3 text-[13.5px]">
                <span className="flex flex-1 items-center justify-between gap-2">
                  {f.name}
                  {picks[f.id].length > 0 && (
                    <Badge size="sm" shape="pill">
                      {picks[f.id].length}
                      <span className="sr-only"> chosen</span>
                    </Badge>
                  )}
                </span>
              </AccordionTrigger>
              {/* The content is clipped while it opens: a little padding leaves room for the focus rings of what is inside. */}
              <AccordionContent className="p-1 pb-4">
                <CheckboxGroup
                  size="sm"
                  legend={<span className="sr-only">{f.name}</span>}
                  options={f.options.map((o) => ({ value: o, label: o }))}
                  value={picks[f.id]}
                  onValueChange={(v) => setPicks((all) => ({ ...all, [f.id]: v }))}
                />
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
      <div className="min-w-0">
        <p role="status" className="flex h-8 items-center text-[13px] text-muted-foreground tabular-nums">
          {found.length} of {PLANTS.length} plants
        </p>
        {found.length ? (
          <ul className="divide-y border-y text-[13.5px]">
            {found.map((p) => (
              <li key={p.name} className="flex justify-between gap-4 py-2.5">
                <span className="min-w-0">
                  <span className="font-medium">{p.name}</span>
                  <span className="block text-[12.5px] text-muted-foreground">
                    {p.light}, {p.height.toLowerCase()}, {p.flowers.toLowerCase()}
                  </span>
                </span>
                <span className="tabular-nums">£{p.price.toFixed(2)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="border-y py-6 text-[13.5px] text-muted-foreground">No plant fits all of that. Take one choice away to see more.</p>
        )}
      </div>
    </div>
  );
}
