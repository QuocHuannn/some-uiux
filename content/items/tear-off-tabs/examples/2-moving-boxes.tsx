"use client";

import { useState } from "react";
import { TearOffTabs } from "@/components/ui/some-uiux/tear-off-tabs/tear-off-tabs";

export const title = "Moving boxes";
export const flush = true;

const later = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function MovingBoxesExample() {
  const [taken, setTaken] = useState<readonly number[]>([0, 1, 4]);
  return (
    <div className="mx-auto flex min-h-[520px] w-full max-w-sm items-start px-4 py-6 sm:py-10">
      <TearOffTabs
        title="Moving boxes, free"
        tab="5 boxes"
        places={6}
        taken={taken}
        takeLabel="Take five boxes"
        full="All thirty have found a home."
        mine={
          <>
            <p className="font-medium">Five boxes are yours</p>
            <p>Flat 9, any evening before the 20th.</p>
          </>
        }
        onReturn={null}
        onTake={async (tab) => {
          await later(700);
          // Somebody was quicker, the first time.
          if (taken.length === 3) {
            setTaken((t) => [...t, tab]);
            throw new Error("Somebody took that one a moment ago. There are more.");
          }
        }}
      >
        <p>Thirty of them, flat, hardly used. Take five at a time and pass them on when you have settled in.</p>
      </TearOffTabs>
    </div>
  );
}
