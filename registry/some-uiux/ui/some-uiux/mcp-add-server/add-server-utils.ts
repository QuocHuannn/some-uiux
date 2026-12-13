/** @registry part-of="mcp-add-server" */
// Original some-uiux code. The pasted-config shape ({ "mcpServers": { name: { url, headers } | { command, args, env } } })
// is the common MCP client config format.

import { defaultToolMode, draftProblems as baseProblems, type McpDraft, type McpKeyValue, type McpTool } from "@/components/ui/some-uiux/mcp-servers/mcp-utils";

export type McpAuth = "none" | "header" | "oauth";

/** What the form holds: the Add server draft from mcp-servers, plus how the remote server signs in. */
export interface McpServerDraft extends McpDraft {
  auth: McpAuth;
}

/** A tool the server listed during the check, with its arguments for the preview. */
export interface DiscoveredTool extends Omit<McpTool, "enabled" | "requiresApproval"> {
  params?: { name: string; type: string; required?: boolean }[];
}

export type LogLevel = "info" | "ok" | "warn" | "error";
export interface LogLine {
  /** Milliseconds since the check started. */
  at: number;
  level: LogLevel;
  text: string;
}

export interface ConnectResult {
  tools: DiscoveredTool[];
  /** What the server calls itself, and its version: shown above the tools. */
  serverInfo?: { name: string; version?: string };
}

/** Runs the check: connect, sign in if needed, list tools. Calls `log` for every step; rejects with a readable message. */
export type McpConnect = (draft: McpServerDraft, io: { signal: AbortSignal; log: (level: LogLevel, text: string) => void }) => Promise<ConnectResult>;

/** What onAdd gets: the draft and every tool with its chosen mode. */
export interface McpNewServer {
  draft: McpServerDraft;
  tools: McpTool[];
  serverInfo?: ConnectResult["serverInfo"];
}

export const emptyDraft = (): McpServerDraft => ({ name: "", transport: "http", target: "", entries: [{ key: "", value: "" }], auth: "none" });

/** Problems with the draft, keyed like mcp-servers' draftProblems. Header auth needs a header; other auth ignores entries on http. */
export function serverDraftProblems(d: McpServerDraft) {
  const base = baseProblems(d.transport === "http" && d.auth !== "header" ? { ...d, entries: [] } : d);
  const header = d.transport === "http" && d.auth === "header" && !d.entries.some((e) => e.key.trim() && e.value.trim()) ? "Add the header the server expects, like Authorization." : undefined;
  return { ...base, header };
}

/**
 * The draft as it is handed to onConnect and onAdd: trimmed, empty rows dropped, and headers removed unless sign-in is
 * Header (rows typed under Header stay in the form but are never sent once another sign-in is picked).
 */
export function cleanDraft(d: McpServerDraft): McpServerDraft {
  const keepEntries = d.transport === "stdio" || d.auth === "header";
  return { ...d, name: d.name.trim(), target: d.target.trim(), entries: keepEntries ? d.entries.filter((e) => e.key.trim() || e.value.trim()) : [] };
}

