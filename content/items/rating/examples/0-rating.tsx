"use client";

import { useState } from "react";
import { Rating } from "@/components/ui/some-uiux/rating/rating";

export const title = "Rating";

const WORDS = ["Not useful", "Weak", "Okay", "Good", "Spot on"];

export default function RatingExample() {
  const [answer, setAnswer] = useState(4);
  const [quality, setQuality] = useState(3.5);

  return (
    <div className="grid gap-x-10 gap-y-7 px-[18px] pt-[17px] pb-4 sm:grid-cols-2">
      <div className="flex flex-col items-start gap-2">
        <span id="rating-answer" className="text-[13px] font-medium">
          How was this answer?
        </span>
        <Rating aria-labelledby="rating-answer" value={answer} onValueChange={setAnswer} labels={WORDS} showLabel size="lg" />
        <p className="text-[12px] text-muted-foreground">Press the picked star again, or Delete, to clear it.</p>
      </div>

      <div className="flex flex-col items-start gap-2">
        <span id="rating-quality" className="text-[13px] font-medium">
          Model quality
        </span>
        <Rating aria-labelledby="rating-quality" value={quality} onValueChange={setQuality} step={0.5} showLabel />
        <p className="text-[12px] text-muted-foreground">Half stars: point at the left half of a star.</p>
      </div>

      <div className="flex flex-col items-start gap-2">
        <span className="text-[13px] font-medium">Average from your team</span>
        <span className="flex items-center gap-2">
          <Rating readOnly value={4.3} size="sm" aria-label="Team average" />
          <span className="text-[12.5px] text-muted-foreground tabular-nums">4.3 · 128 reviews</span>
        </span>
      </div>

      <div className="flex flex-col items-start gap-2">
        <span id="rating-locked" className="text-[13px] font-medium text-muted-foreground">
          Locked after submit
        </span>
        <Rating aria-labelledby="rating-locked" defaultValue={2} disabled />
      </div>
    </div>
  );
}
