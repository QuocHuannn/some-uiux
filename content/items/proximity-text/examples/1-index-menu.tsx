"use client";

import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ProximityText } from "@/components/ui/some-uiux/proximity-text/proximity-text";

export const title = "Index menu";

const ROWS = [
  { label: "Field notes", count: "24" },
  { label: "Printed matter", count: "9" },
  { label: "Night walks", count: "13" },
  { label: "Correspondence", count: "41" },
];

export default function ProximityIndexExample() {
  return (
    <nav aria-label="Archive sections" className="mx-auto w-full max-w-[560px] px-5 py-10">
      <ul className="divide-y divide-border border-y border-border">
        {ROWS.map((row) => (
          <li key={row.label}>
            <a href="#archive" className={cn("flex items-baseline justify-between gap-4 rounded-sm py-3", focusRing)}>
              <ProximityText text={row.label} from={250} to={800} falloff="gaussian" radius={90} intro={false} className="text-[28px] leading-tight tracking-tight sm:text-[36px]" />
              <span className="text-[13px] text-muted-foreground tabular-nums">{row.count}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[13px] text-muted-foreground">One reach crosses rows: moving down the list hands the weight from one line to the next.</p>
    </nav>
  );
}
