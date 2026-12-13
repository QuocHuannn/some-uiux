"use client";

import { useState } from "react";
import { Marquee, type MarqueeSpeed } from "@/components/ui/some-uiux/marquee/marquee";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Marquee";
export const flush = true;

const QUOTES = [
  { quote: "We moved our support replies to drafts a person approves. The queue is half what it was.", name: "Maya Okafor", role: "Head of Operations, Harbor Lane Studio", src: "/demo/avatars/maya-okafor.svg" },
  { quote: "The approval card made our agents safe to ship. Nobody has to read a log to see what they did.", name: "Theo Lindqvist", role: "Founder, Quillmill", src: "/demo/avatars/theo-lindqvist.svg" },
  { quote: "Our run history finally reads like a story. Product and support look at the same screen.", name: "Priya Raman", role: "Engineering Lead, Northwind Labs", src: "/demo/avatars/priya-raman.svg" },
  { quote: "Setup took an afternoon. The components match our design system without a fight.", name: "Jonas Weber", role: "Design Engineer, Fieldnote", src: "/demo/avatars/jonas-berg.svg" },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

export default function MarqueeExample() {
  const [speed, setSpeed] = useState<MarqueeSpeed>("normal");
  const [gap, setGap] = useState(16);
  const [reverse, setReverse] = useState(false);
  const [pauseOnHover, setPauseOnHover] = useState(true);
  const [fade, setFade] = useState(true);
  const toggles = [
    { label: "Reverse", on: reverse, set: setReverse },
    { label: "Pause on hover", on: pauseOnHover, set: setPauseOnHover },
    { label: "Fade edges", on: fade, set: setFade },
  ];

  return (
    <>
      <div className="px-8 pb-[47px] pt-12">
        <Marquee speed={speed} gap={gap} reverse={reverse} pauseOnHover={pauseOnHover} fade={fade} list label="Customer quotes" controlsLabel="quotes">
          {QUOTES.map((q) => (
            <figure key={q.name} className="flex w-[320px] flex-col gap-4 rounded-2xl border bg-card p-5">
              <blockquote className="text-pretty text-[14px] leading-6 text-foreground">{q.quote}</blockquote>
              <figcaption className="flex items-center gap-3">
                <Avatar label={q.name} size="md" shape="circle" src={q.src} />
                <span className="flex min-w-0 flex-col">
                  <span className="text-[13px] font-medium text-foreground">{q.name}</span>
                  <span className="truncate text-[12px] text-muted-foreground">{q.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </Marquee>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Speed">
            <SegmentedControl
              aria-label="Speed"
              size="sm"
              value={speed}
              onValueChange={(v) => setSpeed(v as MarqueeSpeed)}
              options={[
                { value: "slow", label: "Slow" },
                { value: "normal", label: "Normal" },
                { value: "fast", label: "Fast" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Gap">
            <span className="flex items-center gap-2.5 -my-px">
              <Slider aria-label="Gap" size="sm" className="w-[160px]" min={0} max={48} step={4} value={gap} onValueChange={setGap} formatValue={(v) => `${v}px`} />
              <span className="text-[12.5px] tabular-nums text-muted-foreground">{gap}px</span>
            </span>
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-2">
          {toggles.map((t) => (
            <Button key={t.label} variant="secondary" size="sm" aria-pressed={t.on} icon={t.on ? <Check /> : undefined} className={t.on ? `${PRESSED} gap-1 [&_svg]:size-3` : UNPRESSED} onClick={() => t.set(!t.on)}>
              {t.label}
            </Button>
          ))}
        </div>
      </ExamplePanel>
    </>
  );
}
