"use client";

import { useRef, useState } from "react";
import { Confetti, type ConfettiHandle } from "@/components/ui/some-uiux/confetti/confetti";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Inside a card";
export const flush = true;

const STEPS = ["Connect a repository", "Invite your team", "Add a model key", "Start your first run"];

export default function InsideACardExample() {
  const confetti = useRef<ConfettiHandle>(null);
  const [done, setDone] = useState<boolean[]>([true, true, false, false]);
  const count = done.filter(Boolean).length;
  const complete = count === STEPS.length;

  const toggle = (i: number, box: HTMLInputElement) => {
    const next = done.map((d, j) => (j === i ? box.checked : d));
    setDone(next);
    // The moment the last step is ticked, burst up from that checkbox, kept inside the card.
    if (box.checked && next.every(Boolean)) void confetti.current?.fire({ from: box, angle: 80, spread: 80, velocity: 18, gravity: 0.8, count: 90, ticks: 150 });
  };

  return (
    <div className="flex justify-center px-4 py-14">
      <div className="relative w-full max-w-[384px] overflow-hidden rounded-2xl border bg-card">
        <Confetti ref={confetti} />
        <div className="border-b px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[15px] font-semibold tracking-tight">Get started</h3>
            <span className="text-[12.5px] tabular-nums text-muted-foreground">
              {count} of {STEPS.length}
            </span>
          </div>
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="h-full origin-left rounded-full bg-[var(--su-accent,var(--primary))] transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" style={{ transform: `scaleX(${count / STEPS.length})` }} />
          </div>
        </div>
        <ul className="flex flex-col gap-3 px-5 py-4">
          {STEPS.map((step, i) => (
            <li key={step}>
              <Checkbox label={step} checked={done[i]} onChange={(e) => toggle(i, e.currentTarget)} />
            </li>
          ))}
        </ul>
        <div className="flex min-h-[52px] items-center justify-between gap-3 border-t px-5 py-3">
          <p role="status" className="text-[13px] text-muted-foreground">
            {complete ? "All set. Your workspace is ready." : `${STEPS.length - count} left`}
          </p>
          <Button size="sm" variant="ghost" className="-mr-3" onClick={() => setDone([true, true, false, false])}>
            Reset
          </Button>
        </div>
      </div>
    </div>
  );
}
