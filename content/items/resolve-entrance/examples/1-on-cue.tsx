"use client";

import { useState } from "react";
import { ResolveEntrance } from "@/components/ui/some-uiux/resolve-entrance";
import { Button } from "@/components/ui/some-uiux/button";
import { KeyCard } from "./_key-card";

export const title = "On cue";
export const flush = true;

export default function OnCueExample() {
  const [issued, setIssued] = useState(0);
  return (
    <div className="flex flex-col items-center gap-6 px-4 py-10">
      <Button size="sm" onClick={() => setIssued((n) => n + 1)}>
        {issued ? "Issue another key" : "Issue key"}
      </Button>
      <ResolveEntrance key={issued} trigger="manual" play={issued > 0}>
        <KeyCard />
      </ResolveEntrance>
    </div>
  );
}
