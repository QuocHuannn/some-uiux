"use client";

import { useRef, useState } from "react";
import { ContextWindow, type ContextSegment } from "@/components/ui/some-uiux/context-window/context-window";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Context Window";

const k = (n: number) => Math.round(n * 1000);

const FILES = [
  { id: "f1", label: "billing-spec.md", tokens: k(8.4), detail: "docs/billing-spec.md" },
  { id: "f2", label: "invoice.ts", tokens: k(4.9), detail: "src/billing/invoice.ts" },
  { id: "f3", label: "schema.sql", tokens: k(2.3), detail: "db/schema.sql" },
];
const MORE_FILES = [
  { label: "retry.ts", tokens: k(3.6), detail: "src/net/retry.ts" },
  { label: "webhooks.ts", tokens: k(5.2), detail: "src/billing/webhooks.ts" },
  { label: "README.md", tokens: k(2.8), detail: "README.md" },
];
const TURN_SIZES = [k(6.4), k(9.1), k(4.8), k(11.5)];
const HISTORY = [9800, 21300, 30200, 44000, 53000, 71400, 38800, 52000, 66700, 81400, 97400, 113000, 124200];

const CODER: ContextSegment[] = [
  { id: "system", label: "System prompt", tokens: k(4.1), kind: "system" },
  { id: "tools", label: "Tool definitions", tokens: k(22.8), kind: "tools" },
  { id: "history", label: "Conversation", tokens: k(71.5), kind: "history" },
  { id: "repo", label: "Repo map", tokens: k(26.4), kind: "other" },
  { id: "output", label: "Output reserve", tokens: k(8), kind: "output" },
];

const ring = (history: number, reserve = k(16)): ContextSegment[] => [
  { id: "system", label: "System prompt", tokens: k(5), kind: "system" },
  { id: "tools", label: "Tools", tokens: k(12), kind: "tools" },
  { id: "history", label: "Conversation", tokens: history, kind: "history" },
  { id: "output", label: "Output reserve", tokens: reserve, kind: "output" },
];
const AGENTS = [
  { name: "Researcher", model: "Lumen 2 Pro", limit: 1_000_000, segments: ring(k(210)) },
  { name: "Writer", model: "Atlas 5", limit: 200_000, segments: ring(k(128)) },
  { name: "Coder", model: "Nova 5", limit: 400_000, segments: ring(k(352)) },
];

export default function ContextWindowExample() {
  const [view, setView] = useState<"cells" | "bar">("cells");
  const [conversation, setConversation] = useState(k(84));
  const [files, setFiles] = useState(FILES);
  const [history, setHistory] = useState(HISTORY);
  const n = useRef({ turn: 0, file: 0 });

  const segments: ContextSegment[] = [
    { id: "system", label: "System prompt", tokens: k(6.2), kind: "system" },
    { id: "tools", label: "Tool definitions", tokens: k(18.4), kind: "tools" },
    { id: "history", label: "Conversation", tokens: conversation, kind: "history" },
    { id: "files", label: "Files", tokens: 0, kind: "files", parts: files },
    { id: "output", label: "Output reserve", tokens: k(16), kind: "output" },
  ];
  const used = conversation + files.reduce((s, f) => s + f.tokens, 0) + k(6.2) + k(18.4);

  const addTurn = () => {
    const t = TURN_SIZES[n.current.turn++ % TURN_SIZES.length]!;
    setConversation((c) => c + t);
    setHistory((h) => [...h, used + t]);
  };
  const attach = () => {
    const f = MORE_FILES[n.current.file++ % MORE_FILES.length]!;
    setFiles((all) => [...all, { id: `f${all.length + 1}-${n.current.file}`, ...f }]);
  };

  return (
    <>
      <div className="grid gap-6 py-2 lg:grid-cols-[1.25fr_1fr]">
        <ContextWindow
          title="Context window"
          model="Atlas 5"
          limit={200_000}
          segments={segments}
          history={history}
          view={view}
          onCompact={() => {
            setConversation((c) => Math.round(c * 0.4));
            setHistory((h) => [...h, Math.round(used - conversation * 0.6)]);
          }}
          onRemove={(sid, pid) => sid === "files" && setFiles((all) => all.filter((f) => f.id !== pid))}
          onNewChat={() => {
            setConversation(k(2));
            setFiles([]);
            setHistory([k(26)]);
          }}
        />
        <div className="flex flex-col gap-4">
          <ContextWindow
            title="Coder's context"
            limit={128_000}
            warnAt={0.75}
            fullAt={0.9}
            segments={CODER}
            action={<span className="rounded-full border px-2 py-0.5 text-[12px] text-muted-foreground">Auto-compacts at 90%</span>}
          />
          <div className="flex flex-col divide-y rounded-2xl border bg-card">
            {AGENTS.map((a) => (
              <div key={a.name} className="flex items-center gap-3 px-3 py-2">
                <span className="grid size-6 place-items-center rounded-md border p-1">{modelIcon(a.model) ?? <span className="grid size-full place-items-center rounded-[4px] bg-muted text-[9px] font-semibold text-foreground">{a.model.charAt(0)}</span>}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">{a.name}</span>
                  <span className="block truncate text-[12px] text-muted-foreground">{a.model}</span>
                </span>
                <ContextWindow variant="ring" size={30} title={`${a.name}'s context`} limit={a.limit} segments={a.segments} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="View">
            <SegmentedControl
              aria-label="View"
              size="sm"
              value={view}
              onValueChange={(v) => setView(v as "cells" | "bar")}
              options={[
                { value: "cells", label: "Cells" },
                { value: "bar", label: "Bar" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button variant="secondary" size="sm" onClick={addTurn}>
            Add a turn
          </Button>
          <Button variant="secondary" size="sm" onClick={attach}>
            Attach a file
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
