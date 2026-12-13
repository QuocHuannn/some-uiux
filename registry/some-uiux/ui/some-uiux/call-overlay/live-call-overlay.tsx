"use client";
/* The live layer of the call overlay: a level meter that follows a microphone (or the agent's voice), a transcript line that updates as
   people speak, and a microphone and speaker menu. Built on CallOverlay's slots; it never opens a microphone itself. */

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SwapText } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu, type MenuItem, type MenuSection } from "@/components/ui/some-uiux/menu";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { CallOverlay, type CallOverlayProps } from "@/components/ui/some-uiux/call-overlay/call-overlay";
import { barHeights, level as clampLevel } from "@/components/ui/some-uiux/call-overlay/call-state";
import { useLevelHistory, useMicLevel } from "./use-mic-level";

export { useLevelHistory, useMicLevel, type MicLevel, type MicLevelOptions } from "./use-mic-level";

/* ── Reduced motion, read live ── */

const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribeReduce = (cb: () => void) => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => undefined;
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReduce,
    () => typeof window.matchMedia === "function" && window.matchMedia(REDUCE).matches,
    () => false,
  );
}

/* ── Level meter ── */

/** The shape the bars keep under reduced motion: they stay still and light up instead. */
const STILL = [0.45, 0.8, 0.55, 1, 0.6];
/** Silence still shows a stub, so the meter reads as a meter and not as a gap. */
const FLOOR = 0.18;

export interface LevelMeterProps {
  /** Recent levels, 0 to 1, oldest first (`useMicLevel(...).levels`). The newest is the rightmost bar. */
  levels: readonly number[];
  /** How many bars. Default 5. */
  bars?: number;
  /** Bar colour. Default the accent (`--su-accent`, else `--primary`). */
  color?: string;
  className?: string;
}

/** Bars that rise and fall with the voice, 120ms ease-out per step. Silence is a row of quiet stubs. Reduced motion: still bars that light up. */
export function LevelMeter({ levels, bars = 5, color, className }: LevelMeterProps) {
  const reduce = useReducedMotion();
  const heights = barHeights(levels, bars);
  return (
    <span aria-hidden="true" className={cn("inline-flex h-4 items-center gap-0.5", className)}>
      {heights.map((h, i) => {
        const on = h > 0.04;
        const scale = reduce ? STILL[i % STILL.length]! : on ? Math.max(FLOOR, h) : FLOOR;
        const opacity = reduce ? (h > 0.12 ? 1 : 0.35) : on ? 1 : 0.35;
        return (
          <span
            key={i}
            className="h-full w-[3px] origin-center rounded-full bg-[color:var(--su-accent,var(--primary))] transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-[opacity]"
            style={{ transform: `scaleY(${scale})`, opacity, background: color }}
          />
        );
      })}
    </span>
  );
}

/* ── Transcript ── */

export interface TranscriptLine {
  /** Who said it: the agent's name, "You". Shown muted before the words. */
  who: string;
  text: string;
}

/** One line of speech, two lines at most. A new line swaps in place (180ms); the same line never replays. */
export function TranscriptText({ line }: { line: TranscriptLine }) {
  return (
    <p className="line-clamp-2 text-[14px] leading-snug">
      <span className="mr-1.5 text-[12.5px] font-medium text-muted-foreground">{line.who}</span>
      <SwapText value={`${line.who}:${line.text}`}>{line.text}</SwapText>
    </p>
  );
}

/* ── Devices ── */

export interface AudioDevice {
  /** `MediaDeviceInfo.deviceId`, or any id of yours. */
  id: string;
  label: string;
}

export const SpeakerGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.5 6.25h2L8 3.5v9l-3.5-2.75h-2z" />
    <path d="M10.5 6a2.6 2.6 0 0 1 0 4M12.25 4.5a4.8 4.8 0 0 1 0 7" />
  </svg>
);

export interface DeviceMenuProps {
  microphones?: AudioDevice[];
  speakers?: AudioDevice[];
  microphoneId?: string;
  speakerId?: string;
  onMicrophoneChange?: (id: string) => void;
  onSpeakerChange?: (id: string) => void;
}

