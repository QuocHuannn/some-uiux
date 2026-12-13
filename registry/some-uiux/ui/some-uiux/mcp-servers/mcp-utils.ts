/** @registry part-of="mcp-servers" */
import type { ReactNode } from "react";

export type McpStatus = "connected" | "connecting" | "needs-auth" | "error" | "disabled";
export type McpTransport = "http" | "stdio";
export type McpToolMode = "off" | "ask" | "auto";

export interface McpTool {
  name: string;
  description?: string;
  access: "read" | "write";
  enabled: boolean;
  requiresApproval: boolean;
}

export interface McpServer {
  id: string;
  name: string;
  transport: McpTransport;
  /** URL (http) or command (stdio). */
  target: string;
  status: McpStatus;
  /** Why it is in needs-auth / error / disabled; shown in full under the status. */
  reason?: string;
  tools: McpTool[];
  /** Epoch ms. */
  lastUsedAt?: number;
  /** Replaces the logo picked from the name. */
  icon?: ReactNode;
}

export interface McpKeyValue {
  key: string;
  value: string;
}

/** What the Add server dialog hands over. `entries` are headers (http) or environment variables (stdio). */
export interface McpDraft {
  name: string;
  transport: McpTransport;
  target: string;
  entries: McpKeyValue[];
}

export interface McpTestResult {
  ok: boolean;
  message: string;
  tools?: number;
}

export const STATUS_LABEL: Record<McpStatus, string> = {
  connected: "Connected",
  connecting: "Connecting",
  "needs-auth": "Needs auth",
  error: "Error",
  disabled: "Disabled",
};

/** A tool's mode: Off, Ask first, or Auto. */
export const toolMode = (t: Pick<McpTool, "enabled" | "requiresApproval">): McpToolMode => (!t.enabled ? "off" : t.requiresApproval ? "ask" : "auto");

/** What onToolChange gets for a mode: Off sends { enabled: false }, Ask and Auto send { enabled: true, requiresApproval }. */
export const modePatch = (mode: McpToolMode): { enabled: boolean; requiresApproval?: boolean } => (mode === "off" ? { enabled: false } : { enabled: true, requiresApproval: mode === "ask" });

/** Where a new tool should start: write tools at Ask, read tools at Auto. */
export const defaultToolMode = (t: Pick<McpTool, "access">): McpToolMode => (t.access === "write" ? "ask" : "auto");

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function toolSummary(tools: McpTool[]) {
  const on = tools.filter((t) => t.enabled);
  return {
    total: tools.length,
    on: on.length,
    write: on.filter((t) => t.access === "write").length,
    ask: on.filter((t) => t.requiresApproval).length,
    off: tools.length - on.length,
  };
}

export function lastUsed(at: number | undefined, now: number): string | undefined {
  if (at === undefined) return undefined;
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 60) return "Last used just now";
  const m = Math.round(s / 60);
  if (m < 60) return `Last used ${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `Last used ${h} h ago`;
  return `Last used ${Math.round(h / 24)} d ago`;
}

/** A value is a placeholder when it names a variable: `${FORGE_TOKEN}` or `Bearer ${API_TOKEN}`. */
const PLACEHOLDER = /\$\{[A-Za-z_][A-Za-z0-9_]*\}/;
export const isPlaceholder = (value: string) => PLACEHOLDER.test(value) && !/[A-Za-z0-9_\-.]{12,}/.test(value.replace(/\$\{[^}]*\}/g, ""));

/** Why a header or env value is refused, or undefined when it is fine. Pasted secrets are not accepted. */
export function secretProblem(value: string): string | undefined {
  if (!value.trim()) return undefined;
  return isPlaceholder(value) ? undefined : "Use a placeholder like ${FORGE_TOKEN}, not the secret itself.";
}

export function draftProblems(d: McpDraft): { name?: string; target?: string; entries: (string | undefined)[] } {
  const target = d.target.trim();
  let targetError: string | undefined;
  if (!target) targetError = d.transport === "http" ? "Enter the server URL." : "Enter the command to run.";
  else if (d.transport === "http" && !/^https?:\/\/[^\s/]+/i.test(target)) targetError = "Start with http:// or https://.";
  return { name: d.name.trim() ? undefined : "Give it a name.", target: targetError, entries: d.entries.map((e) => secretProblem(e.value)) };
}

/** The default Test connection: a believable simulation (about a second), so a demo needs no backend. */
export function simulateTest(draft: McpDraft, signal?: AbortSignal): Promise<McpTestResult> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const problems = draftProblems(draft);
      if (problems.target) return resolve({ ok: false, message: problems.target });
      if (problems.entries.some(Boolean)) return resolve({ ok: false, message: "A header or variable holds a secret. Use a placeholder." });
      let h = 0;
      for (const c of draft.target) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      resolve({ ok: true, message: "Connected.", tools: 3 + (h % 9) });
    }, 900);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
}

export const testText = (r: McpTestResult) => (r.ok && r.tools !== undefined ? `${r.message} Found ${plural(r.tools, "tool")}.` : r.message);
