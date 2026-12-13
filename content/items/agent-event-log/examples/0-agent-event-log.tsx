"use client";

import { useEffect, useRef, useState } from "react";
import { AgentEventLog, type AgentEvent } from "@/components/ui/some-uiux/agent-event-log/agent-event-log";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Agent Event Log";

/** One spoken turn of a voice session, as the events a realtime client sees. */
const TURN: Omit<AgentEvent, "id" | "at">[] = [
  { name: "input_audio_buffer.speech_started", direction: "server", data: { audio_start_ms: 1820, item_id: "item_7Qd" } },
  { name: "input_audio_buffer.speech_stopped", direction: "server", data: { audio_end_ms: 4310, item_id: "item_7Qd" } },
  { name: "conversation.item.input_audio_transcription.completed", direction: "server", data: { transcript: "Can you move my plan to annual billing?" } },
  { name: "response.create", direction: "client", data: { response: { modalities: ["audio", "text"] } } },
  ...Array.from({ length: 9 }, (_, i) => ({ name: "response.audio.delta", direction: "server" as const, data: { delta: `<${(i + 1) * 4} kB of audio>`, content_index: 0 } })),
  { name: "response.audio_transcript.done", direction: "server", data: { transcript: "Sure. Annual billing saves two months; I will prorate what is left of this month." } },
  { name: "response.done", direction: "server", data: { response: { status: "completed", usage: { input_tokens: 412, output_tokens: 96 } } } },
];

const BASE = Date.UTC(2026, 11, 4, 10, 0, 0);
const START: AgentEvent[] = [
  { id: "e1", name: "session.created", direction: "server", at: BASE, data: { session: { id: "sess_demo_01", voice: "neutral-2", turn_detection: { type: "server_vad" } } } },
  { id: "e2", name: "session.update", direction: "client", at: BASE + 120, data: { session: { instructions: "You help with billing questions.", tools: [{ name: "change_plan" }] } } },
  { id: "e3", name: "session.updated", direction: "server", at: BASE + 310 },
];

export default function AgentEventLogExample() {
  const [events, setEvents] = useState<AgentEvent[]>(START);
  const [streaming, setStreaming] = useState("on");
  const n = useRef(START.length);
  const at = useRef(BASE + 310);
  const step = useRef(0);

  useEffect(() => {
    if (streaming !== "on") return;
    const t = setInterval(() => {
      if (document.hidden) return;
      const e = TURN[step.current % TURN.length]!;
      step.current++;
      at.current += 90 + ((step.current * 53) % 260);
      setEvents((list) => [...list.slice(-400), { ...e, id: `e${++n.current}`, at: at.current }]);
    }, 450);
    return () => clearInterval(t);
  }, [streaming]);

  const pushError = () => {
    at.current += 40;
    setEvents((list) => [...list, { id: `e${++n.current}`, name: "error", direction: "server", at: at.current, data: { error: { type: "invalid_request_error", code: "tool_not_found", message: "Tool 'refund_invoice' is not in this session." } } }]);
  };

  return (
    <div className="mx-auto w-full max-w-[720px] py-4">
      <AgentEventLog title="Voice session events" events={events} onClear={() => setEvents([])} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Stream">
            <SegmentedControl aria-label="Stream" size="sm" value={streaming} onValueChange={setStreaming} options={[{ value: "on", label: "On" }, { value: "off", label: "Paused" }]} />
          </PanelRow>
          <PanelRow label="Event">
            <Button size="sm" variant="secondary" onClick={pushError}>
              Send an error
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
