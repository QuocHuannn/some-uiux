"use client";

import { useState } from "react";
import { HoldButton } from "@/components/ui/some-uiux/hold-button/hold-button";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Hold Button 2";

export default function HoldButton2Example() {
  const [run, setRun] = useState(0);
  return (
    <div className="flex flex-col items-start gap-2">
      <HoldButton key={run} className="[&_button]:min-w-[190px]" tone="primary" duration={900} doneLabel="Deployed v2.14" busyLabel="Deploying…" onComplete={() => new Promise((r) => setTimeout(r, 900))}>
        Hold to deploy v2.14
      </HoldButton>
      <Button variant="ghost" size="sm" onClick={() => setRun((n) => n + 1)}>
        Reset demo
      </Button>
    </div>
  );
}
