"use client";

import { useEffect, useRef, useState } from "react";
import type { AgentState } from "@/components/ui/some-uiux/bar-visualizer/bar-visualizer";
import type { VoiceSessionStatus, VoiceTurn } from "@/components/ui/some-uiux/voice-session/voice-session";

/** One beat of the scripted call: who speaks, what, and how long the agent took to answer. */
export interface Beat {
  role: "agent" | "user";
  text: string;
  latencyMs?: number;
}

export type Network = "good" | "drop" | "fail";

/**
 * A made-up voice call for the demos: connect, then the script plays turn by turn with words arriving as they are said,
 * thinking pauses before each answer, a clock, a dropped connection that recovers, or a failure. In an app these values
 * come from your voice stack's events.
 */
export function useDemoSession(script: readonly Beat[], opts: { network?: Network; initial?: { status: VoiceSessionStatus; turns: VoiceTurn[]; elapsedMs: number } } = {}) {
  const [status, setStatus] = useState<VoiceSessionStatus>(opts.initial?.status ?? "idle");
  const [agentState, setAgentState] = useState<AgentState>("listening");
  const [turns, setTurns] = useState<VoiceTurn[]>(opts.initial?.turns ?? []);
  const [elapsedMs, setElapsed] = useState(opts.initial?.elapsedMs ?? 0);
  const [error, setError] = useState<string>();
  // Script timers (words, turns, pauses) and the network timer (the end of a dropped connection) are kept apart, so a
  // typed message can cut the script without cancelling the reconnect.
  const timers = useRef<number[]>([]);
  const netTimer = useRef(0);
  const net = useRef(opts.network ?? "good");
  useEffect(() => {
    net.current = opts.network ?? "good";
  }, [opts.network]);
  const seq = useRef(0);

  const later = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const clearAll = () => {
    clear();
    window.clearTimeout(netTimer.current);
  };
  useEffect(() => {
    const pending = timers;
    const network = netTimer;
    return () => {
      pending.current.forEach((t) => window.clearTimeout(t));
      window.clearTimeout(network.current);
    };
  }, []);

  // The clock runs while connected (and through a reconnect).
  useEffect(() => {
    if (status !== "connected" && status !== "reconnecting") return;
    const id = window.setInterval(() => setElapsed((e) => e + 1000), 1000);
    return () => window.clearInterval(id);
  }, [status]);

  /** Says `text` word by word as a turn, then calls `done`. */
  const speak = (beat: Beat, done: () => void) => {
    const id = `t${++seq.current}`;
    const words = beat.text.split(" ");
    const every = beat.role === "agent" ? 170 : 230;
    setAgentState(beat.role === "agent" ? "speaking" : "listening");
    setTurns((t) => [...t, { id, role: beat.role, text: words[0] ?? "", final: false }]);
    words.slice(1).forEach((_, i) => later(every * (i + 1), () => setTurns((t) => t.map((x) => (x.id === id ? { ...x, text: words.slice(0, i + 2).join(" ") } : x)))));
    later(every * words.length + 200, () => {
      setTurns((t) => t.map((x) => (x.id === id ? { ...x, final: true, latencyMs: beat.latencyMs } : x)));
      done();
    });
  };

  const play = (i: number) => {
    const beat = script[i];
    if (!beat) {
      setAgentState("listening");
      return;
    }
    const next = () => {
      // Halfway through the call, a dropped connection, if asked for.
      if (net.current === "drop" && i === 1) {
        setStatus("reconnecting");
        netTimer.current = window.setTimeout(() => {
          setStatus("connected");
          play(i + 1);
        }, 2600);
        return;
      }
      play(i + 1);
    };
    if (beat.role === "agent" && i > 0) {
      setAgentState("thinking");
      later(beat.latencyMs ?? 700, () => speak(beat, () => later(500, next)));
    } else speak(beat, () => later(500, next));
  };

  const start = () => {
    clearAll();
    setTurns([]);
    setElapsed(0);
    setError(undefined);
    setAgentState("listening");
    setStatus("connecting");
    later(1500, () => {
      if (net.current === "fail") {
        setStatus("error");
        setError("The voice server did not answer within 10 seconds.");
        return;
      }
      setStatus("connected");
      later(400, () => play(0));
    });
  };

  const end = () => {
    clearAll();
    setAgentState("idle");
    setStatus("ended");
  };

  /** A typed message (or a key), answered by the agent after a pause. */
  const reply = (user: string, answer: string, latencyMs = 650) => {
    if (status !== "connected") return;
    // The person talks over the agent: the words said so far become a finished turn, and the script stops there.
    clear();
    setTurns((t) => [...t.map((x) => (x.final === false ? { ...x, text: `${x.text}…`, final: true } : x)), { id: `t${++seq.current}`, role: "user", text: user, final: true }]);
    setAgentState("thinking");
    later(latencyMs, () => speak({ role: "agent", text: answer, latencyMs }, () => setAgentState("listening")));
  };

  return { status, agentState, turns, elapsedMs, error, start, end, reply };
}
