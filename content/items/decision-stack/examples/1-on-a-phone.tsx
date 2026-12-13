"use client";

import { useState } from "react";
import { applyDecision, DecisionStack } from "@/components/ui/some-uiux/decision-stack/decision-stack";
import { DECISIONS } from "./0-decision-stack";

export const title = "On a phone";

export default function DecisionStackPhoneExample() {
  const [queue, setQueue] = useState(DECISIONS);
  return (
    <div className="mx-auto w-full max-w-[390px]">
      <DecisionStack decisions={queue} total={DECISIONS.length} onDecide={(d, c) => setQueue((q) => applyDecision(q, d.id, c))} />
    </div>
  );
}
