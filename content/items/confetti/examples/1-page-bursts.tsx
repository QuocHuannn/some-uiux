"use client";

import { useEffect, useRef, useState } from "react";
import { fireConfetti } from "@/components/ui/some-uiux/confetti/confetti";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Page bursts";
export const flush = true;

type Burst = "cannons" | "shower" | "fireworks";

export default function PageBurstsExample() {
  const [burst, setBurst] = useState<Burst>("cannons");
  const [shipped, setShipped] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);

  const fire = () => {
    setShipped(true);
    if (burst === "cannons") {
      // Two cannons from the bottom corners of the window, aimed inward.
      void fireConfetti({ origin: { x: 0, y: 0.95 }, angle: 60, spread: 55, velocity: 52, count: 70 });
      void fireConfetti({ origin: { x: 1, y: 0.95 }, angle: 120, spread: 55, velocity: 52, count: 70 });
    } else if (burst === "shower") {
      // Pieces dropped from just above the top edge, slow and floaty.
      for (let i = 0; i < 6; i++) void fireConfetti({ origin: { x: (i + 0.5) / 6, y: -0.05 }, angle: 270, spread: 80, velocity: 6, gravity: 0.5, ticks: 320, count: 24 });
    } else {
      // Five pops at random points over a second and a half.
      for (let i = 0; i < 5; i++) {
        timers.current.push(
          window.setTimeout(() => {
            void fireConfetti({ origin: { x: 0.2 + Math.random() * 0.6, y: 0.2 + Math.random() * 0.3 }, spread: 360, velocity: 20, decay: 0.92, gravity: 0.7, count: 50, shapes: ["circle", "square"] });
          }, i * 320),
        );
      }
    }
  };

  return (
    <>
      <div className="flex justify-center px-4 py-14">
        <div className="w-full max-w-[384px] rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[12.5px] font-medium text-muted-foreground">Release 2.4.0</p>
            <span className={shipped ? "text-[12.5px] font-medium text-emerald-700 dark:text-emerald-400" : "text-[12.5px] text-muted-foreground"} role="status">
              {shipped ? "Live" : "Ready to ship"}
            </span>
          </div>
          <h3 className="mt-2 text-[16px] font-semibold tracking-tight">Scheduled runs and chat approvals</h3>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">14 changes, all checks passed. Shipping notifies 230 workspaces.</p>
          <div className="mt-5 flex items-center gap-2">
            <Button size="sm" onClick={fire}>
              {shipped ? "Ship again" : "Ship it"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setShipped(false)} disabled={!shipped}>
              Reset
            </Button>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Burst">
            <SegmentedControl
              aria-label="Burst"
              size="sm"
              value={burst}
              onValueChange={(v) => setBurst(v as Burst)}
              options={[
                { value: "cannons", label: "Side cannons" },
                { value: "shower", label: "Shower" },
                { value: "fireworks", label: "Fireworks" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
