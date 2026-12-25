"use client";
/* Adapted from pipecat-ai/voice-ui-kit (BSD-2-Clause, © 2024–2025 Daily) package/src/components/elements/DTMFKeypad.tsx @51af2b5.
   Rewritten for some-uiux: no transport SDK (you get the keys and the sequence and send them yourself), kit Button and
   Input, one tab stop with arrow keys across the grid, the computer keyboard presses the keys, a pressed key lights up,
   and a status line says what was sent. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";

export type DtmfKey = "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "*" | "0" | "#";

/** The twelve keys in phone order, with the letters printed under the digits. */
export const DTMF_KEYS: readonly { key: DtmfKey; letters?: string; name: string }[] = [
  { key: "1", name: "1" },
  { key: "2", letters: "ABC", name: "2" },
  { key: "3", letters: "DEF", name: "3" },
  { key: "4", letters: "GHI", name: "4" },
  { key: "5", letters: "JKL", name: "5" },
  { key: "6", letters: "MNO", name: "6" },
  { key: "7", letters: "PQRS", name: "7" },
  { key: "8", letters: "TUV", name: "8" },
  { key: "9", letters: "WXYZ", name: "9" },
  { key: "*", name: "Star" },
  { key: "0", name: "0" },
  { key: "#", name: "Pound" },
];

/** The row and column tones of each key (the standard DTMF pairs), in Hz. */
export const DTMF_FREQUENCIES: Record<DtmfKey, readonly [number, number]> = {
  "1": [697, 1209],
  "2": [697, 1336],
  "3": [697, 1477],
  "4": [770, 1209],
  "5": [770, 1336],
  "6": [770, 1477],
  "7": [852, 1209],
  "8": [852, 1336],
  "9": [852, 1477],
  "*": [941, 1209],
  "0": [941, 1336],
  "#": [941, 1477],
};

