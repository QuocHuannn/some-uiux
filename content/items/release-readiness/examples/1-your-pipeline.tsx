"use client";

import { useRef, useState } from "react";
import { ReleaseReadiness, type ReadinessCheck } from "@/components/ui/some-uiux/release-readiness/release-readiness";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your pipeline";

const CHECKS: ReadinessCheck[] = [
  { id: "tests", kind: "auto", title: "Unit and interface tests", detail: "1,284 tests on the release branch", status: "running" },
  { id: "bundle", kind: "auto", title: "App download size", detail: "48.6 MB against a 45 MB limit", status: "failed" },
  { id: "crash", kind: "auto", title: "Crash rate in the 1% group", detail: "0.08% of sessions, under 0.2%", status: "passed" },
  { id: "tablet", kind: "sign-off", title: "Manual pass on tablets", detail: "Landscape layouts on two screen sizes", done: false, owner: { name: "Malia Fonoti" } },
  { id: "store", kind: "sign-off", title: "Store listing screenshots refreshed for the redesigned home screen and settings", done: true, owner: { name: "Kwame Asante" } },
];

function wait(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(t);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

export default function YourPipelineExample() {
  const [run, setRun] = useState("passes");
  const [ship, setShip] = useState("starts");
  const runRef = useRef(run);
  const shipRef = useRef(ship);
  const [last, setLast] = useState("Nothing yet");
  return (
    <>
      <ReleaseReadiness
        className="mx-auto"
        title="Android 6.12"
        description="Phased store release · 1% live since Monday"
        checks={CHECKS}
        stages={[1, 10, 50, 100]}
        live={1}
        onRunCheck={async (check, signal) => {
          await wait(1400, signal);
          if (check.id === "tests") return { detail: "1,284 tests passed in 6 min" };
          if (runRef.current === "fails") throw new Error("Still 46.1 MB: the new fonts were not subset.");
          return { detail: "43.9 MB against a 45 MB limit" };
        }}
        onRelease={async (stage, signal) => {
          await wait(1000, signal);
          if (shipRef.current === "fails") throw new Error("The store rejected the change: a review is still pending.");
          setLast(`onRelease(${stage})`);
        }}
        onSignOff={(id, done) => setLast(`onSignOff("${id}", ${done})`)}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next run">
            <SegmentedControl
              aria-label="Next run"
              size="sm"
              value={run}
              onValueChange={(v) => {
                setRun(v);
                runRef.current = v;
              }}
              options={[
                { value: "passes", label: "Passes" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Next rollout">
            <SegmentedControl
              aria-label="Next rollout"
              size="sm"
              value={ship}
              onValueChange={(v) => {
                setShip(v);
                shipRef.current = v;
              }}
              options={[
                { value: "starts", label: "Starts" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Last call">
            <span className="text-[12.5px] text-muted-foreground">{last}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
