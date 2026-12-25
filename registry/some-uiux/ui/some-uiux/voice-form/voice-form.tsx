"use client";
/* Adapted from elevenlabs/ui (MIT, © 2025 Eleven Labs Inc.) apps/www/registry/elevenlabs-ui/blocks/voice-form-01/page.tsx @1909af6.
   Rewritten for some-uiux without a speech SDK or a form library: you get the recorded audio in `transcribe` and return the
   fields you found. Records with MediaRecorder after an explicit press, or simulates a voice for demos and tests. */

import { useEffect, useId, useRef, useState, type SubmitEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { formatTime } from "@/components/ui/some-uiux/waveform/waveform";
import { useMicrophone } from "@/components/ui/some-uiux/live-waveform/audio-input";
import { VoiceButton, type VoiceButtonState } from "@/components/ui/some-uiux/voice-button/voice-button";

export interface VoiceFormField {
  name: string;
  label: string;
  placeholder?: string;
  type?: "text" | "email" | "tel" | "url";
  required?: boolean;
  /** Shortest accepted value. */
  minLength?: number;
  autoComplete?: string;
  hint?: string;
  /** Half width on wider screens (two per row). Default true. */
  half?: boolean;
}

export type VoiceFormValues = Record<string, string>;

export interface TranscribeInput {
  /** What was recorded (webm or mp4, whatever the browser makes). Null with the simulated source. */
  audio: Blob | null;
  durationMs: number;
}

export interface VoiceFormLabels {
  voice: string;
  listening: string;
  working: string;
  /** "Filled First name and Email." */
  filled: (labels: string[]) => string;
  nothing: string;
  failed: string;
  discarded: string;
  unsupported: string;
  submit: string;
  clear: string;
  sent: string;
  fromVoice: string;
  required: (label: string) => string;
  tooShort: (label: string, min: number) => string;
  invalidEmail: string;
}

export const VOICE_FORM_LABELS: VoiceFormLabels = {
  voice: "Voice fill",
  listening: "Listening. Press again when you are done, or Escape to discard.",
  working: "Working out what you said…",
  filled: (l) => `Filled ${l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}` : l[0]}. Check them before you send.`,
  nothing: "No fields were caught. Try again, or type them.",
  failed: "That did not work. Try again, or type the fields.",
  discarded: "Recording discarded.",
  unsupported: "Recording is not supported in this browser. Type the fields instead.",
  submit: "Continue",
  clear: "Clear",
  sent: "Sent.",
  fromVoice: "Voice",
  required: (l) => `${l} is required.`,
  tooShort: (l, n) => `${l} needs at least ${n} characters.`,
  invalidEmail: "Enter an email address like name@example.com.",
};

export interface VoiceFormProps {
  title?: ReactNode;
  description?: ReactNode;
  fields: VoiceFormField[];
  defaultValues?: VoiceFormValues;
  /** Turn the recording into values: send `audio` to your speech-to-text and extraction, resolve with the fields you found (by name). Reject to show an error. */
  transcribe: (input: TranscribeInput) => Promise<Partial<VoiceFormValues>>;
  /** "microphone" (default): asks for the microphone on the first press and records it. "simulated": no microphone, a made-up voice level. */
  source?: "microphone" | "simulated";
  /** Recording stops by itself after this many seconds. Default 30. */
  maxSeconds?: number;
  onSubmit?: (values: VoiceFormValues) => void | Promise<void>;
  labels?: Partial<VoiceFormLabels>;
  className?: string;
}

const MicGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3">
    <rect x="5.75" y="1.75" width="4.5" height="8" rx="2.25" />
    <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.25" />
  </svg>
);

const MIME = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Note = { tone: "info" | "ok" | "error"; text: string } | null;

const clockMs = () => performance.now();

/**
 * A form you can fill by talking. Press Voice fill (the microphone is asked for then, never before), say the details, press
 * again: the recording goes to your `transcribe`, and the fields it returns are filled, marked "Voice" until edited, and
 * flash once. Escape discards a recording. Every step is announced, errors are shown inline, and typing always works.
 */
export function VoiceForm({ title = "Your details", description, fields, defaultValues, transcribe, source = "microphone", maxSeconds = 30, onSubmit, labels: labelsProp, className }: VoiceFormProps) {
  const L = { ...VOICE_FORM_LABELS, ...labelsProp };
  const uid = useId();
  const mic = useMicrophone();
  const [values, setValues] = useState<VoiceFormValues>(() => Object.fromEntries(fields.map((f) => [f.name, defaultValues?.[f.name] ?? ""])));
  const [byVoice, setByVoice] = useState<Set<string>>(() => new Set());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<VoiceButtonState>("idle");
  const [note, setNote] = useState<Note>(null);
  const [elapsed, setElapsed] = useState(0);
  const [sending, setSending] = useState(false);
  const [flashed, setFlashed] = useState<{ names: string[]; n: number } | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const startedAt = useRef(0);
  const discard = useRef(false);
  // Set from the moment a take is stopped until its audio is handed over: a second press or the auto stop is ignored then.
  const stopping = useRef(false);
  const run = useRef(0);
  const flash = useRef(new Map<string, HTMLSpanElement>());
  const inputs = useRef(new Map<string, HTMLInputElement>());

  const recording = state === "recording";

  // Fields filled by voice flash once (opacity only); under reduced motion the "Voice" mark alone shows it.
  useEffect(() => {
    if (!flashed || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    flashed.names.forEach((n, i) => flash.current.get(n)?.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: 900, delay: i * 70, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }));
  }, [flashed]);

  // The form goes away: the recording stops and is dropped, never handed to `transcribe`. The flag is set even when the
  // recorder has stopped already, as its audio arrives after that.
  useEffect(
    () => () => {
      run.current++;
      discard.current = true;
      if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
    },
    [],
  );

  const apply = async (audio: Blob | null, durationMs: number) => {
    const mine = ++run.current;
    setState("processing");
    setNote({ tone: "info", text: L.working });
    try {
      const found = await transcribe({ audio, durationMs });
      if (mine !== run.current) return;
      const names = fields.filter((f) => typeof found[f.name] === "string" && found[f.name]!.trim()).map((f) => f.name);
      if (!names.length) {
        setState("error");
        setNote({ tone: "error", text: L.nothing });
        return;
      }
      setValues((v) => ({ ...v, ...Object.fromEntries(names.map((n) => [n, found[n]!.trim()])) }));
      setByVoice((s) => new Set([...s, ...names]));
      setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !names.includes(k))));
      setState("success");
      setNote({ tone: "ok", text: L.filled(names.map((n) => fields.find((f) => f.name === n)?.label ?? n)) });
      setFlashed((f) => ({ names, n: (f?.n ?? 0) + 1 }));
    } catch {
      if (mine !== run.current) return;
      setState("error");
      setNote({ tone: "error", text: L.failed });
    }
  };

  function finish(cancel: boolean) {
    if (stopping.current) return;
    stopping.current = true;
    discard.current = cancel;
    const durationMs = clockMs() - startedAt.current;
    const r = recorder.current;
    if (r && r.state !== "inactive") {
      // The button shows the work at once; onstop hands the audio over (or drops it when discarded).
      if (!cancel) setState("processing");
      r.stop();
      return;
    }
    stopping.current = false;
    mic.stop();
    if (cancel) {
      setState("idle");
      setNote({ tone: "info", text: L.discarded });
    } else void apply(null, durationMs);
  }

  // The clock while recording, and the auto stop.
  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => {
      const s = (performance.now() - startedAt.current) / 1000;
      setElapsed(s);
      if (s >= maxSeconds) finish(false);
    }, 250);
    return () => window.clearInterval(id);
    // finish reads refs only; restarting the clock on its identity would reset the timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording, maxSeconds]);

  // Escape discards a recording, wherever focus is in the page.
  useEffect(() => {
    if (!recording) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      finish(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording]);

  const startClock = () => {
    startedAt.current = clockMs();
    setElapsed(0);
    setState("recording");
    setNote({ tone: "info", text: L.listening });
  };

  const begin = async () => {
    setNote(null);
    discard.current = false;
    stopping.current = false;
    if (source === "simulated") {
      startClock();
      return;
    }
    const { stream: s, status, error } = await mic.start();
    if (!s) {
      // A newer press or Clear superseded this request: leave the form as it is now.
      if (status === "idle" && !error) return;
      setState("error");
      setNote({ tone: "error", text: error ?? L.failed });
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      mic.stop();
      setState("error");
      setNote({ tone: "error", text: L.unsupported });
      return;
    }
    const type = MIME.find((m) => MediaRecorder.isTypeSupported?.(m));
    let r: MediaRecorder;
    try {
      r = new MediaRecorder(s, type ? { mimeType: type } : undefined);
    } catch {
      mic.stop();
      setState("error");
      setNote({ tone: "error", text: L.unsupported });
      return;
    }
    chunks.current = [];
    r.ondataavailable = (e) => e.data.size > 0 && chunks.current.push(e.data);
    r.onstop = () => {
      const durationMs = clockMs() - startedAt.current;
      mic.stop();
      recorder.current = null;
      stopping.current = false;
      if (discard.current) {
        setState("idle");
        setNote({ tone: "info", text: L.discarded });
        return;
      }
      void apply(new Blob(chunks.current, { type: r.mimeType || type || "audio/webm" }), durationMs);
    };
    recorder.current = r;
    r.start();
    startClock();
  };

  const press = () => {
    if (state === "processing" || stopping.current || mic.status === "requesting") return;
    if (recording) finish(false);
    else void begin();
  };

  const validate = (v: VoiceFormValues) => {
    const out: Record<string, string> = {};
    for (const f of fields) {
      const val = (v[f.name] ?? "").trim();
      if (f.required && !val) out[f.name] = L.required(f.label);
      else if (val && f.minLength && val.length < f.minLength) out[f.name] = L.tooShort(f.label, f.minLength);
      else if (val && f.type === "email" && !EMAIL.test(val)) out[f.name] = L.invalidEmail;
    }
    return out;
  };

  const submit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    const firstBad = fields.find((f) => found[f.name]);
    if (firstBad) {
      inputs.current.get(firstBad.name)?.focus();
      return;
    }
    if (!onSubmit) return;
    setSending(true);
    try {
      await onSubmit(values);
      setNote({ tone: "ok", text: L.sent });
    } catch {
      setNote({ tone: "error", text: L.failed });
    } finally {
      setSending(false);
    }
  };

  const clear = () => {
    run.current++;
    setValues(Object.fromEntries(fields.map((f) => [f.name, ""])));
    setByVoice(new Set());
    setErrors({});
    setNote(null);
    if (state !== "recording") setState("idle");
  };

  const noteId = `${uid}-note`;
  return (
    <form noValidate onSubmit={submit} aria-labelledby={`${uid}-title`} className={cn("rounded-2xl border bg-card text-[13px] text-card-foreground shadow-xs", className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-5 pb-3 pt-4.5">
        <div className="flex min-w-0 flex-1 basis-48 flex-col gap-1">
          <h3 id={`${uid}-title`} className="text-[15px] font-semibold leading-snug tracking-tight">
            {title}
          </h3>
          {description && <p className="text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        <VoiceButton
          label={L.voice}
          state={state}
          onPress={press}
          stream={source === "microphone" ? mic.stream : undefined}
          simulate={source === "simulated"}
          aria-describedby={note ? noteId : undefined}
        />
      </div>
      <div className="grid grid-cols-1 gap-x-4 gap-y-3.5 px-5 pb-4.5 sm:grid-cols-2">
        {fields.map((f) => {
          const id = `${uid}-${f.name}`;
          return (
            <Field key={f.name} id={id} label={f.label} required={f.required} error={errors[f.name]} hint={f.hint} className={f.half === false ? "sm:col-span-2" : undefined}>
              <Input
                ref={(el) => {
                  if (el) inputs.current.set(f.name, el);
                  else inputs.current.delete(f.name);
                }}
                name={f.name}
                type={f.type ?? "text"}
                autoComplete={f.autoComplete}
                placeholder={f.placeholder}
                value={values[f.name] ?? ""}
                invalid={!!errors[f.name]}
                onChange={(e) => {
                  const v = e.target.value;
                  setValues((s) => ({ ...s, [f.name]: v }));
                  if (byVoice.has(f.name)) setByVoice((s) => new Set([...s].filter((n) => n !== f.name)));
                  if (errors[f.name]) setErrors((s) => Object.fromEntries(Object.entries(s).filter(([k]) => k !== f.name)));
                }}
                id={id}
                suffix={
                  byVoice.has(f.name) ? (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-[5px] bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_10%,transparent)] px-1.5 py-px text-[11px] font-medium text-foreground">
                        <MicGlyph />
                        {L.fromVoice}
                      </span>
                      {/* The flash: positioned against the field's frame, which is the nearest positioned box. */}
                      <span
                        aria-hidden="true"
                        ref={(el) => {
                          if (el) flash.current.set(f.name, el);
                          else flash.current.delete(f.name);
                        }}
                        className="pointer-events-none absolute inset-0 rounded-[9px] bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_8%,transparent)] opacity-0 shadow-[0_0_0_2px_color-mix(in_srgb,var(--su-accent,var(--primary))_40%,transparent)]"
                      />
                    </>
                  ) : undefined
                }
              />
            </Field>
          );
        })}
      </div>
      <div className="flex items-center gap-3 rounded-b-2xl border-t bg-muted/30 px-5 py-3">
        <div className="flex min-w-0 flex-1 items-baseline gap-1.5 text-[12.5px] leading-snug">
          {/* The clock stays out of the live region: only the start, the work and the result are announced. */}
          {recording && (
            <span aria-hidden="true" className="flex-none font-medium tabular-nums text-foreground">
              {formatTime(elapsed)}
            </span>
          )}
          <p id={noteId} role="status" className={cn("min-w-0", note?.tone === "error" ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
            {note?.text}
          </p>
        </div>
        <div className="flex flex-none items-center gap-2">
          <Button variant="ghost" size="sm" onClick={clear}>
            {L.clear}
          </Button>
          <Button type="submit" size="sm" loading={sending}>
            {L.submit}
          </Button>
        </div>
      </div>
    </form>
  );
}

export default VoiceForm;
