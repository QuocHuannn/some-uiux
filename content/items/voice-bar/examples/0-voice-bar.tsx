"use client";

import { useState } from "react";
import { VoiceBar } from "@/components/ui/some-uiux/voice-bar/voice-bar";
import { VOICE_DOTS_GRADIENT, type VoiceDotsState } from "@/components/ui/some-uiux/voice-dots/voice-dots";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";
import { DEMO_TRANSCRIPT, useDemoTurn } from "../../voice-dots/demo-turn";

export const title = "Voice Bar";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

export default function VoiceBarExample() {
  const turn = useDemoTurn("listening");
  const [size, setSize] = useState<"web" | "phone">("web");
  const [colors, setColors] = useState("gradient");
  // The box: what the person typed, else at done the transcript moved in so send lights up.
  const [edited, setEdited] = useState<string | null>(null);
  const value = edited ?? (turn.state === "done" ? DEMO_TRANSCRIPT : "");
  const [open, setOpen] = useState(true);
  const pick = (s: VoiceDotsState) => {
    turn.pick(s);
    setEdited(null);
  };
  return (
    <div className="mx-auto w-full max-w-[680px] py-8">
      {open ? (
        <VoiceBar
          state={turn.state}
          level={turn.level}
          transcript={turn.state === "done" ? "" : turn.transcript}
          value={value}
          onValueChange={setEdited}
          size={size}
          dots={{ colors: colors === "accent" ? "accent" : VOICE_DOTS_GRADIENT }}
          onMic={() => pick(turn.state === "listening" ? "done" : "listening")}
          onClose={() => setOpen(false)}
          onSubmit={() => {
            turn.pick("idle");
            setEdited(null);
          }}
        />
      ) : (
        <div className="grid place-items-center py-6">
          <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
            Back to voice mode
          </Button>
        </div>
      )}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={turn.state} onValueChange={(v) => pick(v as VoiceDotsState)} options={(["idle", "listening", "thinking", "speaking", "done"] as const).map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))} />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "web" | "phone")} options={[{ value: "web", label: "Web" }, { value: "phone", label: "Phone" }]} />
          </PanelRow>
          <PanelRow label="Colours">
            <SegmentedControl aria-label="Colours" size="sm" value={colors} onValueChange={setColors} options={[{ value: "accent", label: "Accent" }, { value: "gradient", label: "Gradient" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={turn.micOn} icon={turn.micOn ? <Check /> : undefined} className={turn.micOn ? PRESSED : UNPRESSED} onClick={turn.toggleMic}>
            Use mic
          </Button>
          <Button variant="secondary" size="sm" className="ml-auto" onClick={() => { setEdited(null); setOpen(true); turn.play(); }}>
            Play a turn
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
