"use client";
/* Adapted from elevenlabs/ui (MIT, © 2025 Eleven Labs Inc.) apps/www/registry/elevenlabs-ui/ui/voice-button.tsx @1909af6.
   Rewritten for some-uiux: the kit's button look, toggle or hold-to-talk, stays focusable while it works, says its state to
   screen readers, and the waveform follows any source you give it (or a simulation). It never opens a microphone. */

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { buttonClass, type ButtonSize } from "@/components/ui/some-uiux/button";
import { LiveWaveform } from "@/components/ui/some-uiux/live-waveform/live-waveform";

export type VoiceButtonState = "idle" | "recording" | "processing" | "success" | "error";

/** What the status line says when the button enters each state (idle says nothing). */
export const VOICE_BUTTON_STATUS: Record<VoiceButtonState, string> = {
  idle: "",
  recording: "Recording",
  processing: "Working on it",
  success: "Done",
  error: "That did not work",
};

export interface VoiceButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "onError"> {
  state?: VoiceButtonState;
  /** "toggle" (default): a press starts, the next press stops (onPress). "hold": hold the pointer, Space or Enter to talk (onPressStart, onPressEnd). */
  mode?: "toggle" | "hold";
  /** Toggle mode: the button was pressed. You change `state`. */
  onPress?: () => void;
  /** Hold mode: pressed down, and let go (or the pointer was lost). */
  onPressStart?: () => void;
  onPressEnd?: () => void;
  /** Text on the left. Without it the button is square: give it an aria-label. */
  label?: ReactNode;
  /** A shortcut hint shown in the well while idle, e.g. "⌥Space". Display only: bind the key yourself. */
  shortcut?: string;
  /** Icon of the square button while idle. Default a microphone. */
  icon?: ReactNode;
  /** What the waveform follows while recording: a stream you opened, an analyser, or a level 0..1 you push. */
  stream?: MediaStream | null;
  analyser?: AnalyserNode | null;
  level?: number;
  /** Made-up bars while recording when no source is given. Default true, so the button always shows it is listening. */
  simulate?: boolean;
  /** How long the check or the cross shows after success or error, in ms. Default 1500. */
  feedbackMs?: number;
  size?: Extract<ButtonSize, "sm" | "md" | "lg">;
  variant?: "secondary" | "ghost";
  /** Words for the status line per state. */
  statusText?: Partial<Record<VoiceButtonState, string>>;
  ref?: Ref<HTMLButtonElement>;
}

const MicGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="5.75" y="1.75" width="4.5" height="8" rx="2.25" />
    <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.25" />
  </svg>
);
const CheckGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const CrossGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
  </svg>
);

const WELL: Record<"sm" | "md" | "lg", string> = { sm: "h-4.5 w-20", md: "h-5 w-24", lg: "h-6 w-28" };
const LAYER = "absolute inset-0 grid place-items-center transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none";

/**
 * A push-to-talk button: a label, then a small well that shows a shortcut while idle, live bars while recording, a soft
 * wave while it works, and a check or a cross when it is done. It stays focusable in every state (presses are ignored while
 * processing) and a status line says the state to screen readers.
 */