/** A speaker button that opens a menu: Microphone and Speaker, one checked in each. Nothing is switched here: you get the id. */
export function DeviceMenu({ microphones = [], speakers = [], microphoneId, speakerId, onMicrophoneChange, onSpeakerChange }: DeviceMenuProps) {
  const sections: MenuSection[] = [];
  const row = (prefix: string, d: AudioDevice, checked: boolean): MenuItem => ({ id: `${prefix}:${d.id}`, label: d.label, textValue: d.label, kind: "radio", checked });
  if (microphones.length) sections.push({ id: "mic", label: "Microphone", items: microphones.map((d) => row("mic", d, (microphoneId ?? microphones[0]?.id) === d.id)) });
  if (speakers.length) sections.push({ id: "out", label: "Speaker", items: speakers.map((d) => row("out", d, (speakerId ?? speakers[0]?.id) === d.id)) });
  if (!sections.length) return null;
  return (
    <Tooltip content="Devices">
      <Menu
        aria-label="Audio devices"
        items={sections}
        onSelect={(item) => {
          const [kind, ...rest] = item.id.split(":");
          const id = rest.join(":");
          if (kind === "mic") onMicrophoneChange?.(id);
          else onSpeakerChange?.(id);
        }}
        trigger={<Button size="sm" variant="secondary" icon={<SpeakerGlyph />} aria-label="Devices" />}
      />
    </Tooltip>
  );
}

/* ── LiveCallOverlay ── */

export interface LiveCallOverlayProps extends Omit<CallOverlayProps, "meter" | "transcript" | "devices"> {
  /** Your microphone, opened by you. The meter follows it while you speak (and shows silence while muted). */
  stream?: MediaStream | null;
  /** The agent's voice level, 0 to 1, updated as often as you like (from your TTS or WebRTC stats). The meter follows it while the agent speaks. */
  agentLevel?: number;
  /** The line being said right now. A string is read as the agent's words. */
  transcript?: TranscriptLine | string | null;
  /** Fill the device menu. Without either, there is no menu. */
  microphones?: AudioDevice[];
  speakers?: AudioDevice[];
  /** Controlled picks; default the first of each list. */
  microphoneId?: string;
  speakerId?: string;
  onMicrophoneChange?: (id: string) => void;
  onSpeakerChange?: (id: string) => void;
  /** Meter reading options for `stream`. */
  meterEveryMs?: number;
  /** Replace the meter (e.g. a waveform of your own). */
  meter?: ReactNode;
}

/**
 * CallOverlay plus a level meter that follows `stream` (you) or `agentLevel` (the agent), a transcript line and a device menu. The microphone
 * is yours: open it with getUserMedia, pass the stream, and stop its tracks when the call ends. Muted reads as silence.
 */
export function LiveCallOverlay({ stream, agentLevel, transcript, microphones, speakers, microphoneId: micProp, speakerId: outProp, onMicrophoneChange, onSpeakerChange, meterEveryMs = 80, meter, ...call }: LiveCallOverlayProps) {
  const live = call.status === "live";
  const muted = call.muted ?? false;
  const mic = useMicLevel(stream, { everyMs: meterEveryMs, active: live && !muted });
  const agent = useLevelHistory(agentLevel === undefined ? undefined : clampLevel(agentLevel), { everyMs: meterEveryMs, active: live });
  const [micOwn, setMicOwn] = useState<string | undefined>(undefined);
  const [outOwn, setOutOwn] = useState<string | undefined>(undefined);

  // Who the meter follows: the person speaking; with nobody named, whoever is louder.
  const levels =
    call.speaker === "you" ? mic.levels : call.speaker === "agent" ? agent.levels : agent.level >= mic.level ? agent.levels : mic.levels;
  const line: TranscriptLine | null = transcript == null || transcript === "" ? null : typeof transcript === "string" ? { who: call.name, text: transcript } : transcript;

  return (
    <CallOverlay
      {...call}
      meter={meter ?? <LevelMeter levels={live ? levels : []} />}
      transcript={line ? <TranscriptText line={line} /> : undefined}
      devices={
        microphones?.length || speakers?.length ? (
          <DeviceMenu
            microphones={microphones}
            speakers={speakers}
            microphoneId={micProp ?? micOwn}
            speakerId={outProp ?? outOwn}
            onMicrophoneChange={(id) => {
              if (micProp === undefined) setMicOwn(id);
              onMicrophoneChange?.(id);
            }}
            onSpeakerChange={(id) => {
              if (outProp === undefined) setOutOwn(id);
              onSpeakerChange?.(id);
            }}
          />
        ) : undefined
      }
    />
  );
}

export default LiveCallOverlay;
