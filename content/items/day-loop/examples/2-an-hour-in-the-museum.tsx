"use client";

import { DayLoop, type DayStop } from "@/components/ui/some-uiux/day-loop/day-loop";

export const title = "An hour in the museum";

const ROOMS: DayStop[] = [
  { id: "maps", name: "Maps", x: 92, y: 88, stay: 10 },
  { id: "clocks", name: "Clocks", x: 250, y: 100, stay: 12 },
  { id: "birds", name: "Birds", x: 452, y: 88, stay: 15 },
  { id: "glass", name: "Glass", x: 92, y: 236, stay: 8 },
  { id: "ships", name: "Ships", x: 452, y: 236, stay: 20 },
  { id: "cafe", name: "Café", x: 268, y: 196, stay: 20 },
];

function Floor() {
  return (
    <svg viewBox="0 0 560 360" fill="none">
      <path d="M20 20h520v300H20z" className="fill-card" />
      <path d="M330 320h210V20H20v300h210" className="stroke-[color-mix(in_oklab,var(--foreground)_34%,var(--card))]" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M168 20v74m0 48v94m0 48v36M20 162h70m46 0h32M364 20v60m0 48v104m0 48v40M364 162h84m46 0h46M168 142h72m48 0h76" className="stroke-[color-mix(in_oklab,var(--foreground)_20%,var(--card))]" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-5xl">
      <DayLoop
        home={{ name: "Entrance", x: 280, y: 306 }}
        stops={ROOMS}
        defaultValue={["ships", "birds", "clocks"]}
        start="16:00"
        end="17:00"
        pace={0.009}
        board={{ width: 560, height: 360 }}
        messages={{ plan: "Before it closes", back: "Out at {time}", leave: "Go in", home: "Way out", rest: "Other rooms", full: "To the minute" }}
      >
        <Floor />
      </DayLoop>
    </div>
  );
}
