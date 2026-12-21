"use client";

import { useState, type ReactNode } from "react";
import { ChecklistTour, type ChecklistTourStep } from "@/components/ui/some-uiux/checklist-tour/checklist-tour";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Checklist Tour";
export const flush = true;

export const STEPS: ChecklistTourStep[] = [
  { id: "upload", title: "Upload a recording", description: "Drop in the raw audio of an episode. Noise clean-up starts as soon as it lands.", target: "upload" },
  { id: "chapters", title: "Mark the chapters", description: "Chapter marks let listeners skip straight to the part they came for.", target: "chapters" },
  { id: "cohost", title: "Invite a co-host", description: "Co-hosts can trim, leave notes on the timeline and approve the final cut.", target: "cohost" },
  { id: "release", title: "Pick a release day", description: "Episodes go out at 6:00 on that day, in each listener's own time zone.", target: "release" },
];

const BARS = [6, 14, 22, 12, 28, 18, 9, 24, 30, 16, 8, 20, 26, 12, 18, 7, 22, 15, 27, 10, 19, 24, 11, 17, 29, 13, 8, 21, 16, 25, 9, 14];

/** A small podcast studio to point at. Each target does its real job, and that is what ticks the step. */
export function StudioApp({ children }: { children?: ReactNode }) {
  const [uploaded, setUploaded] = useState(false);
  const [chapters, setChapters] = useState(["Cold open"]);
  const [cohost, setCohost] = useState(false);
  const [day, setDay] = useState<string | null>(null);

  return (
    <div className="relative isolate min-h-[600px] overflow-hidden rounded-2xl border border-border bg-background text-[13px]">
      <header className="flex items-center gap-2 border-b border-border px-4 py-3">
        <span aria-hidden="true" className="grid size-7 place-items-center rounded-lg bg-foreground text-[12px] font-semibold text-background">
          T
        </span>
        <span className="font-semibold">Tidewell</span>
        <span className="ml-auto flex items-center gap-2">
          <Button data-tour="cohost" size="sm" variant="secondary" onClick={() => setCohost(true)}>
            {cohost ? "Invite sent" : "Invite"}
          </Button>
          <Button data-tour="upload" size="sm" onClick={() => setUploaded(true)}>
            {uploaded ? "Uploaded" : "Upload"}
          </Button>
        </span>
      </header>
      <main className="grid gap-4 p-4 pb-[360px] md:pb-4 md:max-w-[calc(100%-352px)]">
        <section className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-semibold">Episode 31 · Night markets</h3>
            <span className="text-[12px] text-muted-foreground">{uploaded ? "48:12" : "No audio yet"}</span>
          </div>
          <div aria-hidden="true" className="mt-4 flex h-10 items-center gap-[3px]">
            {BARS.map((h, i) => (
              <span key={i} className={uploaded ? "w-1 rounded-full bg-primary/70" : "w-1 rounded-full bg-muted"} style={{ height: uploaded ? h + 6 : 6 }} />
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {chapters.map((c) => (
              <span key={c} className="rounded-full bg-muted px-2.5 py-1 text-[12px]">
                {c}
              </span>
            ))}
            <Button data-tour="chapters" size="xs" variant="ghost" onClick={() => setChapters((list) => [...list, `Chapter ${list.length + 1}`])}>
              + Add chapter
            </Button>
          </div>
        </section>
        <section className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
          <div>
            <div className="font-medium">Release</div>
            <div className="text-[12px] text-muted-foreground">{day ? `${day} at 6:00` : "Not scheduled"}</div>
          </div>
          <Button data-tour="release" size="sm" variant="secondary" onClick={() => setDay("Thursday")}>
            {day ? "Change day" : "Choose day"}
          </Button>
        </section>
      </main>
      {children}
    </div>
  );
}

export default function ChecklistTourExample() {
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="p-3 sm:p-6">
        <StudioApp key={run}>
          <ChecklistTour key={run} title="Set up your show" steps={STEPS} />
        </StudioApp>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
            Start over
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
