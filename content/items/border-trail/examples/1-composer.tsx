"use client";

import { useEffect, useRef, useState } from "react";
import { BorderTrail } from "@/components/ui/some-uiux/border-trail/border-trail";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Composer";
export const flush = true;

const ArrowUp = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
  </svg>
);
const Stop = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <rect x="4.5" y="4.5" width="7" height="7" rx="1.5" fill="currentColor" />
  </svg>
);

export default function ComposerExample() {
  const [text, setText] = useState("Summarise this week's failed runs and group them by cause.");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const send = () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    setStatus("Writing an answer…");
    timer.current = window.setTimeout(() => {
      setBusy(false);
      setStatus("Answer ready.");
    }, 4000);
  };
  const stop = () => {
    window.clearTimeout(timer.current);
    setBusy(false);
    setStatus("Stopped.");
  };

  return (
    <div className="flex justify-center px-4 py-14">
      <form
        className="relative w-full max-w-[512px] rounded-2xl border bg-card shadow-sm has-[textarea:focus-visible]:outline-2 has-[textarea:focus-visible]:outline-offset-2 has-[textarea:focus-visible]:outline-ring has-[textarea:focus-visible]:outline-solid"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <BorderTrail active={busy} size={120} />
        <label htmlFor="bt-composer" className="sr-only">
          Message
        </label>
        <textarea
          id="bt-composer"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          readOnly={busy}
          rows={3}
          placeholder="Ask the research agent…"
          className="block w-full resize-none rounded-t-2xl bg-transparent px-4 pt-3.5 pb-1 text-[14px] leading-[1.55] outline-none placeholder:text-muted-foreground"
        />
        <div className="flex items-center justify-between gap-3 px-3 pt-1 pb-3">
          <p role="status" className="pl-1 text-[12.5px] text-muted-foreground">
            {status}
          </p>
          {busy ? (
            // Keyed, so the clicked Stop button is replaced rather than turned into a submit button mid-click.
            <Button key="stop" type="button" size="sm" variant="secondary" aria-label="Stop" icon={<Stop />} onClick={stop} />
          ) : (
            <Button key="send" type="submit" size="sm" aria-label="Send" icon={<ArrowUp />} disabled={!text.trim()} />
          )}
        </div>
      </form>
    </div>
  );
}
