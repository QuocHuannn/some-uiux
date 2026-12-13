"use client";

import { useEffect, useRef, useState } from "react";
import { FeedbackMorph } from "@/components/ui/some-uiux/feedback-morph/feedback-morph";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Button } from "@/components/ui/some-uiux/button";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Feedback Morph";

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

const Paperclip = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.5 5 6.2 9.3a1.25 1.25 0 0 0 1.77 1.77l4.6-4.6a2.5 2.5 0 0 0-3.54-3.54l-4.6 4.6a3.75 3.75 0 0 0 5.3 5.3L13.5 9" />
  </svg>
);

export default function FeedbackMorphExample() {
  const [send, setSend] = useState<"sends" | "fails">("sends");
  const [opens, setOpens] = useState<"top" | "bottom">("top");
  const [moods, setMoods] = useState(true);
  const [slot, setSlot] = useState(true);
  const [attached, setAttached] = useState(false);
  const mode = useRef(send);
  useEffect(() => {
    mode.current = send;
  }, [send]);

  return (
    <>
      <div className="flex min-h-[460px] w-full items-center justify-center px-3 py-6 sm:px-6">
        <div className="flex w-full max-w-[480px] flex-col rounded-[14px] bg-card shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04)]">
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium">Support assist</p>
              <p className="truncate text-[12px] text-muted-foreground">Billing queue, 3 open</p>
            </div>
          </div>
          <div className="space-y-2.5 px-4 py-4 text-[13.5px] leading-relaxed text-foreground/85">
            <p>Ticket #4182 asks why the March invoice shows two seats after one was removed on the 9th.</p>
            <p>Draft reply: Removed seats stay billed until the end of the period they were paid for, so the second seat drops off on the April 1 invoice. I&apos;ve credited the 22 days it was unused ($14.67) to the next invoice.</p>
          </div>
          <div className="mt-auto flex items-center justify-between gap-3 border-t border-border px-4 py-2.5">
            <span className="truncate text-[12px] text-muted-foreground tabular-nums">Drafted in 2.4s from 3 sources</span>
            <FeedbackMorph
              title="How was this draft?"
              placeholder="What should it have said?"
              side={opens}
              align="end"
              moods={moods ? undefined : false}
              attachment={
                slot ? (
                  <Button variant="ghost" size="sm" icon={Paperclip} aria-label="Attach a screenshot" title="Attach a screenshot" aria-pressed={attached} onClick={() => setAttached((a) => !a)} />
                ) : undefined
              }
              onSubmit={async (_v, signal) => {
                await wait(1100, signal);
                if (mode.current === "fails") throw new Error("Network error");
              }}
            />
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Send">
            <SegmentedControl
              aria-label="Send"
              size="sm"
              value={send}
              onValueChange={(v) => setSend(v as "sends" | "fails")}
              options={[
                { value: "sends", label: "Succeeds" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Opens">
            <SegmentedControl
              aria-label="Opens"
              size="sm"
              value={opens}
              onValueChange={(v) => setOpens(v as "top" | "bottom")}
              options={[
                { value: "top", label: "Up" },
                { value: "bottom", label: "Down" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={moods} onPressedChange={setMoods}>
              Moods
            </Toggle>
            <Toggle variant="outline" size="sm" pressed={slot} onPressedChange={setSlot}>
              Attach slot
            </Toggle>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
