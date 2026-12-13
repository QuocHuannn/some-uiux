"use client";

import { useState } from "react";
import { JobPost } from "@/components/ui/some-uiux/careers/careers";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { ROLES } from "./_data";

export const title = "Job page";
export const flush = true;

export default function JobPostExample() {
  const [outcome, setOutcome] = useState<"ok" | "error">("ok");
  const [key, setKey] = useState(0);
  return (
    <>
      <JobPost
        key={key}
        role={ROLES[0]}
        back={{ label: "All open roles", href: "#careers" }}
        intro="The runtime is the part of the platform that runs every agent step: scheduling tool calls, retrying model errors and keeping each run replayable. You'll own a piece of it end to end."
        applyNote="We reply to every application within five working days."
        onApply={() => new Promise<void>((resolve, reject) => setTimeout(() => (outcome === "ok" ? resolve() : reject(new Error("We couldn't save your application. Try again in a minute."))), 900))}
        sections={[
          {
            title: "What you'll do",
            body: (
              <ul>
                <li>Design how runs pause for human approval and resume hours later without losing state.</li>
                <li>Cut p95 step latency, today 340 ms, by moving scheduling closer to the model call.</li>
                <li>Pair with research on replaying runs against new models.</li>
              </ul>
            ),
          },
          {
            title: "What we look for",
            body: (
              <ul>
                <li>Five or more years building backend systems that other teams depend on.</li>
                <li>Comfort with queues, retries and the bugs that live between them.</li>
                <li>Clear writing: most of our design happens in docs.</li>
              </ul>
            ),
          },
          { title: "Nice to have", body: <p>Experience running LLM workloads in production, or with durable execution engines.</p> },
        ]}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Apply">
            <SegmentedControl
              aria-label="Apply outcome"
              size="sm"
              value={outcome}
              onValueChange={(v) => {
                setOutcome(v as "ok" | "error");
                setKey((k) => k + 1);
              }}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "error", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
