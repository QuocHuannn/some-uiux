"use client";
/* Voice Bar: the chat composer in voice mode. The placeholder says the state, the transcript types in as you talk, + on the
   left, mic and close on the right, send once there is text, and a Voice Dots strip along the bottom edge behind the
   buttons. Speech, the agent and the microphone stay your app's: pass the state, the level and the words. */

import { useRef, type ReactNode, type Ref } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { ChatComposer, type AttachKind, type ChatComposerProps, type ComposerMessage } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { VoiceDots, type VoiceDotsHandle, type VoiceDotsProps, type VoiceDotsState } from "@/components/ui/some-uiux/voice-dots/voice-dots";
import { cn } from "@/lib/some-uiux/utils";

export type VoiceBarState = VoiceDotsState;

export const VOICE_BAR_LABELS: Record<VoiceBarState, string> = {
  idle: "Tap the mic and start talking",
  listening: "Listening…",
  thinking: "Thinking…",
  speaking: "Speaking…",
  done: "Send it, or keep talking",
};

export interface VoiceBarProps {
  state?: VoiceBarState;
  level?: number;
  /** The words so far; new words type in and the line stays while the agent thinks and speaks. */
  transcript?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The mic button (and Esc while listening): start or stop. */
  onMic?: () => void;
  /** The close button: leave voice mode. Hidden without it. */
  onClose?: () => void;
  onSubmit?: (message: ComposerMessage) => void;
  onAttach?: (kind: AttachKind) => void;
  actions?: ReactNode;
  labels?: Partial<Record<VoiceBarState, string>>;
  size?: "web" | "phone";
  dots?: VoiceDotsProps & { ref?: Ref<VoiceDotsHandle> };
  composer?: Partial<ChatComposerProps>;
  disabled?: boolean;
  className?: string;
}

/** Hands `value` to either kind of ref. */
function setRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) ref.current = value;
}

const Close = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden>
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
);

export function VoiceBar({
  state = "idle",
  level = 0,
  transcript = "",
  value,
  defaultValue,
  onValueChange,
  onMic,
  onClose,
  onSubmit,
  onAttach,
  actions,
  labels,
  size = "web",
  dots,
  composer,
  disabled,
  className,
}: VoiceBarProps) {
  const own = useRef<VoiceDotsHandle>(null);
  const { ref: dotsRef, ...dotProps } = dots ?? {};
  const label = { ...VOICE_BAR_LABELS, ...labels }[state];
  const listening = state === "listening";
  const phone = size === "phone";

  return (
    <div
      data-voice-dots-host=""
      className={cn("relative mx-auto w-full", phone ? "max-w-[390px]" : "max-w-[640px]", className)}
      // Any button pressed in the bar ripples the dots out from under it.
      onPointerDownCapture={(e) => {
        if (!(e.target as HTMLElement).closest("button")) return;
        own.current?.pulse(e.clientX);
      }}
    >
      <span role="status" className="sr-only">
        {label}
      </span>
      <ChatComposer
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        onSubmit={onSubmit ?? (() => {})}
        onAttach={onAttach}
        disabled={disabled}
        modeMenu={false}
        models={[]}
        footer={false}
        send="auto"
        dictation={{ listening, transcript, keep: !!transcript, status: label, onToggle: () => onMic?.() }}
        actions={
          <>
            {actions}
            {onClose && (
              <Tooltip content="Leave voice mode">
                <Button variant="ghost" size="sm" aria-label="Leave voice mode" icon={<Close />} disabled={disabled} onClick={onClose} />
              </Tooltip>
            )}
          </>
        }
        edge={
          <VoiceDots
            ref={(h) => {
              own.current = h;
              setRef(dotsRef, h);
            }}
            state={state}
            level={level}
            rows={phone ? 5 : 6}
            dotSize={phone ? 2.5 : 3}
            gap={phone ? 2.5 : 3}
            colors="gradient"
            tint={28}
            {...dotProps}
          />
        }
        {...composer}
      />
    </div>
  );
}

export default VoiceBar;
