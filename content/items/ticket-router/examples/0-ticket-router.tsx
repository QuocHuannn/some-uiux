"use client";

import { useRef, useState } from "react";
import { TicketRouter, type RouterTicket } from "@/components/ui/some-uiux/ticket-router/ticket-router";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { HOTEL_LANES, HOTEL_TICKETS, demoClassify } from "./demo-data";

export const title = "Ticket Router";

export default function TicketRouterExample() {
  const [queue, setQueue] = useState("loop");
  const [failNext, setFailNext] = useState(false);
  // Read when a call starts, so flipping the switch never changes a call already running.
  const failRef = useRef(false);
  const setFail = (on: boolean) => {
    failRef.current = on;
    setFailNext(on);
  };
  const classify = (ticket: RouterTicket, context: { signal: AbortSignal }) => {
    const fail = failRef.current;
    if (fail) setFail(false);
    return demoClassify(ticket, context, fail);
  };

  return (
    <>
      <TicketRouter key={queue} className="mx-auto" title="Guest requests" tickets={HOTEL_TICKETS} lanes={HOTEL_LANES} classify={classify} loop={queue === "loop"} simulated />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Queue">
            <SegmentedControl
              aria-label="Queue"
              size="sm"
              value={queue}
              onValueChange={setQueue}
              options={[
                { value: "loop", label: "Keep coming" },
                { value: "once", label: "Ten, then stop" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Failure">
            <Switch checked={failNext} onCheckedChange={setFail} label="Make the next read fail" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
