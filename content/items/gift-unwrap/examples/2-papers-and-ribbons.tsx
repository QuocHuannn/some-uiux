"use client";

import { GiftUnwrap, type GiftPattern } from "@/components/ui/some-uiux/gift-unwrap/gift-unwrap";

export const title = "Papers and ribbons";
export const flush = true;

const DRAWER: { label: string; open: string; what: string; note: string; paper: string; ribbon: string; pattern: GiftPattern; ink?: string }[] = [
  { label: "The green present", open: "Unwrap the green one", what: "Friday off", note: "The whole team. Phones too.", paper: "color-mix(in oklab, var(--chart-3) 62%, black)", ribbon: "color-mix(in oklab, var(--chart-5) 92%, white)", pattern: "stripes", ink: "color-mix(in oklab, var(--chart-3) 82%, black)" },
  { label: "The checked present", open: "Unwrap the checked one", what: "Breakfast at nine", note: "In the kitchen, warm rolls.", paper: "color-mix(in oklab, var(--chart-5) 12%, white)", ribbon: "color-mix(in oklab, var(--foreground) 82%, var(--background))", pattern: "check", ink: "color-mix(in oklab, var(--chart-5) 62%, white)" },
  { label: "The plain present", open: "Unwrap the plain one", what: "A new chair", note: "Pick one by the end of the week.", paper: "color-mix(in oklab, var(--chart-4) 46%, oklch(.66 .02 70))", ribbon: "color-mix(in oklab, var(--chart-1) 62%, black)", pattern: "plain" },
];

/** Paper, print and ribbon take any colour; these are mixed from the theme. */
export default function PapersAndRibbons() {
  return (
    <ul className="mx-auto grid w-full max-w-4xl gap-x-6 gap-y-8 px-4 py-8 sm:grid-cols-3">
      {DRAWER.map((g) => (
        <li key={g.label}>
          <GiftUnwrap label={g.label} openLabel={g.open} paper={g.paper} ribbon={g.ribbon} pattern={g.pattern} patternColor={g.ink} size={176}>
            <div className="w-[216px] max-w-full rounded-xl border bg-card px-4 py-3.5 text-center shadow-[0_14px_30px_-16px_rgb(0_0_0/.4)]">
              <p className="text-[15.5px] font-semibold tracking-[-0.012em]">{g.what}</p>
              <p className="mt-0.5 text-[12.5px] leading-snug text-balance text-muted-foreground">{g.note}</p>
            </div>
          </GiftUnwrap>
        </li>
      ))}
    </ul>
  );
}
