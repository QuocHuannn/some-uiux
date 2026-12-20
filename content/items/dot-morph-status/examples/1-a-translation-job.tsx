"use client";

import { useEffect, useRef, useState } from "react";
import { DotMorphStatus, type DotMorphPhase } from "@/components/ui/some-uiux/dot-morph-status/dot-morph-status";
import { Button } from "@/components/ui/some-uiux/button";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "A translation job";
export const flush = true;

// A made-up job: a 40-page field guide chapter going from English to Portuguese, page by page.
const PAGES = 40;
const BREAK_AT = 27;
const TERM_AT = 33;

interface Job {
  phase: DotMorphPhase;
  page: number;
}

export default function TranslationJobExample() {
  const [job, setJob] = useState<Job>({ phase: "idle", page: 0 });
  const [breaks, setBreaks] = useState(true);
  // The page the job is on, written by every step, Try again and Start over, so a restart never reads a stale page.
  const page = useRef(0);
  const broke = useRef(false);
  const asked = useRef(false);
  const timer = useRef(0);
  const breaksRef = useRef(breaks);
  useEffect(() => {
    breaksRef.current = breaks;
  }, [breaks]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const step = () => {
    page.current += 1;
    if (page.current === BREAK_AT && breaksRef.current && !broke.current) {
      broke.current = true;
      setJob({ phase: "failed", page: page.current });
      return;
    }
    if (page.current === TERM_AT && !asked.current) {
      asked.current = true;
      setJob({ phase: "waiting", page: page.current });
      return;
    }
    if (page.current >= PAGES) {
      setJob({ phase: "done", page: PAGES });
      return;
    }
    setJob({ phase: "working", page: page.current });
    timer.current = window.setTimeout(step, 110);
  };

  const start = () => {
    window.clearTimeout(timer.current);
    page.current = 0;
    broke.current = false;
    asked.current = false;
    setJob({ phase: "thinking", page: 0 });
    timer.current = window.setTimeout(step, 1300);
  };
  const resume = () => {
    window.clearTimeout(timer.current);
    // The failed page is translated again, so step back one before going on.
    page.current = Math.max(0, page.current - 1);
    setJob({ phase: "working", page: page.current });
    timer.current = window.setTimeout(step, 400);
  };
  const cancel = () => {
    window.clearTimeout(timer.current);
    page.current = 0;
    setJob({ phase: "idle", page: 0 });
  };

  const running = job.phase === "thinking" || job.phase === "working" || job.phase === "waiting";
  const labels: Partial<Record<DotMorphPhase, string>> = {
    idle: "Not started",
    thinking: "Reading the glossary",
    working: "Translating",
    waiting: "A term needs you",
    failed: `Stopped on page ${BREAK_AT}`,
    done: "Translated",
  };
  const detail = job.phase === "working" ? `page ${job.page} of ${PAGES}` : job.phase === "done" ? `${PAGES} pages` : undefined;

  return (
    <>
      <div className="grid place-items-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-[460px] rounded-xl border bg-card shadow-xs">
          <div className="flex items-start gap-3 p-4">
            <span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-lg bg-muted text-muted-foreground">
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 1.75h5.25L12.5 5v9.25H4z" />
                <path d="M9 1.75V5.25h3.5M6.25 8.5h3.5M6.25 11h2.5" />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-medium">Field guide, chapter 3</p>
              <p className="text-[12.5px] text-muted-foreground">English to Portuguese · {PAGES} pages</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
            <div className="min-w-0 flex-1">
              <DotMorphStatus
                status={job.phase}
                labels={labels}
                detail={detail}
                onRetry={resume}
                action={
                  job.phase === "waiting" ? (
                    <Button size="xs" variant="secondary" className="rounded-full" onClick={() => {
                      setJob({ phase: "working", page: page.current });
                      timer.current = window.setTimeout(step, 300);
                    }}>
                      Keep “bird hide”
                    </Button>
                  ) : undefined
                }
              />
            </div>
            <Button size="sm" variant={running ? "secondary" : "primary"} onClick={running ? cancel : start}>
              {running ? "Cancel" : job.phase === "idle" ? "Translate" : "Start over"}
            </Button>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Failure">
            <Switch checked={breaks} onCheckedChange={setBreaks} label={`Lose the connection on page ${BREAK_AT}`} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
