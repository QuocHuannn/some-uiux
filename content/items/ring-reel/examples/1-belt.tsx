"use client";

import { RingReel, type RingReelItem } from "@/components/ui/some-uiux/blocks/marketing/ring-reel";

export const title = "Belt";
export const flush = true;

// Warm paper tiles of a meal planner; light and dark tints are set per tile.
const TILES: { id: string; kicker: string; text: string; tone: string }[] = [
  { id: "week", kicker: "This week", text: "5 dinners", tone: "bg-[oklch(0.9_0.03_75)] text-[oklch(0.25_0.02_60)] dark:bg-[oklch(0.36_0.03_70)] dark:text-[oklch(0.95_0.01_80)]" },
  { id: "guests", kicker: "Guests", text: "Sat, 6 people", tone: "bg-[oklch(0.9_0.035_250)] text-[oklch(0.25_0.03_255)] dark:bg-[oklch(0.35_0.04_255)] dark:text-[oklch(0.95_0.01_250)]" },
  { id: "left", kicker: "Leftovers", text: "2 boxes", tone: "bg-[oklch(0.93_0.03_70)] text-[oklch(0.28_0.03_60)] dark:bg-[oklch(0.38_0.03_65)] dark:text-[oklch(0.95_0.01_80)]" },
  { id: "timer", kicker: "Timer", text: "04:12", tone: "bg-[oklch(0.22_0.01_70)] text-[oklch(0.96_0.01_80)] dark:bg-[oklch(0.16_0.01_70)]" },
  { id: "use", kicker: "Use first", text: "Spinach, 1 day", tone: "bg-[oklch(0.91_0.04_135)] text-[oklch(0.27_0.04_140)] dark:bg-[oklch(0.36_0.05_140)] dark:text-[oklch(0.95_0.02_130)]" },
  { id: "buy", kicker: "To buy", text: "Stock cubes", tone: "bg-[oklch(0.84_0.08_45)] text-[oklch(0.27_0.05_40)] dark:bg-[oklch(0.45_0.09_40)] dark:text-[oklch(0.96_0.02_50)]" },
  { id: "tonight", kicker: "Tonight", text: "Lemon risotto", tone: "bg-[oklch(0.91_0.07_95)] text-[oklch(0.28_0.04_90)] dark:bg-[oklch(0.42_0.07_95)] dark:text-[oklch(0.96_0.03_95)]" },
];

const ITEMS: RingReelItem[] = TILES.map((t) => ({
  id: t.id,
  label: `${t.kicker}: ${t.text}`,
  content: (
    <div className={`flex size-full flex-col justify-between p-4 ${t.tone}`}>
      <span className="text-[13px] opacity-75">{t.kicker}</span>
      <span className="text-[19px] font-semibold leading-tight tracking-tight">{t.text}</span>
    </div>
  ),
}));

/** The phone the belt passes behind: a home screen of four tiles. */
function Phone() {
  return (
    <div aria-hidden="true" className="h-[390px] w-[190px] rounded-[44px] border-[9px] border-[oklch(0.16_0_0)] bg-[oklch(0.97_0.008_75)] p-3 pt-9 shadow-[0_30px_60px_-30px_oklch(0_0_0/0.45)] dark:border-[oklch(0.08_0_0)] dark:bg-[oklch(0.22_0.008_70)] sm:h-[400px] sm:w-[200px]">
      <div className="grid grid-cols-2 gap-2">
        {TILES.slice(3).map((t) => (
          <div key={t.id} className={`flex h-[70px] flex-col gap-1 rounded-[14px] px-2.5 py-2 ${t.tone}`}>
            <span className="text-[10.5px] opacity-75">{t.kicker}</span>
            <span className="text-[11.5px] font-semibold leading-tight">{t.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Example() {
  return (
    <div className="px-3 py-8 sm:px-6 sm:pt-[41px] sm:pb-10">
      <RingReel shape="belt" behind={<Phone />} items={ITEMS} label="Meal planner screens" cardWidth={150} cardHeight={150} minScale={0.62} spread={0.95} radiusRatio={0.3} />
    </div>
  );
}
