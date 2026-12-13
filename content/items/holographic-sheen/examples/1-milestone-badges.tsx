"use client";

import { useState, type ReactNode } from "react";
import { HolographicSheen } from "@/components/ui/some-uiux/holographic-sheen/holographic-sheen";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Milestone badges";
export const flush = true;

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <path d={d} />
  </svg>
);

const BADGES: { id: string; title: string; detail: string; earned?: string; icon: ReactNode }[] = [
  { id: "deploy", title: "First deploy", detail: "support-triage went live", earned: "2026-09-02", icon: <Icon d="M8 13.5V6M4.5 9.5 8 6l3.5 3.5M3 2.5h10" /> },
  { id: "tokens", title: "1M tokens", detail: "Across 4 agents", earned: "2026-10-18", icon: <Icon d="M2.5 11.5 6 8l2.5 2.5 5-5M10 5.5h3.5V9" /> },
  { id: "evals", title: "100 evals passed", detail: "In a row, no regressions", earned: "2026-11-27", icon: <Icon d="m3.5 8.5 3 3 6-7" /> },
  { id: "streak", title: "30-day streak", detail: "18 of 30 days so far", icon: <Icon d="M5 7V5a3 3 0 0 1 6 0v2M3.5 7h9v6.5h-9z" /> },
];

export default function MilestoneBadgesExample() {
  const [pinned, setPinned] = useState("evals");
  return (
    <div className="mx-auto grid max-w-4xl grid-cols-1 gap-3 px-4 py-10 min-[440px]:grid-cols-2 sm:px-8 lg:grid-cols-4">
      {BADGES.map((b) => {
        const locked = !b.earned;
        const body = (
          <>
            <span className={cn("grid size-9 place-items-center rounded-full border bg-background/70", locked ? "text-muted-foreground" : "text-foreground")}>{b.icon}</span>
            <p className="mt-3 text-[14px] font-semibold tracking-tight">{b.title}</p>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">{b.detail}</p>
            <div className="mt-auto flex items-center justify-between gap-2 pt-4">
              <span className="font-mono text-[11.5px] whitespace-nowrap text-muted-foreground tabular-nums">{b.earned ?? "Locked"}</span>
              {!locked && (
                <button
                  type="button"
                  aria-pressed={pinned === b.id}
                  aria-label={`Pin ${b.title} to your profile`}
                  onClick={() => setPinned(b.id)}
                  className={cn(
                    "shrink-0 rounded-full border px-2 py-0.5 text-[11.5px] font-medium transition-colors",
                    pinned === b.id ? "border-foreground/20 bg-foreground text-background" : "bg-background/80 text-foreground hover:bg-background",
                    focusRing,
                  )}
                >
                  {pinned === b.id ? "Pinned" : "Pin"}
                </button>
              )}
            </div>
          </>
        );
        return locked ? (
          <div key={b.id} className="flex flex-col rounded-2xl border border-dashed bg-muted/40 p-4">
            {body}
          </div>
        ) : (
          <HolographicSheen key={b.id} trigger={pinned === b.id ? "always" : "hover"} className="flex flex-col p-4">
            {body}
          </HolographicSheen>
        );
      })}
    </div>
  );
}
