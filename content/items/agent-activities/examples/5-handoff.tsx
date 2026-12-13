"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { toolIcon } from "@/lib/some-uiux/icons/tool-icons";
import { HandoffActivity } from "@/components/ui/some-uiux/agent-activities/agent-activities";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Handoff";

const TOTAL = 30_000;
const SHIELD = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
    <path d="M9 12l2.2 2.2L15.5 10" />
  </svg>
);

export default function HandoffExample() {
  // The deadline is read from the clock after mount: a Date.now() during render differs between the server and the browser.
  const [endsAt, setEndsAt] = useState<Date | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- demo state set once on mount
  useEffect(() => setEndsAt(new Date(Date.now() + TOTAL)), []);
  const restart = () => setEndsAt(new Date(Date.now() + TOTAL));
  return (
    <>
      <div className="flex min-h-60 items-center justify-center py-8 sm:[zoom:1.3]">
        <div className="w-full max-w-sm">
          {endsAt && <HandoffActivity from="triage-bot" to="checker" fromIcon={toolIcon("Huddle")} toIcon={SHIELD} endsAt={endsAt} totalMs={TOTAL} onHandoff={() => setEndsAt(new Date())} onCancel={restart} />}
        </div>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button variant="secondary" size="sm" onClick={restart}>
            Restart (30s)
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
