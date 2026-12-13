"use client";

import { toolIcon } from "@/lib/some-uiux/icons/tool-icons";
import { BudgetTicksActivity } from "@/components/ui/some-uiux/agent-activities/agent-activities";

export const title = "Tones";

export default function TonesExample() {
  return (
    <div className="grid gap-8 py-8 sm:grid-cols-2">
      {(["inverse", "surface"] as const).map((tone) => (
        <div key={tone} className="flex flex-col items-center gap-3">
          <div className="w-full max-w-sm">
            <BudgetTicksActivity agent="evals-nightly" icon={toolIcon("Forge")} used={62000} budget={120000} tone={tone} />
          </div>
          <span className="text-[12.5px] text-muted-foreground">{tone === "inverse" ? "Inverse: the opposite of the page" : "Surface: the page's own card, lifted"}</span>
        </div>
      ))}
    </div>
  );
}
