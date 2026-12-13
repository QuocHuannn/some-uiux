"use client";

import { useState } from "react";
import { JsonDiff } from "@/components/ui/some-uiux/json-inspector/json-inspector-diff";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import { ORDER, ORDER_V12 } from "../data";

export const title = "Diff two versions";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function DiffExample() {
  const [only, setOnly] = useState(false);
  const [byId, setById] = useState(true);
  return (
    <>
      <div className="px-0.5 py-4"><JsonDiff key={String(only)} before={ORDER_V12} after={ORDER} beforeLabel="v12" afterLabel="v13" arrayKey={byId ? "id" : undefined} defaultOnlyChanges={only} height={360} /></div>
      <ExamplePanel>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" icon={only ? <Check /> : undefined} className={only ? PRESSED : UNPRESSED} onClick={() => setOnly((o) => !o)}>
            Only changes
          </Button>
          <Button variant="secondary" size="sm" icon={byId ? <Check /> : undefined} className={byId ? PRESSED : UNPRESSED} onClick={() => setById((o) => !o)}>
            Match items by id
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
