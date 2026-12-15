"use client";

import { useState } from "react";
import { TicketTear } from "@/components/ui/some-uiux/ticket-tear/ticket-tear";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Ticket Tear";

export default function TicketTearExample() {
  const [torn, setTorn] = useState(false);

  return (
    <>
      <div className="mx-auto flex w-full max-w-[300px] flex-col items-center gap-3 py-6">
        <TicketTear
          torn={torn}
          onTornChange={setTorn}
          label="Tear off the boarding stub"
          stub={
            <div className="flex h-full items-center justify-between px-5">
              <div className="flex flex-col">
                <span className="text-xs opacity-75">Boarding</span>
                <span className="text-lg font-semibold tabular-nums">09:40</span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-xs opacity-75">Gate</span>
                <span className="text-lg font-semibold">C</span>
              </div>
            </div>
          }
        >
          <div className="flex flex-col gap-4 p-5 pb-6">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Harbour line</span>
              <span className="tabular-nums">Sat 14 Mar</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">Pier 4</span>
              <span className="text-xl font-semibold tracking-tight">Linden Island</span>
            </div>
            <dl className="grid grid-cols-2 gap-3 border-t border-dashed border-border pt-4 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Passenger</dt>
                <dd className="font-medium">Ines Varga</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Deck</dt>
                <dd className="font-medium">Upper, open air</dd>
              </div>
            </dl>
          </div>
        </TicketTear>
        <p className="text-center text-xs text-muted-foreground">{torn ? "Checked in" : "Not checked in yet"}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Ticket">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" disabled={torn} onClick={() => setTorn(true)}>
                Tear from outside
              </Button>
              <Button size="sm" variant="secondary" disabled={!torn} onClick={() => setTorn(false)}>
                New ticket
              </Button>
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
