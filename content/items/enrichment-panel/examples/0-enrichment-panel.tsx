"use client";

import { useEffect, useRef, useState } from "react";
import { EnrichmentPanel } from "@/components/ui/some-uiux/blocks/crm/enrichment-panel/enrichment-panel";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import { FIELDS, SUBJECT, sleep } from "./demo-data";

export const title = "Enrichment Panel";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function EnrichmentPanelExample() {
  const [failNext, setFailNext] = useState(false);
  const [received, setReceived] = useState<string[] | null>(null);
  // The handler reads the ref when it runs, so a click flips the very next run.
  const fail = useRef(false);
  useEffect(() => {
    fail.current = failNext;
  }, [failNext]);

  return (
    <>
      <EnrichmentPanel
        subject={SUBJECT}
        onEnrich={async (signal) => {
          await sleep(3000, signal);
          if (fail.current) {
            setFailNext(false);
            throw new Error("The company site did not answer in time.");
          }
          return FIELDS;
        }}
        onApply={async (changes) => {
          await sleep(600);
          setReceived(changes.map((c) => c.key));
        }}
      />
      {received && <p className="mt-3 text-[13px] leading-5 text-muted-foreground">onApply received: {received.join(", ")}</p>}
      <ExamplePanel>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" aria-pressed={failNext} icon={failNext ? <Check /> : undefined} className={failNext ? PRESSED : UNPRESSED} onClick={() => setFailNext((v) => !v)}>
            Fail the next run
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
