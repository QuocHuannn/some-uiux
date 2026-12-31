"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { MarbleTabs, type MarbleTab } from "@/components/ui/some-uiux/marble-tabs/marble-tabs";

export const title = "Marble Tabs";
export const flush = true;

/** A pot in one colour with a glaze that ran down from the rim. */
function Pot({ shape, glaze, clay }: { shape: "vase" | "bowl" | "jug"; glaze: string; clay: string }) {
  const body = {
    vase: "M38 14h24c-1 10 0 15 6 22 8 9 10 18 8 30-2 11-8 18-14 20H38c-6-2-12-9-14-20-2-12 0-21 8-30 6-7 7-12 6-22z",
    bowl: "M14 40h72c0 22-10 37-24 42v4H38v-4C24 77 14 62 14 40z",
    jug: "M32 18h32c0 8 1 12 5 18 5 8 7 16 6 27-1 12-5 19-11 23H34c-7-4-11-12-11-23 0-11 2-19 6-27 3-6 4-10 3-18z",
  }[shape];
  const run = {
    vase: "M36 8h28v10c0 9 2 14 7 21-3 5-6 1-8 6-2 6-5 5-6-1-1-5-5-4-6 2-1 9-6 9-7 1-1-6-5-5-7-2-2 2-6 1-8-5 5-7 7-12 7-22z",
    bowl: "M10 36h80v10c-3 9-8 6-10 12-2 5-6 4-7-2-1-5-6-4-7 3-2 9-7 8-8 0-1-6-6-6-8-1-2 8-7 7-8-1-1-6-6-5-8 0-2 6-7 4-8-2-2-6-6-3-16-9z",
    jug: "M28 12h40v8c0 7 1 10 4 15-2 6-6 3-8 8-1 6-6 6-7-1-1-5-5-4-6 1-2 8-7 7-8-1-1-6-5-5-7-1-2 4-6 1-8-6 3-5 4-9 4-15z",
  }[shape];
  const id = `pot-${shape}`;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="mx-auto block h-24 w-auto @xl:h-36">
      <clipPath id={id}>
        <path d={body} />
      </clipPath>
      <ellipse cx="50" cy="88" rx="30" ry="4" className="fill-foreground/10" />
      {shape === "jug" && <path d="M66 28c18-5 22 26 5 30" fill="none" strokeWidth="6" strokeLinecap="round" style={{ stroke: clay }} />}
      <path d={body} style={{ fill: clay }} />
      <g clipPath={`url(#${id})`}>
        <path d={run} style={{ fill: glaze }} />
        <path d="M78 0v100H66c6-30 6-60 0-100z" className="fill-foreground/10" />
        <path d="M34 30c-4 10-5 24-2 36" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" opacity="0.4" />
      </g>
    </svg>
  );
}

const CLAY = "color-mix(in oklab, var(--chart-4) 45%, var(--chart-2))";
const POTS = [
  { shape: "vase", name: "Tall vase", price: "$64", glaze: "var(--chart-1)" },
  { shape: "bowl", name: "Soup bowl", price: "$28", glaze: "var(--chart-5)" },
  { shape: "jug", name: "Milk jug", price: "$42", glaze: "var(--chart-3)" },
] as const;

function Row({ left, main, right }: { left: ReactNode; main: ReactNode; right: ReactNode }) {
  return (
    <li className="flex items-baseline gap-4 border-t border-foreground/12 py-3 text-[14px] first:border-t-0">
      <span className="w-16 flex-none tabular-nums">{left}</span>
      <span className="min-w-0 flex-1 font-medium">{main}</span>
      <span className="flex-none">{right}</span>
    </li>
  );
}

const TABS: MarbleTab[] = [
  {
    value: "shop",
    label: "Shop",
    color: "var(--chart-4)",
    content: (
      <ul className="grid min-h-52 grid-cols-3 content-center items-end gap-3 @xl:min-h-60">
        {POTS.map((pot) => (
          <li key={pot.name} className="min-w-0 text-center">
            <Pot shape={pot.shape} glaze={pot.glaze} clay={CLAY} />
            <p className="mt-3 text-[13.5px] leading-tight font-medium">{pot.name}</p>
            <p className="mt-1 text-[13.5px] tabular-nums">{pot.price}</p>
          </li>
        ))}
      </ul>
    ),
  },
  {
    value: "story",
    label: "Story",
    color: "var(--chart-1)",
    content: (
      <div className="flex min-h-52 max-w-[46ch] flex-col justify-center gap-3 text-pretty @xl:min-h-60">
        <p className="text-[19px] leading-snug font-semibold tracking-[-0.01em]">Every piece is thrown, glazed and fired in an old barn by the river.</p>
        <p className="text-[14px] leading-relaxed">We dig the clay forty steps from the wheel. Every glaze is mixed from ash of the winter before, so no year looks like the last.</p>
      </div>
    ),
  },
  {
    value: "workshops",
    label: "Workshops",
    color: "var(--chart-3)",
    content: (
      <ul className="flex min-h-52 flex-col justify-center @xl:min-h-60">
        <Row left="9 May" main="First bowl on the wheel" right="4 places" />
        <Row left="16 May" main="Glazing with ash" right="2 places" />
        <Row left="6 June" main="A night at the kiln" right="Full" />
      </ul>
    ),
  },
  {
    value: "contact",
    label: "Contact",
    color: "var(--chart-5)",
    content: (
      <div className="flex min-h-52 flex-col items-start justify-center gap-4 @xl:min-h-60">
        <p className="max-w-[34ch] text-[19px] leading-snug font-semibold tracking-[-0.01em] text-pretty">Come by from Thursday to Sunday, ten to five. The dog is friendly.</p>
        <Button size="lg">Write to us</Button>
      </div>
    ),
  },
];

export default function MarbleTabsExample() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-8">
      <MarbleTabs label="Pages of the pottery" tabs={TABS} />
    </div>
  );
}
