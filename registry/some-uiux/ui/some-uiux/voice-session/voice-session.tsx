"use client";
/* Adapted from livekit/components-js (Apache-2.0, © LiveKit, Inc.) packages/shadcn/components/agents-ui/blocks/agent-session-view-01,
   agent-control-bar.tsx and start-audio-button.tsx @3d740ff, and from pipecat-ai/voice-ui-kit (BSD-2-Clause, © 2024–2025 Daily)
   package/src/components/elements/{ControlBar,SessionInfo,TranscriptOverlay}.tsx @51af2b5.
   Modified by some-uiux: one controlled block with no transport SDK. The session's state, turns and audio come in as props
   and every action goes out as a callback; the stage, control bar, transcript, keypad and details are kit items
   (Voice Visualizer, Bar Visualizer, Live Waveform, Mic Selector, DTMF Keypad). Nothing here opens a microphone.
   Screen reader announcements follow agent-chat-transcript.tsx @869659f: the transcript log is not a live region (it
   read out the person's own words and the agent's spoken replies, which they already heard); only text replies are
   announced, each as a new node in a hidden region, and turns already there (history) are never read. */

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { formatClock, spokenClock } from "@/components/ui/some-uiux/live-activity/live-activity";
import { LiveWaveform } from "@/components/ui/some-uiux/live-waveform/live-waveform";
import { BarVisualizer, AGENT_STATE_LABELS, type AgentState } from "@/components/ui/some-uiux/bar-visualizer/bar-visualizer";
import { VoiceVisualizer, type VoiceVisualizerVariant } from "@/components/ui/some-uiux/voice-visualizer/voice-visualizer";
import { MicSelector, type AudioDevice } from "@/components/ui/some-uiux/mic-selector/mic-selector";
import { DtmfKeypad, type DtmfKey } from "@/components/ui/some-uiux/dtmf-keypad/dtmf-keypad";

export type VoiceSessionStatus = "idle" | "connecting" | "connected" | "reconnecting" | "ended" | "error";

export interface VoiceTurn {
  id: string;
  role: "agent" | "user";
  text: string;
  /** False while the words are still coming in (a live caption); shown muted and hidden from screen readers until final. Default true. */
  final?: boolean;
  /** For an agent turn: how long the reply took from the end of the user's turn, shown under it. */
  latencyMs?: number;
  /**
   * For an agent turn: false when the reply came as text only (no voice, e.g. the agent's audio is off). Text replies are
   * read out to screen readers once final; spoken ones are not, since the person heard them. Default true.
   */
  spoken?: boolean;
}

/** How long an announcement stays in the hidden region: long enough to be read, short enough not to pile up. */
const ANNOUNCEMENT_LIFETIME_MS = 7000;
/** Three or more turns finishing in one update is a loaded history, not a live reply. */
const HISTORY_BATCH_SIZE = 3;

export interface VoiceSessionDetail {
  label: string;
  value: ReactNode;
}

export interface VoiceSessionLabels {
  start: string;
  retry: string;
  again: string;
  startHint: string;
  end: string;
  mute: string;
  unmute: string;
  transcript: string;
  keypad: string;
  details: string;
  typePlaceholder: string;
  send: string;
  noTurns: string;
  you: string;
  connecting: string;
  live: string;
  reconnecting: string;
  reconnectingHint: string;
  ended: string;
  error: string;
  idle: string;
  muted: string;
  replied: (ms: number) => string;
  /** What a screen reader hears for a text reply. */
  textReply: (agentName: string, text: string) => string;
}

