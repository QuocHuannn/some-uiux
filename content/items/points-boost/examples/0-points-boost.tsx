"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { PointsBoost, useMinuteClock } from "@/components/ui/some-uiux/points-boost/points-boost";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Points Boost";
export const flush = true;

const H = 3_600_000;

/** 9:00 AM on the next Saturday after `t`'s day, in the reader's zone, so a "weekend" bonus really starts on one. */
function nextSaturday(t: number) {
  const d = new Date(t);
  const ahead = (6 - d.getDay() + 7) % 7 || 7;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + ahead, 9).getTime();
}
const CLOCKS = [
  { value: "live", label: "Live" },
  { value: "before", label: "Before" },
  { value: "during", label: "During" },
  { value: "after", label: "After" },
];

export default function PointsBoostExample() {
  // The boost is placed around the moment the page opened, read after mount so the server render matches.
  const first = useMinuteClock();
  const [base, setBase] = useState<number | null>(null);
  if (base === null && first !== null) setBase(Math.floor(first / H) * H);
  const [clock, setClock] = useState("live");
  const [shown, setShown] = useState(true);
  const again = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [focusAfter, setFocusAfter] = useState<"again" | "card" | null>(null);
  useEffect(() => {
    if (focusAfter === "again") again.current?.focus();
    if (focusAfter === "card") card.current?.querySelector<HTMLElement>("button, a")?.focus();
  }, [focusAfter]);

  // Live: started an hour ago, ends in five. The other clocks look at a fixed moment of a weekend-long boost.
  const live = clock === "live";
  const start = base === null ? undefined : new Date(live ? base - H : base + 26 * H);
  const end = base === null ? undefined : new Date(live ? base + 5 * H : base + 26 * H + 60 * H);
  const now = base === null || live ? undefined : clock === "before" ? base + 2 * H : clock === "during" ? base + 26 * H + 20 * H : base + 26 * H + 62 * H;
  // Saturday 9:00 AM to Sunday 9:00 PM.
  const weekend = base === null ? null : nextSaturday(base);

  return (
    <div className="mx-auto grid w-full max-w-[560px] gap-3 px-4 py-8">
      <div ref={card} className="min-h-[86px]">
        {shown ? (
          <PointsBoost
            multiplier={2}
            title="Double points on practice"
            description="Every exercise you finish counts twice."
            start={start}
            end={end}
            now={now}
            action={{ label: "Practise now", onClick: () => {} }}
            onDismiss={() => {
              setShown(false);
              setFocusAfter("again");
            }}
          />
        ) : (
          <div className="grid min-h-[86px] place-items-center rounded-xl border border-dashed border-border text-[12.5px] text-muted-foreground">
            <Button
              ref={again}
              size="sm"
              variant="ghost"
              onClick={() => {
                setShown(true);
                setFocusAfter("card");
              }}
            >
              Show the boost again
            </Button>
          </div>
        )}
      </div>
      <PointsBoost multiplier={1.5} title="Weekend bonus on reviews" description="Reviews of other people's work count one and a half times." start={weekend === null ? undefined : new Date(weekend)} end={weekend === null ? undefined : new Date(weekend + 36 * H)} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Clock">
            <SegmentedControl aria-label="Clock" size="sm" options={CLOCKS} value={clock} onValueChange={setClock} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
