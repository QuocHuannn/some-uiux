"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { NewItemsPill, useNewItems } from "@/components/ui/some-uiux/new-items-pill/new-items-pill";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Log tail";
export const flush = true;

const STEPS = [
  "resolve  fetched 214 packages from the cache",
  "compile  shared/geometry  12 files",
  "compile  render/tiles  31 files",
  "test     tiles.spec  48 passed",
  "lint     0 problems in 96 files",
  "compile  render/labels  9 files",
  "test     labels.spec  17 passed",
  "bundle   app.js  412 kB  gzip 131 kB",
  "bundle   worker.js  88 kB  gzip 29 kB",
  "assets   copied 61 icons and 3 fonts",
  "test     routes.spec  22 passed",
  "upload   staging  8 of 8 files",
];

const stamp = (i: number) => {
  const s = 14 * 60 + i * 3;
  return `00:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
const SEED = Array.from({ length: 18 }, (_, i) => i);

const SPEEDS = [
  { value: "1200", label: "Slow" },
  { value: "450", label: "Fast" },
  { value: "0", label: "Stopped" },
];

export default function LogTailExample() {
  const [lines, setLines] = useState(SEED);
  const [speed, setSpeed] = useState("1200");
  const box = useRef<HTMLDivElement>(null);
  const { scrollProps, unread, jump } = useNewItems<HTMLDivElement>({ count: lines.length, anchor: "bottom" });

  const push = useCallback(() => setLines((l) => (l.length >= 400 ? l : [...l, l.length])), []);

  useEffect(() => {
    const ms = Number(speed);
    if (!ms) return;
    const el = box.current;
    let visible = true;
    const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([e]) => (visible = !!e?.isIntersecting));
    if (el) io?.observe(el);
    const t = setInterval(() => {
      if (visible && !document.hidden) push();
    }, ms);
    return () => {
      clearInterval(t);
      io?.disconnect();
    };
  }, [speed, push]);

  return (
    <div className="mx-auto grid w-full max-w-[520px] gap-3 px-4 py-8">
      <div ref={box} className="relative overflow-hidden rounded-xl border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <p className="text-[13px] font-medium">Build #1187</p>
          <p className="text-[12px] tabular-nums text-muted-foreground">{lines.length} lines</p>
        </div>
        <div className="relative">
          <div {...scrollProps} role="log" aria-live="off" aria-label="Build output" className="h-[260px] overflow-y-auto overscroll-contain rounded-b-xl py-2 font-mono text-[11.5px] leading-[20px] outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
            <ol>
              {lines.map((n) => (
                <li key={n} className="flex gap-3 px-4">
                  <span className="flex-none tabular-nums text-muted-foreground">{stamp(n)}</span>
                  <span className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">{STEPS[n % STEPS.length]}</span>
                </li>
              ))}
            </ol>
          </div>
          <NewItemsPill anchor="bottom" count={unread} onJump={jump} noun={(n) => (n === 1 ? "new line" : "new lines")} announce={false} />
        </div>
      </div>
      <p className="text-[12.5px] text-muted-foreground">Scroll up to read an earlier step: the log stops following and counts what comes in below. The pill takes you back to the tail.</p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Output">
            <SegmentedControl aria-label="Output" size="sm" options={SPEEDS} value={speed} onValueChange={setSpeed} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
