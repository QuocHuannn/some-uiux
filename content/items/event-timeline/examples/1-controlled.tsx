"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EventTimeline } from "@/components/ui/some-uiux/event-timeline/event-timeline";
import { Button } from "@/components/ui/some-uiux/button";
import { COURIER_EVENTS } from "./demo-data";

export const title = "Controlled, ruler only";

export default function ControlledExample() {
  const [id, setId] = useState(COURIER_EVENTS[0]!.id);
  const i = COURIER_EVENTS.findIndex((e) => e.id === id);
  const go = (d: number) => setId(COURIER_EVENTS[Math.min(COURIER_EVENTS.length - 1, Math.max(0, i + d))]!.id);
  return (
    <div className="grid gap-3 py-8">
      <EventTimeline events={COURIER_EVENTS} value={id} onValueChange={setId} years={false} cables={false} itemWidth={260} height={340} aria-label="Courier milestones, compact" />
      <div className="flex items-center justify-center gap-3 px-4">
        <Button size="sm" variant="secondary" icon={<ChevronLeft />} aria-label="Earlier milestone" className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50" aria-disabled={i === 0} onClick={() => go(-1)} />
        <p aria-live="polite" className="min-w-40 text-center text-[13px] tabular-nums text-muted-foreground">
          {i + 1} of {COURIER_EVENTS.length}
        </p>
        <Button size="sm" variant="secondary" icon={<ChevronRight />} aria-label="Later milestone" className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50" aria-disabled={i === COURIER_EVENTS.length - 1} onClick={() => go(1)} />
      </div>
    </div>
  );
}
