"use client";

import { useState } from "react";
import { WebhookTester } from "@/components/ui/some-uiux/webhook-tester/webhook-tester";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Webhook Tester";

export default function WebhookTesterExample() {
  const [run, setRun] = useState(0);
  return (
    <>
      <WebhookTester key={run} className="mx-auto" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Demo">
            <Button size="sm" variant="secondary" onClick={() => setRun((n) => n + 1)}>
              Start over
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
