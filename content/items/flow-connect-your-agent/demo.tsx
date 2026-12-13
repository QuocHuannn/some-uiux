"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ConnectYourAgentFlow, type ConnectYourAgentStage } from "@/components/ui/some-uiux/flows/connect-your-agent";
import type { ApiKey } from "@/components/ui/some-uiux/blocks/settings/settings-utils";
import { defaultToolMode, modePatch, type McpDraft, type McpServer, type McpTool } from "@/components/ui/some-uiux/mcp-servers/mcp-servers";
import { Button } from "@/components/ui/some-uiux/button";
import type { Actor, Span } from "@/lib/some-uiux/types";
import { ExamplePanel } from "@/components/docs/example-kit";

const SCOPES = [
  { id: "runs:write", label: "Start runs", description: "Start the agent and post to its threads." },
  { id: "tools:read", label: "Use read tools", description: "Call tools that only look things up." },
  { id: "tools:write", label: "Use write tools", description: "Call tools that change data, when the policy allows." },
];

const ACTORS: Actor[] = [
  { id: "support", type: "agent", label: "Support agent", model: "Atlas 5" },
  { id: "search_docs", type: "tool", label: "search_docs" },
];

const STAGES: ConnectYourAgentStage[] = ["key", "server", "call"];
function sleep(ms: number, signal?: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const id = setTimeout(resolve, ms);
  signal?.addEventListener("abort", () => {
    clearTimeout(id);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}
const tail = () => Math.random().toString(36).slice(2, 6);

/** When the seeded key was made: a fixed instant, so the server's HTML and the browser print the same date. */
const SEEDED_AT = Date.UTC(2026, 11, 13, 14, 5);

const seedKey = (now: number): ApiKey => ({ id: "k-support", name: "Support agent", prefix: "hd_live", last4: "R7kq", env: "live", scopes: ["runs:write", "tools:read"], createdAt: now - 60_000, lastUsedAt: null, expiresAt: null, createdBy: "You" });

const toolsFor = (): McpTool[] =>
  [
    { name: "search_docs", description: "Search the help center by text.", access: "read" as const },
    { name: "get_article", description: "Read one article with its sections.", access: "read" as const },
    { name: "update_article", description: "Edit an article and save a draft.", access: "write" as const },
  ].map((t) => ({ ...t, enabled: true, requiresApproval: modePatch(defaultToolMode(t)).requiresApproval ?? false }));

const serverFrom = (draft: McpDraft): McpServer => ({ id: `s-${draft.name.toLowerCase().replace(/\W+/g, "-")}`, name: draft.name, transport: draft.transport, target: draft.target, status: "connected", tools: toolsFor() });

const SEED_SERVER = serverFrom({ name: "Help center", transport: "http", target: "https://mcp.helpcenter.example/v1", entries: [] });

function firstCall(t: number, settled: boolean): Span {
  const base: Span = { id: "first", from: "support", to: "search_docs", startedAt: t, summary: 'Searched the help center for "reset a workspace"', input: { query: "reset a workspace", limit: 3 } };
  return settled
    ? {
        ...base,
        endedAt: t + 1400,
        outcome: "success",
        output: [
          { title: "Reset a workspace", url: "/help/workspaces/reset", score: 0.94 },
          { title: "Delete or archive a workspace", url: "/help/workspaces/archive", score: 0.71 },
          { title: "Restore a deleted project", url: "/help/projects/restore", score: 0.52 },
        ],
      }
    : base;
}

/** The journey opened at `start` (0 key, 1 server, 2 first call), then live from there. */
export function ConnectYourAgentDemo({ start }: { start: number }) {
  const at = STAGES[Math.min(2, Math.max(0, start))]!;
  const [stage, setStage] = useState<ConnectYourAgentStage>(at);
  const [keys, setKeys] = useState<ApiKey[]>(() => (start >= 1 ? [seedKey(SEEDED_AT)] : []));
  const [servers, setServers] = useState<McpServer[]>(() => (start >= 2 ? [SEED_SERVER] : []));
  // A running call counts its time from the browser's clock, so the server's HTML has none: a frame opened on the
  // first call starts it as soon as the page is live (other frames wait a moment, as a real agent would).
  const [call, setCall] = useState<Span | undefined>(undefined);
  const callAtOnce = useRef(start >= 2);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => stop, []);

  // The first call lands a moment after the call screen opens, runs, then settles with its result.
  useEffect(() => {
    if (stage !== "call" || call?.outcome) return;
    let id: ReturnType<typeof setTimeout>;
    if (!call) {
      const ms = callAtOnce.current ? 0 : 1200;
      id = setTimeout(() => {
        callAtOnce.current = false;
        setCall(firstCall(Date.now() - (ms ? 0 : 1000), false));
      }, ms);
    } else {
      const startedAt = call.startedAt;
      id = setTimeout(() => setCall(firstCall(startedAt, true)), 2600);
    }
    return () => clearTimeout(id);
  }, [stage, call]);

  const restart = useCallback(() => {
    stop();
    setKeys(start >= 1 ? [seedKey(SEEDED_AT)] : []);
    setServers(start >= 2 ? [SEED_SERVER] : []);
    callAtOnce.current = start >= 2;
    setCall(undefined);
    setStage(at);
  }, [start, at]);

  return (
    <>
      <div className="mx-auto w-full max-w-[720px] px-4 py-8 sm:py-10">
        <ConnectYourAgentFlow
          stage={stage}
          onStageChange={(s) => {
            if (s !== "call") {
              stop();
              setCall(undefined);
            }
            setStage(s);
          }}
          keys={keys}
          scopes={SCOPES}
          environments={["live", "test"]}
          onCreateKey={async (input, signal) => {
            await sleep(600, signal);
            const env = input.environment ?? "live";
            const key: ApiKey = { id: `k-${Date.now()}`, name: input.name, prefix: `hd_${env}`, last4: tail(), env, scopes: input.scopes, createdAt: Date.now(), lastUsedAt: null, expiresAt: input.expiresInDays ? Date.now() + input.expiresInDays * 86_400_000 : null, createdBy: "You" };
            setKeys((k) => [key, ...k]);
            return { ok: true, key, secret: `hd_${env}_${tail()}${tail()}${tail()}${tail()}${tail()}` };
          }}
          onRevokeKey={async (id, signal) => {
            await sleep(400, signal);
            setKeys((k) => k.filter((x) => x.id !== id));
            return { ok: true, message: "Key revoked. Anything using it stops working now." };
          }}
          servers={servers}
          onAddServer={async (draft) => {
            await sleep(500);
            setServers((s) => [...s, serverFrom(draft)]);
          }}
          onTestServer={async (draft, signal) => {
            await sleep(900, signal);
            if (!/^https?:\/\/\S+\.\S+/.test(draft.target) && draft.transport === "http") return { ok: false, message: "Enter the server's full URL, starting with https://." };
            return { ok: true, message: "Connected.", tools: 3 };
          }}
          onToolChange={(serverId, tool, patch) => setServers((list) => list.map((s) => (s.id === serverId ? { ...s, tools: s.tools.map((x) => (x.name === tool.name ? { ...x, ...patch } : x)) } : s)))}
          call={call}
          actors={ACTORS}
          onRetryCall={() => setCall(firstCall(Date.now(), false))}
        />
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={restart}>
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
