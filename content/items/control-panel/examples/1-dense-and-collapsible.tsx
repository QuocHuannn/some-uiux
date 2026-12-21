"use client";

import { useState } from "react";
import { ControlPanel, type ControlSettings } from "@/components/ui/some-uiux/control-panel/control-panel";

export const title = "Dense, collapsible, with actions";

export default function ControlPanelDense() {
  const [log, setLog] = useState<string[]>([]);
  const note = (line: string) => setLog((l) => [line, ...l].slice(0, 3));
  const [settings] = useState(
    () =>
      ({
        temperature: { type: "number", min: 0, max: 2, step: 0.05, defaultValue: 0.7, hint: "Higher values give more varied wording." },
        maxTokens: { type: "number", min: 64, max: 4096, step: 64, defaultValue: 1024 },
        seed: { type: "number", step: 1, defaultValue: 4217, label: "Seed" },
        streaming: { type: "switch", defaultValue: true },
        retrieval: {
          type: "folder",
          defaultOpen: false,
          settings: {
            topK: { type: "number", label: "Top k", min: 1, max: 20, step: 1, defaultValue: 6 },
            source: {
              type: "select",
              defaultValue: "handbook",
              options: [
                { value: "handbook", label: "Team handbook" },
                { value: "tickets", label: "Closed tickets" },
                { value: "both", label: "Both" },
              ],
            },
            weights: { type: "vector", label: "Mix (text, code)", axes: ["T", "C"], min: 0, max: 1, step: 0.05, defaultValue: [0.7, 0.3] },
          },
        },
        run: {
          type: "action",
          label: "Test",
          actions: [
            { value: "sample", label: "Run sample" },
            { value: "clear", label: "Clear cache" },
          ],
          onAction: (value: string) => note(value === "sample" ? "Sample run queued" : "Cache cleared"),
        },
        locked: { type: "text", label: "Model", defaultValue: "house-medium-02", disabled: true },
      }) satisfies ControlSettings,
  );

  return (
    <div className="mx-auto flex w-full max-w-[360px] flex-col gap-3 px-4 py-8">
      <ControlPanel title="Generation" size="sm" collapsible settings={settings} onValueCommit={(key, value) => note(`${String(key)} → ${JSON.stringify(value)}`)} />
      <ul className="space-y-0.5 text-[12px] text-muted-foreground" aria-label="Recent changes">
        {log.length ? log.map((line, i) => <li key={`${line}-${i}`} className="truncate font-mono">{line}</li>) : <li>Changes you make are listed here.</li>}
      </ul>
    </div>
  );
}
