"use client";

import { WordRotate } from "@/components/ui/some-uiux/text-animation/word-rotate";

export const title = "Chromatic";

export default function WordRotateChromaticExample() {
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col gap-3 px-6 py-14">
      <h3 className="text-[30px] leading-tight font-semibold tracking-[-0.03em] sm:text-[46px]">
        Notes that stay{" "}
        <WordRotate words={["searchable.", "private.", "yours."]} transition="chromatic" interval={2600} label="searchable, private and yours" />
      </h3>
      <p className="max-w-[38ch] text-[14px] text-muted-foreground">Each word is painted in from its start, led by a band of colour, then settles in the text colour.</p>
    </div>
  );
}
