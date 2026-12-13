"use client";

import { useState } from "react";
import { CommandFold } from "@/components/ui/some-uiux/command-fold/command-fold";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Command Fold";

const COMMAND = `cd apps/web && pnpm install --frozen-lockfile && pnpm test -- --run 2>&1 | tail -20; for f in dist/*.js; do wc -c "$f"; done; git status --short`;

export default function CommandFoldExample() {
  const [decision, setDecision] = useState<"approved" | "denied" | null>(null);
  return (
    <div className="mx-auto w-full max-w-[620px] py-4">
      <CommandFold
        title="Run in terminal"
        description="The agent wants to install, test and check bundle sizes in apps/web."
        command={COMMAND}
        actions={
          decision ? (
            <p role="status" className="mr-auto text-[12.5px] text-muted-foreground">
              {decision === "approved" ? "Approved. The agent is running it." : "Denied. The agent will ask another way."}{" "}
              <button type="button" className="font-medium text-foreground underline-offset-2 hover:underline" onClick={() => setDecision(null)}>
                Undo
              </button>
            </p>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => setDecision("denied")}>
                Deny
              </Button>
              <Button size="sm" onClick={() => setDecision("approved")}>
                Approve
              </Button>
            </>
          )
        }
      />
    </div>
  );
}
