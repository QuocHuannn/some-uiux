"use client";

import { Button } from "@/components/ui/some-uiux/button";
import { PixelShove } from "@/components/ui/some-uiux/pixel-shove/pixel-shove";

export const title = "Pixel Shove";
export const flush = true;

const FACTS = [
  ["Glaze", "Amber over iron"],
  ["Height", "19 cm"],
  ["Left", "6 of 40"],
];

/** A shop's opening picture that is already out of place when you arrive. */
export default function PixelShoveExample() {
  return (
    <section className="mx-auto grid max-w-[960px] sm:h-[450px] sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
      <div className="order-2 flex min-w-0 flex-col px-5 py-7 sm:order-none sm:px-8 sm:py-9">
        <p className="m-0 text-[13px] text-muted-foreground">Autumn firing</p>
        <h3 className="m-0 mt-2 text-balance text-[2.6rem] leading-[0.95] font-semibold tracking-[-0.04em]">A fox that won’t sit still</h3>
        <dl className="m-0 mt-6 grid gap-2 text-[13px]">
          {FACTS.map(([name, value]) => (
            <div key={name} className="flex justify-between gap-3 border-t pt-2">
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="m-0 text-end font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-7 flex items-center justify-between gap-3 sm:mt-auto">
          <span className="text-[17px] font-semibold tabular-nums">€140</span>
          <Button size="lg">Reserve one</Button>
        </div>
      </div>
      <PixelShove
        src="/demo/marketing/template-studio-landing/fox.webp"
        alt="A glazed stoneware fox sitting upright on a green shelf"
        loading="eager"
        // Across the body; the face stays whole.
        pose={[{ from: [0.22, 0.62], to: [0.66, 0.58] }]}
        className="aspect-[4/3] rounded-none sm:aspect-auto sm:h-full"
      />
    </section>
  );
}
