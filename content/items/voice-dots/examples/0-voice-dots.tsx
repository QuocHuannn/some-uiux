"use client";

import { useState } from "react";
import { VoiceDots, VOICE_DOTS_SEA, type VoiceDotsState } from "@/components/ui/some-uiux/voice-dots/voice-dots";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";
import { useDemoTurn } from "../demo-turn";

export const title = "Voice Dots";

const STATUS: Record<VoiceDotsState, string> = { idle: "Tap the mic and start talking", listening: "Listening…", thinking: "Thinking…", speaking: "Speaking…", done: "Done" };
const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

export default function VoiceDotsExample() {
  const turn = useDemoTurn("listening");
  const [colors, setColors] = useState("gradient");
  const [rows, setRows] = useState("6");
  const [pull, setPull] = useState(true);
  return (
    <div className="mx-auto w-full max-w-[560px] py-6">
      <div data-voice-dots-host="" className="relative overflow-hidden rounded-[18px] border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <p role="status" className="px-5 pt-5 pb-5 text-[14px] text-muted-foreground">
          {STATUS[turn.state]}
        </p>
        <VoiceDots state={turn.state} level={turn.level} rows={Number(rows)} colors={colors === "sea" ? VOICE_DOTS_SEA : (colors as "accent" | "gradient")} pointer={pull} className="-mt-1" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={turn.state} onValueChange={(v) => turn.pick(v as VoiceDotsState)} options={(["idle", "listening", "thinking", "speaking", "done"] as const).map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))} />
          </PanelRow>
          <PanelRow label="Colours">
            <SegmentedControl aria-label="Colours" size="sm" value={colors} onValueChange={setColors} options={[{ value: "accent", label: "Accent" }, { value: "gradient", label: "Gradient" }, { value: "sea", label: "Sea" }]} />
          </PanelRow>
          <PanelRow label="Rows">
            <SegmentedControl aria-label="Rows" size="sm" value={rows} onValueChange={setRows} options={["4", "6", "8"].map((r) => ({ value: r, label: r }))} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={turn.micOn} icon={turn.micOn ? <Check /> : undefined} className={turn.micOn ? PRESSED : UNPRESSED} onClick={turn.toggleMic}>
            Use mic
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={pull} icon={pull ? <Check /> : undefined} className={pull ? PRESSED : UNPRESSED} onClick={() => setPull((v) => !v)}>
            Pointer pull
          </Button>
          <Button variant="secondary" size="sm" className="ml-auto" onClick={turn.play}>
            Play a turn
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
