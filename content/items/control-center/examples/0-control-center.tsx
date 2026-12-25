"use client";

import { useEffect, useState } from "react";
import { sampleZones, ControlCenter, type ControlCenterState } from "@/components/ui/some-uiux/control-center/control-center";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Control Center";
export const flush = true;

type Booking = "soon" | "later" | "none";
const AHEAD: Record<Booking, number | null> = { soon: 40, later: 150, none: null };

export default function ControlCenterExample() {
  const [booking, setBooking] = useState<Booking>("soon");
  const [base, setBase] = useState<number | null>(null);
  const [last, setLast] = useState<ControlCenterState | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the sample booking is placed relative to the clock after mount
  useEffect(() => setBase(Math.ceil(Date.now() / 300_000) * 300_000), []);
  const ahead = AHEAD[booking];
  const nextBooking = base != null && ahead != null ? { title: "Design crit", at: new Date(base + ahead * 60_000) } : null;

  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <ControlCenter label="Room 4B controls" zones={sampleZones} nextBooking={nextBooking} onStateChange={setLast} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next booking">
            <SegmentedControl
              aria-label="Next booking"
              size="sm"
              value={booking}
              onValueChange={(v) => setBooking(v as Booking)}
              options={[
                { value: "soon", label: "In 40 min" },
                { value: "later", label: "In 2.5 h" },
                { value: "none", label: "None" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Last change">
            <span className="text-[13px] text-muted-foreground tabular-nums">
              {last ? `Speaker ${last.speaker}%, blinds ${last.blinds}%, ${last.heldUntil ? "held" : "free"}, mic ${last.micMuted ? "muted" : "live"}` : "Nothing yet"}
            </span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
