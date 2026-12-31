"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { MoodSlider } from "@/components/ui/some-uiux/mood-slider/mood-slider";

export const title = "Mood Slider";
export const flush = true;

export default function MoodSliderExample() {
  const [mood, setMood] = useState<number | null>(3);
  const [sent, setSent] = useState(false);
  return (
    <div className="mx-auto flex min-h-[440px] w-full max-w-sm items-center px-3 py-8">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSent(true);
        }}
        className="flex w-full flex-col items-center rounded-2xl border bg-card p-5 text-card-foreground shadow-xs"
      >
        <MoodSlider
          label="How was your first week?"
          value={mood}
          onValueChange={(step) => {
            setMood(step);
            setSent(false);
          }}
        />
        <Button type="submit" size="lg" className="mt-4 w-full max-w-[232px]" disabled={mood === null}>
          Tell the team
        </Button>
        <p role="status" className="mt-2 min-h-5 text-center text-[13px] text-muted-foreground">
          {sent ? "Told. You can still change it." : "Only Mira and Jon read this."}
        </p>
      </form>
    </div>
  );
}
