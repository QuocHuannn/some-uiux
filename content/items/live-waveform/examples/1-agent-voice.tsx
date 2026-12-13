"use client";

import { useEffect, useState } from "react";
import { LiveWaveform } from "@/components/ui/some-uiux/live-waveform/live-waveform";
import { speechLevel } from "@/components/ui/some-uiux/waveform/waveform";
import { Avatar } from "@/components/ui/some-uiux/avatar";

export const title = "Agent voice from a pushed level";
export const flush = true;

const TURNS: { who: "agent" | "you"; ms: number; text: string }[] = [
  { who: "agent", ms: 3600, text: "Your order shipped on Tuesday. Want the tracking link?" },
  { who: "you", ms: 2400, text: "Yes, send it to my email." },
  { who: "agent", ms: 1800, text: "Done. Anything else?" },
];

/** A level you would get from your text-to-speech player or call stats, pushed about 20 times a second. */
function usePushedLevel(on: boolean, seed: number) {
  const [level, setLevel] = useState(0);
  useEffect(() => {
    if (!on) return;
    const id = window.setInterval(() => setLevel(speechLevel(performance.now() / 1000, seed)), 50);
    return () => {
      window.clearInterval(id);
      setLevel(0);
    };
  }, [on, seed]);
  return level;
}

export default function AgentVoiceExample() {
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const id = window.setTimeout(() => setTurn((t) => (t + 1) % TURNS.length), TURNS[turn]!.ms);
    return () => window.clearTimeout(id);
  }, [turn]);
  const now = TURNS[turn]!;
  const agentLevel = usePushedLevel(now.who === "agent", 2);
  const youLevel = usePushedLevel(now.who === "you", 7);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-3 px-4 py-10">
      {(["agent", "you"] as const).map((who) => {
        const speaking = now.who === who;
        return (
          <div key={who} className="flex items-center gap-3 rounded-2xl border bg-card p-3">
            <Avatar label={who === "agent" ? "Aria" : "Maya Okafor"} src={who === "agent" ? undefined : "/demo/avatars/maya-okafor.svg"} size="md" shape="circle" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[13px] font-medium">{who === "agent" ? "Aria" : "You"}</span>
                <span className="text-[12px] text-muted-foreground">{speaking ? "Speaking" : "Quiet"}</span>
              </div>
              <p className="truncate text-[12.5px] text-muted-foreground">{speaking ? now.text : "\u00a0"}</p>
            </div>
            <LiveWaveform
              active={speaking}
              level={who === "agent" ? agentLevel : youLevel}
              height={32}
              barWidth={3}
              barGap={2}
              label={`${who === "agent" ? "Aria" : "Your"} voice level`}
              className={who === "agent" ? "w-24 flex-none text-[color:var(--su-accent,var(--primary))]" : "w-24 flex-none text-foreground"}
            />
          </div>
        );
      })}
    </div>
  );
}
