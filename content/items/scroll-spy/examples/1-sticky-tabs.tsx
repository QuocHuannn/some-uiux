"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { ScrollSpy } from "@/components/ui/some-uiux/scroll-spy/scroll-spy";

export const title = "Sticky tabs on a phone";

type Dish = [name: string, note: string, price: string];

const MENU: { id: string; label: string; dishes: Dish[] }[] = [
  {
    id: "spy-menu-breakfast",
    label: "Breakfast",
    dishes: [
      ["Oat porridge", "Stewed apple, toasted seeds, brown sugar", "6.50"],
      ["Eggs on toast", "Two eggs your way, sourdough, butter", "7.00"],
      ["Granola bowl", "Yoghurt, berries, honey", "6.00"],
    ],
  },
  {
    id: "spy-menu-bowls",
    label: "Bowls",
    dishes: [
      ["Grain bowl", "Farro, roast squash, feta, herbs", "11.50"],
      ["Rice bowl", "Sesame rice, greens, pickles, soft egg", "11.00"],
      ["Lentil bowl", "Spiced lentils, yoghurt, flatbread", "10.50"],
    ],
  },
  {
    id: "spy-menu-sandwiches",
    label: "Sandwiches",
    dishes: [
      ["Cheese toastie", "Mature cheddar, onion, mustard", "8.00"],
      ["Roast vegetable", "Peppers, aubergine, pesto, focaccia", "8.50"],
      ["Chicken club", "Bacon, tomato, lettuce, mayonnaise", "9.50"],
      ["Egg salad", "Chives, cress, soft roll", "7.00"],
    ],
  },
  {
    id: "spy-menu-salads",
    label: "Salads",
    dishes: [
      ["Garden salad", "Leaves, cucumber, radish, lemon dressing", "7.50"],
      ["Potato salad", "New potatoes, capers, dill", "6.50"],
    ],
  },
  {
    id: "spy-menu-cakes",
    label: "Cakes",
    dishes: [
      ["Carrot cake", "Cream cheese icing, walnuts", "4.50"],
      ["Lemon slice", "Shortbread base, sharp curd", "4.00"],
      ["Chocolate brownie", "Served warm", "4.00"],
    ],
  },
  {
    id: "spy-menu-drinks",
    label: "Drinks",
    dishes: [["Filter coffee", "Refills until noon", "2.80"]],
  },
];

export default function StickyTabsExample() {
  const scroller = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLDivElement>(null);
  // The sticky header's height is the spy's offset: sections scroll in under it, not behind it.
  const [offset, setOffset] = useState(0);
  useLayoutEffect(() => {
    const h = header.current;
    if (!h) return;
    const read = () => setOffset(h.offsetHeight);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(h);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="mx-auto w-full max-w-[380px]">
      <div className="overflow-hidden rounded-[20px] border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <div ref={scroller} role="region" aria-label="Menu" tabIndex={0} className="h-[540px] overflow-y-auto overscroll-contain outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid">
          <div ref={header} className="sticky top-0 z-10 border-b border-border bg-card/95 backdrop-blur-sm supports-[backdrop-filter]:bg-card/85">
            <div className="px-4 pt-4 pb-1">
              <p className="text-[15px] font-semibold tracking-tight text-foreground">Menu</p>
              <p className="text-[12.5px] text-muted-foreground">Served 8:00–15:00</p>
            </div>
            <ScrollSpy orientation="horizontal" label="Menu sections" container={scroller} offset={offset} items={MENU.map(({ id, label }) => ({ id, label }))} className="px-1.5 [&_ul]:shadow-none" />
          </div>
          {MENU.map((section) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-h`} className="px-4 pt-5 pb-2">
              <h2 id={`${section.id}-h`} className="text-[14px] font-semibold text-foreground">
                {section.label}
              </h2>
              <ul className="mt-1 divide-y divide-border">
                {section.dishes.map(([name, note, price]) => (
                  <li key={name} className="flex items-start gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-medium text-foreground">{name}</p>
                      <p className="mt-0.5 text-[12.5px] leading-[18px] text-muted-foreground">{note}</p>
                    </div>
                    <p className="flex-none text-[13px] text-foreground tabular-nums">£{price}</p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
