"use client";

import { useState } from "react";
import { RecordHeader } from "@/components/ui/some-uiux/blocks/crm/record-header";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import { demoAvatar } from "@/content/demo-avatars";

export const title = "Record Header";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const owner = { name: "Theo Lindqvist", src: demoAvatar("Theo Lindqvist") };
const RECORDS = {
  contact: {
    kind: "contact" as const,
    name: "Maya Okafor",
    role: "Head of Operations",
    company: "Harbor Lane Studio",
    image: demoAvatar("Maya Okafor"),
    stage: { label: "Negotiation", tone: "warning" as const },
    tags: ["Enterprise", "Champion"],
    email: "maya@harborlane.example.com",
    phone: "+1 415 555 0142",
    facts: [
      { label: "Last touch", value: "2 days ago" },
      { label: "Open deal", value: "$18,400" },
      { label: "Source", value: "Webinar" },
    ],
  },
  company: {
    kind: "company" as const,
    name: "Harbor Lane Studio",
    line: "Design studio · Lisbon",
    stage: { label: "Customer", tone: "success" as const },
    tags: ["Enterprise", "Design"],
    email: "hello@harborlane.example.com",
    phone: "+351 21 555 0199",
    facts: [
      { label: "Employees", value: "48" },
      { label: "Open deals", value: "2 · $24,400" },
      { label: "Website", value: "harborlane.example.com", href: "https://harborlane.example.com" },
    ],
  },
};
type Kind = keyof typeof RECORDS;

export default function RecordHeaderExample() {
  const [kind, setKind] = useState<Kind>("contact");
  const [stage, setStage] = useState(true);
  const [tags, setTags] = useState(true);
  const [actions, setActions] = useState(true);
  const r = RECORDS[kind];
  const toggle = (label: string, on: boolean, set: (v: boolean) => void) => (
    <Button variant="secondary" size="sm" aria-pressed={on} icon={on ? <Check /> : undefined} className={on ? PRESSED : UNPRESSED} onClick={() => set(!on)}>
      {label}
    </Button>
  );
  return (
    <>
      <div className="p-4 pb-12">
        <RecordHeader
          {...r}
          stage={stage ? r.stage : undefined}
          tags={tags ? r.tags : undefined}
          email={actions ? r.email : undefined}
          phone={actions ? r.phone : undefined}
          onNote={actions ? () => {} : undefined}
          owner={owner}
          as="h3"
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Record">
            <SegmentedControl aria-label="Record" size="sm" value={kind} onValueChange={(v) => setKind(v as Kind)} options={[{ value: "contact", label: "Contact" }, { value: "company", label: "Company" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-2">
          {toggle("Stage", stage, setStage)}
          {toggle("Tags", tags, setTags)}
          {toggle("Actions", actions, setActions)}
        </div>
      </ExamplePanel>
    </>
  );
}
