"use client";

import { InlineObjectHeadline } from "@/components/ui/some-uiux/blocks/marketing/inline-object-headline";
import { Pan, Pot, Rice, Tomato } from "../art";

export const title = "End word swap";

export default function EndWordSwapExample() {
  return (
    <div className="flex w-full justify-center py-8 text-center">
      <InlineObjectHeadline
        as="h2"
        className="max-w-[14ch] text-4xl leading-[1.1] font-semibold tracking-[-0.03em] sm:text-5xl"
        parts={["Half a", { node: <Tomato />, label: "Tomato", tilt: 4 }, "tomato and some rice. Tonight it is"]}
        swap={{
          className: "text-primary",
          items: [
            { word: "risotto.", object: <Pot /> },
            { word: "shakshuka.", object: <Pan /> },
            { word: "fried rice.", object: <Rice /> },
          ],
        }}
      />
    </div>
  );
}
