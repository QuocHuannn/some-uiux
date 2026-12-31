"use client";

import { useState, type CSSProperties } from "react";
import { MoodSlider } from "@/components/ui/some-uiux/mood-slider/mood-slider";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "A week at a glance";
export const flush = true;

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const WORDS = ["Heavy", "Slow", "Steady", "Light", "Flying"];
const COLOURS = { "--su-mood-low": "#a9a3d8", "--su-mood-mid": "#e9e2f0", "--su-mood-high": "#7fd6b2" } as CSSProperties;

export default function AWeekAtAGlanceExample() {
  const [day, setDay] = useState("Wed");
  const [week, setWeek] = useState<Record<string, number | null>>({ Mon: 1, Tue: 2, Wed: 4, Thu: null, Fri: null });
  return (
    <div style={COLOURS} className="mx-auto flex w-full max-w-sm flex-col items-center gap-6 px-3 py-8">
      <SegmentedControl aria-label="Day" value={day} onValueChange={setDay} options={DAYS.map((d) => ({ value: d, label: d }))} />
      <MoodSlider label={`Training on ${day}`} hideLabel size={120} moods={WORDS} value={week[day] ?? null} onValueChange={(step) => setWeek((w) => ({ ...w, [day]: step }))} />
      <p className="text-center text-[13px] text-pretty text-muted-foreground">{DAYS.filter((d) => week[d] !== null).map((d) => `${d} ${WORDS[week[d]!]!.toLowerCase()}`).join(", ")}</p>
    </div>
  );
}
