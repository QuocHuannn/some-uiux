"use client";

import { Timescale, type TimescaleMark } from "@/components/ui/some-uiux/timescale/timescale";

export const title = "Vertical training plan";

const BLOCKS: Record<number, { name: string; detail: string }> = {
  1: { name: "Base", detail: "Four easy runs a week, all at a pace you could chat at. The long run starts at 12 km." },
  4: { name: "First step back", detail: "A third less distance so the legs catch up. Keep one short set of strides." },
  5: { name: "Build", detail: "Add a weekly tempo run of 20 minutes, then 30. The long run grows by 2 km a week." },
  8: { name: "Race rehearsal", detail: "A half-distance race on the Saturday, run at goal pace in the kit you will wear." },
  10: { name: "Peak", detail: "The longest run of the plan, 32 km, and the highest week at about 70 km." },
  11: { name: "Taper", detail: "Distance drops by half; keep a little pace so the legs stay sharp." },
  12: { name: "Race week", detail: "Two short jogs, early nights and a slow breakfast on the day." },
};

const MARKS: TimescaleMark[] = Array.from({ length: 12 }, (_, i) => {
  const week = i + 1;
  const block = BLOCKS[week];
  return {
    id: `w${week}`,
    sub: week,
    label: block ? block.name : <span className="sr-only">Week {week}</span>,
    content: block && <p className="text-[13.5px] leading-[21px] text-muted-foreground">{block.detail}</p>,
  };
});

export default function VerticalTrainingPlanExample() {
  return (
    <div className="mx-auto w-full max-w-[460px] py-4">
      <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
        <h3 className="text-[15px] font-semibold tracking-tight">Twelve weeks to the river marathon</h3>
        <p className="mt-0.5 mb-4 text-[13px] text-muted-foreground">You are in week 5.</p>
        <Timescale orientation="vertical" label="Training plan by week" heading={{ label: "Block", sub: "Week" }} marks={MARKS} current="w5" />
      </div>
    </div>
  );
}
