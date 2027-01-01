"use client";

import { GiftUnwrap } from "@/components/ui/some-uiux/gift-unwrap/gift-unwrap";

export const title = "Gift Unwrap";
export const flush = true;

/** A bowl on the wheel, drawn with two strokes of the theme. */
function Bowl() {
  return (
    <svg viewBox="0 0 96 96" aria-hidden="true" className="size-[84px] flex-none rounded-lg bg-[color-mix(in_oklab,var(--chart-4)_20%,var(--card))]">
      <ellipse cx="48" cy="74" rx="32" ry="7" className="fill-foreground/15" />
      <path d="M22 40C22 62 34 71 48 71S74 62 74 40Z" className="fill-[color-mix(in_oklab,var(--chart-5)_72%,var(--card))]" />
      <path d="M22 40C22 62 34 71 48 71C38 66 31 56 30 40Z" fill="white" opacity=".28" />
      <path d="M25 52Q48 61 71 52M30.500 60Q48 67 65.500 60" fill="none" stroke="black" strokeOpacity=".16" strokeWidth="1.500" />
      <ellipse cx="48" cy="40" rx="26" ry="6.500" className="fill-[color-mix(in_oklab,var(--chart-5)_46%,black)]" />
      <path d="M40 27q-4 -5 0 -10M52 25q-4 -5 0 -10" fill="none" className="stroke-foreground/25" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function GiftUnwrapExample() {
  return (
    <div className="mx-auto w-full max-w-[460px] px-4 pt-6 pb-5">
      <GiftUnwrap label="Noor's present" tag="For Noor" confetti={28} footer="Good until 30 June.">
        <article className="w-[348px] max-w-full overflow-hidden rounded-xl border bg-card text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/.06),0_18px_40px_-18px_rgb(0_0_0/.4)]">
          <div className="flex items-center gap-4 p-4">
            <Bowl />
            <div className="min-w-0">
              <h3 className="text-[16.5px] leading-snug font-semibold tracking-[-0.015em] text-balance">Two evenings at the potter&rsquo;s wheel</h3>
              <p className="mt-1 text-[13px] leading-snug text-muted-foreground">Clay, glaze and firing are paid. Bring old clothes.</p>
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-3 border-t border-dashed px-4 py-3">
            <span className="font-mono text-[14px] font-medium tracking-[0.06em]">CLAY-7Q4M</span>
            <span className="text-[12.5px] text-muted-foreground">from Sami and Lea</span>
          </div>
        </article>
      </GiftUnwrap>
    </div>
  );
}