/** One command-line argument as a shell would need it: quoted when it holds spaces, quotes or shell characters. */
export function shellArg(arg: string): string {
  if (arg && !/[\s"'`$&|;<>(){}*?!#~\\]/.test(arg)) return arg;
  return `'${arg.replace(/'/g, `'\\''`)}'`;
}

/** The tools as they start out: write tools at Ask, read tools at Auto. */
export function withDefaults(tools: DiscoveredTool[]): McpTool[] {
  return tools.map((t) => ({ name: t.name, description: t.description, access: t.access, enabled: true, requiresApproval: defaultToolMode(t) === "ask" }));
}

const record = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const pairs = (v: unknown): McpKeyValue[] => (record(v) ? Object.entries(v).map(([key, value]) => ({ key, value: String(value) })) : []);

/** Reads a pasted client config: the first server under "mcpServers" (or a bare server object). Returns the draft or why it cannot. */
export function parseConfig(text: string): { draft?: McpServerDraft; problem?: string } {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { problem: "That is not valid JSON. Check for a missing comma or quote." };
  }
  if (!record(json)) return { problem: "Paste a JSON object." };
  const servers = record(json.mcpServers) ? json.mcpServers : null;
  const [name, server] = servers ? (Object.entries(servers)[0] ?? []) : ["", json];
  if (!record(server)) return { problem: servers ? "mcpServers is empty." : "Expected an object with url or command." };
  if (typeof server.url === "string") {
    const headers = pairs(server.headers);
    return { draft: { name: name ?? "", transport: "http", target: server.url, entries: headers.length ? headers : [{ key: "", value: "" }], auth: headers.length ? "header" : "none" } };
  }
  if (typeof server.command === "string") {
    const args = Array.isArray(server.args) ? server.args.map(String) : [];
    const env = pairs(server.env);
    return { draft: { name: name ?? "", transport: "stdio", target: [server.command, ...args.map(shellArg)].join(" "), entries: env.length ? env : [{ key: "", value: "" }], auth: "none" } };
  }
  return { problem: "The server needs a url (remote) or a command (local)." };
}

const POOL: DiscoveredTool[] = [
  { name: "search_issues", access: "read", description: "Search issues by text, label, assignee or state. Returns the 50 most recent matches.", params: [{ name: "query", type: "string", required: true }, { name: "state", type: "open | closed" }] },
  { name: "get_issue", access: "read", description: "Read one issue with its comments and linked pull requests.", params: [{ name: "id", type: "number", required: true }] },
  { name: "create_issue", access: "write", description: "Open a new issue with a title, body and labels.", params: [{ name: "title", type: "string", required: true }, { name: "body", type: "string" }, { name: "labels", type: "string[]" }] },
  { name: "add_comment", access: "write", description: "Post a comment on an issue or pull request as the connected account.", params: [{ name: "id", type: "number", required: true }, { name: "body", type: "string", required: true }] },
  { name: "list_projects", access: "read", description: "List the projects the account can see.", params: [] },
  { name: "update_status", access: "write", description: "Move an issue to another column or state. Watchers are notified.", params: [{ name: "id", type: "number", required: true }, { name: "status", type: "string", required: true }] },
  { name: "query_metrics", access: "read", description: "Run a read-only metrics query over the last 30 days and return rows as JSON. Large results are cut at 1,000 rows; ask for a narrower range when that happens.", params: [{ name: "sql", type: "string", required: true }, { name: "limit", type: "number" }] },
  { name: "delete_branch", access: "write", description: "Delete a branch. Protected branches are refused.", params: [{ name: "name", type: "string", required: true }] },
];

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException("Aborted", "AbortError"));
    const onAbort = () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    };
    const t = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal.addEventListener("abort", onAbort, { once: true });
  });

/** The default check: a believable simulation (about two seconds) so a demo needs no server. A target containing "fail" fails. */
export const simulateConnect: McpConnect = async (draft, { signal, log }) => {
  const http = draft.transport === "http";
  log("info", http ? `Connecting to ${draft.target}` : `Starting ${draft.target.split(" ")[0] ?? "command"}`);
  await sleep(450, signal);
  if (/fail/i.test(draft.target)) {
    log("error", http ? "Connection refused after 3 tries (HTTP 502)." : "The command exited with code 1 before it spoke MCP.");
    throw new Error(http ? "The server did not answer. Check the URL, or that it is running." : "The command did not start. Run it in a terminal to see the error.");
  }
  log("ok", http ? "Reached the server over streamable HTTP" : "Process started, reading stdout");
  if (http && draft.auth === "oauth") {
    await sleep(400, signal);
    log("warn", "The server asks you to sign in");
    await sleep(700, signal);
    log("ok", "Signed in as mira@northwind.example");
  } else if (http && draft.auth === "header") {
    log("info", `Sending ${draft.entries.filter((e) => e.key.trim()).map((e) => e.key.trim()).join(", ") || "headers"}`);
  }
  await sleep(400, signal);
  log("ok", "Handshake done, protocol 2025-06-18");
  await sleep(350, signal);
  let h = 0;
  for (const c of draft.target) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const tools = POOL.filter((_, i) => (h >> i) % 5 !== 0);
  log("ok", `Listed ${tools.length} tools`);
  return { tools, serverInfo: { name: draft.name.trim() || "Server", version: `1.${h % 9}.${h % 4}` } };
};
