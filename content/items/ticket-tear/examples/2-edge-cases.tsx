"use client";

import { useState } from "react";
import { TicketTear } from "@/components/ui/some-uiux/ticket-tear/ticket-tear";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

export default function TicketTearEdgeCases() {
  const [kind, setKind] = useState("narrow");

  return (
    <>
      <div className="mx-auto flex w-full max-w-[420px] justify-center py-6">
        {kind === "narrow" ? (
          <div className="w-[220px]">
            <TicketTear key="narrow" stub={<div className="grid h-full place-items-center text-sm font-medium">Admit one</div>}>
              <div className="flex flex-col gap-0.5 p-4 pb-5">
                <span className="text-xs text-muted-foreground">Coat check</span>
                <span className="text-sm font-semibold tabular-nums">No. 214</span>
              </div>
            </TicketTear>
          </div>
        ) : kind === "long" ? (
          <TicketTear key="long" stubHeight={112} undoLabel={null} stub={<div className="flex h-full items-center px-5 text-sm text-pretty">Keep this stub for the cloakroom: coats and bags are returned only against it, until half past midnight.</div>}>
            <div className="flex flex-col gap-1 p-5 pb-6">
              <span className="text-xs text-muted-foreground">Glasshouse stage · Fri 20:00</span>
              <span className="text-lg font-semibold text-pretty">Winter garden concert: songs for strings, harp and a choir of forty voices</span>
            </div>
          </TicketTear>
        ) : (
          <TicketTear key="torn" defaultTorn stub={<div className="grid h-full place-items-center text-sm font-medium">Seat 18</div>}>
            <div className="flex flex-col gap-0.5 p-5 pb-6">
              <span className="text-xs text-muted-foreground">Matinee · Row D</span>
              <span className="text-sm font-semibold">Checked in at the door</span>
            </div>
          </TicketTear>
        )}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Edge case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "narrow", label: "Narrow" },
                { value: "long", label: "Long text" },
                { value: "torn", label: "Already torn" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
