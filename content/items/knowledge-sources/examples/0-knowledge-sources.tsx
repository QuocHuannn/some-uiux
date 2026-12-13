"use client";

import { useEffect, useRef, useState } from "react";
import { KnowledgeSources, type KnowledgeSource } from "@/components/ui/some-uiux/knowledge-sources/knowledge-sources";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Knowledge Sources";

const NOW = Date.UTC(2026, 10, 27, 12, 0, 0);
const H = 3600_000;
const TOTAL: Record<string, number> = { wiki: 5820, docs: 4010, pdfs: 1286, chat: 3000, orders: 9000, runbooks: 612 };

const SEED: KnowledgeSource[] = [
  { id: "wiki", name: "Product wiki", kind: "connector", connector: "Pagebook", detail: "214 pages in the Acme workspace", status: "ready", chunks: 5820, lastSyncAt: NOW - 2 * H },
  { id: "docs", name: "docs.acme.dev", kind: "connector", connector: "Forge", detail: "acme/docs, main branch, 480 files", status: "indexing", progress: 0.76, chunks: 3214, lastSyncAt: NOW - 26 * H },
  { id: "pdfs", name: "Security whitepapers", kind: "upload", detail: "7 PDFs, 41 MB", status: "ready", chunks: 1286, lastSyncAt: NOW - 72 * H },
  { id: "chat", name: "Support threads", kind: "connector", connector: "Huddle", detail: "#support and #escalations", status: "failed", chunks: 0, lastSyncAt: NOW - 5 * H, error: "Huddle rejected the token (token_revoked). Reconnect the workspace, then retry." },
  { id: "orders", name: "Orders warehouse", kind: "connector", connector: "Main DB", detail: "analytics.orders_summary view", status: "indexing", progress: 0.11, chunks: 995 },
  { id: "runbooks", name: "Runbooks", kind: "connector", connector: "Drive", detail: "Ops shared drive, 38 docs", status: "paused", chunks: 612, lastSyncAt: NOW - 9 * 24 * H },
];
const HISTORY = [4200, 4614, 4840, 5530, 5820, 6400, 7100, 7600, 8500, 9300, 10100, 10900, 11500, 11927];
const FOOT = "The block only reports clicks. Here a timer plays the part of your indexer.";

export default function Example() {
  const [sources, setSources] = useState<KnowledgeSource[]>(SEED);
  const [sim, setSim] = useState(true);
  const [empty, setEmpty] = useState(false);
  const [note, setNote] = useState(FOOT);
  const seq = useRef(0);

  const patch = (id: string, p: Partial<KnowledgeSource>) => setSources((l) => l.map((s) => (s.id === id ? { ...s, ...p } : s)));
  const start = (id: string) => {
    patch(id, { status: "queued", error: undefined, lastSyncAt: undefined });
    if (sim) setTimeout(() => patch(id, { status: "indexing", progress: 0.04 }), 800);
  };

  useEffect(() => {
    if (!sim) return;
    const t = setInterval(() => {
      setSources((l) =>
        l.map((s) => {
          if (s.status !== "indexing") return s;
          const p = Math.min(1, (s.progress ?? 0) + 0.04 + Math.random() * 0.05);
          const chunks = Math.round(s.chunks + (p - (s.progress ?? 0)) * (TOTAL[s.id] ?? 1500) * 0.9);
          return p >= 1 ? { ...s, status: "ready", progress: undefined, chunks, lastSyncAt: Date.now() } : { ...s, progress: p, chunks };
        }),
      );
    }, 750);
    return () => clearInterval(t);
  }, [sim]);

  return (
    <div className="flex w-full p-1 sm:p-3">
      <div className="flex w-full flex-col gap-3">
        <KnowledgeSources
          sources={empty ? [] : sources}
          now={NOW}
          history={HISTORY}
          connectors={["Pagebook", "Drive", "Forge", "Huddle", "S3", "Main DB", "Ticketry"]}
          accept=".pdf,.md,.txt,.docx"
          onUpload={(files) => {
            setNote(`Uploading ${files.length} ${files.length === 1 ? "file" : "files"}…`);
            const added = files.map<KnowledgeSource>((f) => ({ id: `up${++seq.current}`, name: f.name, kind: "upload", detail: `${Math.max(1, Math.round(f.size / 1024))} KB`, status: "queued", chunks: 0 }));
            setSources((l) => [...l, ...added]);
            if (sim) setTimeout(() => setSources((l) => l.map((s) => (added.some((a) => a.id === s.id) ? { ...s, status: "indexing", progress: 0.04 } : s))), 800);
          }}
          onConnect={(c) => {
            setNote(`${c} selected: start your OAuth flow here.`);
            const id = `c${++seq.current}`;
            setSources((l) => [...l, { id, name: c, kind: "connector", connector: c, detail: "New connection", status: "queued", chunks: 0 }]);
            if (sim) setTimeout(() => patch(id, { status: "indexing", progress: 0.04 }), 800);
          }}
          onResync={start}
          onRetry={start}
          onRemove={(s) => {
            setSources((l) => l.filter((x) => x.id !== s.id));
            setNote(`Removed ${s.name}.`);
          }}
        />
        <p aria-live="polite" className="min-h-5 text-[12.5px] text-muted-foreground">
          {note}
        </p>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center gap-2">
          <Toggle variant="outline" size="sm" pressed={sim} onPressedChange={setSim}>
            Simulate indexing
          </Toggle>
          <Toggle variant="outline" size="sm" pressed={empty} onPressedChange={setEmpty}>
            Start empty
          </Toggle>
        </div>
      </ExamplePanel>
    </div>
  );
}
