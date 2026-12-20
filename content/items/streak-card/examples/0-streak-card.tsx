"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { StreakCard } from "@/components/ui/some-uiux/streak-card/streak-card";
import { useLocalToday } from "@/components/ui/some-uiux/streak-calendar/streak-calendar";
import { addDays } from "@/components/ui/some-uiux/streak-calendar/streak-utils";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Streak Card";
export const flush = true;

const HISTORY = [
  { value: "run", label: "On a run" },
  { value: "fresh", label: "Fresh start" },
  { value: "empty", label: "No rest left" },
];

/** A made-up sketching habit, counted back from today: the same on every visit. */
function history(today: string, kind: string) {
  const active: string[] = [];
  const rest: string[] = [];
  for (let i = 60; i >= 1; i--) {
    const day = addDays(today, -i);
    if (kind === "fresh" && i <= 3) continue;
    if (i === 6 || (i > 20 && i % 9 === 0)) rest.push(day);
    else if (i <= 13 || (i * 29) % 7 < 5) active.push(day);
  }
  return { active, rest, sketches: kind === "fresh" ? 48 : 131 };
}

export default function StreakCardExample() {
  const today = useLocalToday();
  const [kind, setKind] = useState("run");
  // Days logged or rested here, as day keys: a page left open past midnight keeps them and shows a fresh, open today.
  const [loggedDays, setLoggedDays] = useState<string[]>([]);
  const [restDays, setRestDays] = useState<string[]>([]);
  const logged = !!today && loggedDays.includes(today);
  const toggle = (days: string[], on: boolean) => (on ? [...days, today!] : days.filter((d) => d !== today));

  // The made-up history is laid out once from the first day seen, so it does not shift when midnight passes.
  const [origin, setOrigin] = useState<string | null>(null);
  if (origin === null && today) setOrigin(today);
  const data = useMemo(() => (origin ? history(origin, kind) : { active: [], rest: [], sketches: 0 }), [origin, kind]);
  const active = useMemo(() => [...data.active, ...loggedDays], [data, loggedDays]);
  const rest = useMemo(() => [...data.rest, ...restDays], [data, restDays]);
  const bank = Math.max(0, (kind === "empty" ? 0 : 2) - restDays.length);

  return (
    <div className="mx-auto grid w-full max-w-[440px] gap-3 px-4 py-8">
      <StreakCard
        title="Daily sketch"
        today={today ?? undefined}
        active={active}
        rest={rest}
        labels={{ active: "sketched" }}
        total={{ value: data.sketches + loggedDays.length, label: "Sketches" }}
        freezes={{ left: bank, max: 3, note: "You earn a rest day for every seven days you sketch, up to three." }}
        onRestToday={(on) => setRestDays((d) => toggle(d, on))}
        action={
          <Button
            size="sm"
            variant={logged ? "secondary" : "primary"}
            aria-pressed={logged}
            onClick={() => {
              setLoggedDays((d) => toggle(d, !logged));
              if (!logged) setRestDays((d) => toggle(d, false));
            }}
          >
            {logged ? "Sketched today" : "Log a sketch"}
          </Button>
        }
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="History">
            <SegmentedControl
              aria-label="History"
              size="sm"
              options={HISTORY}
              value={kind}
              onValueChange={(k) => {
                setKind(k);
                setLoggedDays([]);
                setRestDays([]);
              }}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