export const VOICE_SESSION_LABELS: VoiceSessionLabels = {
  start: "Start call",
  retry: "Try again",
  again: "Call again",
  startHint: "Your browser needs one click before the agent can speak.",
  end: "End call",
  mute: "Mute microphone",
  unmute: "Unmute microphone",
  transcript: "Transcript",
  keypad: "Keypad",
  details: "Call details",
  typePlaceholder: "Type instead of speaking",
  send: "Send",
  noTurns: "The conversation will appear here.",
  you: "You",
  connecting: "Connecting",
  live: "Live",
  reconnecting: "Reconnecting",
  reconnectingHint: "The connection dropped. The call resumes on its own.",
  ended: "Call ended",
  error: "Could not connect",
  idle: "Ready",
  muted: "Your microphone is muted",
  replied: (ms) => `Replied in ${ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`}`,
  textReply: (agentName, text) => `${agentName}: ${text}`,
};

export interface VoiceSessionProps {
  /** The agent's name, in the header and the transcript. */
  agentName: string;
  /** A picture for the agent. Default a monogram. */
  agentAvatar?: ReactNode;
  /** The connection. idle and ended show the start button; error shows the message and a retry. */
  status: VoiceSessionStatus;
  /** What the agent is doing while connected. Default "listening". */
  agentState?: AgentState;
  /** The stage: one of the Voice Visualizer looks, or "bar" for Bar Visualizer. Default "aura". */
  visualizer?: VoiceVisualizerVariant | "bar";
  /** The agent's voice, for the stage: a MediaStream (its tracks stay yours), a level 0..1, or a simulation. */
  agentStream?: MediaStream | null;
  agentLevel?: number;
  simulate?: boolean;
  /** Your microphone, for the level beside the mute button: a stream you opened, or a level 0..1. */
  micStream?: MediaStream | null;
  micLevel?: number;
  muted?: boolean;
  onMutedChange?: (muted: boolean) => void;
  /** The microphones to pick from (Mic Selector). Leave out `onMicDeviceChange` to hide the picker. */
  micDevices?: AudioDevice[];
  micDeviceId?: string;
  onMicDeviceChange?: (id: string) => void;
  /** The conversation, oldest first. */
  turns?: readonly VoiceTurn[];
  transcriptOpen?: boolean;
  defaultTranscriptOpen?: boolean;
  onTranscriptOpenChange?: (open: boolean) => void;
  /** A text box under the transcript; you get what the person typed. */
  onSendText?: (text: string) => void;
  /** A keypad in the control bar for phone menus; you get each key to send as a tone. */
  onDtmf?: (key: DtmfKey) => void;
  /** Time on the call, for the clock in the header. */
  elapsedMs?: number;
  /** Rows for the details panel: session id, region, model, latency. */
  details?: readonly VoiceSessionDetail[];
  /** The start button (idle, ended and error): call your connect code here; the click also unlocks audio playback. */
  onStart?: () => void;
  onEnd?: () => void;
  /** What went wrong, shown with status="error". */
  error?: string;
  labels?: Partial<VoiceSessionLabels>;
  className?: string;
}

/* ── Glyphs: 16px strokes ── */

const svg = (children: ReactNode) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const MicIcon = ({ off }: { off?: boolean }) =>
  svg(
    <>
      <rect x="5.75" y="1.75" width="4.5" height="8" rx="2.25" />
      <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.25" />
      {off && <path d="M2.5 2.5l11 11" />}
    </>,
  );
const TranscriptIcon = () => svg(<path d="M2.75 3.75h10.5M2.75 7h10.5M2.75 10.25h6.5M2.75 13.25h4" />);
const KeypadIcon = () =>
  svg(
    <>
      {[3.5, 8, 12.5].flatMap((x) => [3, 7, 11].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.9" fill="currentColor" stroke="none" />))}
      <circle cx="8" cy="14.5" r="0.9" fill="currentColor" stroke="none" />
    </>,
  );
const PhoneEndIcon = () => svg(<path d="M2 9.6c3.6-3 8.4-3 12 0l-1.5 2-2.3-1v-1.8a5.6 5.6 0 0 0-4.4 0v1.8l-2.3 1z" />);
const PhoneIcon = () => svg(<path d="M3.5 2.25h2.25l1 2.75-1.5 1a7.5 7.5 0 0 0 4.75 4.75l1-1.5 2.75 1v2.25a1.25 1.25 0 0 1-1.25 1.25A11 11 0 0 1 2.25 3.5 1.25 1.25 0 0 1 3.5 2.25z" />);
const InfoIcon = () =>
  svg(
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 7.25v4M8 4.9v.1" />
    </>,
  );
const SendIcon = () => svg(<path d="M2.5 8h9.5M8.5 4l4 4-4 4" />);

/** A neutral monogram from the name, coloured from it. */
function Monogram({ name }: { name: string }) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
  const initials = name.split(/\s+/).filter((w) => /^[\p{L}\p{N}]/u.test(w)).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  return (
    <span aria-hidden="true" className="grid size-8 flex-none place-items-center rounded-[10px] text-[12px] font-semibold text-white" style={{ background: `linear-gradient(135deg, oklch(0.6 0.15 ${h}), oklch(0.46 0.15 ${(h + 40) % 360}))` }}>
      {initials}
    </span>
  );
}

/** A square control-bar toggle with a tooltip; pressed shows a filled chip. */
function BarToggle({ label, pressed, onClick, icon, disabled, tone = "neutral", children }: { label: string; pressed?: boolean; onClick: () => void; icon: ReactNode; disabled?: boolean; tone?: "neutral" | "danger"; children?: ReactNode }) {
  return (
    <Tooltip content={label}>
      <Button
        variant="secondary"
        size="md"
        aria-label={label}
        aria-pressed={pressed}
        disabled={disabled}
        onClick={onClick}
        icon={icon}
        className={cn(
          children ? "gap-1.5 px-2.5" : undefined,
          pressed && tone === "neutral" && "bg-muted text-foreground dark:bg-muted",
          pressed && tone === "danger" && "bg-red-500/12 text-red-700 shadow-[0_0_0_1px_rgb(239_68_68/0.35)] dark:text-red-300",
        )}
      >
        {children}
      </Button>
    </Tooltip>
  );
}

/**
 * A voice agent's call screen: a header with the agent, the connection and the clock; a stage that shows what the agent is
 * doing (Voice Visualizer or Bar Visualizer) with a live caption; a control bar with mute and a level, the microphone
 * picker, the transcript, a keypad and End; and the transcript with a text box. Controlled: pass the session's state and
 * turns, and handle the callbacks with your voice stack. The start button is the click that unlocks audio playback.
 */
export function VoiceSession({
  agentName,
  agentAvatar,
  status,
  agentState = "listening",
  visualizer = "aura",
  agentStream,
  agentLevel,
  simulate = false,
  micStream,
  micLevel,
  muted = false,
  onMutedChange,
  micDevices,
  micDeviceId,
  onMicDeviceChange,
  turns = [],
  transcriptOpen: transcriptProp,
  defaultTranscriptOpen = false,
  onTranscriptOpenChange,
  onSendText,
  onDtmf,
  elapsedMs = 0,
  details,
  onStart,
  onEnd,
  error,
  labels: labelsProp,
  className,
}: VoiceSessionProps) {
  const L = { ...VOICE_SESSION_LABELS, ...labelsProp };
  const id = useId();
  const [transcriptOwn, setTranscriptOwn] = useState(defaultTranscriptOpen);
  const transcriptOpen = transcriptProp ?? transcriptOwn;
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const announcer = useRef<HTMLDivElement>(null);
  // Turn ids already final (or announced); null until the first render's turns are taken as history.
  const settled = useRef<Set<string> | null>(null);
  const announceTimers = useRef(new Set<number>());

  const inCall = status === "connected" || status === "reconnecting";
  const busy = status === "connecting";
  const startable = status === "idle" || status === "ended" || status === "error";
  const stageState: AgentState = status === "connecting" ? "connecting" : status === "reconnecting" ? "connecting" : status === "connected" ? agentState : "idle";
  const showKeypad = keypadOpen && inCall && !!onDtmf;
  const panelOpen = transcriptOpen || showKeypad;

  const setTranscript = (open: boolean) => {
    if (transcriptProp === undefined) setTranscriptOwn(open);
    onTranscriptOpenChange?.(open);
  };

  // Close the keypad when the call ends; it only makes sense on a call.
  useEffect(() => {
    if (!inCall) setKeypadOpen(false);
  }, [inCall]);

  // Read out text replies once they are final. Each is a new node: a region whose text is replaced with the same words
  // ("Done." twice) is not read the second time. Re-running for a new labels object is harmless: nothing is fresh then.
  const textReply = L.textReply;
  useEffect(() => {
    if (!settled.current) {
      settled.current = new Set(turns.filter((t) => t.final !== false).map((t) => t.id));
      return;
    }
    const known = settled.current;
    const fresh = turns.filter((t) => t.final !== false && !known.has(t.id));
    for (const t of fresh) known.add(t.id);
    const region = announcer.current;
    if (!region || fresh.length >= HISTORY_BATCH_SIZE) return;
    for (const t of fresh) {
      if (t.role !== "agent" || t.spoken !== false || !t.text.trim()) continue;
      const node = document.createElement("p");
      node.textContent = textReply(agentName, t.text);
      region.append(node);
      const timer = window.setTimeout(() => {
        node.remove();
        announceTimers.current.delete(timer);
      }, ANNOUNCEMENT_LIFETIME_MS);
      announceTimers.current.add(timer);
    }
  }, [turns, agentName, textReply]);
  useEffect(() => {
    const timers = announceTimers.current;
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  // Follow the newest turn unless the person scrolled up to read.
  useEffect(() => {
    const el = log.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [turns, transcriptOpen]);

  const last = turns[turns.length - 1];
  const caption = inCall && last && !transcriptOpen ? last : undefined;
  const sendText = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    // Nothing reaches the agent while the connection is down.
    if (!text || !onSendText || status !== "connected") return;
    onSendText(text);
    setDraft("");
  };

  const statusChip = (() => {
    const dot = (cls: string) => <span aria-hidden="true" className={cn("size-1.5 flex-none rounded-full", cls)} />;
    switch (status) {
      case "connecting":
        return { dot: dot("bg-amber-500"), text: `${L.connecting}…` };
      case "connected":
        return {
          dot: dot("bg-emerald-500"),
          text: (
            <>
              {L.live}
              <span aria-hidden="true"> · </span>
              <span aria-hidden="true" className="tabular-nums">
                {formatClock(elapsedMs)}
              </span>
              <span className="sr-only">, {spokenClock(elapsedMs)}</span>
            </>
          ),
        };
      case "reconnecting":
        return { dot: dot("bg-amber-500"), text: `${L.reconnecting}…` };
      case "ended":
        return {
          dot: dot("bg-muted-foreground/50"),
          text: (
            <>
              {L.ended}
              {elapsedMs > 0 && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">{formatClock(elapsedMs)}</span>
                </>
              )}
            </>
          ),
        };
      case "error":
        return { dot: dot("bg-red-500"), text: L.error };
      default:
        return { dot: dot("bg-muted-foreground/50"), text: L.idle };
    }
  })();

  // Announced: the connection and the agent's turn, not the clock.
  const said = status === "connected" ? `${agentName}: ${AGENT_STATE_LABELS[agentState]}` : status === "error" ? `${L.error}. ${error ?? ""}` : status === "connecting" ? L.connecting : status === "reconnecting" ? L.reconnecting : status === "ended" ? L.ended : "";
  const stateWord = status === "connected" ? (muted && agentState === "listening" ? L.muted : AGENT_STATE_LABELS[agentState]) : status === "reconnecting" ? L.reconnectingHint : status === "connecting" ? `${L.connecting}…` : null;

  const stage = (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-4 py-6">
      <div className={cn("flex w-full items-center justify-center", visualizer === "bar" || visualizer === "wave" ? "h-28 max-w-sm" : "h-40")}>
        {visualizer === "bar" ? (
          <BarVisualizer state={stageState} stream={agentStream} level={agentLevel} simulate={simulate} barCount={15} className="h-24" aria-hidden="true" />
        ) : (
          <VoiceVisualizer variant={visualizer} state={stageState} stream={agentStream} level={agentLevel} simulate={simulate} size={visualizer === "wave" ? 112 : 160} announce={false} />
        )}
      </div>
      {startable ? (
        <div className="flex max-w-xs flex-col items-center gap-2 text-center">
          {status === "error" && (
            <p className="text-[13px] text-balance text-red-700 dark:text-red-300">{error ?? L.error}</p>
          )}
          <Button variant="primary" size="lg" icon={<PhoneIcon />} onClick={onStart} disabled={!onStart}>
            {status === "error" ? L.retry : status === "ended" ? L.again : L.start}
          </Button>
          {status === "idle" && <p className="text-[12px] text-balance text-muted-foreground">{L.startHint}</p>}
        </div>
      ) : (
        <div className="flex w-full max-w-md flex-col items-center gap-2 text-center">
          <p aria-hidden="true" className="text-[13px] font-medium text-muted-foreground">
            {stateWord}
          </p>
          {/* The live caption: the newest words, two lines at most. The transcript is the accessible record. */}
          <p aria-hidden="true" className={cn("line-clamp-2 min-h-11 text-[15px] leading-[22px] text-balance", caption?.final === false ? "text-muted-foreground" : "text-foreground", !caption && "invisible")}>
            {caption ? (caption.role === "user" ? `“${caption.text}”` : caption.text) : "\u00a0"}
          </p>
        </div>
      )}
    </div>
  );

  const transcript = (
    <section aria-labelledby={`${id}-t`} className="flex min-h-0 flex-1 flex-col">
      <h3 id={`${id}-t`} className="sr-only">
        {L.transcript}
      </h3>
      <div
        ref={log}
        role="log"
        aria-live="off"
        onScroll={(e) => {
          const el = e.currentTarget;
          pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
        }}
        className="flex min-h-40 flex-1 flex-col overflow-y-auto px-4 py-3"
      >
        <ol className="flex flex-1 flex-col gap-3">
        {turns.length === 0 && <li className="m-auto text-center text-[12.5px] text-muted-foreground">{L.noTurns}</li>}
        {turns.map((t) =>
          t.role === "user" ? (
            <li key={t.id} aria-hidden={t.final === false || undefined} className="flex flex-col items-end gap-0.5">
              <span className="sr-only">{L.you}: </span>
              <p className={cn("max-w-[85%] rounded-[14px] rounded-br-[5px] bg-muted px-3 py-1.5 text-[13.5px] leading-5 break-words", t.final === false && "text-muted-foreground italic")}>{t.text}</p>
            </li>
          ) : (
            <li key={t.id} aria-hidden={t.final === false || undefined} className="flex flex-col items-start gap-0.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">{agentName}</span>
              <p className={cn("max-w-[92%] text-[13.5px] leading-5 break-words", t.final === false && "text-muted-foreground")}>{t.text}</p>
              {t.latencyMs !== undefined && t.final !== false && <span className="text-[11.5px] text-muted-foreground tabular-nums">{L.replied(t.latencyMs)}</span>}
            </li>
          ),
        )}
        </ol>
      </div>
      {onSendText && (
        <form onSubmit={sendText} className="flex items-center gap-2 border-t px-3 py-2.5">
          <label htmlFor={`${id}-type`} className="sr-only">
            {L.typePlaceholder}
          </label>
          <input
            id={`${id}-type`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={L.typePlaceholder}
            disabled={status !== "connected"}
            autoComplete="off"
            className="h-8 min-w-0 flex-1 rounded-[9px] bg-transparent px-2 text-[13.5px] outline-none placeholder:text-muted-foreground focus-visible:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)] disabled:cursor-not-allowed disabled:opacity-50"
          />
          <Button type="submit" variant="primary" size="sm" icon={<SendIcon />} aria-label={L.send} disabled={status !== "connected" || !draft.trim()} />
        </form>
      )}
    </section>
  );

  return (
    <section aria-label={`${agentName}, voice call`} className={cn("flex w-full flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground", className)}>
      {/* Header */}
      <div className="flex items-center gap-3 border-b px-4 py-3">
        {agentAvatar ?? <Monogram name={agentName} />}
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-medium">{agentName}</div>
          <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
            {statusChip.dot}
            <span className="truncate">{statusChip.text}</span>
          </div>
        </div>
        {details && details.length > 0 && (
          <Tooltip content={L.details}>
            <Button variant="ghost" size="sm" icon={<InfoIcon />} aria-label={L.details} aria-expanded={detailsOpen} aria-controls={`${id}-details`} onClick={() => setDetailsOpen((o) => !o)} className={cn(detailsOpen && "bg-muted text-foreground")} />
          </Tooltip>
        )}
      </div>
      {details && details.length > 0 && detailsOpen && (
        <dl id={`${id}-details`} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 border-b bg-muted/40 px-4 py-3 text-[12.5px]">
          {details.map((d) => (
            <div key={d.label} className="contents">
              <dt className="text-muted-foreground">{d.label}</dt>
              <dd className="min-w-0 truncate text-right font-medium tabular-nums">{d.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {/* Stage, with the transcript or the keypad beside it on wide screens and under it on phones */}
      <div className={cn("flex flex-col", panelOpen ? "md:grid md:min-h-80 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]" : "min-h-80")}>
        {stage}
        {panelOpen && (
          <div className="flex max-h-96 min-h-0 flex-col border-t md:max-h-none md:border-t-0 md:border-l">
            {showKeypad ? (
              <div className="flex flex-1 items-center justify-center p-4">
                <DtmfKeypad mode="immediate" size="sm" onPress={onDtmf} disabled={status !== "connected"} />
              </div>
            ) : (
              transcript
            )}
          </div>
        )}
      </div>

      {/* Control bar */}
      <div role="group" aria-label="Call controls" className="flex items-center gap-2 border-t px-3 py-2.5 sm:px-4">
        <BarToggle label={muted ? L.unmute : L.mute} pressed={muted} tone="danger" onClick={() => onMutedChange?.(!muted)} icon={<MicIcon off={muted} />} disabled={!inCall || !onMutedChange}>
          {inCall && !muted && (micStream || micLevel !== undefined) ? <LiveWaveform active stream={micStream} level={micLevel} height={16} barWidth={2} barGap={1} className="w-6 text-[color:var(--su-accent,var(--primary))]" /> : null}
        </BarToggle>
        {onMicDeviceChange && <MicSelector devices={micDevices} value={micDeviceId} onValueChange={onMicDeviceChange} muted={muted} onMutedChange={onMutedChange} side="top" className="w-auto max-w-28 sm:max-w-44" />}
        <BarToggle label={L.transcript} pressed={transcriptOpen && !showKeypad} onClick={() => { setKeypadOpen(false); setTranscript(!(transcriptOpen && !showKeypad)); }} icon={<TranscriptIcon />} />
        {onDtmf && (
          <BarToggle
            label={L.keypad}
            pressed={showKeypad}
            disabled={!inCall}
            onClick={() => setKeypadOpen((o) => !o)}
            icon={<KeypadIcon />}
          />
        )}
        <div className="flex-1" />
        {inCall || busy ? (
          <Button variant="destructive" size="md" icon={<PhoneEndIcon />} onClick={onEnd} aria-label={L.end} className="max-[420px]:w-8 max-[420px]:px-0 max-[420px]:[&>span.relative]:sr-only">
            {L.end}
          </Button>
        ) : null}
      </div>
      <span role="status" className="sr-only">
        {said}
      </span>
      <div ref={announcer} aria-live="polite" className="sr-only" />
    </section>
  );
}

export default VoiceSession;
