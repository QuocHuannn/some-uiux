"use client";
/** @flow slug="connect-your-agent" */

/**
 * Connect your agent: API keys settings (make a key, its secret shown once), MCP Servers (add a server, test it, save
 * it, pick what each tool may do), then a Tool Call Card with the agent's first call through it. Wire `onCreateKey`
 * and `onRevokeKey` to your key store, `onAddServer` and `onTestServer` to your MCP registry, `onToolChange` to the
 * agent's tool policy, and pass the first call the agent makes as `call` once it lands.
 * Steps and states: https://someuiux.ventrarocket.vn/flows/connect-your-agent
 */
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { Actor, Span } from "@/lib/some-uiux/types";
import { Button } from "@/components/ui/some-uiux/button";
import { ApiKeysSettings, type ApiKeyScope, type CreateKeyResult } from "@/components/ui/some-uiux/blocks/settings/settings-api-keys";
import type { ApiKey, KeyEnv, SettingsResult } from "@/components/ui/some-uiux/blocks/settings/settings-utils";
import { McpServers, type McpDraft, type McpServer, type McpTestResult, type McpTool } from "@/components/ui/some-uiux/mcp-servers/mcp-servers";
import { ToolCallCard } from "@/components/ui/some-uiux/tool-call-card/tool-call-card";

export type ConnectYourAgentStage = "key" | "server" | "call";

export interface ConnectYourAgentFlowProps {
  /** The account's API keys. Add the new one from `onCreateKey`; Next waits until there is at least one. */
  keys: ApiKey[];
  /** What a key may do, offered in the create form. */
  scopes: ApiKeyScope[];
  /** Environments the create form offers, e.g. ["live", "test"]. */
  environments?: KeyEnv[];
  /** Keys are still loading: skeleton rows, and Create waits. */
  keysLoading?: boolean;
  /** Makes the key. Resolve with the key and its secret, shown once with Copy. `signal` aborts on cancel. */
  onCreateKey: (input: { name: string; scopes: string[]; expiresInDays: number | null; environment?: KeyEnv }, signal: AbortSignal) => Promise<CreateKeyResult>;
  /** Revokes a key (held to confirm). */
  onRevokeKey: (id: string, signal: AbortSignal) => Promise<SettingsResult>;
  /** The agent's MCP servers. Add the saved one from `onAddServer`; Next waits until there is at least one. */
  servers: McpServer[];
  /** Saves the server the person added and tested. */
  onAddServer: (draft: McpDraft) => void | Promise<unknown>;
  /** Test connection in the Add server dialog. `signal` aborts when the dialog closes. */
  onTestServer?: (draft: McpDraft, signal?: AbortSignal) => Promise<McpTestResult>;
  /** Off, Ask first or Auto on one tool. */
  onToolChange?: (serverId: string, tool: McpTool, patch: { enabled?: boolean; requiresApproval?: boolean }) => void;
  /** The agent's first call through the new server. Leave it out while the flow waits for it; no outcome = running. */
  call?: Span;
  /** The agent and its tools, for names and icons on the call. */
  actors?: Actor[];
  /** Fixes the clock (screenshots, tests). */
  now?: number;
  /** Shows Retry when the first call failed. */
  onRetryCall?: (span: Span) => void;
  /** What waiting for the first call says, e.g. how to start the agent with the new key. */
  waiting?: ReactNode;
  /** Controlled stage. Leave it out and the flow keeps its own. */
  stage?: ConnectYourAgentStage;
  defaultStage?: ConnectYourAgentStage;
  onStageChange?: (stage: ConnectYourAgentStage) => void;
  className?: string;
}

const Spinner = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 flex-none animate-spin text-muted-foreground motion-reduce:animate-none">
    <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.6" />
    <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/** Make a key, add the server the agent should use, and see its first tool call land. */
export function ConnectYourAgentFlow({
  keys,
  scopes,
  environments,
  keysLoading,
  onCreateKey,
  onRevokeKey,
  servers,
  onAddServer,
  onTestServer,
  onToolChange,
  call,
  actors,
  now,
  onRetryCall,
  waiting = "Start the agent with the new key. Its first tool call shows here as it runs.",
  stage: stageProp,
  defaultStage = "key",
  onStageChange,
  className,
}: ConnectYourAgentFlowProps) {
  const [own, setOwn] = useState<ConnectYourAgentStage>(defaultStage);
  const stage = stageProp ?? own;
  const go = (s: ConnectYourAgentStage) => {
    setOwn(s);
    onStageChange?.(s);
  };
  const nav = "flex flex-wrap items-center justify-between gap-x-3 gap-y-2";

  if (stage === "key") {
    return (
      <div className={cn("flex min-w-0 flex-col gap-3", className)}>
        <ApiKeysSettings keys={keys} scopes={scopes} environments={environments} loading={keysLoading} onCreate={onCreateKey} onRevoke={onRevokeKey} now={now} />
        <div className={cn(nav, "justify-end")}>
          <Button variant="secondary" size="sm" disabled={keys.length === 0} onClick={() => go("server")}>
            Next: add a server
          </Button>
        </div>
      </div>
    );
  }

  if (stage === "server") {
    return (
      <div className={cn("flex min-w-0 flex-col gap-3", className)}>
        <McpServers
          servers={servers}
          title="MCP servers"
          description="Servers this agent can reach. Add one, test it, then save."
          onAdd={onAddServer}
          onTest={onTestServer}
          onToolChange={onToolChange}
          defaultExpanded={servers.slice(0, 1).map((s) => s.id)}
          now={now}
        />
        <div className={nav}>
          <Button variant="ghost" size="sm" onClick={() => go("key")}>
            Back
          </Button>
          <Button variant="secondary" size="sm" disabled={servers.length === 0} onClick={() => go("call")}>
            Next: first call
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      {call ? (
        <ToolCallCard variant="card" span={call} actors={actors} onRetry={onRetryCall} now={now} />
      ) : (
        <div role="status" className="flex items-start gap-3 rounded-xl border border-dashed bg-card px-4 py-5 text-[13px] text-muted-foreground">
          <Spinner />
          <p className="min-w-0 [overflow-wrap:anywhere]">
            <span className="font-medium text-foreground">Waiting for the first call.</span> {waiting}
          </p>
        </div>
      )}
      <div className={nav}>
        <Button variant="ghost" size="sm" onClick={() => go("server")}>
          Back to servers
        </Button>
      </div>
    </div>
  );
}

export default ConnectYourAgentFlow;
