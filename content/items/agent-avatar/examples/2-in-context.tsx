"use client";

import { useEffect, useState } from "react";
import { AgentAvatar, useSimulatedAmplitude, type AgentAvatarState } from "@/components/ui/some-uiux/illustrations/agent-avatar/agent-avatar";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "In context";

const CALL: [AgentAvatarState, number][] = [
  ["listening", 4000],
  ["thinking", 2200],
  ["speaking", 4400],
];
const LABEL: Record<string, string> = { listening: "Listening", thinking: "Thinking", speaking: "Speaking", idle: "Ready" };
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export default function AgentAvatarInContext() {
  const [ended, setEnded] = useState(false);
  const [state, setState] = useState<AgentAvatarState>("listening");
  const [secs, setSecs] = useState(66);
  const [thinking, setThinking] = useState(true);

  useEffect(() => {
    if (ended) return;
    let i = 0;
    let id = 0;
    const step = () => {
      const [s, ms] = CALL[i % CALL.length]!;
      setState(s);
      i++;
      id = window.setTimeout(step, ms);
    };
    step();
    return () => window.clearTimeout(id);
  }, [ended]);
  useEffect(() => {
    if (ended) return;
    const id = window.setInterval(() => setSecs((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [ended]);
  useEffect(() => {
    const id = window.setInterval(() => setThinking((t) => !t), 3200);
    return () => window.clearInterval(id);
  }, []);

  const amp = useSimulatedAmplitude(!ended && (state === "listening" || state === "speaking"));
  const shown: AgentAvatarState = ended ? "idle" : state;

  return (
    <div className="grid gap-4 py-2 md:grid-cols-3">
      <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card p-5 text-center shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <AgentAvatar size={132} state={shown} amplitude={amp} label="Support agent" paused={ended} />
        <div>
          <div className="text-[14px] font-medium">Northwind support</div>
          <div className="text-[12px] tabular-nums text-muted-foreground">{ended ? "Call ended" : `${LABEL[state]} · ${clock(secs)}`}</div>
        </div>
        <Button variant={ended ? "secondary" : "destructive"} size="sm" onClick={() => (ended ? (setSecs(0), setEnded(false)) : setEnded(true))}>
          {ended ? "Call again" : "End call"}
        </Button>
      </div>
      <div className="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <div className="flex items-center gap-2.5 border-b px-3 py-2.5">
          <AgentAvatar size={40} state={thinking ? "thinking" : "idle"} label="Pebble" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13.5px] font-medium">Pebble</div>
            <div className="text-[12px] text-muted-foreground">{thinking ? "Thinking…" : "Online"}</div>
          </div>
        </div>
        <div className="grid gap-2 p-3 text-[13px]">
          <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-md bg-muted px-3 py-2">Where is order NW-2291?</p>
          <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-foreground px-3 py-2 text-background">It left the Lyon depot this morning.</p>
        </div>
      </div>
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed p-6 text-center">
        <AgentAvatar size={96} label="Assistant" />
        <div className="text-[14px] font-medium">No conversations yet</div>
        <p className="max-w-[26ch] text-[12.5px] text-muted-foreground">Ask about orders, returns or delivery times. Pebble answers from your help centre.</p>
        <Button size="sm">Start a chat</Button>
      </div>
    </div>
  );
}
