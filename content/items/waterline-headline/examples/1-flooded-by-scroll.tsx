"use client";

import { WaterlineHeadline } from "@/components/ui/some-uiux/waterline-headline/waterline-headline";

export const title = "Flooded by the scroll";
export const flush = true;

const NOTES = [
  ["Monday", "The gauge at the old bridge read 1.2 m, the usual for April."],
  ["Wednesday", "Forty hours of rain. The path under the willows went first, then the lower field."],
  ["Friday", "2.9 m. The footbridge was closed at noon and the ferry stopped running."],
  ["Sunday", "It turned overnight. By lunch the bench was standing in the grass again."],
];

export default function FloodedByScrollExample() {
  return (
    <div tabIndex={0} role="region" aria-label="River diary" className="h-[30rem] overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
      <WaterlineHeadline as="h3" title="The week the river rose" scroll="rise" level={0.16} color="oklch(0.6 0.09 195)" titleClassName="max-w-[11ch] text-[clamp(2.75rem,9vw,5.5rem)] leading-[0.95]" className="px-6 pt-14 pb-24 sm:px-10" />
      <ol className="mx-auto grid max-w-[34rem] gap-7 px-6 py-14">
        {NOTES.map(([day, text]) => (
          <li key={day}>
            <p className="text-[13px] font-medium text-muted-foreground">{day}</p>
            <p className="mt-1 text-pretty text-[16px] leading-relaxed">{text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
