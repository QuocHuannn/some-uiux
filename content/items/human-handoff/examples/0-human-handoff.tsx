"use client";

import { useEffect, useRef, useState } from "react";
import { HumanHandoff, type HandoffEntry, type HandoffStage } from "@/components/ui/some-uiux/human-handoff/human-handoff";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { AGENT, AGENT_CLOSE, AGENT_LINES, ASSISTANT_RETRY, BRIEF, OPENING } from "./demo-data";

export const title = "Human Handoff";

type Queue = "short" | "long" | "closed";

// A stand-in for a help desk backend. Every step follows something the reader did; nothing plays on its own.
export default function HumanHandoffExample() {
  const [queue, setQueue] = useState<Queue>("long");
  const [stage, setStage] = useState<HandoffStage>("ai");
  const [entries, setEntries] = useState<HandoffEntry[]>(OPENING);
  const [typingBy, setTyping] = useState<"ai" | "human" | null>(null);
  const [position, setPosition] = useState<number | undefined>(undefined);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const queueRef = useRef(queue);
  const seq = useRef(0);
  useEffect(() => {
    queueRef.current = queue;
  });
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const add = (author: "customer" | "ai" | "human", text: string, time: string) => setEntries((e) => [...e, { id: `x${++seq.current}`, author, text, sentAt: time }]);

  const agentSays = (lines: string[], done?: () => void) => {
    let t = 0;
    lines.forEach((line, i) => {
      later((t += 900), () => setTyping("human"));
      later((t += 1400), () => {
        setTyping(null);
        add("human", line, i ? "21:46" : "21:45");
        if (i === lines.length - 1) done?.();
      });
    });
  };
  const connect = () => {
    setPosition(undefined);
    setStage("joined");
    agentSays(AGENT_LINES);
  };
  const joinQueue = () => {
    clear();
    const q = queueRef.current;
    setStage("queued");
    if (q === "closed") return later(2400, () => setStage("unstaffed"));
    let n = q === "long" ? 3 : 1;
    setPosition(n);
    const step = () =>
      later(1700, () => {
        if (n > 1) {
          setPosition(--n);
          step();
        } else connect();
      });
    step();
  };

  return (
    <>
      <HumanHandoff
        className="mx-auto"
        title="Harbour Stays"
        subtitle="Guest help, open all night"
        stage={stage}
        assistant={{ name: "Lumen Swift 2" }}
        entries={entries}
        typingBy={typingBy}
        brief={BRIEF}
        agent={AGENT}
        queuePosition={position}
        wait="about 3 min"
        onAskForPerson={() => {
          setEntries((e) => [...e, { id: "handoff", kind: "handoff" }]);
          joinQueue();
        }}
        onLeaveQueue={() => {
          clear();
          setPosition(undefined);
          setEntries((e) => e.filter((x) => x.id !== "handoff"));
          setStage("ai");
        }}
        onQueueAgain={joinQueue}
        onSend={(text) => {
          add("customer", text, "21:47");
          if (stage === "joined") {
            clear();
            setTyping(null);
            agentSays([AGENT_CLOSE], () => setStage("solved"));
          } else if (stage === "ai") {
            clear();
            later(500, () => setTyping("ai"));
            later(1700, () => {
              setTyping(null);
              add("ai", ASSISTANT_RETRY, "21:47");
            });
          }
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Queue">
            <SegmentedControl
              aria-label="Queue"
              size="sm"
              value={queue}
              onValueChange={(v) => setQueue(v as Queue)}
              options={[
                { value: "short", label: "Next in line" },
                { value: "long", label: "Third in line" },
                { value: "closed", label: "Desk closed" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Demo">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                clear();
                setTyping(null);
                setPosition(undefined);
                setEntries(OPENING);
                setStage("ai");
              }}
            >
              Start over
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
