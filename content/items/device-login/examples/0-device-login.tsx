"use client";

import { useState } from "react";
import { DeviceLogin } from "@/components/ui/some-uiux/device-login/device-login";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Device login";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function DeviceLoginExample() {
  const [entry, setEntry] = useState<"typed" | "link">("typed");
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="flex w-full justify-center py-6">
        <DeviceLogin
          key={`${entry}-${run}`}
          defaultCode={entry === "link" ? "WDJB-MJHT" : undefined}
          account={{ email: "maya@harborlabs.dev" }}
          onSwitchAccount={() => undefined}
          onLookup={async (code) => {
            await sleep(700);
            if (code === "EXPIRED0") return { ok: false, error: "This code has expired. Run the login command again for a new one.", kind: "expired" };
            if (code !== "WDJBMJHT") return { ok: false, error: "That code isn't right. Check your terminal (try WDJB-MJHT in this demo).", kind: "invalid" };
            return {
              ok: true,
              request: {
                client: "Harbor CLI 2.4.0",
                device: "MacBook Pro · macOS 15",
                location: "Hanoi, Vietnam",
                ip: "203.113.42.18",
                requestedAt: "2026-12-12T09:28:00Z",
                access: ["Read and start runs in your workspaces", "Push prompts and datasets", "Use your model credits"],
              },
            };
          }}
          onDecision={async () => {
            await sleep(800);
            return { ok: true };
          }}
          footer="Codes expire 10 minutes after they're printed."
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Entry">
            <SegmentedControl aria-label="Entry" size="sm" value={entry} onValueChange={(x) => setEntry(x as typeof entry)} options={[{ value: "typed", label: "Typed" }, { value: "link", label: "From link" }]} />
          </PanelRow>
          <PanelRow label="Demo">
            <Button size="xs" variant="secondary" onClick={() => setRun((n) => n + 1)}>
              Start over
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
