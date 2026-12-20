"use client";

import { useRef, useState } from "react";
import { PatternUnlock } from "@/components/ui/some-uiux/pattern-unlock/pattern-unlock";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Set a new pattern";
export const flush = true;

type Step = { at: "first" } | { at: "confirm"; first: string } | { at: "saved"; dots: number };

export default function SetPatternExample() {
  const [step, setStep] = useState<Step>({ at: "first" });
  const [round, setRound] = useState(0);
  const savedRef = useRef<HTMLDivElement>(null);
  const boardWrap = useRef<HTMLDivElement>(null);
  const focusBoard = () => requestAnimationFrame(() => boardWrap.current?.querySelector<HTMLElement>('[role="application"]')?.focus());

  if (step.at === "saved")
    return (
      <div className="flex flex-col items-center px-4 py-8">
        <div ref={savedRef} tabIndex={-1} className="flex w-full max-w-[320px] flex-col items-center gap-2 rounded-[28px] border border-border bg-card px-5 py-10 text-center shadow-sm outline-none" aria-labelledby="pattern-saved-title">
          <span className="grid size-10 place-items-center rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-400">
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3.5 8.5 3 3 6-7" />
            </svg>
          </span>
          <p id="pattern-saved-title" className="text-sm font-semibold">
            New pattern saved
          </p>
          <p className="text-xs text-muted-foreground">{step.dots} dots. Use it the next time the screen locks.</p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-3"
            onClick={() => {
              setStep({ at: "first" });
              setRound((r) => r + 1);
              focusBoard();
            }}
          >
            Change it again
          </Button>
        </div>
      </div>
    );

  return (
    <div ref={boardWrap} className="flex flex-col items-center gap-3 px-4 py-8">
      <PatternUnlock
        key={`${round}-${step.at}`}
        verify={(p) => (step.at === "first" ? true : p.join(",") === step.first)}
        successText={step.at === "first" ? "Pattern recorded" : "Patterns match"}
        errorText="That was different. Try again."
        successHold={700}
        onUnlock={(p) => {
          if (step.at === "first") {
            setStep({ at: "confirm", first: p.join(",") });
            focusBoard();
          } else {
            setStep({ at: "saved", dots: p.length });
            requestAnimationFrame(() => savedRef.current?.focus());
          }
        }}
        prompt={step.at === "first" ? "Draw a new pattern" : "Draw it once more to confirm"}
        label={step.at === "first" ? "New pattern" : "Confirm new pattern"}
        className="max-w-[320px]"
      />
      {step.at === "confirm" ? (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setStep({ at: "first" });
            focusBoard();
          }}
        >
          Start over
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">Any shape of 4 dots or more.</p>
      )}
    </div>
  );
}
