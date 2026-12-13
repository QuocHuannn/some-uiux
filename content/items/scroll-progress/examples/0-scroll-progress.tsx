"use client";

import { useRef, useState } from "react";
import { ScrollProgress } from "@/components/ui/some-uiux/scroll-progress/scroll-progress";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Scroll Progress";
export const flush = true;

const SECTIONS = [
  {
    h: "Why runs fail at night",
    p: [
      "Most failed nightly runs in the last quarter had nothing to do with the agents themselves. They failed because something they depended on was asleep: a staging database scaled to zero, a token that expired at midnight, a webhook endpoint behind a deploy freeze.",
      "We grouped 412 failures by their first error and found that four causes explain nine in ten of them. The fixes are small, and most of them are settings rather than code.",
    ],
  },
  {
    h: "Warm the things you call",
    p: [
      "A run that starts with a cold database spends its first minute waiting, and the default timeout is sixty seconds. Add a warm-up step that pings each dependency before the plan starts, and give it its own, longer timeout.",
      "If a dependency is not ready after the warm-up, fail fast with a clear message. A run that fails in ten seconds with the reason is better than one that fails after ten minutes with a stack trace.",
    ],
  },
  {
    h: "Refresh tokens before they expire",
    p: [
      "Tokens that live for twelve hours and are minted at noon expire at midnight, right when the nightly batch begins. Refresh any token with less than an hour left at the start of a run, not when a call fails.",
    ],
  },
  {
    h: "Retry only what is safe",
    p: [
      "Retries hide failures, and some calls are not safe to repeat. Mark each tool as idempotent or not, retry the idempotent ones with backoff, and send the rest to a person for approval.",
      "With these three changes, the share of nightly runs that needed a person the next morning went from one in six to one in forty.",
    ],
  },
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

export default function ScrollProgressExample() {
  const box = useRef<HTMLDivElement>(null);
  const [smooth, setSmooth] = useState(true);
  const [track, setTrack] = useState(false);
  const [read, setRead] = useState(0);
  const toggles = [
    { label: "Smooth", on: smooth, set: setSmooth },
    { label: "Track", on: track, set: setTrack },
  ];

  return (
    <>
      <div className="flex justify-center px-4 py-12">
        <div className="w-full max-w-[560px] overflow-hidden rounded-2xl border bg-card">
          <div ref={box} tabIndex={0} role="region" aria-label="Article" className={cn("h-[384px] overflow-y-auto", focusRing, "focus-visible:outline-offset-[-2px]")}>
            <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-card px-5 py-3">
              <span className="truncate text-[13.5px] font-medium">Fewer failed runs at night</span>
              <span className="flex-none text-[12.5px] tabular-nums text-muted-foreground">{Math.round(read * 100)}% read</span>
              <ScrollProgress container={box} smooth={smooth} track={track} onChange={setRead} className="absolute top-auto bottom-0 translate-y-px" />
            </header>
            <article className="px-5 pt-5 pb-8">
              <p className="text-[12.5px] text-muted-foreground">Reliability notes · 6 min read</p>
              {SECTIONS.map((s) => (
                <section key={s.h} className="mt-5">
                  <h3 className="text-[15px] font-semibold tracking-tight">{s.h}</h3>
                  {s.p.map((t) => (
                    <p key={t.slice(0, 24)} className="mt-2 text-[14px] leading-[1.65] text-muted-foreground">
                      {t}
                    </p>
                  ))}
                </section>
              ))}
            </article>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap gap-2">
          {toggles.map((t) => (
            <Button key={t.label} variant="secondary" size="sm" aria-pressed={t.on} icon={t.on ? <Check /> : undefined} className={t.on ? PRESSED : UNPRESSED} onClick={() => t.set(!t.on)}>
              {t.label}
            </Button>
          ))}
        </div>
      </ExamplePanel>
    </>
  );
}
