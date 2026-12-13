"use client";

import { useState } from "react";
import { ProseDiff } from "@/components/ui/some-uiux/diff/prose-diff";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Prose mode";

const BEFORE =
  "Thanks for reaching out. The export feature is not available on the Starter plan right now, but we are working on it and hope to have it ready in a few weeks. In the meantime you can copy the table by hand or use the API.";
const AFTER = "Thanks for reaching out. Exports are not yet available on the Starter plan, but they ship in the next release. Until then you can copy the table or use the API.";

export default function ProseMode() {
  const [run, setRun] = useState(0);
  return (
    <div className="px-[18px] py-4">
      <ProseDiff
        key={run}
        before={BEFORE}
        after={AFTER}
        footer={
          <Button size="sm" variant="ghost" onClick={() => setRun((n) => n + 1)}>
            Reset
          </Button>
        }
      />
    </div>
  );
}
