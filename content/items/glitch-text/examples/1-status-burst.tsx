"use client";

import { useState } from "react";
import { GlitchText } from "@/components/ui/some-uiux/glitch-text/glitch-text";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Status that changes";

const STATES = [
  { text: "LINK DOWN", note: "No heartbeat from relay B for 42 s.", tone: "text-red-600 dark:text-red-400" },
  { text: "RECONNECTING", note: "Trying relay B again, attempt 2 of 5.", tone: "text-amber-700 dark:text-amber-400" },
  { text: "LINK STABLE", note: "Relay B answering in 38 ms.", tone: "text-emerald-700 dark:text-emerald-400" },
];

export default function StatusBurstExample() {
  const [i, setI] = useState(0);
  const s = STATES[i];
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-14">
      <section aria-labelledby="gt-relay" className="grid w-full max-w-sm gap-4 rounded-xl border border-border bg-card p-5 shadow-xs">
        <header className="flex items-baseline justify-between gap-3">
          <h3 id="gt-relay" className="text-[14px] font-medium">
            Relay B
          </h3>
          <span className="font-mono text-[11px] text-muted-foreground">eu-north · rack 4</span>
        </header>
        <div aria-live="polite" className="grid gap-1">
          <GlitchText text={s.text} trigger="hover" intensity="high" glow={false} className={`font-mono text-[28px] font-bold leading-tight tracking-tight ${s.tone}`} />
          <p className="text-[13px] text-muted-foreground">{s.note}</p>
        </div>
        <Button size="sm" variant="secondary" className="justify-self-start" onClick={() => setI((n) => (n + 1) % STATES.length)}>
          {i === 2 ? "Simulate an outage" : "Next status"}
        </Button>
      </section>
    </div>
  );
}
