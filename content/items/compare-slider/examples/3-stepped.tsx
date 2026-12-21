"use client";

import { useState } from "react";
import { CompareSlider } from "@/components/ui/some-uiux/compare-slider/compare-slider";
import { cn } from "@/lib/some-uiux/utils";

export const title = "Snap to steps, controls inside";

type Cover = "linen" | "ink";

function CoverLayer({ id, chosen, onChoose, align, covered }: { id: Cover; chosen: Cover | null; onChoose: (c: Cover) => void; align: "start" | "end"; covered: boolean }) {
  const ink = id === "ink";
  const picked = chosen === id;
  return (
    <div
      className={cn(
        "flex size-full flex-col justify-between px-4 pt-12 pb-4 sm:px-5 sm:pb-5",
        // Printed covers: an ink cover stays dark and a linen one light in either theme.
        ink ? "bg-neutral-950 text-neutral-50" : "bg-stone-100 text-stone-900",
        align === "end" ? "items-end text-end" : "items-start",
      )}
    >
      <div>
        <p className={cn("m-0 text-[11px] font-medium tracking-[0.12em] uppercase", ink ? "text-neutral-50/70" : "text-stone-600")}>Field notes, vol. 3</p>
        <p className={cn("m-0 mt-2 max-w-[11ch] text-[24px] leading-[1.1] tracking-[-0.01em] sm:text-[28px]", ink ? "font-semibold" : "font-serif")}>Tidepools after dark</p>
      </div>
      <button
        type="button"
        // Fully under the other layer it cannot be seen, so it leaves the Tab order and the accessibility tree.
        inert={covered}
        aria-pressed={picked}
        onClick={() => onChoose(id)}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
          ink ? "bg-neutral-50 text-neutral-950 focus-visible:ring-neutral-50 focus-visible:ring-offset-neutral-950" : "bg-stone-900 text-stone-50 focus-visible:ring-stone-900 focus-visible:ring-offset-stone-100",
        )}
      >
        {picked ? "Chosen" : ink ? "Use ink cover" : "Use linen cover"}
      </button>
    </div>
  );
}

export default function SteppedExample() {
  const [chosen, setChosen] = useState<Cover | null>(null);
  const [value, setValue] = useState(50);

  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col gap-3 py-2">
      <CompareSlider
        value={value}
        onValueChange={setValue}
        step={25}
        largeStep={50}
        snap
        beforeLabel="Linen"
        afterLabel="Ink"
        aria-label="Cover comparison"
        className="aspect-[5/4] sm:aspect-[4/3]"
        before={<CoverLayer id="linen" chosen={chosen} onChoose={setChosen} align="start" covered={value === 0} />}
        after={<CoverLayer id="ink" chosen={chosen} onChoose={setChosen} align="end" covered={value === 100} />}
      />
      <p className="m-0 text-[12.5px] text-muted-foreground tabular-nums">
        Divider at {value}%{chosen && ` · ${chosen === "ink" ? "Ink" : "Linen"} cover chosen`}
      </p>
    </div>
  );
}
