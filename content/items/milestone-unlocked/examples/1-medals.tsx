"use client";

import { MilestoneMedal, type MedalTier } from "@/components/ui/some-uiux/milestone-unlocked/milestone-unlocked";

export const title = "Medals";

const Star = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round">
    <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9Z" />
  </svg>
);

const EARNED: { tier: MedalTier; name: string }[] = [
  { tier: "bronze", name: "First week" },
  { tier: "silver", name: "First month" },
  { tier: "gold", name: "First season" },
  { tier: "accent", name: "Team pick" },
];
const LOCKED = [
  { name: "Half a year", progress: 0.68 },
  { name: "A full year", progress: 0.31 },
  { name: "Secret", progress: undefined },
];

export default function MedalsExample() {
  return (
    <div className="mx-auto grid w-full max-w-[560px] gap-6 p-6">
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {EARNED.map((m) => (
          <li key={m.name} className="grid justify-items-center gap-2 text-center">
            <MilestoneMedal icon={<Star />} tier={m.tier} size={64} />
            <span className="text-[12.5px] font-medium">{m.name}</span>
          </li>
        ))}
      </ul>
      <ul className="grid grid-cols-3 gap-4">
        {LOCKED.map((m) => (
          <li key={m.name} className="grid justify-items-center gap-2 text-center">
            <MilestoneMedal icon={<Star />} locked progress={m.progress} size={64} />
            <span className="text-[12.5px] text-muted-foreground">
              {m.name}
              {m.progress !== undefined && <span className="block tabular-nums">{Math.round(m.progress * 100)}% there</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
