"use client";

import { useState } from "react";
import { RecordTimeline, type TimelineEvent } from "@/components/ui/some-uiux/blocks/crm/record-timeline";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import { demoAvatar } from "@/content/demo-avatars";
import { EVENTS, TODAY } from "./demo-data";

export const title = "Record Timeline";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const ZONES = { utc: "UTC", hcm: "Asia/Ho_Chi_Minh" } as const;
type Zone = keyof typeof ZONES;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function RecordTimelineExample() {
  const [events, setEvents] = useState<TimelineEvent[]>(EVENTS);
  const [order, setOrder] = useState<"newest" | "oldest">("newest");
  const [zone, setZone] = useState<Zone>("utc");
  const [noteField, setNoteField] = useState(true);

  const addNote = async (text: string) => {
    await sleep(600);
    setEvents((list) => [{ id: `note-${list.length}`, kind: "note", at: new Date().toISOString(), title: "Note", author: "Theo Lindqvist", body: text }, ...list]);
  };

  return (
    <>
      <div className="px-[22px] pt-2 pb-4">
        <RecordTimeline title="Activity" events={events} today={TODAY} timeZone={ZONES[zone]} order={order} onAddNote={noteField ? addNote : undefined} avatarFor={demoAvatar} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Order">
            <SegmentedControl aria-label="Order" size="sm" value={order} onValueChange={(v) => setOrder(v as "newest" | "oldest")} options={[{ value: "newest", label: "Newest" }, { value: "oldest", label: "Oldest" }]} />
          </PanelRow>
          <PanelRow label="Zone">
            <SegmentedControl aria-label="Zone" size="sm" value={zone} onValueChange={(v) => setZone(v as Zone)} options={[{ value: "utc", label: "UTC" }, { value: "hcm", label: "Ho Chi Minh" }]} />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={noteField} icon={noteField ? <Check /> : undefined} className={noteField ? PRESSED : UNPRESSED} onClick={() => setNoteField((v) => !v)}>
            Note field
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
