"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ValueFlash } from "@/components/ui/some-uiux/value-flash/value-flash";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Value Flash";
export const flush = true;

const ON_OFF = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
];

// Readings the sensor feed steps through, so the demo is the same on every load.
const SOIL = [14.2, 14.4, 14.3, 14.6, 14.9, 14.7, 14.8, 15.1, 14.9, 14.6];
const WAIT = [11, 12, 10, 9, 9, 8, 10, 7, 6, 8];

export default function ValueFlashExample() {
  const [packets, setPackets] = useState(128);
  const [soil, setSoil] = useState(SOIL[0]!);
  const [waiting, setWaiting] = useState(WAIT[0]!);
  const [live, setLive] = useState("on");
  const box = useRef<HTMLDivElement>(null);

  // The feed only runs while the card is on screen and the tab is visible. It never announces: only your own actions do.
  useEffect(() => {
    if (live !== "on") return;
    let visible = true;
    const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([e]) => (visible = !!e?.isIntersecting));
    if (box.current) io?.observe(box.current);
    let n = 0;
    const t = setInterval(() => {
      if (!visible || document.hidden) return;
      n += 1;
      if (n % 2) setSoil(SOIL[n % SOIL.length]!);
      else setWaiting(WAIT[n % WAIT.length]!);
    }, 1700);
    return () => {
      clearInterval(t);
      io?.disconnect();
    };
  }, [live]);

  return (
    <div ref={box} className="mx-auto grid w-full max-w-[440px] gap-3 px-4 py-10">
      <div className="rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <h3 className="text-[15px] font-semibold tracking-tight">Seed library, Thursday</h3>
        <dl className="mt-3 grid grid-cols-1 gap-2 min-[400px]:grid-cols-3">
          <div className="rounded-lg bg-muted/50 p-3">
            <dt className="text-[12px] text-muted-foreground">Packets on the shelf</dt>
            <dd className="-ms-1.5 mt-1 text-[22px] leading-7">
              <ValueFlash value={packets} label="Packets on the shelf" announce />
            </dd>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <dt className="text-[12px] text-muted-foreground">Waiting to borrow</dt>
            <dd className="-ms-1.5 mt-1 text-[22px] leading-7">
              <ValueFlash value={waiting} tone="down-good" />
            </dd>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <dt className="text-[12px] text-muted-foreground">Soil in the beds</dt>
            <dd className="-ms-1.5 mt-1 text-[22px] leading-7">
              <ValueFlash value={soil} tone="neutral" format={(v) => `${v.toFixed(1)}°C`} />
            </dd>
          </div>
        </dl>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => setPackets((p) => Math.max(0, p - 1))}>
            Lend a packet
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setPackets((p) => p + 5)}>
            Donate five
          </Button>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Sensor feed">
            <SegmentedControl aria-label="Sensor feed" size="sm" options={ON_OFF} value={live} onValueChange={setLive} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
