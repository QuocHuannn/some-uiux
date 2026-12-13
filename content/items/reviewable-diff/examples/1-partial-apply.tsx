"use client";

import { useState } from "react";
import { ReviewableDiff, type ReviewResult } from "@/components/ui/some-uiux/reviewable-diff/reviewable-diff";
import { PATCH_FILES } from "../data";

export const title = "From a patch, apply what is accepted";

export default function PartialApplyExample() {
  const [result, setResult] = useState<ReviewResult[] | null>(null);
  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-3 py-4">
      <ReviewableDiff title="Gateway limits" files={PATCH_FILES} defaultView="split" requireAll={false} defaultDecisions={{ "config/gateway.yaml": { 0: "accept" } }} onApply={setResult} />
      <p role="status" className="font-mono text-[12px] break-words text-muted-foreground">
        {result ? `onApply: ${result.map((r) => `${r.path} accepted [${r.accepted.join(", ")}] rejected [${r.rejected.join(", ")}]`).join("; ")}` : "requireAll is off: Apply takes the accepted changes and leaves the rest."}
      </p>
    </div>
  );
}
