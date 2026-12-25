"use client";
/* Adapted from elevenlabs/ui (MIT, © 2025 Eleven Labs Inc.) apps/www/registry/elevenlabs-ui/ui/live-waveform.tsx and
   ui/bar-visualizer.tsx @1909af6.
   Audio input for the voice items, provider-agnostic: a microphone you open on purpose (never on mount), an AnalyserNode
   for any MediaStream, and readers that turn it into levels. Nothing here throws when the browser has no microphone,
   the user says no, or the page is not secure; it reports a status instead. */

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

const clamp01 = (v: number) => (Number.isFinite(v) ? (v < 0 ? 0 : v > 1 ? 1 : v) : 0);

/* ── Microphone ── */

/** idle: closed. requesting: the permission prompt is up. live: open. denied: the user or a policy said no. unavailable: no microphone, or no API (an insecure page). error: anything else. */
export type MicStatus = "idle" | "requesting" | "live" | "denied" | "unavailable" | "error";

export interface MicrophoneOptions {
  /** A device from enumerateDevices(); changing it while live reopens the microphone on that device. If that one cannot be opened, the microphone is closed and `status` says why. */
  deviceId?: string;
  /** Extra track constraints. Default echo cancellation, noise suppression and auto gain on. */
  constraints?: MediaTrackConstraints;
}

/** What start() resolved with: the stream when it opened, and the status and sentence at that moment (no waiting for a render). */
export interface MicResult {
  stream: MediaStream | null;
  status: MicStatus;
  error: string | null;
}

export interface Microphone {
  stream: MediaStream | null;
  status: MicStatus;
  /** A sentence for the user when status is denied, unavailable or error. */
  error: string | null;
  /** getUserMedia exists here (a secure page in a browser that has it). */
  supported: boolean;
  /** Ask for the microphone. Resolves with the stream (or null) and the status and sentence right away. Call it from a click: some browsers need a gesture. */
  start: () => Promise<MicResult>;
  /** Stop every track and go back to idle. */
  stop: () => void;
}

type MicFailure = Exclude<MicStatus, "idle" | "requesting" | "live">;

const MESSAGES: Record<MicFailure, string> = {
  denied: "Microphone access is blocked. Allow it in the browser's site settings and try again.",
  unavailable: "No microphone is available here.",
  error: "The microphone could not be opened.",
};

function statusOf(err: unknown): MicFailure {
  const name = typeof err === "object" && err !== null && "name" in err && typeof err.name === "string" ? err.name : "";
  if (name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError") return "denied";
  if (name === "NotFoundError" || name === "OverconstrainedError" || name === "NotReadableError" || name === "DevicesNotFoundError") return "unavailable";
  return "error";
}

const hasGetUserMedia = () => typeof navigator !== "undefined" && typeof navigator.mediaDevices?.getUserMedia === "function";
const never = () => () => {};

/** Asks the browser for the microphone: its stream, or why there is none. */
async function openMicrophone({ deviceId, constraints }: MicrophoneOptions): Promise<MediaStream | MicFailure> {
  if (!hasGetUserMedia()) return "unavailable";
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, ...constraints, ...(deviceId ? { deviceId: { exact: deviceId } } : {}) },
    });
  } catch (err) {
    return statusOf(err);
  }
}

/**
 * A microphone you open with `start()` (from a click) and close with `stop()`. It stops its tracks on unmount, follows a
 * device change while live, and drops back to idle if the device goes away. It never asks on its own.
 */
export function useMicrophone({ deviceId, constraints }: MicrophoneOptions = {}): Microphone {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState<MicStatus>("idle");
  // The device the open microphone was asked for; another `deviceId` while live means it is being reopened.
  const [openedOn, setOpenedOn] = useState(deviceId);
  // Assumed on the server and for the first paint there.
  const supported = useSyncExternalStore(never, hasGetUserMedia, () => true);
  const streamRef = useRef<MediaStream | null>(null);
  const ticket = useRef(0);
  const opts = useRef({ deviceId, constraints });
  useEffect(() => {
    opts.current = { deviceId, constraints };
  });

  const release = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  /** Takes what the browser answered to request number `mine`, asked for `device`. */
  const settle = useCallback(
    (mine: number, device: string | undefined, s: MediaStream | MicFailure): MicResult => {
      if (mine !== ticket.current) {
        // stop() or another start() came first: this stream is not wanted. Report what that left, without touching state.
        if (typeof s !== "string") s.getTracks().forEach((t) => t.stop());
        return { stream: null, status: "idle", error: null };
      }
      if (typeof s === "string") {
        // The microphone that was open before must not stay on behind a status that says there is none.
        release();
        setStream(null);
        setStatus(s);
        return { stream: null, status: s, error: MESSAGES[s] };
      }
      release();
      streamRef.current = s;
      s.getAudioTracks().forEach((t) =>
        t.addEventListener("ended", () => {
          if (streamRef.current !== s) return;
          streamRef.current = null;
          setStream(null);
          setStatus("idle");
        }),
      );
      setStream(s);
      setOpenedOn(device);
      setStatus("live");
      return { stream: s, status: "live", error: null };
    },
    [release],
  );

  const start = useCallback(async (): Promise<MicResult> => {
    const mine = ++ticket.current;
    if (hasGetUserMedia()) setStatus("requesting");
    const asked = opts.current;
    return settle(mine, asked.deviceId, await openMicrophone(asked));
  }, [settle]);

  const stop = useCallback(() => {
    ticket.current++;
    release();
    setStream(null);
    setStatus("idle");
  }, [release]);

  // A new device while live: reopen on it. Live without a stream is a page that was hidden (which closed it) and is back.
  const live = status === "live";
  useEffect(() => {
    if (!live || (streamRef.current && openedOn === deviceId)) return;
    const mine = ++ticket.current;
    // Another choice, or back to the open device, before the browser answers: this request is no longer wanted.
    let wanted = true;
    void openMicrophone(opts.current).then((s) => settle(wanted ? mine : -1, deviceId, s));
    return () => {
      wanted = false;
    };
  }, [live, openedOn, deviceId, settle]);

  useEffect(
    () => () => {
      ticket.current++;
      release();
    },
    [release],
  );

  const error = status === "denied" || status === "unavailable" || status === "error" ? MESSAGES[status] : null;
  return { stream, status: live && openedOn !== deviceId ? "requesting" : status, error, supported, start, stop };
}

