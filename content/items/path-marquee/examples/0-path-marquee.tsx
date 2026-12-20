"use client";

import { useState } from "react";
import { PathMarquee, type PathMarqueeShape } from "@/components/ui/some-uiux/path-marquee/path-marquee";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Path Marquee";
export const flush = true;

const GOODS = [
  { name: "Cedar pencils", note: "Set of six", src: "/demo/stationery/cedar-pencils.webp" },
  { name: "Night-blue ink", note: "30 ml bottle", src: "/demo/stationery/ink-bottle.webp" },
  { name: "Field notebook", note: "Dot grid, A5", src: "/demo/stationery/notebook.webp" },
  { name: "Steel nib pen", note: "Medium nib", src: "/demo/stationery/fountain-pen.webp" },
  { name: "Paper tape", note: "Three rolls", src: "/demo/stationery/washi-tape.webp" },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

export default function PathMarqueeExample() {
  const [shape, setShape] = useState<PathMarqueeShape>("wave");
  const [rotate, setRotate] = useState(true);
  const [showPath, setShowPath] = useState(true);
  const toggles = [
    { label: "Turn with the curve", on: rotate, set: setRotate },
    { label: "Show the curve", on: showPath, set: setShowPath },
  ];

  return (
    <>
      <div className="px-4 pb-10 pt-6 sm:px-8">
        <PathMarquee shape={shape} gap={28} rotate={rotate} showPath={showPath} depth={shape === "oval"} list label="Desk shop picks" controlsLabel="desk shop picks" className="mx-auto max-w-3xl">
          {GOODS.map((g) => (
            <a
              key={g.name}
              href={`#${g.name.toLowerCase().replace(/\s+/g, "-")}`}
              className={cn(focusRing, "flex w-[112px] flex-col gap-2 rounded-xl sm:w-[132px] border bg-card p-2 text-left shadow-sm transition-colors hover:bg-muted")}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.src} alt="" width={116} height={84} className="h-[68px] w-full rounded-lg sm:h-[84px] bg-muted object-cover" draggable={false} />
              <span className="flex flex-col px-1 pb-0.5">
                <span className="truncate text-[13px] font-medium text-foreground">{g.name}</span>
                <span className="truncate text-[12px] text-muted-foreground">{g.note}</span>
              </span>
            </a>
          ))}
        </PathMarquee>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Shape">
            <SegmentedControl
              aria-label="Shape"
              size="sm"
              value={shape}
              onValueChange={(v) => setShape(v as PathMarqueeShape)}
              options={[
                { value: "wave", label: "Wave" },
                { value: "arc", label: "Arc" },
                { value: "oval", label: "Oval" },
              ]}
            />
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
