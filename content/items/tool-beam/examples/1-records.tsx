"use client";

import { useState } from "react";
import { ClipboardList, Inbox, Mail, MessagesSquare, Siren, Voicemail } from "lucide-react";
import { ToolBeam, type BeamTool } from "@/components/ui/some-uiux/illustrations/tool-beam";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Records";
export const flush = true;

// A support desk's intake: four channels feed triage, every ticket lands in the queue, and one in four is urgent
// enough to page whoever is on call.
const CHANNELS: BeamTool[] = [
  { name: "Email", icon: <Mail strokeWidth={1.7} /> },
  { name: "Web form", icon: <ClipboardList strokeWidth={1.7} /> },
  { name: "Live chat", icon: <MessagesSquare strokeWidth={1.7} /> },
  { name: "Voicemail", icon: <Voicemail strokeWidth={1.7} /> },
];
const OUTPUTS: BeamTool[] = [
  { name: "Ticket queue", icon: <Inbox strokeWidth={1.7} /> },
  { name: "On-call pager", icon: <Siren strokeWidth={1.7} />, share: 0.25 },
];

export default function ToolBeamRecords() {
  const [speed, setSpeed] = useState("1");
  const [motion, setMotion] = useState<"live" | "paused">("live");
  return (
    <>
      <div className="mx-auto w-full max-w-[680px] px-4 py-6">
        <ToolBeam left={CHANNELS} right={OUTPUTS} hubLabel="Triage" records={{ start: 2317, label: "routed" }} speed={Number(speed)} paused={motion === "paused"} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Speed">
            <SegmentedControl
              aria-label="Speed"
              size="sm"
              value={speed}
              onValueChange={setSpeed}
              options={[
                { value: "0.5", label: "0.5×" },
                { value: "1", label: "1×" },
                { value: "2", label: "2×" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Motion">
            <SegmentedControl
              aria-label="Motion"
              size="sm"
              value={motion}
              onValueChange={(v) => setMotion(v as "live" | "paused")}
              options={[
                { value: "live", label: "Live" },
                { value: "paused", label: "Paused" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
