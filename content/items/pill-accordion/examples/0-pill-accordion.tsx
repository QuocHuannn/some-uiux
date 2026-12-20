"use client";

import { useId, useState } from "react";
import { PillAccordion, type PillAccordionItem } from "@/components/ui/some-uiux/pill-accordion/pill-accordion";

export const title = "Pill Accordion";
export const flush = true;

type Palette = { top: string; low: string; sun: string; far: string; mid: string; near: string };

const START: Palette = { top: "oklch(0.78 0.06 240)", low: "oklch(0.93 0.04 80)", sun: "oklch(0.97 0.05 95)", far: "oklch(0.7 0.05 250)", mid: "oklch(0.55 0.06 245)", near: "oklch(0.38 0.05 240)" };

const STOPS: { id: string; label: string; text: string; palette: Palette }[] = [
  {
    id: "saddle",
    label: "Lake Saddle",
    text: "The trail leaves the car park through pines and reaches a still lake after ninety minutes. Fill your bottles here; there is no more water until the hut.",
    palette: { top: "oklch(0.72 0.08 220)", low: "oklch(0.9 0.05 190)", sun: "oklch(0.97 0.04 100)", far: "oklch(0.66 0.06 200)", mid: "oklch(0.5 0.07 180)", near: "oklch(0.34 0.06 170)" },
  },
  {
    id: "larch",
    label: "Larch Ridge",
    text: "A long, gentle ridge of golden larches. In October the needles drop and cover the path; it is the best stretch of the walk for photographs.",
    palette: { top: "oklch(0.75 0.09 70)", low: "oklch(0.92 0.07 90)", sun: "oklch(0.97 0.08 95)", far: "oklch(0.7 0.08 60)", mid: "oklch(0.55 0.11 55)", near: "oklch(0.38 0.08 45)" },
  },
  {
    id: "scree",
    label: "The Long Scree",
    text: "Loose stones for forty minutes. Keep to the cairns, leave space between you and the person ahead, and do not run down it on the way back.",
    palette: { top: "oklch(0.62 0.03 260)", low: "oklch(0.86 0.02 250)", sun: "oklch(0.95 0.02 90)", far: "oklch(0.6 0.02 260)", mid: "oklch(0.46 0.02 260)", near: "oklch(0.32 0.02 260)" },
  },
  {
    id: "hut",
    label: "Blue Hour Hut",
    text: "Twenty-four bunks, soup until eight and lights out at ten. Book a bed a week ahead in summer; the warden keeps two spare for bad weather.",
    palette: { top: "oklch(0.36 0.08 275)", low: "oklch(0.62 0.1 320)", sun: "oklch(0.88 0.08 60)", far: "oklch(0.42 0.08 290)", mid: "oklch(0.32 0.07 280)", near: "oklch(0.22 0.05 270)" },
  },
  {
    id: "cairn",
    label: "Summit Cairn",
    text: "Start at five to see the sunrise from the top. On a clear morning you can count four lakes and, far to the south, the snow on the next range.",
    palette: { top: "oklch(0.7 0.11 30)", low: "oklch(0.9 0.08 70)", sun: "oklch(0.98 0.06 95)", far: "oklch(0.66 0.08 20)", mid: "oklch(0.5 0.09 15)", near: "oklch(0.34 0.07 10)" },
  },
];

const ITEMS: PillAccordionItem[] = STOPS.map((s) => ({
  id: s.id,
  label: s.label,
  content: (
    <p>
      <span className="font-medium">{s.label}.</span> {s.text}
    </p>
  ),
}));

function Scene({ palette, shown }: { palette: Palette; shown: boolean }) {
  // Several scenes share the page (and the docs page renders examples twice), so the gradient id is per copy.
  const sky = useId();
  return (
    <svg aria-hidden viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className={`absolute inset-0 -z-10 size-full transition-opacity duration-500 ease-in-out motion-reduce:transition-none ${shown ? "opacity-100" : "opacity-0"}`}>
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={palette.top} />
          <stop offset="0.75" stopColor={palette.low} />
        </linearGradient>
      </defs>
      <rect width="800" height="600" fill={`url(#${sky})`} />
      <circle cx="600" cy="230" r="70" fill={palette.sun} opacity="0.3" />
      <circle cx="600" cy="230" r="42" fill={palette.sun} />
      <path d="M0 360 Q60 330 120 290 T210 320 Q270 270 330 230 T450 315 Q500 280 560 255 T680 320 Q740 290 800 275 V600 H0Z" fill={palette.far} />
      <path d="M0 430 Q50 400 90 385 T200 415 Q250 380 300 355 T420 425 Q470 400 520 385 T640 435 Q700 405 760 392 L800 405 V600 H0Z" fill={palette.mid} />
      <path d="M0 505 Q70 470 140 455 T260 495 Q320 480 380 472 T520 515 Q580 490 650 475 T800 505 V600 H0Z" fill={palette.near} />
    </svg>
  );
}

export default function PillAccordionExample() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="relative isolate flex min-h-[560px] items-center overflow-hidden px-4 py-10 sm:min-h-[600px] sm:px-10">
      <Scene palette={START} shown={open === null} />
      {STOPS.map((s) => (
        <Scene key={s.id} palette={s.palette} shown={open === s.id} />
      ))}
      <PillAccordion label="Stops on the hut walk" previousLabel="Previous stop" nextLabel="Next stop" closeLabel="Back to all stops" items={ITEMS} value={open} onValueChange={setOpen} />
    </div>
  );
}
