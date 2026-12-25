"use client";

import { useRef, useState } from "react";
import { SmartScheduler, rankSampleTimes, readSampleRequest, type InvitePayload } from "@/components/ui/some-uiux/smart-scheduler/smart-scheduler";
import { SAMPLE_DIRECTORY, SAMPLE_ORGANIZER } from "@/components/ui/some-uiux/smart-scheduler/smart-scheduler-data";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your parser, calendars and sender";

function wait(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(t);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

export default function YourCalendarsExample() {
  const [found, setFound] = useState("found");
  const [sending, setSending] = useState("sends");
  const foundRef = useRef(found);
  const sendingRef = useRef(sending);
  const [last, setLast] = useState("Nothing yet");
  return (
    <>
      <SmartScheduler
        className="mx-auto"
        organizer={SAMPLE_ORGANIZER}
        directory={SAMPLE_DIRECTORY}
        timeZoneLabel="Lisbon time"
        defaultQuery="1 hour with Wen and Tariq midweek mornings"
        readRequest={async (query, signal) => {
          await wait(500, signal);
          return readSampleRequest(query);
        }}
        rankTimes={async (request, signal) => {
          await wait(700, signal);
          return foundRef.current === "none" ? [] : rankSampleTimes(request);
        }}
        onDraft={(slot) => setLast(`onDraft: ${slot.day.label}`)}
        sendInvite={async (invite: InvitePayload, signal) => {
          await wait(800, signal);
          if (sendingRef.current === "fails") throw new Error("The calendar service is busy. Your draft is kept.");
          setLast(`sendInvite: “${invite.title}” to ${invite.guests.map((p) => p.name).join(", ")}`);
        }}
        videoLink="call.example.com/rosa/planning-review-with-a-much-longer-room-name"
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="rankTimes">
            <SegmentedControl
              aria-label="rankTimes result"
              size="sm"
              value={found}
              onValueChange={(v) => {
                setFound(v);
                foundRef.current = v;
              }}
              options={[
                { value: "found", label: "Times" },
                { value: "none", label: "Nothing fits" },
              ]}
            />
          </PanelRow>
          <PanelRow label="sendInvite">
            <SegmentedControl
              aria-label="sendInvite result"
              size="sm"
              value={sending}
              onValueChange={(v) => {
                setSending(v);
                sendingRef.current = v;
              }}
              options={[
                { value: "sends", label: "Sends" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Last call">
            <span className="text-[12.5px] text-muted-foreground [overflow-wrap:anywhere]">{last}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
