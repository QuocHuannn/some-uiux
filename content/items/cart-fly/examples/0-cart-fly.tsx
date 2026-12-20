"use client";

import { useRef, useState } from "react";
import { CartFly, CartFlyAdd, CartFlyTarget } from "@/components/ui/some-uiux/cart-fly/cart-fly";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Cart Fly";
export const flush = true;

// A made-up stationery shop. Prices in dollars.
const GOODS = [
  { id: "notebook", name: "Linen notebook", note: "A5, dot grid, 192 pages", price: 18, image: "/demo/stationery/notebook.webp" },
  { id: "pen", name: "Terracotta fountain pen", note: "Medium nib, brass clip", price: 64, image: "/demo/stationery/fountain-pen.webp" },
  { id: "ink", name: "Indigo ink", note: "50 ml glass bottle", price: 14, image: "/demo/stationery/ink-bottle.webp" },
  { id: "tape", name: "Paper tape trio", note: "Sage, mustard, rose", price: 9, image: "/demo/stationery/washi-tape.webp" },
  { id: "pencils", name: "Cedar pencils", note: "Bundle of six, HB", price: 12, image: "/demo/stationery/cedar-pencils.webp" },
];

const money = (n: number) => `$${n.toFixed(2)}`;

export default function CartFlyExample() {
  const [lines, setLines] = useState<Record<string, number>>({});
  const [variant, setVariant] = useState<"solid" | "outline">("outline");
  const heading = useRef<HTMLHeadingElement>(null);
  const count = Object.values(lines).reduce((a, b) => a + b, 0);
  const subtotal = GOODS.reduce((sum, g) => sum + (lines[g.id] ?? 0) * g.price, 0);

  return (
    <>
      <div className="grid place-items-center px-3 py-10 sm:px-8">
        <CartFly count={count}>
          <div className="w-full max-w-[480px] overflow-hidden rounded-2xl border bg-card shadow-xs">
            <div className="flex items-baseline justify-between gap-3 px-4 pt-4 pb-2">
              <h3 ref={heading} tabIndex={-1} className="rounded-sm text-[15px] font-semibold tracking-[-0.01em] outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring">
                Desk essentials
              </h3>
              <span className="text-[12.5px] text-muted-foreground">Ships in 2 days</span>
            </div>
            <ul className="divide-y">
              {GOODS.map((g) => (
                <li key={g.id} data-su-cart-fly-item="" className="flex items-center gap-3 px-4 py-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img data-su-cart-fly-image="" src={g.image} alt="" width={56} height={56} className="size-14 flex-none rounded-xl bg-muted object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium">{g.name}</p>
                    <p className="truncate text-[12.5px] text-muted-foreground">{g.note}</p>
                    <p className="mt-0.5 text-[13px] tabular-nums">{money(g.price)}</p>
                  </div>
                  <CartFlyAdd
                    name={g.name}
                    variant={variant}
                    size="sm"
                    label="Add"
                    doneLabel="Added"
                    onAdd={() => setLines((l) => ({ ...l, [g.id]: (l[g.id] ?? 0) + 1 }))}
                  />
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between gap-3 border-t bg-muted/40 py-2 pr-2 pl-4">
              <div className="min-w-0 text-[13px]">
                <span className="text-muted-foreground">Subtotal </span>
                <span className="font-medium tabular-nums">{money(subtotal)}</span>
              </div>
              <div className="flex items-center gap-1">
                {count > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setLines({});
                      // The button leaves with the last item: focus goes to the list's heading.
                      heading.current?.focus();
                    }}
                    className="rounded-md px-2 py-1 text-[12.5px] text-muted-foreground underline-offset-[3px] hover:text-foreground hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    Empty
                  </button>
                )}
                <CartFlyTarget label="Basket" />
              </div>
            </div>
          </div>
        </CartFly>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Button">
            <SegmentedControl
              aria-label="Button"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as "solid" | "outline")}
              options={[
                { value: "outline", label: "Outline" },
                { value: "solid", label: "Solid" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
