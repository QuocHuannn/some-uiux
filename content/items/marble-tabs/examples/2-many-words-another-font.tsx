"use client";

import { MarbleTabs } from "@/components/ui/some-uiux/marble-tabs/marble-tabs";

export const title = "Many words, another font";
export const flush = true;

const CHAPTERS: [string, string, string[]][] = [
  ["Soups", "var(--chart-4)", ["Leek and potato", "Cold cucumber", "Barley with mushrooms"]],
  ["Noodles", "var(--chart-5)", ["Sesame, cold", "Broad beans and mint", "Burnt butter"]],
  ["Bread", "var(--chart-2)", ["Rye in a tin", "Flatbread", "Milk rolls"]],
  ["Roasts", "var(--chart-5)", ["Whole celeriac", "Chicken on lemons", "Carrots in hay"]],
  ["Salads", "var(--chart-3)", ["Fennel and orange", "Warm lentils", "Everything green"]],
  ["Compotes", "var(--chart-1)", ["Plum", "Rhubarb and ginger", "Sour cherry"]],
  ["Cookies", "var(--chart-4)", ["Oat", "Almond moons", "Salted rye"]],
  ["Hot drinks", "var(--chart-1)", ["Barley tea", "Cocoa for four", "Apple and clove"]],
];

export default function ManyWords() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8">
      <MarbleTabs
        label="Chapters of the cookbook"
        defaultValue="Compotes"
        className="font-serif"
        textSize={[30, 46]}
        tabs={CHAPTERS.map(([name, color, dishes]) => ({
          value: name,
          label: name,
          color,
          content: (
            <ol className="flex flex-col gap-2 text-[18px] leading-snug">
              {dishes.map((dish, i) => (
                <li key={dish} className="flex items-baseline gap-3">
                  <span className="w-5 text-end text-[14px] tabular-nums">{i + 1}</span>
                  {dish}
                </li>
              ))}
            </ol>
          ),
        }))}
      />
    </div>
  );
}
