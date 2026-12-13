"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Gauge } from "@/components/ui/some-uiux/gauge/gauge";

export const title = "Waiting for a reading";

export default function NoReadingExample() {
  const [ready, setReady] = useState(false);

  return (
    <div className="flex w-full flex-col items-center gap-6 py-6">
      <div className="flex flex-wrap items-end justify-center gap-8">
        <Gauge value={ready ? 99.2 : null} variant="circle" animateOnMount format={(v) => `${v}%`} label="Uptime" />
        <Gauge value={ready ? 72 : null} animateOnMount format={(v) => String(v)} label="Health score" />
        <Gauge value={ready ? 38 : null} variant="semicircle" animateOnMount label="Battery" />
      </div>
      <Button variant="secondary" size="sm" onClick={() => setReady((r) => !r)}>
        {ready ? "Clear readings" : "Take a reading"}
      </Button>
    </div>
  );
}
