"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { CrossStitch, LAKE_HOUSE } from "@/components/ui/some-uiux/cross-stitch/cross-stitch";

export const title = "A stitch for every page";

const GOAL = 1000;

export default function StitchForEveryPageExample() {
  const [pages, setPages] = useState(620);
  return (
    <section aria-labelledby="reading-goal" className="mx-auto w-full max-w-[680px] rounded-2xl border bg-card p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h3 id="reading-goal" className="m-0 text-[18px] leading-snug font-semibold tracking-[-0.01em]">
            Winter reading, Lakeside Library
          </h3>
          <p className="m-0 mt-1 text-pretty text-[13.5px] text-muted-foreground">
            <span className="font-medium text-foreground tabular-nums">{pages.toLocaleString("en-US")}</span> of 1,000 pages. The house is finished when we are.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" aria-disabled={pages <= 0 || undefined} className="aria-disabled:opacity-50" onClick={() => setPages((p) => Math.max(0, p - 60))}>
            Take back 60
          </Button>
          <Button aria-disabled={pages >= GOAL || undefined} className="aria-disabled:opacity-50" onClick={() => setPages((p) => Math.min(GOAL, p + 60))}>
            Add 60 pages
          </Button>
        </div>
      </div>
      <CrossStitch pattern={LAKE_HOUSE} alt={`A house with a red roof by a lake under a full moon, ${Math.round((pages / GOAL) * 100)} percent sewn`} cloth="#1c2743" margin={3} progress={pages / GOAL} seconds={5} />
    </section>
  );
}
