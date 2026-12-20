"use client";

import { useEffect, useRef, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { GraceSend, type GraceSendHandle } from "@/components/ui/some-uiux/grace-send/grace-send";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Grace Send";
export const flush = true;

const RESULTS = [
  { value: "ok", label: "Succeeds" },
  { value: "fail", label: "Fails" },
];
const WINDOWS = [
  { value: "3000", label: "3s" },
  { value: "5000", label: "5s" },
  { value: "10000", label: "10s" },
];
const HIDDEN = [
  { value: "send", label: "Sends on time" },
  { value: "pause", label: "Waits" },
];

const DRAFT =
  "Hi everyone, the studio is closed on Monday for the floor refit. Bookings move to Tuesday at the same time, and nothing changes for the members on the evening plan. Thanks for bearing with us.";

export default function GraceSendExample() {
  const [result, setResult] = useState("ok");
  const [win, setWin] = useState("5000");
  const [hidden, setHidden] = useState("send");
  const [subject, setSubject] = useState("Closed on Monday");
  const [body, setBody] = useState(DRAFT);
  const [sent, setSent] = useState<string | null>(null);
  const [editNote, setEditNote] = useState(false);
  const counting = useRef(false);
  const send = useRef<GraceSendHandle>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // The draft is cleared only once the send has really gone out.
  const onSend = () => {
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (result === "fail") return reject(new Error("offline"));
      setSent(subject);
      setSubject("");
      setBody("");
      resolve();
    }, 900);
    return promise;
  };

  // Editing during the window means the person changed their mind about what goes out.
  const edit = (apply: () => void) => {
    apply();
    if (counting.current && send.current?.cancel()) setEditNote(true);
  };

  return (
    <div className="mx-auto grid w-full max-w-[460px] gap-3 px-4 py-10">
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <div className="flex items-center gap-2 border-b border-border px-4 py-2.5 text-[13px]">
          <span className="text-muted-foreground">To</span>
          <span className="rounded-[6px] bg-muted px-1.5 py-0.5 font-medium">All members · 214</span>
        </div>
        <label className="flex items-center gap-2 border-b border-border px-4 text-[13px]">
          <span className="text-muted-foreground">Subject</span>
          <input value={subject} onChange={(e) => edit(() => setSubject(e.target.value))} className="h-10 min-w-0 flex-1 bg-transparent font-medium outline-none" />
        </label>
        <textarea
          aria-label="Message"
          value={body}
          rows={5}
          placeholder={sent ? "Write the next announcement…" : "Write your announcement…"}
          onChange={(e) => edit(() => setBody(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              send.current?.start();
            }
          }}
          className="block w-full resize-none bg-transparent px-4 py-3 text-[13.5px] leading-relaxed outline-none placeholder:text-muted-foreground focus-visible:bg-[color-mix(in_srgb,var(--muted)_30%,transparent)]"
        />
        <div className="flex flex-wrap items-start justify-between gap-3 border-t border-border bg-[color-mix(in_srgb,var(--muted)_35%,transparent)] px-4 py-3">
          <p className="pt-1.5 text-[12px] text-muted-foreground pointer-coarse:hidden">
            <kbd className="font-sans">⌘/Ctrl</kbd> + <kbd className="font-sans">Enter</kbd> also sends
          </p>
          <GraceSend
            ref={send}
            delay={Number(win)}
            pauseWhenHidden={hidden === "pause"}
            disabled={!body.trim() || !subject.trim()}
            onPhaseChange={(phase) => {
              counting.current = phase === "counting";
              if (phase === "counting") {
                setEditNote(false);
                setSent(null);
              }
            }}
            onSend={onSend}
            className="ml-auto items-end"
          />
        </div>
      </div>
      <p role="status" className="min-h-5 text-[12.5px] text-muted-foreground">
        {editNote ? "You edited the message, so the send was cancelled. Press Send when it is ready." : sent ? `“${sent}” went to 214 members.` : ""}
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Send result">
            <SegmentedControl aria-label="Send result" size="sm" options={RESULTS} value={result} onValueChange={setResult} />
          </PanelRow>
          <PanelRow label="Window">
            <SegmentedControl aria-label="Window" size="sm" options={WINDOWS} value={win} onValueChange={setWin} />
          </PanelRow>
          <PanelRow label="Hidden tab">
            <SegmentedControl aria-label="Hidden tab" size="sm" options={HIDDEN} value={hidden} onValueChange={setHidden} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
