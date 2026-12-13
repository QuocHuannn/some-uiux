"use client";

import { useState } from "react";
import { CardInput } from "@/components/ui/some-uiux/card-input/card-input";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Inline";
export const flush = true;

export default function CardInputInlineExample() {
  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  return (
    <div className="flex justify-center px-4 py-12">
      <div className="w-full max-w-[420px] rounded-2xl border border-border bg-card p-5 shadow-xs">
        <h3 className="text-[15px] font-medium">Try Fieldnote free for 30 days</h3>
        <p className="mt-1 text-[13px] text-muted-foreground">Your card is only charged from 12 Jan. Cancel before then and you pay nothing.</p>
        <CardInput className="mt-4" layout="inline" onChange={(_, d) => setReady(d.complete)} />
        <Button className="mt-3 w-full" variant={ready ? "primary" : "secondary"} disabled={!ready} onClick={() => setStarted(true)}>
          {started ? "Trial started" : "Start free trial"}
        </Button>
      </div>
    </div>
  );
}
