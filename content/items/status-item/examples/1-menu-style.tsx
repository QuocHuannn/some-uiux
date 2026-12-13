"use client";

import { useState } from "react";
import { CloudUpload, Mic } from "lucide-react";
import { StatusItem } from "@/components/ui/some-uiux/status-item/status-item";
import type { MenuItem } from "@/components/ui/some-uiux/menu";
import { StatusDot } from "@/components/ui/some-uiux/status-dot";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Menu style";

const TRANSCRIPTS = [
  { name: "Call with a trial customer about seat pricing", meta: "Dec 11 · 18 min" },
  { name: "Weekly agent review", meta: "Dec 11 · 42 min" },
  { name: "Onboarding interview 12", meta: "Dec 11 · 27 min" },
];

export default function MenuStyleExample() {
  const [syncing, setSyncing] = useState(true);
  const [paused, setPaused] = useState(false);
  const [listening, setListening] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const syncItems = [
    {
      id: "state",
      items: [
        { id: "sync-now", label: "Sync now", shortcut: "⌘R", disabled: paused || syncing },
        { id: "pause", label: "Pause syncing", kind: "switch" as const, checked: paused },
      ],
    },
    {
      id: "where",
      items: [
        { id: "open", label: "Open workspace" },
        { id: "settings", label: "Sync settings…", shortcut: "⌘," },
      ],
    },
  ];

  const voiceItems: MenuItem[] = [
    { id: "listen", label: listening ? "Stop listening" : "Start listening", shortcut: "⌥Space" },
    { id: "mic", label: "Microphone", items: [{ id: "mic-built-in", label: "Built-in microphone", kind: "radio", checked: true }, { id: "mic-headset", label: "Headset", kind: "radio", checked: false }] },
  ];

  const onSync = (item: MenuItem) => {
    if (item.id === "pause") setPaused((p) => !p);
    else if (item.id === "sync-now") setSyncing(true);
    setNote(`Sync: ${String(item.label)}`);
  };

  return (
    <>
      <div className="overflow-hidden rounded-[12px] border border-border bg-card">
        <div className="flex h-9 items-center gap-1 border-b border-border bg-background/85 px-2 backdrop-blur-md">
          <span className="pl-1 text-[13px] font-semibold">Relay</span>
          <div className="ml-auto flex items-center gap-0.5">
            <StatusItem
              label="Voice input"
              icon={<Mic />}
              status={listening ? "busy" : undefined}
              statusLabel="Listening"
              items={voiceItems}
              onSelect={(item) => {
                if (item.id === "listen") setListening((l) => !l);
                setNote(`Voice: ${String(item.label)}`);
              }}
            />
            <StatusItem
              label="Workspace sync"
              icon={<CloudUpload />}
              status={paused ? "idle" : syncing ? "busy" : "finished"}
              statusLabel={paused ? "Paused" : syncing ? "Syncing" : "Up to date"}
              text={!paused && syncing ? "68%" : undefined}
              items={syncItems}
              onSelect={onSync}
              header={
                <div className="flex flex-col gap-0.5">
                  <span className="text-[12.5px] font-medium">{paused ? "Syncing paused" : syncing ? "Uploading 3 transcripts" : "Up to date"}</span>
                  <span className="text-[12px] text-muted-foreground tabular-nums">{!paused && syncing ? "68% · about a minute left" : "Last synced Dec 11, 09:38 UTC"}</span>
                </div>
              }
            />
          </div>
        </div>
        <div className="flex flex-col gap-3 p-4">
          <div className="flex min-h-6 items-center justify-between gap-3">
            <p className="m-0 text-[13px] font-medium">Transcripts</p>
            {listening && (
              <span className="flex items-center gap-1.5 rounded-full bg-foreground/[0.06] px-2 py-0.5 text-[12px]">
                <StatusDot state="busy" label={false} />
                Listening
              </span>
            )}
          </div>
          <ul className="m-0 flex list-none flex-col divide-y divide-border p-0">
            {TRANSCRIPTS.map((t, i) => {
              const uploading = i === TRANSCRIPTS.length - 1 && syncing;
              const state = uploading ? (paused ? "Paused" : "Uploading · 68%") : "Uploaded";
              return (
                <li key={t.name} className="flex items-center gap-3 py-2">
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-[13px]">{t.name}</span>
                    <span className="text-[12px] text-muted-foreground tabular-nums">{t.meta}</span>
                  </span>
                  <span className={`flex-none text-[12px] tabular-nums ${uploading ? "text-foreground" : "text-muted-foreground"}`}>{state}</span>
                </li>
              );
            })}
          </ul>
          <p role="status" className="m-0 min-h-4 text-[12px] text-muted-foreground">
            {note ?? "Open a status item with a click, or Tab to it and press Enter, Space or Down."}
          </p>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Upload">
            <SegmentedControl
              aria-label="Upload"
              size="sm"
              value={syncing ? "running" : "finished"}
              onValueChange={(v) => setSyncing(v === "running")}
              options={[
                { value: "running", label: "Running" },
                { value: "finished", label: "Finished" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
