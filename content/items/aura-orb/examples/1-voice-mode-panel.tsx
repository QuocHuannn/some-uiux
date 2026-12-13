"use client";

import { useEffect, useState } from "react";
import { AuraOrb, type AuraOrbState } from "@/components/ui/some-uiux/aura-orb/aura-orb";
import { useSimulatedAmplitude } from "@/components/ui/some-uiux/illustrations/voice-orb/voice-orb";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Voice mode panel";

/** One spoken exchange, looped: who holds the turn, for how long, and the words shown under the orb. */
const TURNS: { state: AuraOrbState; ms: number; text: string }[] = [
  { state: "listening", ms: 3600, text: "Why did last night's eval run take twice as long?" },
  { state: "thinking", ms: 2200, text: "Comparing it with the previous five runs…" },
  { state: "speaking", ms: 5200, text: "The retrieval step retried 41 times after the index rebuild. Everything else ran at its usual pace." },
  { state: "idle", ms: 2400, text: "Ask a follow-up, or say “stop” to end." },
];

const MicIcon = ({ off }: { off: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    {off && <path d="M4 4l16 16" />}
  </svg>
);

export default function AuraOrbVoicePanel() {
  const [turn, setTurn] = useState(0);
  const [muted, setMuted] = useState(false);
  const [ended, setEnded] = useState(false);
  const current = TURNS[turn % TURNS.length] ?? TURNS[0]!;
  // Muted: the assistant cannot hear, so it waits instead of listening.
  const state: AuraOrbState = ended ? "idle" : muted && current.state === "listening" ? "idle" : current.state;

  useEffect(() => {
    if (ended) return;
    const id = window.setTimeout(() => setTurn((t) => t + 1), current.ms);
    return () => window.clearTimeout(id);
  }, [turn, ended, current.ms]);

  const amplitude = useSimulatedAmplitude(!ended && (state === "listening" || state === "speaking"));

  return (
    <div className="mx-auto w-full max-w-[420px] rounded-3xl border border-border bg-card p-6 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
      <div className="flex items-center justify-between text-[12.5px] text-muted-foreground">
        <span>Voice · Eval assistant</span>
        <span className="tabular-nums">{ended ? "Ended" : muted ? "Muted" : "Live"}</span>
      </div>
      <div className="grid justify-items-center gap-5 pt-8 pb-6">
        <AuraOrb state={state} amplitude={amplitude} size="md" paused={ended} label="Eval assistant" />
        <p className="min-h-[4.5em] max-w-[30ch] text-center text-[15px] leading-normal text-pretty" aria-live="polite">
          {ended ? "Voice mode ended. The transcript is in the chat." : muted && current.state === "listening" ? "You're muted. Unmute to speak." : current.text}
        </p>
      </div>
      <div className="flex items-center justify-center gap-2">
        <Button variant="secondary" aria-pressed={muted} disabled={ended} onClick={() => setMuted((m) => !m)} icon={<MicIcon off={muted} />}>
          {muted ? "Unmute" : "Mute"}
        </Button>
        <Button
          variant={ended ? "secondary" : "destructive"}
          onClick={() => {
            if (ended) {
              setTurn(0);
              setMuted(false);
            }
            setEnded((e) => !e);
          }}
        >
          {ended ? "Start again" : "End voice"}
        </Button>
      </div>
    </div>
  );
}
