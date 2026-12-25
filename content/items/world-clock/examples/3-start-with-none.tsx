"use client";

import { WorldClock } from "@/components/ui/some-uiux/world-clock/world-clock";

export const title = "Start with none";
export const flush = true;

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-3xl p-3 sm:p-6">
      <WorldClock />
    </div>
  );
}
