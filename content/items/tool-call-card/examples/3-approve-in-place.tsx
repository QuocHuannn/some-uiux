"use client";

import { useEffect, useRef, useState } from "react";
import { ToolCallGroup, type ToolCallApproval } from "@/components/ui/some-uiux/tool-call-card/tool-call-card";
import { Button } from "@/components/ui/some-uiux/button";
import type { Actor, Span } from "@/lib/some-uiux/types";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Approve in place";
export const flush = true;

const glyph = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const ACTORS: Actor[] = [
  {
    id: "cal",
    type: "tool",
    label: "calendar.events",
    icon: (
      <svg {...glyph}>
        <rect x="2.5" y="3.5" width="11" height="10" rx="2" />
        <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" />
      </svg>
    ),
  },
  {
    id: "slots",
    type: "tool",
    label: "clinic.free_slots",
    icon: (
      <svg {...glyph}>
        <circle cx="8" cy="8" r="5.5" />
        <path d="M8 5v3l2 1.5" />
      </svg>
    ),
  },
  {
    id: "sms",
    type: "tool",
    label: "sms.send",
    icon: (
      <svg {...glyph}>
        <path d="M3 3.5h10a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H7l-3 2.5v-2.5H3a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1Z" />
      </svg>
    ),
  },
];

const ASK = "Can you push my Thursday cleaning at the dentist to next week? Mornings work best.";
const MESSAGE = "Hi, it's Ilse Varga. Could we move my Thursday 4:00 pm cleaning to Tuesday at 9:30 am? Thanks!";

/** The turn so far: two reads that finished, then a text message that waits for the person. */
const T0 = 1_760_100_000_000;
const START: Span[] = [
  { id: "t1", from: "agent", to: "cal", startedAt: T0, endedAt: T0 + 380, outcome: "success", summary: "Found “Teeth cleaning” on Thursday at 4:00 pm", input: { query: "dentist", range: "this week" } },
  {
    id: "t2",
    from: "agent",
    to: "slots",
    startedAt: T0 + 450,
    endedAt: T0 + 1720,
    outcome: "success",
    summary: "Read the clinic's free mornings next week",
    input: { clinic: "Alder Row Dental", from: "Mon", to: "Fri", before: "12:00" },
    output: { Tue: ["9:30", "11:00"], Thu: ["8:15"] },
  },
  { id: "t3", from: "agent", to: "sms", startedAt: T0 + 1800, summary: "Text Alder Row Dental to ask for Tuesday 9:30 am", input: { to: "Alder Row Dental", body: MESSAGE } },
];
const PENDING: Record<string, ToolCallApproval> = {
  t3: { state: "pending", note: "Sends one text from your number. The clinic sees your name and the message in Arguments." },
};

const REPLY = {
  waiting: "Tuesday at 9:30 am is free. I've written the text to the clinic; it goes out once you approve it.",
  sending: "Sending the text…",
  sent: "Sent. Clinics like this usually answer within a day, and I'll move the event in your calendar once they confirm.",
  denied: "Okay, nothing was sent. Your cleaning stays on Thursday at 4:00 pm.",
};

export default function ApproveInPlaceExample() {
  const [spans, setSpans] = useState<Span[]>(START);
  const [approvals, setApprovals] = useState<Record<string, ToolCallApproval>>(PENDING);
  const [reply, setReply] = useState<keyof typeof REPLY>("waiting");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const approve = (span: Span) => {
    const now = Date.now();
    setApprovals({});
    setReply("sending");
    // The earlier calls move with it, so the turn's wall time reads as one continuous run.
    const shift = now - span.startedAt;
    const moved = (s: Span) => ({ ...s, startedAt: s.startedAt + shift, endedAt: s.endedAt === undefined ? undefined : s.endedAt + shift });
    setSpans((all) => all.map(moved));
    timer.current = setTimeout(() => {
      setSpans((all) => all.map((s) => (s.id === span.id ? { ...s, endedAt: now + 940, outcome: "success", summary: "Texted Alder Row Dental", output: { status: "delivered", segments: 1 } } : s)));
      setReply("sent");
    }, 940);
  };
  const deny = () => {
    setApprovals({ t3: { state: "denied" } });
    setReply("denied");
  };
  const reset = () => {
    clearTimeout(timer.current);
    setSpans(START);
    setApprovals(PENDING);
    setReply("waiting");
  };

  return (
    <>
      <div className="mx-auto flex w-full max-w-[672px] flex-col gap-4 px-4 py-6">
        <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-[14px] leading-6">{ASK}</p>
        <ToolCallGroup spans={spans} actors={ACTORS} approvals={approvals} onDecision={(span, d) => (d === "approved" ? approve(span) : deny())} />
        <p className="text-[14px] leading-6">{REPLY[reply]}</p>
      </div>
      <ExamplePanel>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12.5px] text-muted-foreground">Simulated: no text is sent.</span>
          <Button variant="secondary" size="sm" onClick={reset}>
            Start over
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
