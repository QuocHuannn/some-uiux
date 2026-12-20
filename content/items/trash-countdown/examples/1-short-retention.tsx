"use client";

import { useEffect, useState } from "react";
import { TrashCountdown, type TrashItem } from "@/components/ui/some-uiux/trash-countdown/trash-countdown";

export const title = "Short retention";

const DAY = 86_400_000;
const AGES: [string, string, number][] = [
  ["standup-recording.m4a", "Meetings", 6.7],
  ["q3-roadmap-old.key", "Planning", 5.2],
  ["logo-tests.fig", "Design", 1],
];

/** A seven-day trash where two of three items are close to the end. Times are set after mount, never during render. */
export default function ShortRetentionExample() {
  const [items, setItems] = useState<TrashItem[]>(() => AGES.map(([name, location]) => ({ id: name, name, location, deletedAt: 0 })));
  useEffect(() => {
    const now = Date.now();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the demo dates need the clock, which is read only after mount
    setItems(AGES.map(([name, location, age]) => ({ id: name, name, location, deletedAt: now - age * DAY })));
  }, []);
  return (
    <div className="mx-auto grid w-full max-w-[520px] justify-items-center px-4 py-10">
      <TrashCountdown items={items} retentionDays={7} soonDays={2} onRestore={(id) => setItems((all) => all.filter((i) => i.id !== id))} onEmpty={() => setItems([])} />
    </div>
  );
}
