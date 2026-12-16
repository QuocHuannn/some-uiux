"use client";

import { useState } from "react";
import { AiFeatureLaunch } from "@/components/ui/some-uiux/ai-feature-launch/ai-feature-launch";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "AI Feature Launch";

/** A pretend settings call that honours the abort signal. */
function saveSetting(ms: number, fail: boolean, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const timer = setTimeout(() => (fail ? reject(new Error("The settings service did not answer.")) : resolve()), ms);
  signal.addEventListener("abort", () => {
    clearTimeout(timer);
    reject(signal.reason);
  });
  return promise;
}

export default function AiFeatureLaunchExample() {
  const [viewer, setViewer] = useState("admin");
  const [result, setResult] = useState("ok");
  return (
    <>
      <AiFeatureLaunch
        className="mx-auto"
        canManage={viewer === "admin"}
        onEnabledChange={(_, signal) => saveSetting(result === "slow" ? 3000 : 900, result === "fail", signal)}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Viewer">
            <SegmentedControl
              aria-label="Viewer"
              size="sm"
              value={viewer}
              onValueChange={setViewer}
              options={[
                { value: "admin", label: "Admin" },
                { value: "member", label: "Member" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Saving">
            <SegmentedControl
              aria-label="Saving"
              size="sm"
              value={result}
              onValueChange={setResult}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "slow", label: "Slow, flip again to cancel" },
                { value: "fail", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
