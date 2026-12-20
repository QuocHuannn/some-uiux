"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { ValueFlash } from "@/components/ui/some-uiux/value-flash/value-flash";

export const title = "In a table";

interface Line {
  id: string;
  name: string;
  wait: number;
  served: number;
}

const START: Line[] = [
  { id: "bread", name: "Rye and sourdough", wait: 6, served: 41 },
  { id: "fish", name: "Smoked fish", wait: 12, served: 18 },
  { id: "honey", name: "Hill honey", wait: 2, served: 27 },
  { id: "cheese", name: "Goat cheese and curds", wait: 9, served: 33 },
];

// Which stall changes on each tick, and by how much: a fixed script, so every load plays the same.
const STEPS: [number, number][] = [
  [1, -2],
  [0, 1],
  [3, -1],
  [2, 2],
  [1, 3],
  [0, -2],
  [3, 2],
  [2, -1],
];

export default function ValueFlashTableExample() {
  const [lines, setLines] = useState(START);
  const [paused, setPaused] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (paused) return;
    let visible = true;
    const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([e]) => (visible = !!e?.isIntersecting));
    if (box.current) io?.observe(box.current);
    let n = 0;
    const t = setInterval(() => {
      if (!visible || document.hidden) return;
      const [row, change] = STEPS[n % STEPS.length]!;
      n += 1;
      setLines((prev) => prev.map((l, i) => (i === row ? { ...l, wait: Math.max(1, l.wait + change), served: l.served + 1 } : l)));
    }, 1400);
    return () => {
      clearInterval(t);
      io?.disconnect();
    };
  }, [paused]);

  return (
    <div ref={box} className="mx-auto grid w-full max-w-[460px] gap-2">
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <table className="w-full text-[13px]">
          <caption className="sr-only">Market queues, updating live</caption>
          <thead>
            <tr className="border-b border-border text-[12px] text-muted-foreground">
              <th scope="col" className="px-3 py-2 text-start font-medium">
                Stall
              </th>
              <th scope="col" className="px-3 py-2 text-end font-medium">
                Wait, min
              </th>
              <th scope="col" className="px-3 py-2 text-end font-medium">
                Served
              </th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.id} className="border-b border-border last:border-b-0">
                <th scope="row" className="truncate px-3 py-1.5 text-start font-medium">
                  {l.name}
                </th>
                <td className="px-3 py-1.5 text-end">
                  <ValueFlash value={l.wait} tone="down-good" glyph="start" className="-me-1.5" />
                </td>
                <td className="px-3 py-1.5 text-end">
                  <ValueFlash value={l.served} tone="neutral" glyph="start" className="-me-1.5" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between gap-3 text-[12px] text-muted-foreground">
        <span>A shorter wait is good news, so it flashes green.</span>
        <Button size="sm" variant="secondary" onClick={() => setPaused((p) => !p)}>
          {paused ? "Resume" : "Pause"}
        </Button>
      </div>
    </div>
  );
}
