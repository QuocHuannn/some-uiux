"use client";

import { useState } from "react";
import { RatioFrame, ratioName, type RatioSize } from "@/components/ui/some-uiux/ratio-frame/ratio-frame";

export const title = "Ratio Frame";
export const flush = true;

const cm = (px: number) => ((px / 300) * 2.54).toFixed(1);

/** Export settings for a library's reading-week poster. */
export default function RatioFrameExample() {
  const [size, setSize] = useState<RatioSize>({ width: 1800, height: 2400 });
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col items-center gap-4 px-4 py-10 sm:flex-row sm:items-start sm:justify-center">
      <RatioFrame value={size} onValueChange={setSize} label="Poster size" />
      <div className="w-full max-w-[19rem] rounded-xl border border-dashed border-border p-3 text-[13px] sm:w-auto sm:max-w-none">
        <p className="font-medium text-foreground">Reading week poster</p>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-muted-foreground">
          <dt>Ratio</dt>
          <dd className="font-mono tabular-nums text-foreground">{ratioName(size.width, size.height)}</dd>
          <dt>Pixels</dt>
          <dd dir="ltr" className="whitespace-nowrap text-start font-mono tabular-nums text-foreground rtl:text-end">
            {size.width} × {size.height}
          </dd>
          <dt>At 300 dpi</dt>
          <dd dir="ltr" className="whitespace-nowrap text-start font-mono tabular-nums text-foreground rtl:text-end">
            {cm(size.width)} × {cm(size.height)} cm
          </dd>
        </dl>
      </div>
    </div>
  );
}
