"use client";

import { useState } from "react";
import { VoiceSession, type VoiceTurn } from "@/components/ui/some-uiux/voice-session/voice-session";
import type { DtmfKey } from "@/components/ui/some-uiux/dtmf-keypad/dtmf-keypad";
import { useDemoSession, type Beat } from "./use-demo-session";

export const title = "On a phone line, with the keypad";
export const flush = true;

const SCRIPT: Beat[] = [];
const OPENING: VoiceTurn[] = [
  { id: "o1", role: "agent", text: "You're through to the pharmacy line. To check a refill, enter your four-digit member PIN on the keypad.", latencyMs: 480 },
];

/** A call that starts connected, as when someone is transferred: the keypad sends the PIN, typing works too. */
export default function PhoneLineExample() {
  const call = useDemoSession(SCRIPT, { initial: { status: "connected", turns: OPENING, elapsedMs: 42_000 } });
  const [pin, setPin] = useState("");
  const [muted, setMuted] = useState(false);

  const onDtmf = (key: DtmfKey) => {
    if (key === "*") {
      setPin("");
      call.reply("Star", "Cleared. Enter your four-digit member PIN.", 400);
      return;
    }
    const next = (pin + key).replace(/[^0-9]/g, "");
    if (next.length < 4) {
      setPin(next);
      return;
    }
    setPin("");
    call.reply("PIN entered (4 digits)", "Thanks. Your refill for 30 tablets is ready for pickup after 2 pm tomorrow. Anything else?", 700);
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-3 py-6 sm:px-6 sm:py-10">
      <VoiceSession
        agentName="Pharmacy line"
        status={call.status}
        agentState={call.agentState}
        visualizer="radial"
        simulate
        muted={muted}
        onMutedChange={setMuted}
        turns={call.turns}
        defaultTranscriptOpen
        onDtmf={onDtmf}
        onSendText={(text) => call.reply(text, "I can help with that once you've entered your PIN on the keypad.", 600)}
        elapsedMs={call.elapsedMs}
        onStart={call.start}
        onEnd={call.end}
      />
      <p className="mt-3 text-center text-[12.5px] text-muted-foreground">Open the keypad in the control bar and enter any four digits.</p>
    </div>
  );
}