/* ── Analyser ── */

type AudioContextCtor = typeof AudioContext;
function audioContextCtor(): AudioContextCtor | undefined {
  if (typeof window === "undefined") return undefined;
  if (typeof window.AudioContext === "function") return window.AudioContext;
  // Older Safari only has the prefixed constructor.
  const legacy: unknown = "webkitAudioContext" in window ? window.webkitAudioContext : undefined;
  return typeof legacy === "function" ? (legacy as AudioContextCtor) : undefined;
}

export interface AnalyserOptions {
  /** Default 256 (128 frequency bins). */
  fftSize?: number;
  /** 0..1, how much each reading keeps of the last. Default 0.8. */
  smoothing?: number;
  /** Only build the graph while true (no audio context for a hidden or idle waveform). Default true. */
  enabled?: boolean;
}

/**
 * An AnalyserNode reading `stream`, or null. It builds its own AudioContext and closes it on cleanup; the stream's tracks
 * stay yours (it never stops them). A stream without an audio track gives null.
 */
export function useAnalyser(stream: MediaStream | null | undefined, { fftSize = 256, smoothing = 0.8, enabled = true }: AnalyserOptions = {}): AnalyserNode | null {
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  useEffect(() => {
    const Ctor = audioContextCtor();
    if (!enabled || !stream || !Ctor || stream.getAudioTracks().length === 0) return;
    let ctx: AudioContext;
    let source: MediaStreamAudioSourceNode;
    try {
      ctx = new Ctor();
      source = ctx.createMediaStreamSource(stream);
    } catch {
      return;
    }
    const node = ctx.createAnalyser();
    node.fftSize = fftSize;
    node.smoothingTimeConstant = smoothing;
    source.connect(node);
    // A context made without a gesture starts suspended in some browsers; resuming a running one is harmless.
    void ctx.resume().catch(() => undefined);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the analyser exists only once this effect has built its audio graph
    setAnalyser(node);
    return () => {
      source.disconnect();
      void ctx.close().catch(() => undefined);
      setAnalyser(null);
    };
  }, [stream, fftSize, smoothing, enabled]);
  return analyser;
}

/** Reusable byte buffers per analyser, so a 60 fps reader allocates nothing. */
const buffers = new WeakMap<AnalyserNode, Uint8Array<ArrayBuffer>>();
function bins(analyser: AnalyserNode): Uint8Array<ArrayBuffer> {
  let b = buffers.get(analyser);
  if (!b || b.length !== analyser.frequencyBinCount) {
    b = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    buffers.set(analyser, b);
  }
  analyser.getByteFrequencyData(b);
  return b;
}

/** Loudness 0..1 of the speech band (roughly the lower 5–40% of the bins), times `sensitivity`. */
export function readLevel(analyser: AnalyserNode, sensitivity = 1): number {
  const b = bins(analyser);
  const from = Math.floor(b.length * 0.05);
  const to = Math.max(from + 1, Math.floor(b.length * 0.4));
  let sum = 0;
  for (let i = from; i < to; i++) sum += b[i] ?? 0;
  return clamp01((sum / (to - from) / 255) * sensitivity * 1.4);
}

/**
 * `count` bands of the speech range, 0..1 each, lowest first. `mirror` folds them round the middle (low in the centre,
 * high at both ends), the symmetrical look of a voice visualizer.
 */
export function readBands(analyser: AnalyserNode, count: number, { sensitivity = 1, mirror = false }: { sensitivity?: number; mirror?: boolean } = {}): number[] {
  const b = bins(analyser);
  const from = Math.floor(b.length * 0.05);
  const to = Math.max(from + 1, Math.floor(b.length * 0.4));
  const span = to - from;
  const band = (k: number, of: number) => {
    const a = from + Math.floor((k * span) / of);
    const z = Math.max(a + 1, from + Math.floor(((k + 1) * span) / of));
    let peak = 0;
    for (let i = a; i < z; i++) peak = Math.max(peak, b[i] ?? 0);
    return clamp01((peak / 255) * sensitivity);
  };
  const n = Math.max(0, Math.floor(count));
  if (!mirror) return Array.from({ length: n }, (_, k) => band(k, n));
  const half = Math.ceil(n / 2);
  const side = Array.from({ length: half }, (_, k) => band(k, half));
  return Array.from({ length: n }, (_, i) => side[Math.min(half - 1, Math.floor(Math.abs(i - (n - 1) / 2)))] ?? 0);
}