export function VoiceButton({
  state = "idle",
  mode = "toggle",
  onPress,
  onPressStart,
  onPressEnd,
  label,
  shortcut,
  icon = <MicGlyph />,
  stream,
  analyser,
  level,
  simulate = true,
  feedbackMs = 1500,
  size = "md",
  variant = "secondary",
  statusText,
  disabled,
  className,
  onClick,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onKeyDown,
  onKeyUp,
  onBlur,
  ref,
  ...rest
}: VoiceButtonProps) {
  // The check or the cross has had its time in this state.
  const [shownOut, setShownOut] = useState(false);
  // Changes are announced, not the first render.
  const [changed, setChanged] = useState(false);
  const [prevState, setPrevState] = useState(state);
  if (state !== prevState) {
    setPrevState(state);
    setChanged(true);
    setShownOut(false);
  }
  const said = changed ? (statusText?.[state] ?? VOICE_BUTTON_STATUS[state]) : "";
  const holding = useRef(false);
  const recording = state === "recording";
  const processing = state === "processing";
  const busy = processing || disabled;
  const square = label === undefined || label === null || label === false;

  useEffect(() => {
    if (state !== "success" && state !== "error") return;
    const id = window.setTimeout(() => setShownOut(true), feedbackMs);
    return () => window.clearTimeout(id);
  }, [state, feedbackMs]);

  const start = () => {
    if (busy || holding.current) return;
    holding.current = true;
    onPressStart?.();
  };
  const end = () => {
    if (!holding.current) return;
    holding.current = false;
    onPressEnd?.();
  };

  const hasSource = !!stream || !!analyser || level !== undefined;
  const view = recording || processing ? "wave" : state === "success" && !shownOut ? "ok" : state === "error" && !shownOut ? "bad" : "rest";
  const showWave = view === "wave" || (view === "rest" && !shortcut && !square);

  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-pressed={recording}
        aria-disabled={busy || undefined}
        aria-busy={processing || undefined}
        data-state={state}
        disabled={disabled}
        onClick={(e) => {
          onClick?.(e);
          if (mode !== "toggle" || busy || e.defaultPrevented) return;
          onPress?.();
        }}
        onPointerDown={(e: PointerEvent<HTMLButtonElement>) => {
          onPointerDown?.(e);
          if (mode !== "hold" || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          start();
        }}
        onPointerUp={(e) => {
          onPointerUp?.(e);
          if (mode === "hold") end();
        }}
        onPointerCancel={(e) => {
          onPointerCancel?.(e);
          if (mode === "hold") end();
        }}
        onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => {
          onKeyDown?.(e);
          if (mode !== "hold" || (e.key !== " " && e.key !== "Enter")) return;
          e.preventDefault();
          if (!e.repeat) start();
        }}
        onKeyUp={(e) => {
          onKeyUp?.(e);
          if (mode !== "hold" || (e.key !== " " && e.key !== "Enter")) return;
          e.preventDefault();
          end();
        }}
        onBlur={(e) => {
          onBlur?.(e);
          if (mode === "hold") end();
        }}
        className={buttonClass(
          variant,
          size,
          square,
          cn(
            "relative",
            mode === "hold" && "touch-none",
            processing && "cursor-progress",
            recording && "shadow-[0_0_0_1px_color-mix(in_srgb,var(--su-accent,var(--primary))_45%,transparent),0_1px_2px_rgb(0_0_0/0.05)] dark:shadow-[0_0_0_1px_color-mix(in_srgb,var(--su-accent,var(--primary))_55%,transparent)]",
            className,
          ),
        )}
        {...rest}
      >
        {!square && <span className="relative">{label}</span>}
        <span
          aria-hidden="true"
          className={cn(
            "relative flex-none overflow-hidden transition-colors duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
            square ? "absolute inset-[3px] rounded-[6px]" : cn(WELL[size], "rounded-[6px] shadow-[inset_0_0_0_1px_var(--border)]"),
            recording ? "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_10%,transparent)]" : square ? "" : "bg-[color-mix(in_srgb,var(--muted)_60%,transparent)]",
          )}
        >
          <span className={cn(LAYER, "px-1.5", showWave ? "opacity-100" : "opacity-0")}>
            <LiveWaveform
              active={recording}
              processing={processing}
              stream={stream}
              analyser={analyser}
              level={level}
              simulate={simulate && !hasSource}
              height="100%"
              barWidth={2}
              barGap={1}
              minBarHeight={2}
              sensitivity={1.6}
              className="text-[color:var(--su-accent,var(--primary))]"
            />
          </span>
          {shortcut && !square && <span className={cn(LAYER, "font-sans text-[10.5px] font-medium tracking-wide text-muted-foreground", view === "rest" ? "opacity-100" : "opacity-0")}>{shortcut}</span>}
          {square && <span className={cn(LAYER, "text-muted-foreground [&_svg]:size-4", view === "rest" ? "opacity-100" : "opacity-0")}>{icon}</span>}
          <span className={cn(LAYER, "bg-[color-mix(in_srgb,var(--card)_80%,transparent)] text-emerald-600 dark:text-emerald-400 [&_svg]:size-3.5", view === "ok" ? "opacity-100" : "opacity-0")}>
            <CheckGlyph />
          </span>
          <span className={cn(LAYER, "bg-[color-mix(in_srgb,var(--card)_80%,transparent)] text-red-600 dark:text-red-400 [&_svg]:size-3.5", view === "bad" ? "opacity-100" : "opacity-0")}>
            <CrossGlyph />
          </span>
        </span>
      </button>
      <span role="status" className="sr-only">
        {said}
      </span>
    </>
  );
}

export default VoiceButton;
