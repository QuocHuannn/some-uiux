"use client";

import { useRef, useState } from "react";
import { Tour, type TourStep } from "@/components/ui/some-uiux/tour/tour";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";

export const title = "Tour";

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export default function TourExample() {
  const search = useRef<HTMLDivElement>(null);
  const create = useRef<HTMLButtonElement>(null);
  const runs = useRef<HTMLDivElement>(null);
  const settings = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState("");

  const steps: TourStep[] = [
    { title: "Welcome to your workspace", description: "A quick look at the four things you will use every day. It takes under a minute." },
    { target: search, title: "Find anything", description: "Search agents, runs and documents. Press / from anywhere to jump here.", side: "bottom", align: "start" },
    { target: create, title: "Create an agent", description: "Start from a template or a blank prompt. You can test it before it runs on real data.", side: "bottom", align: "end" },
    { target: runs, title: "Watch your runs", description: "Every run lands here with its status, cost and output. Open one to see each step it took.", side: "right" },
    { target: settings, title: "Keys and limits", description: "Connect providers and set a monthly cap so a runaway agent cannot overspend.", side: "left" },
  ];

  return (
    <div className="flex flex-col gap-4 px-[18px] pt-[17px] pb-5">
      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="flex items-center gap-2 border-b px-3 py-2.5">
          <div ref={search} className="min-w-0 flex-1 sm:max-w-72">
            <Input size="sm" aria-label="Search" placeholder="Search" shortcut="/" icon={<Icon d="M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10zm7 2-3.5-3.5" />} />
          </div>
          <span className="flex-1 max-sm:hidden" />
          <Button ref={create} size="sm" icon={<Icon d="M8 3v10M3 8h10" />}>
            New agent
          </Button>
          <Button ref={settings} variant="ghost" size="sm" aria-label="Settings" icon={<Icon d="M2.5 5h6.5m3 0h1.5M2.5 11h1.5m3 0h6.5M12 5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM7 11a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z" />} />
        </div>
        <div className="grid sm:grid-cols-[13rem_minmax(0,1fr)]">
          <div ref={runs} className="flex flex-col gap-1 border-b p-3 sm:border-r sm:border-b-0">
            <span className="px-1 pb-1 text-[12px] font-medium text-muted-foreground">Recent runs</span>
            {["Weekly filings summary", "Churn risk report", "Backlog triage"].map((r, i) => (
              <span key={r} className="flex items-center gap-2 rounded-[8px] px-1 py-1 text-[13px]">
                <span aria-hidden="true" className={`size-1.5 flex-none rounded-full ${i === 0 ? "bg-emerald-500" : i === 1 ? "bg-amber-500" : "bg-muted-foreground"}`} />
                <span className="truncate">{r}</span>
              </span>
            ))}
          </div>
          <div className="flex min-h-40 flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="max-w-xs text-[13px] text-muted-foreground">New here? Take the tour to see where things live.</p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setStep(0);
                setOpen(true);
              }}
            >
              Start the tour
            </Button>
          </div>
        </div>
      </div>
      <p aria-live="polite" className="text-xs text-muted-foreground">
        {status || "Back and Next, the arrow keys or Escape. The page behind stays out of reach while it runs."}
      </p>

      <Tour
        steps={steps}
        open={open}
        onOpenChange={setOpen}
        step={step}
        onStepChange={setStep}
        onComplete={() => setStatus("Tour finished.")}
        onSkip={(i) => setStatus(`Tour ended on step ${i + 1} of ${steps.length}.`)}
      />
    </div>
  );
}
