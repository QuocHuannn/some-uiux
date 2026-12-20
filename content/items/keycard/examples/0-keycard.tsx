"use client";

import { useState } from "react";
import { Keycard, type KeycardTone } from "@/components/ui/some-uiux/keycard/keycard";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Server room door";
export const flush = true;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function KeycardExample() {
  const [tone, setTone] = useState<KeycardTone>("slate");
  const [verdict, setVerdict] = useState<"allow" | "refuse">("allow");
  const [entries, setEntries] = useState(0);
  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <section aria-labelledby="kc-door" className="grid w-full max-w-sm gap-4">
          <header className="flex items-baseline justify-between gap-3">
            <h3 id="kc-door" className="text-[14px] font-medium">
              Level 2 · server room
            </h3>
            <span className="text-[12.5px] text-muted-foreground tabular-nums">{entries} entries today</span>
          </header>
          <Keycard
            holder="Noor Halvorsen"
            detail="Facilities · night shift"
            issuer="Quayside Labs"
            code="0417"
            tone={tone}
            onSwipe={async () => {
              await wait(650);
              if (verdict === "allow") setEntries((n) => n + 1);
              return verdict === "allow";
            }}
          />
        </section>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Reader">
            <SegmentedControl
              aria-label="Reader"
              size="sm"
              value={verdict}
              onValueChange={(v) => setVerdict(v as typeof verdict)}
              options={[
                { value: "allow", label: "Lets in" },
                { value: "refuse", label: "Refuses" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Card">
            <SegmentedControl
              aria-label="Card"
              size="sm"
              value={tone}
              onValueChange={(v) => setTone(v as KeycardTone)}
              options={[
                { value: "slate", label: "Slate" },
                { value: "teal", label: "Teal" },
                { value: "plum", label: "Plum" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
