"use client";

import { useState } from "react";
import { AuthorizedApps, type AuthorizedApp } from "@/components/ui/some-uiux/oauth-consent/oauth-consent";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Connected apps";

const APPS: AuthorizedApp[] = [
  { id: "a1", app: { name: "Tidewater Agent", verified: true }, scopes: ["Read runs and traces", "Start and stop runs", "Act for you"], authorizedAt: "2026-11-02T10:00:00Z", lastUsed: "2026-12-12T07:40:00Z" },
  { id: "a2", app: { name: "Eval Board", verified: true }, scopes: ["Read datasets", "Read eval results"], authorizedAt: "2026-08-19T10:00:00Z", lastUsed: "2026-12-09T15:00:00Z" },
  { id: "a3", app: { name: "notes-sync" }, scopes: ["See your name and email"], authorizedAt: "2026-06-30T10:00:00Z" },
];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function ConnectedAppsExample() {
  const [apps, setApps] = useState(APPS);
  const [state, setState] = useState<"list" | "loading" | "fails">("list");
  return (
    <>
      <div className="w-full max-w-[640px]">
        <AuthorizedApps
          apps={apps}
          loading={state === "loading"}
          onRevoke={async (id) => {
            await sleep(700);
            if (state === "fails") return { ok: false, error: "Couldn't revoke access. Try again." };
            setApps((a) => a.filter((x) => x.id !== id));
            return { ok: true };
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={(x) => setState(x as typeof state)} options={[{ value: "list", label: "List" }, { value: "loading", label: "Loading" }, { value: "fails", label: "Errors" }]} />
          </PanelRow>
          <PanelRow label="Data">
            <Button size="xs" variant="secondary" onClick={() => setApps(apps.length ? [] : APPS)}>
              {apps.length ? "Empty" : "Reset apps"}
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
