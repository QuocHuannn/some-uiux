"use client";

import { useState } from "react";
import { SaveState } from "@/components/ui/some-uiux/save-state/save-state";

export const title = "Edited elsewhere";

const LAST_SAVED = Date.now() - 60_000;

export default function EditedElsewhereExample() {
  const [resolved, setResolved] = useState<string | null>(null);
  return (
    <div className="w-full max-w-[460px] space-y-2 rounded-xl border bg-background p-4">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium">Pricing copy</span>
        <SaveState state={resolved ? "saved" : "conflict"} conflictBy="Leo Park" onReview={() => {}} onResolve={(c) => setResolved(c)} lastSavedAt={LAST_SAVED} />
      </div>
      {resolved ? <p className="text-[12.5px] text-muted-foreground">Kept {resolved === "mine" ? "your" : "their"} version.</p> : null}
    </div>
  );
}
