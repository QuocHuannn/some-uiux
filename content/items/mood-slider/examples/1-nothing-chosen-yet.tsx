"use client";

import { MoodSlider } from "@/components/ui/some-uiux/mood-slider/mood-slider";

export const title = "Nothing chosen yet";
export const flush = true;

export default function NothingChosenYetExample() {
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-10 px-3 py-10 sm:grid-cols-2 sm:gap-4">
      <div className="flex justify-center">
        <MoodSlider label="How did you sleep?" moods={["Hardly", "Badly", "So-so", "Well", "Like a stone"]} />
      </div>
      <div className="flex justify-center">
        <MoodSlider label="How is the soup?" moods={["Send it back", "It is fine", "Another bowl"]} prompt="Pull a corner of the mouth" />
      </div>
    </div>
  );
}
