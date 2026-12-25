"use client";

import { useState } from "react";
import { ElasticSlider } from "@/components/ui/some-uiux/elastic-slider/elastic-slider";

export const title = "Vertical";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Quiet = () => (
  <svg {...S}>
    <path d="M4 6v4h2.5L10 13V3L6.5 6z" />
  </svg>
);
const Loud = () => (
  <svg {...S}>
    <path d="M2 6v4h2.5L8 13V3L4.5 6z" />
    <path d="M10.5 6a2.5 2.5 0 0 1 0 4M12 4a5 5 0 0 1 0 8" />
  </svg>
);
const Cool = () => (
  <svg {...S}>
    <path d="M8 2v12M2.8 5l10.4 6M13.2 5 2.8 11" />
  </svg>
);
const Warm = () => (
  <svg {...S}>
    <circle cx="8" cy="8" r="2.75" />
    <path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1 1M11.4 11.4l1 1M12.4 3.6l-1 1M4.6 11.4l-1 1" />
  </svg>
);

const speed = (v: number) => `${Number(v.toFixed(2))}×`;

export default function VerticalElasticSliderExample() {
  const [volume, setVolume] = useState(55);
  return (
    <div className="flex justify-center px-4 py-10">
      <section aria-label="Reading room" className="flex items-end justify-center gap-6 rounded-2xl border bg-card px-5 py-6 sm:gap-10 sm:px-8">
        <ElasticSlider orientation="vertical" label="Volume" value={volume} onValueChange={setVolume} formatValue={(v) => `${v}%`} startIcon={<Quiet />} endIcon={<Loud />} />
        <ElasticSlider orientation="vertical" label="Speed" defaultValue={1} min={0.5} max={2} step={0.05} largeStep={0.25} length={228} marks={[0.5, 1, 1.5, 2].map((value) => ({ value, label: speed(value) }))} formatValue={speed} />
        <ElasticSlider orientation="vertical" label="Light" defaultValue={2700} min={2200} max={6500} step={100} formatValue={(v) => `${v} K`} startIcon={<Warm />} endIcon={<Cool />} />
      </section>
    </div>
  );
}
