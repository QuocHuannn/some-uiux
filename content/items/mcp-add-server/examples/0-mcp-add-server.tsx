"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { McpAddServer, simulateConnect, type McpConnect, type McpNewServer } from "@/components/ui/some-uiux/mcp-add-server/mcp-add-server";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "MCP Add Server";

type Check = "works" | "fails";
type Save = "works" | "fails";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function McpAddServerExample() {
  const [check, setCheck] = useState<Check>("works");
  const [save, setSave] = useState<Save>("works");
  const [run, setRun] = useState(0);
  const [log, setLog] = useState("");

  const onConnect: McpConnect = (draft, io) => simulateConnect(check === "fails" ? { ...draft, target: `${draft.target} fail` } : draft, io);
  const onAdd = async (s: McpNewServer) => {
    setLog(`onAdd("${s.draft.name}", ${s.tools.filter((t) => t.enabled).length} tools on)`);
    await wait(700);
    if (save === "fails") throw new Error("Only workspace admins can add servers. Ask one to approve it.");
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[640px] py-2">
        <McpAddServer key={run} onConnect={onConnect} onAdd={onAdd} onCancel={() => setLog("onCancel()")} defaultDraft={{ name: "Issue tracker", target: "https://mcp.tracker.example.com/mcp", auth: "oauth" }} />
        <p className="mt-3 min-h-5 font-mono text-[12px] break-all text-muted-foreground">{log}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Check">
            <SegmentedControl
              aria-label="Check"
              size="sm"
              value={check}
              onValueChange={(v) => setCheck(v as Check)}
              options={[
                { value: "works", label: "Connects" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Add">
            <SegmentedControl
              aria-label="Add"
              size="sm"
              value={save}
              onValueChange={(v) => setSave(v as Save)}
              options={[
                { value: "works", label: "Works" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setRun((r) => r + 1);
              setLog("");
            }}
          >
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
