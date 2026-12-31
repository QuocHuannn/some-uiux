"use client";

import { FoggedPane } from "@/components/ui/some-uiux/fogged-pane/fogged-pane";

export const title = "Fogged Pane";
export const flush = true;

/** "hello", as one would write it on a cold window. */
const HELLO = {
  width: 236,
  height: 104,
  path: "M12 12 C10 40 11 66 13 92 M12 66 C18 46 44 44 45 64 C46 74 44 84 46 92 M64 70 C76 72 96 70 97 62 C97 46 70 44 65 66 C62 88 82 98 100 84 M120 10 C117 38 116 64 119 82 C121 92 128 94 135 88 M152 8 C149 36 148 62 151 82 C153 92 160 94 167 88 M204 48 C182 44 174 66 180 80 C188 98 218 96 224 74 C228 56 216 47 200 50",
};

export default function FoggedPaneExample() {
  return (
    <div className="mx-auto w-full max-w-[560px] px-5 py-8 sm:py-10">
      <FoggedPane
        label="The harbour, seen from the breakfast room"
        doodle={HELLO}
        footer={
          <p>
            <span className="font-medium text-foreground">07:10.</span> Two degrees outside.
          </p>
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/demo/workspace/harbour-morning.webp" alt="Wooden sailing boats moored along a stone quay in the morning mist" className="aspect-[3/2] w-full object-cover" />
      </FoggedPane>
    </div>
  );
}
