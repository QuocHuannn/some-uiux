"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { CanvasComments, type CanvasPin } from "@/components/ui/some-uiux/canvas-comments/canvas-comments";

export const title = "Canvas Comments";

/** A coloured letter tile standing in for a product logo (the demo agents are invented). */
const Mark = ({ letter, bg }: { letter: string; bg: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect width="24" height="24" rx="6" fill={bg} />
    <text x="12" y="16.5" textAnchor="middle" fontSize="13" fontWeight="600" fill="#fff" fontFamily="inherit">{letter}</text>
  </svg>
);

const mara = { id: "mara", name: "Mara Lind", avatar: "/demo/agents/mara-lind.svg" };
const sam = { id: "sam", name: "Sam Okafor", avatar: "/demo/agents/sam-okafor.svg" };
const atlas = { id: "atlas", name: "Atlas", kind: "agent" as const, role: "Planner", icon: <Mark letter="A" bg="#4f46e5" /> };

const PINS: CanvasPin[] = [
  { id: "p1", x: 0.24, y: 0.25, author: mara, body: "The title should say what a board is for, not just ask for one.", meta: "2 replies" },
  { id: "p2", x: 0.82, y: 0.74, author: atlas, body: "Suggests sample cards from the team's template." },
  { id: "p3", x: 0.36, y: 0.8, author: sam, body: "Continue sits under the fold at 390. Move it up?", resolved: true },
];

export default function Example() {
  const [pins, setPins] = useState(PINS);
  const [active, setActive] = useState<string | null>("p1");
  const [adding, setAdding] = useState(false);

  return (
    <div className="flex w-full flex-col gap-3 px-4 py-10 sm:px-8">
      <div className="flex items-center gap-3">
        <p className="font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">Demo content</p>
        <Button variant={adding ? "primary" : "secondary"} size="sm" className="ml-auto" aria-pressed={adding} onClick={() => setAdding((a) => !a)}>
          {adding ? "Click the canvas to comment" : "Comment mode"}
        </Button>
      </div>
      <CanvasComments
        pins={pins}
        active={active}
        onActiveChange={setActive}
        adding={adding}
        onAdd={(x, y) => {
          const id = `p${100 + pins.length}`;
          setPins((list) => [...list, { id, x, y, author: mara, body: "New comment" }]);
          setActive(id);
          setAdding(false);
        }}
      >
        <div className="flex aspect-[16/10] w-full items-center justify-center bg-foreground/[0.04] p-6">
          <div className="w-full max-w-md rounded-xl bg-card p-5 shadow-xs ring-1 ring-foreground/10">
            <p className="text-[18px] font-semibold tracking-tight">Make your first board</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {["Plan", "Draft", "Ship"].map((t) => (
                <div key={t} className="h-20 rounded-lg bg-muted p-2.5 text-[12.5px] font-medium">
                  {t}
                </div>
              ))}
            </div>
            <div className="mt-4 inline-flex h-8 items-center rounded-lg bg-foreground px-3 text-[13px] font-medium text-background">Continue</div>
          </div>
        </div>
      </CanvasComments>
    </div>
  );
}
