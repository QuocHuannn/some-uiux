"use client";
/* Demo-only: a scripted voice turn and a mic toggle for the Voice Dots and Voice Bar previews. */

import { useCallback, useEffect, useRef, useState } from "react";
import { useMicLevel, type VoiceDotsState } from "@/components/ui/some-uiux/voice-dots/voice-dots";

export const DEMO_TRANSCRIPT = "Move the design review to Thursday at three and ask Priya for the latest mockups";

export function useDemoTurn(initial: VoiceDotsState) {
  const [state, setState] = useState<VoiceDotsState>(initial);
  const [words, setWords] = useState(initial === "idle" ? 0 : DEMO_TRANSCRIPT.split(" ").length);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [fake, setFake] = useState(0);
  const timers = useRef<number[]>([]);
  const mic = useMicLevel(stream);

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);
  useEffect(() => () => stream?.getTracks().forEach((t) => t.stop()), [stream]);

  // A made-up voice level while listening or speaking without a mic, so the demo moves.
  useEffect(() => {
    if (state !== "listening" && state !== "speaking") return;
    const id = window.setInterval(() => setFake(0.25 + Math.random() * 0.6 * (Math.random() > 0.25 ? 1 : 0.3)), 140);
    return () => window.clearInterval(id);
  }, [state]);

  const pick = useCallback((s: VoiceDotsState) => {
    clear();
    setState(s);
    setWords(s === "idle" ? 0 : DEMO_TRANSCRIPT.split(" ").length);
  }, []);

  const play = useCallback(() => {
    clear();
    const all = DEMO_TRANSCRIPT.split(" ");
    setState("listening");
    setWords(0);
    const at = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));
    all.forEach((_, i) => at(300 + i * 230, () => setWords(i + 1)));
    const end = 300 + all.length * 230 + 400;
    at(end, () => setState("thinking"));
    at(end + 1600, () => setState("speaking"));
    at(end + 4600, () => setState("done"));
  }, []);

  const toggleMic = useCallback(async () => {
    if (stream) return setStream(null);
    try {
      setStream(await navigator.mediaDevices.getUserMedia({ audio: true }));
      pick("listening");
    } catch {
      setStream(null);
    }
  }, [stream, pick]);

  const level = stream && state === "listening" ? mic : state === "listening" || state === "speaking" ? fake : 0;
  const transcript = DEMO_TRANSCRIPT.split(" ").slice(0, words).join(" ");
  return { state, pick, play, level, transcript, micOn: !!stream, toggleMic };
}
