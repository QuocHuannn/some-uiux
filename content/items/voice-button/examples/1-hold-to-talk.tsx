"use client";

import { useEffect, useRef, useState } from "react";
import { VoiceButton, type VoiceButtonState } from "@/components/ui/some-uiux/voice-button/voice-button";

export const title = "Hold to talk";
export const flush = true;

const HEARD = ["Move the design review to Friday at ten.", "Add milk and coffee to the list.", "Remind me to call the venue tomorrow."];

export default function HoldToTalkExample() {
  const [state, setState] = useState<VoiceButtonState>("idle");
  const [heard, setHeard] = useState<string[]>([]);
  const startedAt = useRef(0);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const start = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    startedAt.current = performance.now();
    setState("recording");
  };
  const end = () => {
    // A tap shorter than a third of a second is a slip, not a message.
    if (performance.now() - startedAt.current < 350) {
      setState("error");
      timers.current = [window.setTimeout(() => setState("idle"), 1600)];
      return;
    }
    setState("processing");
    timers.current = [
      window.setTimeout(() => {
        setHeard((h) => [...h, HEARD[h.length % HEARD.length]!].slice(-3));
        setState("success");
      }, 900),
      window.setTimeout(() => setState("idle"), 900 + 1400),
    ];
  };

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-5 px-4 py-12">
      <ul aria-label="Heard" className="flex min-h-28 w-full flex-col justify-end gap-2">
        {heard.length === 0 && <li className="text-center text-[12.5px] text-muted-foreground">Hold the button (or Space while it has focus) and talk.</li>}
        {heard.map((h, i) => (
          <li key={i} className="self-end rounded-2xl rounded-br-md bg-primary px-3 py-2 text-[13px] text-primary-foreground">
            {h}
          </li>
        ))}
      </ul>
      <VoiceButton mode="hold" label={state === "recording" ? "Release to send" : "Hold to talk"} size="lg" state={state} onPressStart={start} onPressEnd={end} statusText={{ error: "Too short. Hold the button while you talk." }} className="min-w-52" />
      <p className="h-4 text-[12px] text-muted-foreground">{state === "error" ? "Too short. Hold while you talk." : "\u00a0"}</p>
    </div>
  );
}
