"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { CallOverlay, type CallSpeaker, type CallStatus } from "@/components/ui/some-uiux/call-overlay/call-overlay";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { ScrollingWaveform } from "@/components/ui/some-uiux/waveform/waveform";
import { cn } from "@/lib/some-uiux/utils";

/*
 * Voice: a call with a voice agent, silent on purpose (no audio plays and the microphone is never opened). The call
 * runs from a script: the voice field and the speaker follow whoever talks, the transcript fills in, and mute, hold,
 * record and end all work. Hold pauses the script.
 */

const LINES: { who: "agent" | "you"; text: string; ms: number }[] = [
  { who: "agent", text: "Hi, this is Aria from the help line. How can I help today?", ms: 3200 },
  { who: "you", text: "My order says delivered, but nothing arrived.", ms: 2800 },
  { who: "agent", text: "Sorry about that. I can see it: it went to the parcel locker on Elm Street.", ms: 3600 },
  { who: "you", text: "Oh, I didn’t get the locker code.", ms: 2200 },
  { who: "agent", text: "I’ve just sent the code to your phone. It works until Friday.", ms: 3200 },
];
const CONNECT_MS = 1400;
const GAP_MS = 500;

export default function PlayVoice() {
  const reduced = useReducedMotion();
  const [status, setStatus] = useState<CallStatus | "idle">("idle");
  const [muted, setMuted] = useState(false);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  // The line being spoken (-1 before the first); `talking` is false in the pause between lines.
  const [line, setLine] = useState(-1);
  const [talking, setTalking] = useState(false);
  const transcript = useRef<HTMLOListElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);

  // The control under the keyboard is swapped (Call → the call's controls, End → Call again): move focus to the
  // new control, unless the visitor has moved on to something else on the page.
  const idle = status === "idle" || status === "ended";
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const at = document.activeElement;
    if (at !== document.body && !panel.current?.contains(at)) return;
    if (panel.current?.contains(at) && controls.current?.contains(at)) return;
    controls.current?.querySelector<HTMLElement>("button")?.focus();
  }, [idle]);

  // Connecting, then live.
  useEffect(() => {
    if (status !== "connecting") return;
    const t = window.setTimeout(() => setStatus("live"), CONNECT_MS);
    return () => clearTimeout(t);
  }, [status]);

  // The call timer runs while live.
  useEffect(() => {
    if (status !== "live") return;
    const t = window.setInterval(() => setElapsed((ms) => ms + 1000), 1000);
    return () => clearInterval(t);
  }, [status]);

  // The script: speak a line, pause, next line; held calls wait. After the last line the agent hangs up.
  useEffect(() => {
    if (status !== "live") return;
    if (talking) {
      const t = window.setTimeout(() => setTalking(false), LINES[line].ms);
      return () => clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      if (line + 1 >= LINES.length) setStatus("ended");
      else {
        setLine(line + 1);
        setTalking(true);
      }
    }, line < 0 ? 300 : GAP_MS);
    return () => clearTimeout(t);
  }, [status, talking, line]);

  useEffect(() => {
    const el = transcript.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [line]);

  const start = () => {
    setLine(-1);
    setTalking(false);
    setElapsed(0);
    setMuted(false);
    setRecording(false);
    setStatus("connecting");
  };

  const speaker: CallSpeaker = status === "live" && talking && line >= 0 ? LINES[line].who : null;
  const voiceOn = speaker !== null && !(speaker === "you" && muted);
  const said = LINES.slice(0, line + 1);

  return (
    <div ref={panel} className="grid h-full min-h-0 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_300px] lg:overflow-hidden">
      <div className="relative flex min-h-[420px] flex-col items-center justify-center gap-8 overflow-hidden px-4 py-8">
        {/* The voice field: whoever speaks lights it, in the accent for the agent and in ink for you. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_45%_at_50%_42%,color-mix(in_oklab,var(--su-accent,#7c6cff)_14%,transparent),transparent_75%)]" />
        <div className="relative w-full max-w-[520px]">
          <ScrollingWaveform
            seed={speaker === "you" ? 7 : 3}
            speed={voiceOn ? 46 : 0}
            paused={!voiceOn || reduced}
            height={120}
            barWidth={4}
            barGap={3}
            minBarHeight={3}
            color={speaker === "you" ? "var(--foreground)" : "var(--su-accent, #7c6cff)"}
            className={cn("transition-opacity duration-(--su-dur-slow) ease-(--su-ease-out)", voiceOn ? "opacity-100" : "opacity-25")}
          />
          <p className="mt-3 text-center text-[12.5px] text-muted-foreground" aria-hidden="true">
            {status === "idle" ? "Ready" : status === "connecting" ? "Connecting…" : status === "hold" ? "On hold" : status === "ended" ? "Call ended" : speaker === "agent" ? "Aria is speaking" : speaker === "you" ? (muted ? "You are muted" : "You are speaking") : "Listening"}
          </p>
        </div>
        <div ref={controls} className="relative w-full max-w-[400px]">
          {status === "idle" || status === "ended" ? (
            <div className="flex flex-col items-center gap-3">
              <Button size="lg" onClick={start} className="rounded-full px-6">
                {status === "ended" ? "Call again" : "Call the voice agent"}
              </Button>
              <p className="text-[12.5px] text-muted-foreground">Silent demo: no audio, no microphone.</p>
            </div>
          ) : (
            <CallOverlay
              name="Aria"
              status={status}
              speaker={speaker}
              muted={muted}
              onMutedChange={setMuted}
              recording={recording}
              onRecordingChange={setRecording}
              onHoldChange={(hold) => setStatus(hold ? "hold" : "live")}
              onEnd={() => setStatus("ended")}
              elapsedMs={elapsed}
              defaultExpanded
              transcript={speaker && line >= 0 ? <span className="line-clamp-2">{LINES[line].text}</span> : undefined}
            />
          )}
        </div>
      </div>
      <aside aria-label="Transcript" className="flex min-h-0 flex-col border-t bg-muted/30 lg:border-t-0 lg:border-l">
        <p className="flex-none px-4 pt-4 pb-2 text-[12.5px] font-medium text-muted-foreground">Transcript</p>
        <ol ref={transcript} aria-live="polite" className="flex max-h-[260px] min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4 lg:max-h-none">
          {said.length === 0 ? (
            <li className="text-[13px] text-muted-foreground">The call’s words appear here.</li>
          ) : (
            said.map((l, i) => (
              <li key={i} className="flex flex-col gap-0.5 motion-safe:animate-[su-hero-in_var(--su-dur-slow)_var(--su-ease-out)_both]">
                <span className={cn("text-[11.5px] font-medium", l.who === "agent" ? "text-[color-mix(in_oklab,var(--su-accent,#7c6cff)_72%,var(--foreground))]" : "text-muted-foreground")}>{l.who === "agent" ? "Aria" : "You"}</span>
                <span className="text-[13.5px] leading-5">{l.text}</span>
              </li>
            ))
          )}
        </ol>
      </aside>
    </div>
  );
}
