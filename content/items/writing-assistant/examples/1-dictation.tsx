"use client";

import { WritingAssistant } from "@/components/ui/some-uiux/writing-assistant/writing-assistant";

export const title = "Dictation";

export default function Example() {
  return (
    <div className="grid place-items-center px-4 py-8">
      <WritingAssistant speech="simulate" greeting="Tap the mic and say what you want to write. Here, a sample take stands in for your voice." />
    </div>
  );
}
