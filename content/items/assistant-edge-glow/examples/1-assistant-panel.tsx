"use client";

import { useEffect, useRef, useState } from "react";
import { AssistantEdgeGlow, type EdgeGlowState } from "@/components/ui/some-uiux/assistant-edge-glow/assistant-edge-glow";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Assistant panel";

const ANSWER = "Three runs failed on Tuesday, all in the billing agent: the invoice tool timed out after 30 s. Raising its timeout to 60 s and retrying once would have saved all three.";

export default function AssistantPanelExample() {
  const [state, setState] = useState<EdgeGlowState>("idle");
  const [shown, setShown] = useState(0);
  const timers = useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };
  useEffect(() => clear, []);

  // Thinking for 2 s, then the answer streams word by word, then done.
  const ask = () => {
    clear();
    setShown(0);
    setState("thinking");
    const words = ANSWER.split(" ").length;
    timers.current.push(
      window.setTimeout(() => {
        setState("speaking");
        for (let i = 1; i <= words; i++) timers.current.push(window.setTimeout(() => setShown(i), i * 90));
        timers.current.push(window.setTimeout(() => setState("done"), words * 90 + 300));
      }, 2000),
    );
  };

  const text = ANSWER.split(" ").slice(0, shown).join(" ");
  const busy = state === "thinking" || state === "speaking";

  return (
    <div className="flex justify-center py-4">
      <AssistantEdgeGlow state={state} placement="inside" spread={14} className="w-full max-w-md">
        <section aria-label="Assistant" className="grid min-h-[20rem] grid-rows-[auto_1fr_auto] overflow-hidden rounded-2xl border bg-card shadow-sm">
          <header className="flex items-center justify-between border-b px-4 py-3">
            <h3 className="text-[14px] font-semibold">Assistant</h3>
            <span className="text-[12px] text-muted-foreground">Runs workspace</span>
          </header>
          <div className="grid content-start gap-3 p-4 text-[14px] leading-relaxed">
            <p className="justify-self-end rounded-lg bg-muted px-3 py-2">Why did runs fail on Tuesday?</p>
            {state === "idle" && shown === 0 ? (
              <p className="text-muted-foreground">Ask to see the edge light while the assistant works.</p>
            ) : (
              <p className="min-h-[4.5rem]">
                {text || <span className="text-muted-foreground">Looking through 212 runs…</span>}
              </p>
            )}
          </div>
          <footer className="flex justify-end gap-2 border-t px-4 py-3">
            <Button
              variant="secondary"
              size="sm"
              disabled={!busy}
              onClick={() => {
                clear();
                setState("idle");
              }}
            >
              Stop
            </Button>
            <Button size="sm" onClick={ask}>
              {state === "idle" && shown === 0 ? "Ask" : "Ask again"}
            </Button>
          </footer>
        </section>
      </AssistantEdgeGlow>
    </div>
  );
}
