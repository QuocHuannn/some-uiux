"use client";

import { useRef, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { SCROLL_EASE, beat, mix, useReducedScroll, useScrollStage, useScrollStep } from "@/lib/some-uiux/scroll-stage";

export const title = "Scroll Stage";
export const flush = true;

type EaseName = keyof typeof SCROLL_EASE;

const STEPS = [
  { label: "Build", detail: "318 files in 41 s", from: 0.08, to: 0.32 },
  { label: "Migrate", detail: "3 schema changes on invoices", from: 0.36, to: 0.6 },
  { label: "Roll out", detail: "ap-south 100%, eu-central 100%", from: 0.64, to: 0.88 },
];
const STATUS = ["Queued", "Building", "Migrating", "Rolling out", "Live"];
const THRESHOLDS = [0.08, 0.36, 0.64, 0.9];

export default function ScrollStageExample() {
  const [ease, setEase] = useState<EaseName>("out");
  const frame = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const done = useRef<HTMLParagraphElement>(null);
  const reduced = useReducedScroll();

  // Writes styles only: no React state per frame.
  useScrollStage(
    track,
    (p) => {
      const curve = SCROLL_EASE[ease];
      const total = beat(p, STEPS[0].from, STEPS[2].to, SCROLL_EASE.linear);
      if (bar.current) bar.current.style.transform = `scaleX(${total})`;
      if (pct.current) pct.current.textContent = `${Math.round(total * 100)}%`;
      STEPS.forEach((s, i) => {
        const row = rows.current[i];
        if (!row) return;
        const t = beat(p, s.from, s.to, curve);
        row.style.setProperty("--fill", String(t));
      });
      if (done.current) {
        const t = beat(p, 0.9, 0.98, curve);
        done.current.style.opacity = String(t);
        done.current.style.transform = `translateY(${mix(6, 0, t)}px)`;
      }
    },
    { root: frame },
  );
  // A discrete change (the status word) re-renders only when the step moves.
  const step = useScrollStep(track, THRESHOLDS, { root: frame });

  return (
    <>
      <div className="px-3 py-6 sm:px-6">
        <div ref={frame} tabIndex={0} role="region" aria-label="Scrolling release demo" className="mx-auto h-[400px] max-w-[640px] overflow-y-auto overscroll-contain rounded-xl border bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <p className="px-5 pt-5 text-[13px] text-muted-foreground">Scroll inside this frame: the card stays put while the release ships.</p>
          <div ref={track} className={reduced ? "py-6" : "h-[1300px]"}>
            <div className={reduced ? "px-4" : "sticky top-0 flex h-[400px] items-center justify-center px-4"}>
              <div className="w-full max-w-[420px] rounded-2xl border bg-card p-5 shadow-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold text-foreground">Release 3.4.0</h3>
                    <p className="text-[13px] text-muted-foreground">Invoices in any currency</p>
                  </div>
                  <span className="inline-flex flex-none items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 text-[12px] font-medium text-foreground">
                    <span aria-hidden="true" className={step >= 4 ? "size-1.5 rounded-full bg-emerald-500" : "size-1.5 rounded-full bg-muted-foreground"} />
                    {STATUS[step]}
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div ref={bar} className="h-full origin-left rounded-full bg-foreground" style={{ transform: "scaleX(0)" }} />
                  </div>
                  <span ref={pct} className="w-9 text-right font-mono text-[12px] tabular-nums text-muted-foreground">
                    0%
                  </span>
                </div>
                <ol className="mt-4 grid gap-2">
                  {STEPS.map((s, i) => (
                    <li
                      key={s.label}
                      ref={(el) => {
                        rows.current[i] = el;
                      }}
                      className="relative flex items-center justify-between gap-3 overflow-hidden rounded-lg bg-muted/60 px-3 py-2 text-[13px]"
                    >
                      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-full origin-left bg-emerald-500/10" style={{ transform: "scaleX(var(--fill, 0))" }} />
                      <span className="relative flex items-center gap-2">
                        <span aria-hidden="true" className="relative grid size-4 place-items-center rounded-full border border-muted-foreground/40">
                          <span className="absolute -inset-px grid place-items-center rounded-full bg-emerald-500 text-white" style={{ opacity: "var(--fill, 0)" }}>
                          <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 8.5l3 3 6-7" /></svg>
                          </span>
                        </span>
                        <span className="font-medium text-foreground">{s.label}</span>
                      </span>
                      <span className="relative truncate text-muted-foreground">{s.detail}</span>
                    </li>
                  ))}
                </ol>
                <p ref={done} className="mt-3 text-[13px] text-emerald-700 opacity-0 dark:text-emerald-400">
                  3.4.0 is live in both regions.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Easing">
            <SegmentedControl
              aria-label="Easing"
              size="sm"
              value={ease}
              onValueChange={(v) => setEase(v as EaseName)}
              options={[
                { value: "out", label: "Out" },
                { value: "inOut", label: "In out" },
                { value: "linear", label: "Linear" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
