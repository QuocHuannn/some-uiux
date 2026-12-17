"use client";

import { useEffect, useRef, useState } from "react";
import { AiMascot, type MascotCharacter, type MascotStatus } from "@/components/ui/some-uiux/ai-mascot/ai-mascot";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "In a reply";
export const flush = true;

const QUESTION = "Which herbs cope with a shady balcony?";
const ANSWER =
  "Mint, parsley and chives all manage with about four hours of light a day. Chervil likes the cool even more. Give mint a pot of its own, or it will push the others out by midsummer.".split(" ");

const LINE: Record<MascotStatus, string> = {
  idle: "Ready",
  listening: "Listening",
  thinking: "Thinking it over",
  writing: "Writing",
  done: "Answered",
  error: "Lost the connection",
};

export default function InAReplyExample() {
  const [character, setCharacter] = useState<MascotCharacter>("owl");
  const [status, setStatus] = useState<MascotStatus>("idle");
  const [words, setWords] = useState(0);
  const [asked, setAsked] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [fail, setFail] = useState(false);
  const timers = useRef<number[]>([]);
  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);
  const later = (ms: number, fn: () => void) => void timers.current.push(window.setTimeout(fn, ms));

  const busy = status === "thinking" || status === "writing";

  const ask = () => {
    clear();
    setAsked(true);
    setStopped(false);
    setWords(0);
    setStatus("thinking");
    const stopAt = fail ? 9 : ANSWER.length;
    later(1500, () => setStatus("writing"));
    for (let i = 1; i <= stopAt; i++) later(1500 + i * 85, () => setWords(i));
    const end = 1500 + stopAt * 85 + 200;
    if (fail) later(end, () => setStatus("error"));
    else {
      later(end, () => setStatus("done"));
      later(end + 2600, () => setStatus("idle"));
    }
  };
  const stop = () => {
    clear();
    setStopped(true);
    setStatus("idle");
  };

  const action = busy ? "Stop" : asked ? "Ask again" : "Ask";

  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
          <p className="ml-auto w-fit max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-[13.5px] text-foreground">{QUESTION}</p>
          <div className="mt-4 flex items-center gap-2">
            {/* The name and the status line beside it already speak, so the mascot is decorative here. */}
            <AiMascot character={character} status={status} size={28} decorative />
            <span className="text-[13px] font-medium text-foreground">Juniper</span>
            <span role="status" className="text-[12.5px] text-muted-foreground">
              {LINE[status]}
            </span>
          </div>
          <p className="mt-2 min-h-[4.5rem] text-[13.5px] leading-relaxed text-foreground">
            {asked ? ANSWER.slice(0, words).join(" ") : <span className="text-muted-foreground">Ask to see the reply come in.</span>}
            {stopped && words < ANSWER.length && <span className="text-muted-foreground"> (stopped)</span>}
          </p>
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
            <span className="text-[12px] text-muted-foreground">{status === "error" ? "Ask again to retry." : "Sample reply, nothing is sent."}</span>
            <Button size="sm" variant={busy ? "secondary" : "primary"} onClick={busy ? stop : ask}>
              {action}
            </Button>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Character">
            <SegmentedControl
              aria-label="Character"
              size="sm"
              value={character}
              onValueChange={(v) => setCharacter(v as MascotCharacter)}
              options={[
                { value: "sprout", label: "Sprout" },
                { value: "owl", label: "Owl" },
                { value: "pixel", label: "Pixel" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" aria-pressed={fail} className={fail ? PRESSED : UNPRESSED} onClick={() => setFail((v) => !v)}>
            Drop the connection
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
