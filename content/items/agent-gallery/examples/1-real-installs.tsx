"use client";

import { useEffect, useRef, useState } from "react";
import { AgentGallery, sampleAgents, sampleCategories } from "@/components/ui/some-uiux/agent-gallery/agent-gallery";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Real installs";

export default function AgentGalleryRealInstalls() {
  const [next, setNext] = useState("fail");
  const nextRef = useRef(next);
  useEffect(() => {
    nextRef.current = next;
  }, [next]);
  const [installed, setInstalled] = useState<string[]>(["triage"]);
  const [category, setCategory] = useState("Customer care");
  const [log, setLog] = useState("Nothing yet.");
  return (
    <>
      <AgentGallery
        className="mx-auto"
        title="Support agents"
        description=""
        agents={sampleAgents}
        categories={sampleCategories}
        workspaces={[{ id: "care", name: "Care team", detail: "Business · 12 seats" }]}
        category={category}
        onCategoryChange={(c) => {
          setCategory(c);
          setLog(`onCategoryChange: ${c}`);
        }}
        installed={installed}
        onInstalledChange={(ids) => {
          setInstalled(ids);
          setLog(`onInstalledChange: ${ids.join(", ")}`);
        }}
        onInstall={async (agent, workspace, signal) => {
          const { promise, resolve, reject } = Promise.withResolvers<void>();
          const t = setTimeout(resolve, 900);
          signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
          await promise;
          if (nextRef.current === "fail") {
            setNext("ok");
            throw new Error(`An admin of ${workspace.name} has to approve the Help desk app first.`);
          }
          setLog(`onInstall: ${agent.id} → ${workspace.id}`);
        }}
        onPreview={(agent) => setLog(`onPreview: ${agent.id}`)}
        onOpen={(agent) => setLog(`onOpen: ${agent.id}`)}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next install">
            <SegmentedControl
              aria-label="Next install"
              size="sm"
              value={next}
              onValueChange={setNext}
              options={[
                { value: "fail", label: "Needs approval" },
                { value: "ok", label: "Succeeds" },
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
