"use client";

import { useEffect, useRef, useState } from "react";
import { AgentOrchestrator, type OrchestratorRun } from "@/components/ui/some-uiux/agent-orchestrator/agent-orchestrator";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own run hook";

const PLAN = [
  { id: "menu", title: "Winter menu costs", instruction: "Price every new dish against this week's supplier sheet", workerId: "a" },
  { id: "staff", title: "Holiday rota gaps", instruction: "Find the shifts nobody has picked up between the 20th and the 2nd", workerId: "b" },
  { id: "reviews", title: "Last month's reviews", instruction: "Read last month's guest reviews and pull out repeat complaints", workerId: "c" },
];

const wait = (ms: number, signal: AbortSignal) => {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  return promise;
};

export default function AgentOrchestratorOwnHook() {
  const [reviews, setReviews] = useState("fail");
  const reviewsRef = useRef(reviews);
  useEffect(() => {
    reviewsRef.current = reviews;
  }, [reviews]);
  const [log, setLog] = useState("Nothing yet.");

  // A hook that runs its three lanes one after another inside a single loop; the card does the pacing and the totals.
  const run: OrchestratorRun = async function* ({ plan, signal }) {
    for (const subtask of plan) {
      await wait(300, signal);
      yield { type: "plan", subtask };
    }
    for (const subtask of plan) {
      yield { type: "dispatch", subtaskId: subtask.id };
      await wait(500, signal);
      yield { type: "tool", subtaskId: subtask.id, tool: "Read sheet", target: `${subtask.title.toLowerCase()}.csv` };
      await wait(900, signal);
      yield { type: "usage", subtaskId: subtask.id, tokens: 2100, cost: 0.004 };
      if (subtask.id === "reviews" && reviewsRef.current === "fail") {
        yield { type: "fail", subtaskId: subtask.id, message: "The review export is empty" };
        continue;
      }
      yield { type: "output", subtaskId: subtask.id, delta: "Found three things worth a look", newLine: true };
      await wait(600, signal);
      yield { type: "result", subtaskId: subtask.id, text: subtask.id === "menu" ? "Two dishes cost more than they sell for." : subtask.id === "staff" ? "Four evening shifts are still open." : "Guests keep mentioning slow desserts." };
      await wait(400, signal);
    }
    for (const word of "Raise the price of the two loss-making dishes and post the four open shifts today.".split(" ")) {
      yield { type: "summary", delta: `${word} ` };
      await wait(60, signal);
    }
    yield { type: "done" };
  };

  return (
    <>
      <AgentOrchestrator
        className="mx-auto"
        goal="Get the bistro ready for the holiday weeks"
        lead={{ name: "Lumen 4 Pro" }}
        workers={[
          { id: "a", name: "Nova 5" },
          { id: "b", name: "Corvid Mini" },
          { id: "c", name: "Kestrel K2" },
        ]}
        plan={PLAN}
        run={run}
        autoStart={false}
        onComplete={(r) => setLog(`onComplete: ${r.lanes.filter((l) => l.status === "returned").length} returned, ${r.lanes.filter((l) => l.status === "failed").length} failed`)}
        onConcurrencyChange={(n) => setLog(`onConcurrencyChange: ${n}`)}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Reviews lane">
            <SegmentedControl
              aria-label="Reviews lane"
              size="sm"
              value={reviews}
              onValueChange={setReviews}
              options={[
                { value: "fail", label: "Gives up" },
                { value: "ok", label: "Returns" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Last callback">
            <span className="text-[12.5px] text-muted-foreground">{log}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
