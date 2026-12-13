"use client";

import { useState } from "react";
import { RedactedText, type RedactedSegment } from "@/components/ui/some-uiux/redacted-text/redacted-text";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Redacted Text";

const TICKET: RedactedSegment[] = [
  { kind: "name", value: "Mira Okafor" },
  " wrote in about order #4821: the mug arrived cracked. A replacement ships today with ParcelPost 2-Day to ",
  { kind: "address", value: "418 Harbor Rd, Apt 4B" },
  ", and the $6.95 shipping fee goes back to the card ending ",
  { kind: "card", value: "4821" },
  ". Confirmation sent to ",
  { kind: "email", value: "mira.okafor@harbor.example" },
  "; she asked for a call at ",
  { kind: "phone", value: "+1 (555) 014-8920" },
  " if it is late.",
];

const WORST: RedactedSegment[] = [
  ...TICKET,
  " Escalated by ",
  { kind: "name", value: "Dr. Annelise van der Westhuizen-Okonkwo" },
  " who also wrote from ",
  { kind: "email", value: "annelise.vanderwesthuizen-okonkwo@regional-logistics-cooperative.example" },
  " and left a second address, ",
  { kind: "address", value: "Unit 1207, 88 Long Wharf Industrial Estate, Port Kessling 40219" },
  ", plus ",
  { kind: "card", value: "5500 0000 0000 0004" },
  " for the refund.",
];

const Mark = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden>
    <path d="M8 2.5v11M2.5 8h11M4.1 4.1l7.8 7.8M11.9 4.1l-7.8 7.8" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

export default function RedactedTextExample() {
  const [tone, setTone] = useState<"neutral" | "tinted">("neutral");
  const [ms, setMs] = useState("5000");
  const [state, setState] = useState("ready");
  const [copy, setCopy] = useState(false);
  const [worst, setWorst] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[544px] py-6">
      <RedactedText
        key={ms}
        title="Ticket summary"
        subtitle="Support agent"
        icon={<Mark />}
        segments={state === "empty" ? [] : worst ? WORST : TICKET}
        tone={tone}
        revealMs={Number(ms)}
        allowCopy={copy}
        loading={state === "scanning"}
        onCancel={() => setState("ready")}
        error={state === "error" ? "Could not verify what to mask. Personal data stays hidden until the check passes." : null}
        onRetry={() => setState("ready")}
        emptyMessage="The agent has not written a summary yet."
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Tone">
            <SegmentedControl aria-label="Tone" size="sm" value={tone} onValueChange={(v) => setTone(v as "neutral" | "tinted")} options={[{ value: "neutral", label: "Neutral" }, { value: "tinted", label: "Tinted" }]} />
          </PanelRow>
          <PanelRow label="Reveal time">
            <SegmentedControl aria-label="Reveal time" size="sm" value={ms} onValueChange={setMs} options={[{ value: "3000", label: "3s" }, { value: "5000", label: "5s" }, { value: "10000", label: "10s" }]} />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={setState} options={[{ value: "ready", label: "Ready" }, { value: "scanning", label: "Scanning" }, { value: "error", label: "Error" }, { value: "empty", label: "Empty" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" aria-pressed={copy} icon={copy ? <Check /> : undefined} className={copy ? PRESSED : UNPRESSED} onClick={() => setCopy((v) => !v)}>
            Copy button
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={worst} icon={worst ? <Check /> : undefined} className={worst ? PRESSED : UNPRESSED} onClick={() => setWorst((v) => !v)}>
            Worst-case
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
