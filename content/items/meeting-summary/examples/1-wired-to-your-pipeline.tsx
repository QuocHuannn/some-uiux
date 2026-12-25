"use client";

import { useEffect, useRef, useState } from "react";
import { MeetingSummary, type MeetingFollowUp, type MeetingNotes } from "@/components/ui/some-uiux/meeting-summary/meeting-summary";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Wired to your pipeline";

const SHOOT: MeetingNotes = {
  title: "Spring catalogue shoot, planning",
  when: "Mon 3 Nov · 16:00–16:20",
  durationMinutes: 20,
  words: 2210,
  attendees: [{ name: "Yara Haddad" }, { name: "Tomas Lind" }, { name: "Priti Rao" }],
  points: [
    { id: "s1", text: "The studio can hold the set for three days if the shoot starts on a Tuesday.", quote: { speaker: "Tomas Lind", at: 95, text: "They'll leave the set up Tuesday to Thursday. Start on a Monday and we lose a day to their other booking." } },
    { id: "s2", text: "Linen pieces arrive creased from the supplier, so a steamer has to be on set all three days.", quote: { speaker: "Priti Rao", at: 402, text: "Every linen sample came out of the box looking slept in. We need a steamer there the whole time." } },
  ],
  decisions: [{ id: "s3", text: "Shoot the outdoor looks first, while the forecast holds.", quote: { speaker: "Yara Haddad", at: 811, text: "Outdoor first. If the weather turns on day three we can still do the studio shots." } }],
  followUps: [
    { id: "s4", text: "Confirm the Tuesday start with the studio", owner: "Tomas Lind", due: "Wed 5 Nov", quote: { speaker: "Tomas Lind", at: 140, text: "I'll confirm Tuesday with them tomorrow." } },
    { id: "s5", text: "Rent a garment steamer for the three shoot days", owner: "Priti Rao", due: "Fri 7 Nov", quote: { speaker: "Priti Rao", at: 455, text: "I'll sort a steamer, rental is fine for three days." } },
  ],
};

// Stand-ins for your summarizer and your task tracker: each waits like a request and honours the abort signal.
const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(signal.reason);
    });
  });

export default function WiredToYourPipelineExample() {
  const [next, setNext] = useState("fail");
  const [status, setStatus] = useState<"summarizing" | "ready" | "error">("ready");
  const failNext = useRef(true);
  const created = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const regenerate = () => {
    clearTimeout(timer.current);
    setStatus("summarizing");
    const fail = failNext.current;
    failNext.current = false;
    if (fail) setNext("ok");
    timer.current = setTimeout(() => setStatus(fail ? "error" : "ready"), 1400);
  };

  // The first task fails, as when a tracker project is archived; Retry and the rest go through.
  const createTask = async (item: MeetingFollowUp, signal: AbortSignal) => {
    await wait(700, signal);
    created.current += 1;
    if (created.current === 1) throw new Error("The tracker refused it: the project is archived.");
    return { reference: `SHOOT-${20 + created.current}`, url: `#${item.id}` };
  };

  return (
    <>
      <MeetingSummary model={{ name: "Lumen Swift 2" }} className="mx-auto" notes={SHOOT} status={status} error="The summarizer timed out after 30 seconds. The transcript is safe." onRegenerate={regenerate} onCreateTask={createTask} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next regenerate">
            <SegmentedControl
              aria-label="Next regenerate"
              size="sm"
              value={next}
              onValueChange={(v) => {
                failNext.current = v === "fail";
                setNext(v);
              }}
              options={[
                { value: "ok", label: "Works" },
                { value: "fail", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
