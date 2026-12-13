"use client";

import { HalftoneBackground } from "@/components/ui/some-uiux/halftone-background/halftone-background";

export const title = "Portrait card";
export const flush = true;

export default function HalftonePortraitCard() {
  return (
    <div className="flex justify-center px-4 py-10">
      <figure className="w-full max-w-[300px] overflow-hidden rounded-2xl border border-border bg-card">
        <HalftoneBackground
          src="/demo/team/ada-park.jpg"
          label="Portrait of Ada Park, smiling, in a dark sweater against a grey wall, printed in halftone dots"
          cell={6}
          angle={15}
          className="aspect-[4/5] w-full bg-card"
        />
        <figcaption className="border-t border-border px-4 py-3">
          <p className="text-[14px] font-semibold text-foreground">Ada Park</p>
          <p className="text-[13px] text-muted-foreground">Head of evaluation</p>
        </figcaption>
      </figure>
    </div>
  );
}
