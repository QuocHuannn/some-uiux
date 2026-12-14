"use client";

import { useEffect, useState } from "react";
import { AgentLoader, type AgentLoaderSize, type AgentLoaderTone, type AgentPhase } from "@/components/ui/some-uiux/agent-loader/agent-loader";
import { AGENT_PHASES } from "@/components/ui/some-uiux/agent-loader/agent-loader-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Select } from "@/components/ui/some-uiux/select";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Agent Loader";
export const flush = true;

/** What the agent says it is doing in each phase. */
const LABELS: Record<AgentPhase, string> = {
  think: "Thinking",
  search: "Searching the docs",
  read: "Reading pricing.md",
  write: "Writing the reply",
  tool: "Running create_invoice",
  wait: "Waiting for your approval",
  done: "Done",
  error: "Tool call failed",
};

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 12, height: 12 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <Button variant="secondary" size="sm" aria-pressed={on} icon={on ? <Check /> : undefined} className={on ? PRESSED : UNPRESSED} onClick={onClick}>
      {children}
    </Button>
  );
}

export default function AgentLoaderExample() {
  const [startedAt, setStartedAt] = useState<number>();
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setStartedAt(Date.now() - 12_000), []);
  const [phase, setPhase] = useState<AgentPhase>("search");
  const [size, setSize] = useState<AgentLoaderSize>("sm");
  const [tone, setTone] = useState<AgentLoaderTone>("accent");
  const [label, setLabel] = useState(true);
  const [time, setTime] = useState(true);
  const [auto, setAuto] = useState(false);

  // Autoplay walks the phases in order, one every two seconds.
  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => setPhase((p) => AGENT_PHASES[(AGENT_PHASES.indexOf(p) + 1) % AGENT_PHASES.length]), 2000);
    return () => clearInterval(id);
  }, [auto]);

  return (
    <>
      <div className="grid min-h-[162px] place-items-center px-4 py-[38px]">
        <AgentLoader phase={phase} label={LABELS[phase]} showLabel={label} startedAt={time ? startedAt : undefined} size={size} tone={tone} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Phase">
            <Select aria-label="Phase" size="sm" className="w-40" value={phase} onChange={(e) => setPhase(e.target.value as AgentPhase)} options={AGENT_PHASES} />
          </PanelRow>
          <PanelRow label="Size">
            <div className="-my-px"><SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as AgentLoaderSize)} options={[{ value: "sm", label: "Sm" }, { value: "md", label: "Md" }, { value: "xl", label: "Xl" }]} /></div>
          </PanelRow>
          <PanelRow label="Tone">
            <SegmentedControl aria-label="Tone" size="sm" value={tone} onValueChange={(v) => setTone(v as AgentLoaderTone)} options={[{ value: "accent", label: "Accent" }, { value: "neutral", label: "Neutral" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-2">
          <Toggle on={label} onClick={() => setLabel((v) => !v)}>Label</Toggle>
          <Toggle on={time} onClick={() => setTime((v) => !v)}>Elapsed time</Toggle>
          <Toggle on={auto} onClick={() => setAuto((v) => !v)}>Autoplay</Toggle>
        </div>
      </ExamplePanel>
    </>
  );
}
