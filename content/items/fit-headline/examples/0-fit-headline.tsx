"use client";

import { ArrowRight } from "lucide-react";
import { buttonClass } from "@/components/ui/some-uiux/button";
import { FitHeadline } from "@/components/ui/some-uiux/fit-headline/fit-headline";

export const title = "Fit Headline";
export const flush = true;

const FACTS = [
  ["When", "12 to 18 September, after dark"],
  ["Where", "The old slipway, Pier 4"],
  ["Bring", "A blanket. We have the soup"],
];

export default function FitHeadlineExample() {
  return (
    <section aria-labelledby="low-tide" className="bg-background px-5 py-6 text-foreground sm:px-10 sm:py-9">
      <div className="flex items-center justify-between gap-4 text-[13px] sm:text-[14px]">
        <p className="font-medium">Low Tide Film Week</p>
        <p className="text-muted-foreground">Seventh year</p>
      </div>
      <FitHeadline id="low-tide" as="h2" fit="line" leading={0.84} tracking={-0.045} className="mt-5 font-bold sm:mt-7">
        {"Seven films\nshown on a sail"}
      </FitHeadline>
      <div className="mt-7 grid gap-6 border-t border-border pt-5 sm:mt-9 sm:grid-cols-[1fr_auto] sm:items-end">
        <dl className="grid gap-4 text-[14px] sm:grid-cols-3 sm:gap-6">
          {FACTS.map(([k, v]) => (
            <div key={k}>
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="mt-0.5 font-medium text-pretty">{v}</dd>
            </div>
          ))}
        </dl>
        <a href="#programme" className={buttonClass("primary", "lg")}>
          See the programme
          <ArrowRight aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
