"use client";

import { useState } from "react";
import { EngineTelegraph } from "@/components/ui/some-uiux/engine-telegraph/engine-telegraph";

export const title = "Without an answer";

const ORDERS = [
  { value: "paused", label: "Paused" },
  { value: "gentle", label: "Gentle" },
  { value: "steady", label: "Steady" },
  { value: "flat out", label: "Flat out" },
];

const RATE: Record<string, string> = { paused: "No pages fetched", gentle: "2 pages a second, nights only", steady: "8 pages a second", "flat out": "30 pages a second, may trip rate limits" };

export default function WithoutAnAnswerExample() {
  const [speed, setSpeed] = useState("steady");
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-14">
      <section aria-labelledby="et-crawl" className="grid w-full max-w-sm justify-items-center gap-4">
        <div className="text-center">
          <h3 id="et-crawl" className="text-[14px] font-medium">
            Docs crawler
          </h3>
          <p className="text-[12.5px] text-muted-foreground">{RATE[speed]}</p>
        </div>
        <EngineTelegraph label="Crawl speed" orders={ORDERS} value={speed} onValueChange={setSpeed} />
      </section>
    </div>
  );
}
