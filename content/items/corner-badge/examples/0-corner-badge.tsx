"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { CornerBadge, type CornerBadgeCorner } from "@/components/ui/some-uiux/corner-badge/corner-badge";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Corner badge";
export const flush = true;

/** A bordered card: the badge sits one pixel out so it covers the border at the corner. */
const EDGE: Record<CornerBadgeCorner, string> = {
  "top-left": "-top-px -left-px",
  "top-right": "-top-px -right-px",
  "bottom-left": "-bottom-px -left-px",
  "bottom-right": "-bottom-px -right-px",
};

const PLANS = [
  { name: "Field notes", line: "A journal template with weekly prompts and a mood log.", price: "Free", badge: { tone: "primary" as const, content: "New" } },
  { name: "Studio planner", line: "Bookings, client notes and invoices on one board.", price: "$12", badge: { tone: "foreground" as const, content: <Sparkles aria-label="Featured" role="img" className="size-4" /> } },
  { name: "Recipe box", line: "Scale servings, plan the week and print a shopping list.", price: "$6", badge: { tone: "destructive" as const, content: "−20%" } },
];

export default function CornerBadgeExample() {
  const [corner, setCorner] = useState<CornerBadgeCorner>("top-right");
  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <ul className="grid w-full max-w-3xl gap-4 sm:grid-cols-3">
          {PLANS.map((p) => (
            <li key={p.name} className="relative grid gap-2 rounded-xl border border-border bg-card p-4 pt-12 shadow-xs">
              <CornerBadge corner={corner} tone={p.badge.tone} size={44} className={EDGE[corner]}>
                {p.badge.content}
              </CornerBadge>
              <h3 className="text-[14px] font-medium">{p.name}</h3>
              <p className="text-[13px] leading-relaxed text-muted-foreground">{p.line}</p>
              <p className="mt-1 text-[13px] font-medium tabular-nums">{p.price}</p>
            </li>
          ))}
        </ul>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Corner">
            <SegmentedControl
              aria-label="Corner"
              size="sm"
              value={corner}
              onValueChange={(v) => setCorner(v as CornerBadgeCorner)}
              options={[
                { value: "top-left", label: "Top left" },
                { value: "top-right", label: "Top right" },
                { value: "bottom-left", label: "Bottom left" },
                { value: "bottom-right", label: "Bottom right" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
