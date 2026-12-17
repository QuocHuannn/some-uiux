"use client";

import { useState } from "react";
import { ChargeSession, type ChargeState } from "@/components/ui/some-uiux/charge-session/charge-session";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Charge Session";
export const flush = true;

const WORD: Record<ChargeState, string> = { charging: "charging", stopped: "stopped", full: "reached the limit" };

export default function ChargeSessionExample() {
  const [clock, setClock] = useState("90");
  const [last, setLast] = useState("None yet");
  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <ChargeSession
          name="Orchard tractor T2"
          place="Barn charger · 50 kW"
          capacityKwh={110}
          peakKw={50}
          startPercent={26}
          defaultLimit={75}
          minLimit={50}
          taperFrom={62}
          pricePerKwh={0.29}
          currency="GBP"
          locale="en-GB"
          timeScale={Number(clock)}
          onSessionChange={(state, snap) => setLast(`${snap.percent}%, ${WORD[state]}, £${snap.cost.toFixed(2)}`)}
          onLimitChange={(limit) => setLast(`Limit set to ${limit}%`)}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Clock">
            <SegmentedControl
              aria-label="Clock"
              size="sm"
              value={clock}
              onValueChange={setClock}
              options={[
                { value: "30", label: "×30" },
                { value: "90", label: "×90" },
                { value: "0", label: "Hold" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Last event">
            <span className="text-sm tabular-nums text-muted-foreground">{last}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
