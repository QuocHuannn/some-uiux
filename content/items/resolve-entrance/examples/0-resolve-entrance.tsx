"use client";

import { useState } from "react";
import { ResolveEntrance } from "@/components/ui/some-uiux/resolve-entrance";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit";
import { KeyCard } from "./_key-card";

export const title = "Resolve Entrance";
export const flush = true;

const Check = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function ResolveEntranceExample() {
  const [outline, setOutline] = useState(true);
  const [sheen, setSheen] = useState(true);
  const [run, setRun] = useState(0);
  return (
    <div className="flex justify-center bg-[radial-gradient(color-mix(in_srgb,var(--foreground)_14%,transparent)_1px,transparent_1px)] [background-size:16px_16px] px-4 py-12">
      <ResolveEntrance key={`${run}-${outline}-${sheen}`} trigger={run ? "mount" : "view"} outline={outline} sheen={sheen}>
        <KeyCard />
      </ResolveEntrance>
      <ExamplePanel>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" icon={outline ? <Check /> : undefined} className={outline ? PRESSED : UNPRESSED} aria-pressed={outline} onClick={() => setOutline(!outline)}>
            Outline
          </Button>
          <Button variant="secondary" size="sm" icon={sheen ? <Check /> : undefined} className={sheen ? PRESSED : UNPRESSED} aria-pressed={sheen} onClick={() => setSheen(!sheen)}>
            Sheen
          </Button>
          <Button variant="secondary" size="sm" className="ml-auto" onClick={() => setRun((r) => r + 1)}>
            Replay
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
