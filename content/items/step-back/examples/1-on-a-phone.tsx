"use client";

import { StepBack, useStepBack, type StepBackScreen } from "@/components/ui/some-uiux/step-back/step-back";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "On a phone";
export const flush = true;

const STOPS = [
  { id: "coast", label: "The coast", km: 14, tone: "var(--chart-1)", text: "Flat, windy, and the café opens at eight. Keep the sea on your left.", steps: ["Harbour steps", "The two beaches", "Lighthouse"] },
  { id: "forest", label: "The forest", km: 19, tone: "var(--chart-3)", text: "Shade all day. The path splits after the bridge; both ways meet again.", steps: ["Saw mill", "Rope bridge", "Charcoal clearing", "Deer gate", "Hut, eight beds"] },
  { id: "pass", label: "The pass", km: 11, tone: "var(--chart-5)", text: "Short and steep. Start before the clouds do.", steps: ["Last water", "The saddle"] },
  { id: "valley", label: "The valley", km: 22, tone: "var(--chart-4)", text: "The long one, downhill. Trains home every hour.", steps: ["Stone barn", "Orchards", "Ferry", "Station"] },
];

function AllDays() {
  const { stepBack } = useStepBack();
  return (
    <Button size="lg" variant="secondary" onClick={stepBack}>
      All days
    </Button>
  );
}

const SCREENS: StepBackScreen[] = STOPS.map((s, i) => ({
  id: s.id,
  label: s.label,
  content: (
    <article className="flex min-h-full flex-col">
      <div className="flex h-48 shrink-0 items-end p-5" style={{ background: `linear-gradient(160deg, color-mix(in oklab, ${s.tone} 22%, var(--card)), color-mix(in oklab, ${s.tone} 62%, var(--card)))` }}>
        <p className="text-[60px] leading-none font-semibold tracking-tight tabular-nums">
          {s.km}
          <span className="ml-1.5 text-[20px]">km</span>
        </p>
      </div>
      <div className="flex flex-1 flex-col gap-5 p-5">
        <div>
          <p className="text-[13px] text-muted-foreground">Day {i + 1}</p>
          <h3 className="text-[24px] font-semibold tracking-tight">{s.label}</h3>
          <p className="mt-2 text-[15px] leading-relaxed text-pretty text-muted-foreground">{s.text}</p>
        </div>
        <ol className="grid gap-3">
          {s.steps.map((p) => (
            <li key={p} className="flex items-center gap-3 text-[15px]">
              <span aria-hidden="true" className="size-2 rounded-full" style={{ background: s.tone }} />
              {p}
            </li>
          ))}
        </ol>
        <div className="mt-auto grid pt-2">
          <AllDays />
        </div>
      </div>
    </article>
  ),
}));

export default function StepBackPhone() {
  return (
    <div className="flex justify-center px-4 py-8">
      <StepBack screens={SCREENS} label="All days" className="h-[38rem] w-full max-w-[330px] rounded-[2rem]" />
    </div>
  );
}
