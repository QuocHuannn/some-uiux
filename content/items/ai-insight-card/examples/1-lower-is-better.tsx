"use client";

import { useState } from "react";
import { AiInsightCard } from "@/components/ui/some-uiux/ai-insight-card/ai-insight-card";
import { REPLY, REPLY_INSIGHT } from "./demo-data";

export const title = "Lower is better, opened";

export default function LowerIsBetterExample() {
  const [vote, setVote] = useState<string>("No rating yet");
  return (
    <div className="mx-auto grid w-full max-w-[600px] gap-3 p-4 sm:p-6">
      <AiInsightCard
        {...REPLY}
        format={(n) => `${Math.round(n)} min`}
        lowerIsBetter
        defaultOpen
        insight={REPLY_INSIGHT}
        readingLabel="Comparing ticket volume and shifts"
        source="Help desk, 1,206 tickets"
        onFeedback={(v) => setVote(v === "up" ? "Rated useful" : v === "down" ? "Rated not useful" : "No rating yet")}
      />
      <p className="text-center text-xs text-muted-foreground">{vote}</p>
    </div>
  );
}
