"use client";

import { IsometricGrid, type IsoBlock } from "@/components/ui/some-uiux/isometric-grid/isometric-grid";

export const title = "Plan cards";
export const flush = true;

// Your own blocks: each plan stacks a little higher. Rows step half a cell; odd rows sit half a tile to the left.
const PLANS: { name: string; price: string; detail: string; blocks: IsoBlock[] }[] = [
  { name: "Starter", price: "$0", detail: "1 agent · 2,000 runs a month", blocks: [{ col: 5, row: 24, height: 1 }] },
  {
    name: "Team",
    price: "$49",
    detail: "10 agents · 50,000 runs a month",
    blocks: [
      { col: 5, row: 23, height: 2 },
      { col: 6, row: 23, height: 1 },
      { col: 5, row: 24, height: 1 },
    ],
  },
  {
    name: "Scale",
    price: "$390",
    detail: "Unlimited agents · 1M runs a month",
    blocks: [
      { col: 5, row: 22, height: 3, accent: true },
      { col: 4, row: 23, height: 1 },
      { col: 5, row: 23, height: 2 },
      { col: 6, row: 23, height: 2 },
      { col: 5, row: 24, height: 1 },
    ],
  },
];

export default function PlanCardsExample() {
  return (
    <div className="mx-auto grid max-w-4xl gap-4 px-4 py-10 sm:grid-cols-3 sm:px-8">
      {PLANS.map((p) => (
        <IsometricGrid key={p.name} variant="dots" cell={22} blocks={p.blocks} surface="--card" mask="bottom" className="rounded-2xl border bg-card">
          <div className="flex min-h-[18rem] flex-col p-5">
            <h3 className="text-[15px] font-semibold tracking-tight">{p.name}</h3>
            <p className="mt-2 text-[28px] leading-none font-semibold tracking-[-0.02em] tabular-nums">
              {p.price}
              <span className="ml-1 text-[13px] font-normal tracking-normal text-muted-foreground">/ month</span>
            </p>
            <p className="mt-2 max-w-[22ch] text-[13px] text-muted-foreground">{p.detail}</p>
          </div>
        </IsometricGrid>
      ))}
    </div>
  );
}
