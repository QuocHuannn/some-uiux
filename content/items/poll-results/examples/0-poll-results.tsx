"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { PollResults, type PollOption } from "@/components/ui/some-uiux/poll-results/poll-results";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Poll Results";
export const flush = true;

const SEED: PollOption[] = [
  { id: "tue", label: "Tuesday evenings", votes: 38 },
  { id: "thu", label: "Thursday evenings", votes: 61 },
  { id: "sat", label: "Saturday mornings", votes: 24 },
  { id: "sun", label: "Sunday afternoons, with tea", votes: 12 },
];

const ON_OFF = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
];

export default function PollResultsExample() {
  const [options, setOptions] = useState(SEED);
  const [voted, setVoted] = useState<string | null>(null);
  const [changeable, setChangeable] = useState("on");
  const [live, setLive] = useState("on");
  const [run, setRun] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  // Other members keep voting while the card is on screen and the tab is visible, so the bars glide to new counts.
  useEffect(() => {
    if (live !== "on" || !voted) return;
    const el = box.current;
    let visible = true;
    const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([e]) => (visible = !!e?.isIntersecting));
    if (el) io?.observe(el);
    let n = 0;
    const t = setInterval(() => {
      if (!visible || document.hidden) return;
      n += 1;
      const pick = SEED[[1, 0, 2, 1, 3, 0, 1][n % 7]!]!.id;
      setOptions((prev) => prev.map((o) => (o.id === pick ? { ...o, votes: o.votes + 1 } : o)));
    }, 1600);
    return () => {
      clearInterval(t);
      io?.disconnect();
    };
  }, [live, voted]);

  return (
    <div ref={box} className="mx-auto grid w-full max-w-[400px] gap-3 px-4 py-10">
      <div className="rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <PollResults
          key={run}
          question="The reading circle is moving. Which slot works for you?"
          options={options}
          value={voted}
          changeable={changeable === "on"}
          onVote={(id, previous) => {
            setVoted(id);
            setOptions((prev) => prev.map((o) => (o.id === id ? { ...o, votes: o.votes + 1 } : o.id === previous ? { ...o, votes: Math.max(0, o.votes - 1) } : o)));
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Change vote">
            <SegmentedControl aria-label="Change vote" size="sm" options={ON_OFF} value={changeable} onValueChange={setChangeable} />
          </PanelRow>
          <PanelRow label="Others voting">
            <SegmentedControl aria-label="Others voting" size="sm" options={ON_OFF} value={live} onValueChange={setLive} />
          </PanelRow>
          <PanelRow label="Demo">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setOptions(SEED);
                setVoted(null);
                setRun((r) => r + 1);
              }}
            >
              Start over
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
