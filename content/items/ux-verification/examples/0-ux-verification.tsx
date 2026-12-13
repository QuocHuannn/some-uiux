"use client";

import { useState } from "react";
import { UxVerification } from "@/components/ui/some-uiux/ux-verification/ux-verification";
import { Button } from "@/components/ui/some-uiux/button";
import { REPORT } from "../data";

export const title = "UX Verification";

export default function UxVerificationExample() {
  const [asked, setAsked] = useState<string | null>(null);
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col gap-3 py-4">
      <UxVerification
        report={REPORT}
        renderActions={(check) =>
          check.status === "passed" ? null : (
            <Button size="xs" variant="secondary" onClick={() => setAsked(check.title)}>
              Ask the agent to fix
            </Button>
          )
        }
      />
      <p role="status" className="min-h-5 text-[12.5px] text-muted-foreground">
        {asked ? `Sent to the agent: fix “${asked}”.` : "Focus the evidence and use the arrow keys, Home and End; Space plays the slideshow."}
      </p>
    </div>
  );
}
