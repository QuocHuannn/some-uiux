"use client";

import { useEffect, useRef, useState } from "react";
import { HandoffBaton, type BatonAgent, type BatonPass } from "@/components/ui/some-uiux/handoff-baton/handoff-baton";
import { Button } from "@/components/ui/some-uiux/button";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Handoff Baton";

const AGENTS: BatonAgent[] = [
  { id: "planner", name: "Planner", role: "Splits the brief" },
  { id: "researcher", name: "Researcher", role: "Finds sources" },
  { id: "writer", name: "Writer", role: "Drafts the email" },
  { id: "reviewer", name: "Reviewer", role: "Checks every claim" },
];
const NOTES: Record<string, string> = { planner: "Brief and 4 sources", researcher: "Sources, ranked", writer: "First draft" };

export default function HandoffBatonExample() {
  const [holder, setHolder] = useState("planner");
  const [history, setHistory] = useState<BatonPass[]>([]);
  const [stacked, setStacked] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => stop, []);

  const pass = (from: string, to: string) => {
    setHistory((h) => [...h, { from, to, at: "just now", note: NOTES[from] }]);
    setHolder(to);
  };
  const next = () => {
    stop();
    const i = AGENTS.findIndex((a) => a.id === holder);
    const to = AGENTS[(i + 1) % AGENTS.length]!.id;
    if (to === "planner") back();
    else pass(holder, to);
  };
  const back = () => {
    stop();
    setHistory([]);
    setHolder("planner");
  };
  const run = () => {
    stop();
    setHistory([]);
    setHolder("planner");
    AGENTS.slice(1).forEach((a, i) => {
      timers.current.push(setTimeout(() => pass(AGENTS[i]!.id, a.id), 1200 * (i + 1)));
    });
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[860px] py-2">
        <HandoffBaton agents={AGENTS} holder={holder} task={{ title: "Renewal email for Quill & Ladder" }} carried={["Brief"]} history={history} layout={stacked ? "stack" : "auto"} />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={stacked} onPressedChange={setStacked}>
              Stacked
            </Toggle>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={run}>
              Run the relay
            </Button>
            <Button variant="secondary" size="sm" onClick={next}>
              Pass
            </Button>
            <Button variant="secondary" size="sm" onClick={back}>
              Back to the planner
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
