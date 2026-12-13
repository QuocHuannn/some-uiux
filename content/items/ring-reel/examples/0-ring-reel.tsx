"use client";

import { useMemo, useState, type ReactNode } from "react";
import { RingReel, type RingReelItem } from "@/components/ui/some-uiux/blocks/marketing/ring-reel";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ScaledScreen } from "@/components/ui/some-uiux/blocks/marketing/scroll-over-hero";
import { PanelSlotContext, ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit";
import { cn } from "@/lib/some-uiux/utils";
import AgentOpsDashboard from "../../dashboard-agent-ops/examples/0-agent-ops-dashboard";
import AgentOpsTemplate from "../../template-agent-ops/examples/0-agent-ops-template";
import KanbanBoard from "../../kanban-board/examples/0-kanban-board";
import AgentGlobe from "../../agent-globe/examples/0-agent-activity-globe";
import PricingPlans from "../../pricing-plans/examples/0-pricing-plans";
import ChangelogTimeline from "../../changelog-timeline/examples/0-changelog-timeline";
import HelpCenter from "../../help-center/examples/0-help-center";
import ScreenChat from "../../screen-chat/examples/0-screen-chat";

export const title = "Ring Reel";
export const flush = true;

/** A real component preview, rendered at page size and scaled down to fill the card. */
function Mini({ children }: { children: ReactNode }) {
  return (
    <PanelSlotContext.Provider value={null}>
      <ScaledScreen width={1020} height={750}>
        {children}
      </ScaledScreen>
    </PanelSlotContext.Provider>
  );
}

const SCREENS: RingReelItem[] = [
  { id: "ops", label: "Agent ops dashboard", caption: "Agent ops dashboard", content: <Mini><AgentOpsDashboard /></Mini> },
  { id: "tpl", label: "Agent ops template", caption: "Agent ops template", content: <Mini><AgentOpsTemplate /></Mini> },
  { id: "kanban", label: "Kanban board", caption: "Kanban board", content: <Mini><KanbanBoard /></Mini> },
  { id: "globe", label: "Agent activity globe", caption: "Agent activity globe", content: <Mini><div className="grid size-full place-items-center p-10"><AgentGlobe /></div></Mini> },
  { id: "plans", label: "Pricing plans", caption: "Pricing plans", content: <Mini><PricingPlans /></Mini> },
  { id: "log", label: "Changelog timeline", caption: "Changelog timeline", content: <Mini><ChangelogTimeline /></Mini> },
  { id: "help", label: "Help center", caption: "Help center", content: <Mini><HelpCenter /></Mini> },
  { id: "chat", label: "Chat screen", caption: "Chat screen", content: <Mini><ScreenChat /></Mini> },
];

const STEPS: [string, string][] = [
  ["Plan", "Break the goal into steps before any tool runs."],
  ["Ask", "Pause for a person when the next step is risky."],
  ["Run", "Call tools with the budget and the time left in view."],
  ["Check", "Compare the result with the goal, not the last step."],
  ["Hand off", "Pass context to the next agent in one message."],
  ["Learn", "Keep what worked for the next run."],
];
const TEXTS: RingReelItem[] = STEPS.map(([t, d], i) => ({
  id: t,
  label: t,
  content: (
    <div className="flex h-full flex-col justify-between p-5">
      <span className="font-mono text-[12px] tabular-nums text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
      <div className="flex flex-col gap-1.5">
        <span className="text-xl font-semibold tracking-tight">{t}</span>
        <span className="text-[13.5px] leading-relaxed text-muted-foreground">{d}</span>
      </div>
    </div>
  ),
}));

export default function Example() {
  const [cards, setCards] = useState("screens");
  const [back, setBack] = useState(0.55);
  const [spread, setSpread] = useState(1);
  const [depth, setDepth] = useState(0.3);
  const [auto, setAuto] = useState(true);
  const screens = cards === "screens";
  const items = useMemo(() => (screens ? SCREENS : TEXTS), [screens]);
  const slider = (label: string, v: number, set: (n: number) => void, min: number, max: number, step: number) => (
    <PanelRow label={label}>
      <div className="-my-px flex items-center gap-2.5">
        <div className="w-32 sm:w-40">
          <Slider size="sm" aria-label={label} value={v} onValueChange={set} min={min} max={max} step={step} />
        </div>
        <span className="w-10 font-mono text-[12px] leading-none tabular-nums text-muted-foreground">{v}</span>
      </div>
    </PanelRow>
  );
  return (
    <>
      <div className="px-3 py-8 sm:px-6 sm:pt-[41px] sm:pb-10">
        <RingReel
          key={cards}
          items={items}
          label={screens ? "Screens for AI products" : "How an agent run goes"}
          centerLabel={screens ? "Screens for AI products" : undefined}
          cardWidth={screens ? 340 : 240}
          cardHeight={screens ? 250 : 300}
          minScale={back}
          spread={spread}
          radiusRatio={depth}
          autoplay={auto}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Cards">
            <SegmentedControl size="sm" aria-label="Cards" value={cards} onValueChange={setCards} options={[{ value: "screens", label: "Screens" }, { value: "text", label: "Text" }]} />
          </PanelRow>
          {slider("Back scale", back, setBack, 0.3, 1, 0.05)}
          {slider("Spread", spread, setSpread, 0.5, 1, 0.05)}
          {slider("Depth", depth, setDepth, 0.1, 0.6, 0.05)}
        </PanelControls>
        <div className="flex">
          <button
            type="button"
            aria-pressed={auto}
            onClick={() => setAuto((v) => !v)}
            className={cn("inline-flex h-7 items-center gap-1.5 rounded-lg border border-border pr-2.5 text-[13px] font-medium", auto ? `${PRESSED} pl-[5.5px]` : "pl-2.5")}
          >
            {auto && <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5"><path d="M3.5 8.5l3 3 6-7" /></svg>}
            Autoplay
          </button>
        </div>
      </ExamplePanel>
    </>
  );
}
