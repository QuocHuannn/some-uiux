"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { PhoneScrollStory, type PhoneScrollScene } from "@/components/ui/some-uiux/phone-scroll-story/phone-scroll-story";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Phone Scroll Story";
export const flush = true;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const SCREEN = "bg-[oklch(0.965_0.008_80)] text-[oklch(0.2_0.01_60)] dark:bg-[oklch(0.2_0.008_70)] dark:text-[oklch(0.95_0.006_80)]";
const CARD = "rounded-2xl bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgb(0_0_0/.05)] dark:bg-white/8";
const SUB = "text-[11.5px] text-[oklch(0.5_0.01_60)] dark:text-[oklch(0.72_0.01_80)]";

function Scan() {
  const items = [
    ["Spinach", "Use today", true],
    ["Eggs", "6 left", false],
    ["Lemon", "1", false],
    ["Parmesan", "About 80 g", false],
  ] as const;
  return (
    <div className={`size-full px-4 pt-14 ${SCREEN}`}>
      <p className={SUB}>Fridge, 18:41</p>
      <p className="mt-3 text-[19px] font-semibold tracking-tight">Found 9 things</p>
      <ul className="mt-3 flex flex-col gap-2">
        {items.map(([name, note, urgent]) => (
          <li key={name} className={`flex items-center justify-between ${CARD}`}>
            <span>
              <span className="block text-[13px] font-medium">{name}</span>
              <span className={SUB}>{note}</span>
            </span>
            <span aria-hidden="true" className={`size-2 rounded-full ${urgent ? "bg-[oklch(0.6_0.2_35)]" : "bg-black/15 dark:bg-white/20"}`} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Plan() {
  return (
    <div className={`size-full px-4 pt-14 ${SCREEN}`}>
      <p className={SUB}>Tonight, 2 plates</p>
      <p className="mt-3 text-[19px] leading-tight font-semibold tracking-tight">Spinach and lemon risotto</p>
      <div className={`mt-4 ${CARD}`}>
        <p className={SUB}>Uses</p>
        <p className="text-[13px] font-medium">Spinach, lemon, parmesan, rice</p>
        <p className={`mt-2.5 ${SUB}`}>Missing</p>
        <p className="text-[13px] font-medium">Stock cubes</p>
      </div>
      <div className={`mt-2.5 flex items-center justify-between ${CARD}`}>
        <span>
          <span className="block text-[13px] font-medium">35 minutes</span>
          <span className={SUB}>Most of it hands off</span>
        </span>
        <span aria-hidden="true" className="size-2 rounded-full bg-black/15 dark:bg-white/20" />
      </div>
    </div>
  );
}

function Cook() {
  return (
    <div className={`size-full px-4 pt-14 ${SCREEN}`}>
      <p className={SUB}>Cooking</p>
      <p className="mt-3 text-[19px] font-semibold tracking-tight">Step 3 of 5</p>
      <p className="mt-2 text-[14px] leading-snug">Add a ladle of stock and stir until it is gone.</p>
      <div className="mt-5 rounded-2xl bg-[oklch(0.22_0.01_60)] px-4 py-6 text-center text-white dark:bg-black/50">
        <p className="font-mono text-[34px] tracking-wider tabular-nums">04:12</p>
        <p className="mt-1 text-[11px] text-white/65">until the next ladle</p>
      </div>
    </div>
  );
}

const Aside = ({ step, title, body }: { step: number; title: string; body: string }) => (
  <div className="max-w-[340px]">
    <p className="text-[12px] font-medium tracking-[0.14em] text-muted-foreground uppercase">Step {step} of 3</p>
    <h3 className="mt-3 text-[28px] leading-[1.12] font-semibold tracking-tight text-balance text-foreground">{title}</h3>
    <p className="mt-3 text-[15.5px] leading-relaxed text-muted-foreground">{body}</p>
  </div>
);

const SCENES: PhoneScrollScene[] = [
  { id: "scan", label: "Scan", screen: <Scan />, aside: <Aside step={1} title="Open the fridge, take one photo." body="It names what it sees and what has to go first." /> },
  { id: "plan", label: "Plan", screen: <Plan />, aside: <Aside step={2} title="A dinner from what is there." body="One plan, the missing item flagged, the time it really takes." /> },
  { id: "cook", label: "Cook", screen: <Cook />, aside: <Aside step={3} title="Hands busy, it keeps time." body="Each step with its own timer, read out when you ask." /> },
];

export default function Example() {
  const scroller = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState<"left" | "right">("left");
  const [fan, setFan] = useState(true);
  const [scene, setScene] = useState("scan");
  return (
    <>
      <div ref={scroller} className="h-[640px] overflow-y-auto overscroll-contain bg-background">
        <div className="px-6 pt-16 pb-6 text-center">
          <h2 className="text-[34px] leading-tight font-semibold tracking-[-0.03em] text-foreground">Dinner from what you have</h2>
          <p className="mt-2 text-[14px] text-muted-foreground">Scroll inside this frame.</p>
        </div>
        <PhoneScrollStory
          key={fan ? "fan" : "plain"}
          root={scroller}
          viewHeight="640px"
          scenes={SCENES}
          fan={fan ? [<Plan key="plan" />, <Cook key="cook" />] : undefined}
          phoneSide={side}
          onSceneChange={(_, s) => setScene(s.id)}
        />
        <div className="h-24" />
      </div>
      <ExamplePanel>
        <p className="font-mono text-[12.5px] text-muted-foreground">onSceneChange: {scene}</p>
        <PanelControls>
          <PanelRow label="Phone side">
            <SegmentedControl aria-label="Phone side" size="sm" value={side} onValueChange={(v) => setSide(v as "left" | "right")} options={[{ value: "left", label: "Left" }, { value: "right", label: "Right" }]} />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" icon={fan ? <Check /> : undefined} className={fan ? PRESSED : UNPRESSED} aria-pressed={fan} onClick={() => setFan(!fan)}>
            Opening fan
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
