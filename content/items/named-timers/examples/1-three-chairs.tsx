"use client";

import { NamedTimers } from "@/components/ui/some-uiux/named-timers/named-timers";

export const title = "Three chairs";
export const flush = true;

export default function ThreeChairsExample() {
  return (
    <div className="mx-auto flex min-h-[480px] w-full max-w-lg items-start px-3 py-6 sm:py-10">
      <NamedTimers
        title="Colour, by chair"
        storageKey="su:timers-salon"
        presets={[
          { label: "Toner", minutes: 8 },
          { label: "Gloss", minutes: 15 },
          { label: "Full colour", minutes: 35 },
        ]}
        defaultTimers={[
          { label: "Chair 1, Mrs Adeyemi", minutes: 35, gone: 34.6 },
          { label: "Chair 2, Joan", minutes: 8, gone: 2 },
          { label: "Chair 3, Priya, roots only", minutes: 25, gone: 11 },
        ]}
        extra={5}
        namePlaceholder="Chair and name"
      />
    </div>
  );
}
