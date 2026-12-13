"use client";

import { useEffect, useState } from "react";
import { VoiceSession } from "@/components/ui/some-uiux/voice-session/voice-session";
import type { VoiceVisualizerVariant } from "@/components/ui/some-uiux/voice-visualizer/voice-visualizer";
import { useMicrophone } from "@/components/ui/some-uiux/live-waveform/live-waveform";
import { speechLevel } from "@/components/ui/some-uiux/waveform/waveform";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { useDemoSession, type Beat, type Network } from "./use-demo-session";

export const title = "Voice Session";
export const flush = true;

const SCRIPT: Beat[] = [
  { role: "agent", text: "Hi, I'm Aria, the billing assistant. How can I help today?" },
  { role: "user", text: "My invoice shows two charges for March." },
  { role: "agent", text: "I see two charges of $49 on March 3. The second is a duplicate, so I've refunded it. It shows up in three to five days.", latencyMs: 640 },
  { role: "user", text: "Great. Can you email me a receipt?" },
  { role: "agent", text: "Done, it's on its way to the address on file. Anything else?", latencyMs: 520 },
];

const DEVICES = [
  { id: "built-in", label: "Built-in microphone" },
  { id: "headset", label: "Wireless headset" },
];

/** A made-up microphone level while the caller is talking (in an app: from the stream you opened). */
function useFakeMicLevel(talking: boolean) {
  const [level, setLevel] = useState(0);
  useEffect(() => {
    if (!talking) return;
    const id = window.setInterval(() => setLevel(speechLevel(performance.now() / 1000, 6)), 60);
    return () => window.clearInterval(id);
  }, [talking]);
  return talking ? level : 0.03;
}

export default function VoiceSessionExample() {
  const [look, setLook] = useState<VoiceVisualizerVariant | "bar">("aura");
  const [network, setNetwork] = useState<Network>("good");
  const [muted, setMuted] = useState(false);
  const [device, setDevice] = useState("built-in");
  const call = useDemoSession(SCRIPT, { network });
  const mic = useMicrophone();
  const live = mic.status === "live";
  const last = call.turns[call.turns.length - 1];
  const fakeLevel = useFakeMicLevel(!muted && last?.role === "user" && last.final === false);

  return (
    <>
      <div className="mx-auto w-full max-w-3xl px-3 py-6 sm:px-6 sm:py-10">
        <VoiceSession
          agentName="Aria · Billing"
          status={call.status}
          agentState={call.agentState}
          visualizer={look}
          simulate
          micStream={live ? mic.stream : undefined}
          micLevel={live ? undefined : fakeLevel}
          muted={muted}
          onMutedChange={setMuted}
          micDevices={DEVICES}
          micDeviceId={device}
          onMicDeviceChange={setDevice}
          turns={call.turns}
          onSendText={(text) => call.reply(text, `Thanks. I've added “${text}” to your ticket, and a teammate will follow up by email.`)}
          elapsedMs={call.elapsedMs}
          error={call.error}
          details={[
            { label: "Session", value: "vs_8f3k2q91" },
            { label: "Region", value: "Frankfurt" },
            { label: "Voice model", value: "Provider A · Studio" },
            { label: "Audio", value: "Opus, 48 kHz" },
            { label: "Avg. reply", value: "580 ms" },
          ]}
          onStart={call.start}
          onEnd={call.end}
        />
        <p className="mt-3 min-h-5 text-center text-[12.5px] text-muted-foreground">{mic.error ?? (live ? "The level beside mute follows your microphone." : "A simulated call: no microphone is used.")}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Stage">
            <SegmentedControl
              aria-label="Stage"
              size="sm"
              value={look}
              onValueChange={(v) => setLook(v as VoiceVisualizerVariant | "bar")}
              options={[
                { value: "aura", label: "Aura" },
                { value: "radial", label: "Radial" },
                { value: "grid", label: "Grid" },
                { value: "wave", label: "Wave" },
                { value: "bar", label: "Bars" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Network">
            <SegmentedControl
              aria-label="Network"
              size="sm"
              value={network}
              onValueChange={(v) => setNetwork(v as Network)}
              options={[
                { value: "good", label: "Good" },
                { value: "drop", label: "Drops once" },
                { value: "fail", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" loading={mic.status === "requesting"} onClick={() => (live ? mic.stop() : void mic.start())}>
            {live ? "Stop my microphone" : "Use my microphone"}
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
