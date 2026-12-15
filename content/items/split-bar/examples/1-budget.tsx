"use client";

import { useState } from "react";
import { SplitBar, type SplitSegment } from "@/components/ui/some-uiux/split-bar/split-bar";
import { Card, CardContent } from "@/components/ui/some-uiux/card";
import { buttonClass } from "@/components/ui/some-uiux/button";

export const title = "Budget";

const GRANT: SplitSegment[] = [
  { id: "staff", label: "Research staff", value: 218_400 },
  { id: "kit", label: "Lab equipment", value: 86_750 },
  { id: "field", label: "Fieldwork", value: 41_300 },
  { id: "pub", label: "Publishing", value: 12_600 },
  { id: "over", label: "Overheads", value: 27_900 },
];

const DRIVE: SplitSegment[] = [
  { id: "raw", label: "Raw footage", value: 1_420 },
  { id: "edits", label: "Edits", value: 386 },
  { id: "audio", label: "Audio", value: 97 },
  { id: "docs", label: "Scripts", value: 12 },
  { id: "spare", label: "Spare", value: 133, color: "color-mix(in oklab, var(--muted-foreground) 35%, var(--background))" },
];

const EUR: Intl.NumberFormatOptions = { style: "currency", currency: "EUR", maximumFractionDigits: 0 };

export default function BudgetExample() {
  const [hidden, setHidden] = useState<string[]>(["over"]);
  return (
    <div className="mx-auto flex w-full max-w-[580px] flex-col gap-4 p-4 sm:p-6">
      <Card>
        <CardContent className="pt-5">
          <SplitBar title="Wetland survey grant" description="Overheads are excluded from the funder’s cap" segments={GRANT} format={EUR} hidden={hidden} onHiddenChange={setHidden} />
          <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
            <p className="min-w-0 flex-1 truncate text-[12.5px] text-muted-foreground" aria-live="polite">
              {hidden.length ? `Not counted: ${hidden.map((h) => GRANT.find((b) => b.id === h)?.label).join(", ")}` : "All lines counted"}
            </p>
            <button type="button" className={buttonClass("secondary", "sm")} disabled={hidden.length === 0} onClick={() => setHidden([])}>
              Count all
            </button>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-5">
          <SplitBar title="Edit drive" description="2 TB external disk" unit="GB" totalLabel="Size" segments={DRIVE} legend={false} />
        </CardContent>
      </Card>
    </div>
  );
}
