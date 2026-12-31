"use client";

import { DayLoop, type DayStop } from "@/components/ui/some-uiux/day-loop/day-loop";

export const title = "Day Loop";

const HOME = { name: "Home", x: 268, y: 226 };

const STOPS: DayStop[] = [
  { id: "bakery", name: "Bakery", x: 112, y: 112, stay: 15 },
  { id: "library", name: "Library", x: 238, y: 74, stay: 40 },
  { id: "market", name: "Farmers market", x: 398, y: 92, stay: 45 },
  { id: "hardware", name: "Hardware shop", x: 484, y: 196, stay: 25 },
  { id: "pool", name: "Swimming pool", x: 436, y: 304, stay: 90 },
  { id: "gran", name: "Gran’s flat", x: 292, y: 342, stay: 60 },
  { id: "post", name: "Post office", x: 72, y: 214, stay: 10 },
  { id: "garden", name: "Allotment", x: 134, y: 332, stay: 75 },
];

/** The town: a river, a park and the streets between them. */
function Town() {
  return (
    <svg viewBox="0 0 560 420" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M330 420c-6-60 26-88 74-104s92-30 156-24v128Z" className="fill-[color-mix(in_oklab,var(--chart-3)_16%,transparent)]" />
      <path d="M44 300c30-26 84-40 128-22s38 62 14 96-108 34-138 8-34-56-4-82Z" className="fill-[color-mix(in_oklab,var(--chart-3)_16%,transparent)]" />
      <g className="stroke-[color-mix(in_oklab,var(--foreground)_9%,var(--card))]" strokeWidth="13">
        <path d="M-10 160c90-6 160 12 238 8S420 130 570 140" />
        <path d="M-10 262c100 12 190-6 300-2s170 6 280-14" />
        <path d="M172-10c-6 90 14 150 12 226s-8 130 4 214" />
        <path d="M330-10c8 90-6 170 4 240s12 80 8 200" />
        <path d="M462-10c-10 70 4 160 10 214s-8 100 2 226" />
      </g>
      <g className="stroke-[color-mix(in_oklab,var(--foreground)_6%,var(--card))]" strokeWidth="7">
        <path d="M-10 52c120 20 200-14 344-2s140 20 236 8M60 156c4 60-6 74 0 108M250 168c8 40 2 60 6 92M398 138c0 50 10 74 6 112M250 262c-4 60 6 100 0 168M-10 398c80-14 130-4 200 2" />
      </g>
      <path d="M-20 124C70 92 96 26 170 14S300 32 388 8s120-28 190-18" className="stroke-[color-mix(in_oklab,var(--chart-1)_20%,var(--card))]" strokeWidth="20" />
    </svg>
  );
}

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-5xl">
      <DayLoop home={HOME} stops={STOPS} defaultValue={["bakery", "library", "market", "pool"]} start="09:30" end="15:30" label="Saturday errands" messages={{ plan: "Saturday errands", back: "Home by {time}", home: "Back home", rest: "Another day" }}>
        <Town />
      </DayLoop>
    </div>
  );
}
