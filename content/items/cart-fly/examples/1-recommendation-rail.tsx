"use client";

import { useState } from "react";
import { CartFly, CartFlyAdd, CartFlyTarget } from "@/components/ui/some-uiux/cart-fly/cart-fly";

export const title = "A rail of suggestions";
export const flush = true;

// Lamps from the kit's demo shop; the cart already holds two things.
const LAMPS = [
  { id: "lattice", name: "Lattice lamp", price: "$140", image: "/demo/commerce-app/lattice.webp" },
  { id: "moth", name: "Moth sconce", price: "$96", image: "/demo/commerce-app/moth.webp" },
  { id: "coral", name: "Coral pendant", price: "$180", image: "/demo/commerce-app/coral.webp", soldOut: true },
  { id: "tide", name: "Tide floor lamp", price: "$260", image: "/demo/commerce-app/tide.webp" },
  { id: "pebble", name: "Pebble night light", price: "$48", image: "/demo/commerce-app/pebble.webp" },
  { id: "fold", name: "Fold desk lamp", price: "$118", image: "/demo/commerce-app/fold.webp" },
];

export default function RecommendationRailExample() {
  const [count, setCount] = useState(2);
  return (
    <div className="px-3 py-8 sm:px-8">
      <CartFly count={count} onCountChange={setCount}>
        <div className="mx-auto max-w-[640px] rounded-2xl border bg-card shadow-xs">
          <div className="flex items-center justify-between gap-3 py-2 pr-2 pl-4">
            <div className="min-w-0">
              <h3 className="text-[15px] font-semibold tracking-[-0.01em]">Light for the reading corner</h3>
              <p className="text-[12.5px] text-muted-foreground">Picked to go with your armchair</p>
            </div>
            <CartFlyTarget />
          </div>
          <ul className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pt-1 pb-4 [scrollbar-width:thin]">
            {LAMPS.map((l) => (
              <li key={l.id} data-su-cart-fly-item="" className="grid w-[148px] flex-none snap-start gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img data-su-cart-fly-image="" src={l.image} alt="" width={148} height={148} className="aspect-square w-full rounded-xl bg-muted object-cover" />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{l.name}</p>
                  <p className="text-[12.5px] text-muted-foreground tabular-nums">{l.soldOut ? "Sold out" : l.price}</p>
                </div>
                <CartFlyAdd name={l.name} variant="outline" size="sm" label="Add" doneLabel="In cart" disabled={l.soldOut} className="w-full" />
              </li>
            ))}
          </ul>
        </div>
      </CartFly>
    </div>
  );
}
