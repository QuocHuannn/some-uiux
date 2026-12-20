"use client";

import { useState } from "react";
import { Annunciator, type AnnunciatorLamp } from "@/components/ui/some-uiux/annunciator/annunciator";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Cold room";
export const flush = true;

const LAMPS: Omit<AnnunciatorLamp, "active">[] = [
  { id: "temp", label: "Temp high", tone: "warning" },
  { id: "power", label: "Mains lost", tone: "warning" },
  { id: "door", label: "Door ajar", tone: "caution" },
  { id: "ice", label: "Coil icing", tone: "caution" },
  { id: "defrost", label: "Defrost cycle", tone: "advisory" },
  { id: "run", label: "Cooling on", tone: "normal" },
];

export default function AnnunciatorExample() {
  const [on, setOn] = useState<Record<string, boolean>>({ run: true, door: true });
  const lamps = LAMPS.map((l) => ({ ...l, active: !!on[l.id] }));
  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <section aria-labelledby="ann-room" className="grid w-full max-w-xl gap-3">
          <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 id="ann-room" className="text-[14px] font-medium">
              Cold room B · dairy
            </h3>
            <span className="text-[12.5px] text-muted-foreground tabular-nums">Set point 3 °C</span>
          </header>
          <Annunciator label="Cold room B alarms" lamps={lamps} />
        </section>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Conditions">
            <div className="flex gap-1.5">
              {LAMPS.map((l) => (
                <Button
                  key={l.id}
                  variant="secondary"
                  size="sm"
                  aria-pressed={!!on[l.id]}
                  className={on[l.id] ? PRESSED : UNPRESSED}
                  onClick={() => setOn((s) => ({ ...s, [l.id]: !s[l.id] }))}
                >
                  {l.label}
                </Button>
              ))}
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
