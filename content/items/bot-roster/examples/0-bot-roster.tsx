"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { BotRoster, type TeamBot } from "@/components/ui/some-uiux/bot-roster/bot-roster";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Bot Roster";

export const BOTS: TeamBot[] = [
  { id: "steward", name: "Steward", hue: "#64748b", status: "working", line: "Coordinator · built 2 bots this month", spend: 0.31 },
  { id: "sorter", name: "Inbox Sorter", hue: "#14b8a6", status: "idle", line: "Sorted 48 emails, 3 left for you", spend: 0.15 },
  { id: "scout", name: "Research Scout", hue: "#8b5cf6", status: "at-cap", line: "2 briefs ready, 1 waiting on its cap", spend: 0.38 },
  { id: "clerk", name: "Receipt Clerk", hue: "#f59e0b", spend: 0.41, trial: { day: 1, days: 7, cap: 2, access: "Read-only" } },
  { id: "scribe", name: "Standup Scribe", hue: "#f43f5e", spend: 0.12, trial: { day: 4, days: 7, cap: 2, access: "Read-only" } },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 14, height: 14 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function BotRosterExample() {
  const [autonomy, setAutonomy] = useState(true);
  const [rowsOpen, setRowsOpen] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <>
      <div className="mx-auto flex w-full max-w-[360px] flex-col gap-3 py-2">
        <BotRoster bots={BOTS} autonomy={autonomy} onAutonomyChange={setAutonomy} period="overnight" onBotClick={rowsOpen ? (b) => setOpened(b.name) : undefined} />
        {opened && rowsOpen && <p className="text-[12.5px] text-muted-foreground">{`Would open ${opened}`}</p>}
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Button variant="secondary" size="sm" icon={autonomy ? <Check /> : undefined} className={autonomy ? PRESSED : UNPRESSED} aria-pressed={autonomy} onClick={() => setAutonomy(!autonomy)}>
              Autonomy
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={rowsOpen ? <Check /> : undefined}
              className={rowsOpen ? PRESSED : UNPRESSED}
              aria-pressed={rowsOpen}
              onClick={() => {
                setRowsOpen(!rowsOpen);
                setOpened(null);
              }}
            >
              Rows open a page
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
