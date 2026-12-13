"use client";

import { useState } from "react";
import { OAuthConsent, type OAuthScope } from "@/components/ui/some-uiux/oauth-consent/oauth-consent";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Authorize app";

const SCOPES: OAuthScope[] = [
  { id: "profile", label: "See your name and email", level: "read" },
  { id: "runs:read", label: "Read your projects, runs and traces", description: "Including prompts and model outputs in those runs.", level: "read" },
  { id: "runs:write", label: "Start and stop runs", description: "Uses your workspace's model credits.", level: "write" },
  { id: "agent", label: "Act for you while you're away", description: "Keeps access with a refresh token until you revoke it.", level: "sensitive" },
];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function OAuthConsentExample() {
  const [app, setApp] = useState<"verified" | "unverified">("verified");
  const [state, setState] = useState<"ready" | "loading" | "invalid">("ready");
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="flex w-full justify-center py-6">
        <OAuthConsent
          key={`${app}-${state}-${run}`}
          app={
            app === "verified"
              ? { name: "Tidewater Agent", publisher: "Tidewater Labs", website: "tidewater.dev", verified: true, privacyHref: "#privacy", termsHref: "#terms" }
              : { name: "notes-sync", website: "notes-sync.example" }
          }
          account={{ name: "Maya Okafor", email: "maya@harborlabs.dev", avatar: "/demo/avatars/ana-costa.svg" }}
          scopes={app === "verified" ? SCOPES : SCOPES.slice(0, 2)}
          redirectUri={app === "verified" ? "https://app.tidewater.dev/oauth/callback?state=x81f" : "http://localhost:4873/callback"}
          loading={state === "loading"}
          invalid={state === "invalid" ? "The app sent a redirect address it didn't register. Go back to the app and try connecting again." : undefined}
          onSwitchAccount={() => undefined}
          onDecision={async () => {
            await sleep(800);
            return { ok: true };
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="App">
            <SegmentedControl aria-label="App" size="sm" value={app} onValueChange={(x) => setApp(x as typeof app)} options={[{ value: "verified", label: "Verified" }, { value: "unverified", label: "Unverified" }]} />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={(x) => setState(x as typeof state)} options={[{ value: "ready", label: "Ready" }, { value: "loading", label: "Loading" }, { value: "invalid", label: "Invalid" }]} />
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
