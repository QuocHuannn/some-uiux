"use client";

import { TearOffTabs } from "@/components/ui/some-uiux/tear-off-tabs/tear-off-tabs";

export const title = "A lift to the match";
export const flush = true;

const later = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function ALiftToTheMatchExample() {
  return (
    <div className="mx-auto flex min-h-[520px] w-full max-w-sm items-start px-4 py-6 sm:py-10">
      <TearOffTabs
        title="Bus to the away match"
        tab="Seat, Sat 11:15"
        places={12}
        taken={[0, 2, 3, 6, 9]}
        takeLabel="Take a seat"
        returnLabel="Give the seat back"
        mine={
          <>
            <p className="font-medium">One seat, Saturday 11:15</p>
            <p>Behind the library. Bring the $6 in coins.</p>
          </>
        }
        full="The bus is full. Ask Dev about the second one."
        onTake={() => later(500)}
        onReturn={() => later(500)}
      >
        <p>We leave from behind the library at 11:15 and are back by seven, win or lose.</p>
      </TearOffTabs>
    </div>
  );
}