const VALID = /^[0-9*#]$/;
/** Only the characters a DTMF sequence can carry. */
export const sanitizeDtmf = (text: string) => text.replace(/[^0-9*#]/g, "");
export const isDtmfKey = (k: string): k is DtmfKey => VALID.test(k);

const TONE_S = 0.12;
const RAMP_S = 0.01;

/**
 * A local press tone: the key's two frequencies, 120ms, with a 10ms ramp so it does not click. Only feedback for the
 * person pressing; the tones that reach the call are whatever you send. The audio context is made on the first press
 * (a user gesture, so autoplay rules allow it) and closed on unmount.
 */
export function useDtmfTone(enabled: boolean, volume: number) {
  const ctx = useRef<AudioContext | null>(null);
  const peak = Math.min(1, Math.max(0, volume));
  useEffect(
    () => () => {
      void ctx.current?.close().catch(() => undefined);
      ctx.current = null;
    },
    [],
  );
  return (key: DtmfKey) => {
    if (!enabled || peak <= 0 || typeof window === "undefined" || typeof window.AudioContext !== "function") return;
    try {
      const c = (ctx.current ??= new window.AudioContext());
      if (c.state === "suspended") void c.resume().catch(() => undefined);
      const now = c.currentTime;
      const gain = c.createGain();
      gain.connect(c.destination);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(peak, now + RAMP_S);
      gain.gain.setValueAtTime(peak, now + TONE_S - RAMP_S);
      gain.gain.linearRampToValueAtTime(0, now + TONE_S);
      const oscs = DTMF_FREQUENCIES[key].map((hz) => {
        const o = c.createOscillator();
        o.type = "sine";
        o.frequency.setValueAtTime(hz, now);
        o.connect(gain);
        o.start(now);
        o.stop(now + TONE_S);
        return o;
      });
      oscs[oscs.length - 1]!.onended = () => {
        oscs.forEach((o) => o.disconnect());
        gain.disconnect();
      };
    } catch {
      // No audio here (a policy or an old browser): the keypad works without its tone.
    }
  };
}

export interface DtmfKeypadLabels {
  keypad: string;
  sequence: string;
  placeholder: string;
  backspace: string;
  send: string;
  /** "Sent 1234#". */
  sent: (sequence: string) => string;
  /** The line in immediate mode before any key is pressed. */
  idle: string;
}

export const DTMF_KEYPAD_LABELS: DtmfKeypadLabels = {
  keypad: "Keypad",
  sequence: "Digits to send",
  placeholder: "Enter digits",
  backspace: "Delete last digit",
  send: "Send",
  sent: (s) => `Sent ${s}`,
  idle: "Each key is sent as you press it",
};

export interface DtmfKeypadProps {
  /** "buffered": keys collect in a field you can correct, then Send sends the sequence. "immediate": each key is sent as it is pressed (a live phone menu). Default "buffered". */
  mode?: "buffered" | "immediate";
  /** Every key, as it is pressed (both modes): send it right away in immediate mode. */
  onPress?: (key: DtmfKey) => void;
  /** The whole sequence when the person sends it (buffered mode). Its field then clears. */
  onSend?: (sequence: string) => void;
  /** The digits in the field (buffered mode, controlled). */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Longest sequence the field takes. */
  maxLength?: number;
  /** Letters under the digits. Default true. */
  letters?: boolean;
  /** A short local tone per press. Default true. */
  tone?: boolean;
  /** Its peak volume, 0 to 1. Default 0.15: it plays over a live call. */
  toneVolume?: number;
  /** Keys 48 (md) or 40px (sm) tall. Default "md". */
  size?: "sm" | "md";
  /** Dims the keypad and ignores input, e.g. until the call is connected. */
  disabled?: boolean;
  /** A line above the keys: who is listening, a menu prompt. */
  header?: ReactNode;
  labels?: Partial<DtmfKeypadLabels>;
  className?: string;
}

const Backspace = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5.5 3.25h7.25a1.5 1.5 0 0 1 1.5 1.5v6.5a1.5 1.5 0 0 1-1.5 1.5H5.5L1.75 8z" />
    <path d="M7.75 6.25l3.5 3.5M11.25 6.25l-3.5 3.5" />
  </svg>
);
const Phone = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3.5 2.25h2.25l1 2.75-1.5 1a7.5 7.5 0 0 0 4.75 4.75l1-1.5 2.75 1v2.25a1.25 1.25 0 0 1-1.25 1.25A11 11 0 0 1 2.25 3.5 1.25 1.25 0 0 1 3.5 2.25z" />
  </svg>
);

const FLASH_MS = 140;

/**
 * A twelve-key phone keypad for voice agents that answer by phone menus or ask for a PIN, an extension or an account
 * number. Buffered mode collects digits in a field the person can correct before sending; immediate mode sends each key
 * as it is pressed. The grid is one tab stop: arrows move between keys, and typing 0–9, * or # presses them.
 */
export function DtmfKeypad({
  mode = "buffered",
  onPress,
  onSend,
  value,
  defaultValue = "",
  onValueChange,
  maxLength,
  letters = true,
  tone = true,
  toneVolume = 0.15,
  size = "md",
  disabled = false,
  header,
  labels: labelsProp,
  className,
}: DtmfKeypadProps) {
  const L = { ...DTMF_KEYPAD_LABELS, ...labelsProp };
  const buffered = mode === "buffered";
  const [own, setOwn] = useState(() => sanitizeDtmf(defaultValue));
  const buffer = value !== undefined ? sanitizeDtmf(value) : own;
  // The digits the next press adds to: setBuffer moves it on at once, and every commit brings it back to what the field shows.
  const latest = useRef(buffer);
  useLayoutEffect(() => {
    latest.current = buffer;
  });
  const [focusIdx, setFocusIdx] = useState(0);
  const [lit, setLit] = useState<DtmfKey | null>(null);
  const [status, setStatus] = useState("");
  const [trail, setTrail] = useState("");
  const keys = useRef<(HTMLButtonElement | null)[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const flashTimer = useRef(0);
  const playTone = useDtmfTone(tone, toneVolume);
  const id = useId();

  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  const setBuffer = (next: string) => {
    const clean = sanitizeDtmf(next).slice(0, maxLength ?? Infinity);
    if (clean === latest.current) return;
    latest.current = clean;
    if (value === undefined) setOwn(clean);
    onValueChange?.(clean);
  };

  // The same words twice in a row are announced again.
  const announce = (msg: string) => setStatus((s) => (s === msg ? `${msg}\u00a0` : msg));

  const press = (key: DtmfKey) => {
    if (disabled) return;
    if (buffered && maxLength !== undefined && latest.current.length >= maxLength) return;
    playTone(key);
    window.clearTimeout(flashTimer.current);
    setLit(key);
    flashTimer.current = window.setTimeout(() => setLit(null), FLASH_MS);
    onPress?.(key);
    if (buffered) setBuffer(latest.current + key);
    else {
      setTrail((t) => (t + key).slice(-24));
      announce(L.sent(key));
    }
  };

  const send = () => {
    const seq = sanitizeDtmf(latest.current);
    if (!seq || disabled) return;
    onSend?.(seq);
    announce(L.sent(seq));
    setBuffer("");
  };

  const focusKey = (i: number) => {
    const n = (i + DTMF_KEYS.length) % DTMF_KEYS.length;
    setFocusIdx(n);
    keys.current[n]?.focus();
  };

  const onGridKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || e.altKey || e.ctrlKey || e.metaKey) return;
    if (isDtmfKey(e.key)) {
      e.preventDefault();
      if (e.repeat) return;
      const i = DTMF_KEYS.findIndex((k) => k.key === e.key);
      focusKey(i);
      press(e.key);
      return;
    }
    const row = Math.floor(focusIdx / 3);
    const col = focusIdx % 3;
    const move: Record<string, number | undefined> = {
      ArrowRight: row * 3 + ((col + 1) % 3),
      ArrowLeft: row * 3 + ((col + 2) % 3),
      ArrowDown: ((row + 1) % 4) * 3 + col,
      ArrowUp: ((row + 3) % 4) * 3 + col,
      Home: row * 3,
      End: row * 3 + 2,
    };
    if (e.key === "Backspace" && buffered) {
      e.preventDefault();
      setBuffer(latest.current.slice(0, -1));
      return;
    }
    if (e.key === "Enter" && buffered && e.shiftKey) {
      e.preventDefault();
      send();
      return;
    }
    const next = move[e.key];
    if (next === undefined) return;
    e.preventDefault();
    focusKey(next);
  };

  const keyBox = size === "sm" ? "h-10" : "h-12";
  const grid = (
    <div
      role="group"
      aria-label={L.keypad}
      aria-describedby={`${id}-status`}
      onKeyDown={onGridKeyDown}
      className="grid grid-cols-3 gap-2"
    >
      {DTMF_KEYS.map((k, i) => (
        <button
          key={k.key}
          ref={(el) => void (keys.current[i] = el)}
          type="button"
          tabIndex={i === focusIdx ? 0 : -1}
          disabled={disabled}
          aria-label={k.letters ? `${k.name} ${k.letters}` : k.name}
          aria-keyshortcuts={k.key === "*" ? "Shift+8" : k.key === "#" ? "Shift+3" : k.key}
          data-lit={lit === k.key || undefined}
          onFocus={() => setFocusIdx(i)}
          onClick={() => press(k.key)}
          className={cn(
            buttonClass("secondary", "lg"),
            "h-auto w-full flex-col gap-0 rounded-[12px] px-0 tabular-nums",
            keyBox,
            "data-lit:bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_14%,var(--card))] dark:data-lit:bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_22%,var(--card))]",
          )}
        >
          <span className={cn("leading-none font-medium", size === "sm" ? "text-[16px]" : "text-[18px]", k.key === "*" && "translate-y-[0.2em] text-[22px]")}>{k.key}</span>
          {letters && <span className={cn("mt-1 h-2.5 text-[9.5px] leading-none font-medium tracking-[0.14em] text-muted-foreground", size === "sm" && "mt-0.5")}>{k.letters ?? ""}</span>}
        </button>
      ))}
    </div>
  );

  return (
    <div className={cn("flex w-full max-w-72 flex-col gap-3", className)}>
      {header}
      {buffered ? (
        <Input
          ref={input}
          size="lg"
          value={buffer}
          disabled={disabled}
          aria-label={L.sequence}
          placeholder={L.placeholder}
          // The on-screen keys are the way in on a phone; a keyboard still types and pastes.
          inputMode="none"
          autoComplete="off"
          spellCheck={false}
          maxLength={maxLength}
          onChange={(e) => setBuffer(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              send();
              return;
            }
            // A key typed at the end of the field plays like the on-screen key.
            const el = e.currentTarget;
            if (isDtmfKey(e.key) && !e.repeat && !e.metaKey && !e.ctrlKey && el.selectionStart === el.value.length && el.selectionEnd === el.value.length) {
              e.preventDefault();
              press(e.key);
            }
          }}
          className="font-medium tabular-nums [&_input]:tracking-[0.16em] [&_input::placeholder]:font-normal [&_input::placeholder]:tracking-normal"
          trailing={
            <Button
              variant="ghost"
              size="xs"
              disabled={disabled || !buffer}
              aria-label={L.backspace}
              icon={<Backspace />}
              onClick={() => {
                setBuffer(latest.current.slice(0, -1));
                input.current?.focus();
              }}
              className="-me-1.5"
            />
          }
        />
      ) : (
        <div aria-hidden="true" className="flex h-9 items-center justify-center overflow-hidden rounded-[10px] bg-muted/60 px-3 text-[14px] font-medium tracking-[0.16em] tabular-nums dark:bg-muted/40">
          {trail ? <span className="truncate">{trail}</span> : <span className="truncate text-[12.5px] font-normal tracking-normal text-muted-foreground">{L.idle}</span>}
        </div>
      )}
      {grid}
      {buffered && (
        <Button variant="primary" size="lg" disabled={disabled || !buffer} icon={<Phone />} onClick={send} className="w-full">
          {L.send}
        </Button>
      )}
      <span id={`${id}-status`} role="status" className="sr-only">
        {status}
      </span>
    </div>
  );
}

export default DtmfKeypad;
