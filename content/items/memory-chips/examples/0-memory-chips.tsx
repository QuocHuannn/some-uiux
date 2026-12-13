"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { MemoryChips, type MemoryChange, type MemoryChip } from "@/components/ui/some-uiux/memory-chips/memory-chips";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Memory Chips";

const SEED: MemoryChip[] = [
  { id: "m1", text: "Installs with the workspace package manager", change: "saved" },
  { id: "m2", text: "Deploys on Thursdays", previous: "Deploys on Fridays", change: "updated" },
  { id: "m3", text: "Works in the billing service", change: "used" },
  { id: "m4", text: "Writes tests with the built-in runner", change: "used" },
];

export default function Example() {
  const [chips, setChips] = useState(SEED);
  // What a forgotten chip was before, so Undo can give it back.
  const [before, setBefore] = useState<Record<string, MemoryChange>>({});
  const [managed, setManaged] = useState(false);
  return (
    <>
      <div className="mx-auto w-full max-w-xl px-1 py-8 sm:px-0">
        <div className="ml-auto mb-5 max-w-[85%] w-fit rounded-2xl rounded-br-md bg-muted px-3.5 py-2 text-[13.5px] leading-snug">
          We moved deploys to Thursday. Can you set up the release checklist for the billing service? And install with the workspace package manager from now on.
        </div>
        <div className="text-[15px] leading-[1.75] text-foreground/90">
          <p>Done. The checklist now runs on Thursday mornings and starts with the billing migrations, then the test suite, then the canary.</p>
          <p className="mt-3">I switched the install step to the workspace package manager and noted it for next time.</p>
        </div>
        <MemoryChips
          className="mt-4"
          chips={chips}
          onForget={(id) => {
            setBefore((b) => ({ ...b, [id]: chips.find((c) => c.id === id)!.change }));
            setChips((list) => list.map((c) => (c.id === id ? { ...c, change: "forgotten" } : c)));
          }}
          onUndo={(id) => setChips((list) => list.map((c) => (c.id === id ? { ...c, change: before[id] ?? "saved" } : c)))}
          onManage={() => setManaged(true)}
        />
        <p aria-live="polite" className="mt-3 min-h-5 text-[12.5px] text-muted-foreground">
          {managed ? "Opened the memory panel." : ""}
        </p>
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setChips(SEED);
              setBefore({});
              setManaged(false);
            }}
          >
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
