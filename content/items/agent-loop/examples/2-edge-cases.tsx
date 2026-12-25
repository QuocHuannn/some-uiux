"use client";

import { useState } from "react";
import { AgentLoop, type AgentLoopIteration } from "@/components/ui/some-uiux/agent-loop/agent-loop";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const STOPPED: AgentLoopIteration[] = [
  {
    gather: { label: "Flaky test report", detail: "checkout.spec failed 3 of 10", tokens: 2100 },
    calls: [{ tool: "Shell", action: "Run the spec 20 times", result: "Failed 6 of 20", status: "error" }],
    verify: { passed: false, note: "Passes 14 of 20; cause unknown" },
  },
];

const LONG: AgentLoopIteration[] = [
  {
    gather: { label: "A very long context block label that has to truncate", detail: "And a detail line that runs well past thirty characters", tokens: 128_400 },
    calls: [{ tool: "A tool with a long name", action: "An action description that goes on and on", result: "A result that is far longer than the lane allows" }],
    verify: { passed: true, note: "A note under the check that is also much too long" },
  },
];

export default function AgentLoopEdgeCases() {
  const [kind, setKind] = useState("stopped");
  return (
    <>
      {kind === "stopped" && <AgentLoop key="stopped" className="mx-auto" iterations={STOPPED} task="The checkout spec fails about one run in three. Make it reliable." model={null} />}
      {kind === "long" && (
        <AgentLoop key="long" className="mx-auto" iterations={LONG} task="A long task caption that wraps onto a second line on narrow cards, to check the spacing holds." labels={{ gather: "Gather all of the context", act: "Take every action" }} model={{ name: "Lumen 4 Pro" }} />
      )}
      {kind === "empty" && <AgentLoop key="empty" className="mx-auto" iterations={[]} task="Nothing has run yet." model={{ name: "Lumen 4 Pro" }} />}
      {kind === "bare" && <AgentLoop key="bare" className="mx-auto" controls={false} loop />}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "stopped", label: "Stops on a failed check" },
                { value: "long", label: "Long text" },
                { value: "empty", label: "No loops" },
                { value: "bare", label: "No controls, repeats" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
