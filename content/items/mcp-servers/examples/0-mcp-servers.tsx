"use client";

import { useEffect, useState } from "react";
import { McpServers, defaultToolMode, type McpDraft, type McpServer, type McpTestResult } from "@/components/ui/some-uiux/mcp-servers/mcp-servers";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "MCP Servers";

type Data = "five" | "empty";

/** The servers; "last used" times count back from `now`, and stay empty until the clock is read. */
const seed = (now?: number): McpServer[] => [
  {
    id: "forge",
    name: "Forge",
    transport: "http",
    target: "mcp.forge.example/v1",
    status: "connected",
    lastUsedAt: now && now - 4 * 60_000,
    tools: [
      { name: "search_issues", description: "Find issues and pull requests by text, label or author.", access: "read", enabled: true, requiresApproval: false },
      { name: "read_file", description: "Read a file at a branch or commit.", access: "read", enabled: true, requiresApproval: false },
      { name: "open_pull_request", description: "Push a branch and open a pull request.", access: "write", enabled: true, requiresApproval: true },
      { name: "merge_pull_request", description: "Merge a pull request into its base branch.", access: "write", enabled: false, requiresApproval: true },
    ],
  },
  {
    id: "ticketry",
    name: "Ticketry",
    transport: "http",
    target: "mcp.ticketry.example/sse",
    status: "needs-auth",
    reason: "Token expired 2 days ago. Authorize again.",
    tools: [
      { name: "list_issues", description: "List issues in a team or project.", access: "read", enabled: true, requiresApproval: false },
      { name: "create_issue", description: "Create an issue in a team.", access: "write", enabled: true, requiresApproval: true },
    ],
  },
  {
    id: "main-db",
    name: "Main DB",
    transport: "stdio",
    target: "npx -y @acme-demo/main-db-mcp --readonly",
    status: "error",
    reason: "Could not connect to 127.0.0.1:5432 (connection refused).",
    tools: [{ name: "query", description: "Run a read-only SQL query.", access: "read", enabled: true, requiresApproval: false }],
  },
  {
    id: "docs",
    name: "some-uiux docs",
    transport: "http",
    target: "docs.example.com/mcp",
    status: "connected",
    lastUsedAt: now && now - 26 * 60_000,
    tools: [
      { name: "search_docs", description: "Search the documentation.", access: "read", enabled: true, requiresApproval: false },
      { name: "get_component", description: "Fetch a component's props and source.", access: "read", enabled: true, requiresApproval: false },
    ],
  },
  {
    id: "pagebook",
    name: "Pagebook",
    transport: "http",
    target: "mcp.pagebook.example/mcp",
    status: "disabled",
    reason: "Turned off by you.",
    tools: [{ name: "search_pages", description: "Search pages and databases.", access: "read", enabled: true, requiresApproval: false }],
  },
];

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function McpServersExample() {
  const [now, setNow] = useState<number>();
  const [data, setData] = useState<Data>("five");
  const [servers, setServers] = useState<McpServer[]>(() => seed());
  useEffect(() => {
    const t = Date.now();
    /* eslint-disable react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches */
    setNow(t);
    setServers(seed(t));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  const patch = (id: string, fn: (s: McpServer) => McpServer) => setServers((all) => all.map((s) => (s.id === id ? fn(s) : s)));

  return (
    <>
      <McpServers
        className="my-2"
        servers={data === "empty" ? [] : servers}
        now={now}
        defaultExpanded={["forge"]}
        onToolChange={(id, tool, p) => patch(id, (s) => ({ ...s, tools: s.tools.map((t) => (t.name === tool.name ? { ...t, ...p } : t)) }))}
        onServerEnabledChange={(id, enabled) => patch(id, (s) => ({ ...s, status: enabled ? (s.reason?.startsWith("Token") ? "needs-auth" : "connected") : "disabled", reason: enabled ? (s.reason === "Turned off by you." ? undefined : s.reason) : "Turned off by you.", lastUsedAt: enabled && s.lastUsedAt === undefined ? now : s.lastUsedAt }))}
        onReconnect={async (id) => {
          patch(id, (s) => ({ ...s, status: "connecting", reason: "Reaching the server…" }));
          await wait(1200);
          patch(id, (s) => ({ ...s, status: "connected", reason: undefined, lastUsedAt: Date.now() }));
        }}
        onRemove={(id) => setServers((all) => all.filter((s) => s.id !== id))}
        onTestServer={async (id): Promise<McpTestResult> => {
          await wait(1100);
          const s = servers.find((x) => x.id === id);
          return s?.status === "error" ? { ok: false, message: "Could not connect: connection refused." } : { ok: true, message: "Connected.", tools: s?.tools.length ?? 0 };
        }}
        onAdd={(d: McpDraft) => {
          const tools = ["read", "write"].map((access, i) => ({ name: i ? "update_record" : "list_records", description: i ? "Change a record." : "List the records it holds.", access: access as "read" | "write", enabled: true, requiresApproval: defaultToolMode({ access: access as "read" | "write" }) === "ask" }));
          setData("five");
          setServers((all) => [...all, { id: `srv-${all.length + 1}`, name: d.name, transport: d.transport, target: d.target.replace(/^https?:\/\//, ""), status: "connected", lastUsedAt: Date.now(), tools }]);
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              aria-label="Data"
              size="sm"
              value={data}
              onValueChange={(v) => setData(v as Data)}
              options={[
                { value: "five", label: "Five servers" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
