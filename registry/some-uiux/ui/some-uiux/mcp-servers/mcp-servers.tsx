"use client";
/** @registry name="mcp-servers" type="ui" title="MCP servers" description="The MCP servers an agent can use and what each one may do: status in words with the full reason, tool counts, and Off, Ask or Auto for each tool. Add, test, reconnect and remove are callbacks." */

import { useEffect, useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { toolIcon } from "@/lib/some-uiux/icons/tool-icons";
import { initials } from "@/lib/some-uiux/status";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { AddServerDialog } from "./add-server-dialog";
import {
  STATUS_LABEL,
  lastUsed,
  modePatch,
  plural,
  simulateTest,
  testText,
  toolMode,
  toolSummary,
  type McpDraft,
  type McpServer,
  type McpStatus,
  type McpTestResult,
  type McpTool,
  type McpToolMode,
} from "./mcp-utils";

export * from "./mcp-utils";

export interface McpServersProps {
  servers: McpServer[];
  /** A tool's mode changed. Without it the controls are read-only. */
  onToolChange?: (serverId: string, tool: McpTool, patch: { enabled?: boolean; requiresApproval?: boolean }) => void;
  onServerEnabledChange?: (id: string, enabled: boolean) => void;
  /** Shows for needs-auth ("Authorize") and error, and in the row's menu. */
  onReconnect?: (id: string) => void;
  /** In the row's menu; asks to confirm first. */
  onRemove?: (id: string) => void;
  /** Adds Test connection to the row's menu. A resolved result shows under the status. */
  onTestServer?: (id: string) => void | Promise<McpTestResult | void>;
  /** Shows Add server. */
  onAdd?: (draft: McpDraft) => void | Promise<unknown>;
  /** Test connection in the Add server dialog. Default: simulateTest. */
  onTest?: (draft: McpDraft, signal?: AbortSignal) => Promise<McpTestResult>;
  /** Server ids open at first. */
  defaultExpanded?: string[];
  /** Fixes the clock for "Last used". */
  now?: number;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

const DOT: Record<McpStatus, string> = {
  connected: "bg-emerald-500",
  connecting: "bg-sky-500 animate-pulse motion-reduce:animate-none",
  "needs-auth": "bg-amber-500",
  error: "bg-red-500",
  disabled: "bg-neutral-400 dark:bg-neutral-600",
};

const Chevron = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-4 flex-none text-muted-foreground transition-transform duration-(--su-dur-fast)", open && "rotate-90")}>
    <path d="M6 3.5L10.5 8 6 12.5" />
  </svg>
);
const Dots = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <circle cx="3.5" cy="8" r="1.1" />
    <circle cx="8" cy="8" r="1.1" />
    <circle cx="12.5" cy="8" r="1.1" />
  </svg>
);
const PlusIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);

function Logo({ server }: { server: McpServer }) {
  const icon = server.icon ?? toolIcon(server.name);
  return (
    <span className="mr-1.5 grid size-[30px] flex-none place-items-center rounded-lg border bg-card text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
      {icon ? <span className="grid size-[22px] place-items-center [&>svg]:size-full [&_svg]:size-full">{icon}</span> : <span className="text-[11px] font-semibold">{initials(server.name)}</span>}
    </span>
  );
}

const MODES: { value: McpToolMode; label: string }[] = [
  { value: "off", label: "Off" },
  { value: "ask", label: "Ask" },
  { value: "auto", label: "Auto" },
];

const TOOL_COLS = "grid grid-cols-[minmax(0,216px)_minmax(0,1fr)_auto] items-center gap-x-4";

function ToolRows({ server, onToolChange, off }: { server: McpServer; onToolChange?: McpServersProps["onToolChange"]; off: boolean }) {
  const sum = toolSummary(server.tools);
  const parts = [plural(sum.total, "tool")];
  if (sum.write) parts.push(`${sum.write} write`);
  if (sum.ask) parts.push(`${sum.ask} ask first`);
  if (sum.off) parts.push(`${sum.off} off`);
  return (
    <div className={cn("pb-[5px] pl-[89px] pr-5 pt-[11px]", off && "opacity-60")}>
      <div className={cn(TOOL_COLS, "pb-2.5 text-[12px] text-muted-foreground")}>
        <span className="col-span-2">{parts.join(" · ")}</span>
        <span className="w-[135px] text-center">Permission</span>
      </div>
      <ul>
        {server.tools.map((t) => (
          <li key={t.name} className={cn(TOOL_COLS, "border-t py-2.5")}>
            <span className="flex min-w-0 items-baseline gap-2">
              <code className={cn("truncate font-mono text-[13px]", !t.enabled && "text-muted-foreground")}>{t.name}</code>
              <span className={cn("flex-none text-[12px]", t.access === "write" ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>{t.access === "write" ? "Write" : "Read"}</span>
            </span>
            <span className="min-w-0 pr-2 text-[13px] leading-normal text-muted-foreground">{t.description}</span>
            <SegmentedControl
              aria-label={`Permission for ${t.name} on ${server.name}`}
              size="sm"
              value={toolMode(t)}
              disabled={!onToolChange || off}
              onValueChange={(m) => onToolChange?.(server.id, t, modePatch(m as McpToolMode))}
              options={MODES}
              className="w-[135px] [&>*]:flex-1"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function ServerRow({
  server,
  open,
  onToggle,
  now,
  props,
}: {
  server: McpServer;
  open: boolean;
  onToggle: () => void;
  now: number | null;
  props: McpServersProps;
}) {
  const { onToolChange, onServerEnabledChange, onReconnect, onRemove, onTestServer } = props;
  const panel = useId();
  const [result, setResult] = useState<McpTestResult | null>(null);
  const [testing, setTesting] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const off = server.status === "disabled";
  const canReconnect = !!onReconnect && (server.status === "needs-auth" || server.status === "error");
  const runTest = async () => {
    setResult(null);
    setTesting(true);
    try {
      const r = await onTestServer?.(server.id);
      if (r) setResult(r);
    } catch (e) {
      setResult({ ok: false, message: (e as Error).message || "Could not reach the server." });
    } finally {
      setTesting(false);
    }
  };

  const items: ({ section: string } & MenuItem)[] = [];
  if (onTestServer) items.push({ section: "a", id: "test", label: "Test connection" });
  if (onReconnect) items.push({ section: "a", id: "reconnect", label: "Reconnect" });
  if (onRemove) items.push({ section: "b", id: "remove", label: "Remove server", danger: true });
  const sections = ["a", "b"].map((s) => ({ id: s, items: items.filter((i) => i.section === s) })).filter((s) => s.items.length);

  const line2 =
    testing ? <span className="text-muted-foreground">Testing connection…</span>
    : result ? <span className={result.ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}>{testText(result)}</span>
    : server.status === "connected" ? (now === null ? "" : lastUsed(server.lastUsedAt, now))
    : server.status === "disabled" ? (server.reason ?? "Turned off.")
    : server.status === "connecting" ? (server.reason ?? "Reaching the server…")
    : server.reason?.split(/(?<=\.)\s+/).map((part) => <span key={part}>{part}</span>);

  return (
    <li className={cn("border-t first:border-t-0", off && "bg-muted/30")}>
      <div className="flex items-center gap-3 min-h-[69.5px] px-5 pt-[12.5px] pb-[14.25px]">
        <button type="button" aria-expanded={open} aria-controls={panel} onClick={onToggle} className="group/row flex w-[26%] min-w-[140px] flex-none cursor-pointer items-start gap-2 rounded-md text-left outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
          <span className="mt-1.5 flex-none">
            <Chevron open={open} />
          </span>
          <Logo server={server} />
          <span className="min-w-0 flex-1 pr-1.5">
            <span className={cn("block truncate text-[14px] font-medium leading-5", off && "text-muted-foreground")}>{server.name}</span>
            <span className="mt-1 flex min-w-0 gap-2 text-[12px] leading-4 text-muted-foreground">
              <span className="flex-none">{server.transport === "http" ? "HTTP" : "stdio"}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{server.target}</span>
            </span>
            <span className="sr-only">{open ? "Hide tools" : "Show tools"}</span>
          </span>
        </button>
        <div className="w-[34.5%] min-w-[150px] flex-none text-[13px]">
          <div className="flex items-center gap-1.5 leading-5">
            <span aria-hidden="true" className={cn("size-2 flex-none rounded-full", DOT[server.status])} />
            <span className={cn("font-medium", off && "text-muted-foreground")}>{STATUS_LABEL[server.status]}</span>
            {(!open || server.status !== "connected") && server.tools.length > 0 && <span className="text-muted-foreground">· {plural(server.tools.length, "tool")}</span>}
          </div>
          {line2 && (
            <p role={result ? "status" : undefined} className="mt-[2.5px] max-w-[213px] text-[12.5px] leading-[18px] text-muted-foreground [&>span]:block">
              {line2}
            </p>
          )}
        </div>
        <div className="ml-auto flex flex-none items-center gap-4">
          {canReconnect && (
            <Button size="sm" variant={server.status === "needs-auth" ? "primary" : "secondary"} aria-label={`${server.status === "needs-auth" ? "Authorize" : "Reconnect"} ${server.name}`} onClick={() => onReconnect?.(server.id)}>
              {server.status === "needs-auth" ? "Authorize" : "Reconnect"}
            </Button>
          )}
          {onServerEnabledChange && <Switch checked={!off} onCheckedChange={(v) => onServerEnabledChange(server.id, v)} aria-label={`${server.name} enabled`} />}
          {sections.length > 0 ? (
            <Menu
              aria-label={`Actions for ${server.name}`}
              align="end"
              trigger={<Button variant="ghost" size="sm" aria-label={`More actions for ${server.name}`} icon={<Dots />} className="ml-1 text-muted-foreground" />}
              items={sections}
              onSelect={(it) => {
                if (it.id === "test") void runTest();
                else if (it.id === "reconnect") onReconnect?.(server.id);
                else if (it.id === "remove") setConfirm(true);
              }}
            />
          ) : (
            <span className="w-8" />
          )}
        </div>
      </div>
      <div id={panel} className="su-m-fold" data-open={open} role="region" aria-label={`${server.name} tools`} inert={!open}>
        <div>{server.tools.length > 0 ? <ToolRows server={server} onToolChange={onToolChange} off={off} /> : <p className="pb-4 pl-[89px] text-[13px] text-muted-foreground">No tools reported yet.</p>}</div>
      </div>
      {onRemove && (
        <Dialog
          open={confirm}
          onOpenChange={setConfirm}
          size="sm"
          title={`Remove ${server.name}?`}
          description="The agent loses these tools straight away. You can add the server again later."
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirm(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  setConfirm(false);
                  onRemove(server.id);
                }}
              >
                Remove
              </Button>
            </>
          }
        />
      )}
    </li>
  );
}

/** The MCP servers an agent can use, and what each may do. Add, test, reconnect and remove are your callbacks. */
export function McpServers(props: McpServersProps) {
  const { servers, defaultExpanded, now, title = "MCP servers", description = "Tools your agent can reach. Turn single tools off, or make them ask first.", onAdd, onTest = simulateTest, className } = props;
  const [expanded, setExpanded] = useState<string[]>(defaultExpanded ?? []);
  const [adding, setAdding] = useState(false);
  const [clock, setClock] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    if (now === undefined) setClock(Date.now());
  }, [now]);
  const at = now ?? clock;
  const titleId = useId();

  const connected = servers.filter((s) => s.status === "connected").length;
  const attention = servers.filter((s) => s.status === "needs-auth" || s.status === "error").length;
  const toolsOn = servers.reduce((n, s) => n + (s.status === "disabled" ? 0 : s.tools.filter((t) => t.enabled).length), 0);

  return (
    <section role="region" aria-labelledby={titleId} className={cn("overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <MotionStyle />
      <header className="px-5 pb-[15px] pt-[15px]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 id={titleId} className="text-[15px] font-semibold leading-6 tracking-tight">
              {title}
            </h3>
            <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{description}</p>
          </div>
          {onAdd && (
            <Button variant="secondary" size="sm" icon={<PlusIcon />} onClick={() => setAdding(true)} className="flex-none">
              Add server
            </Button>
          )}
        </div>
        {servers.length > 0 && (
          <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[13px] text-muted-foreground">
            <span>
              {connected} of {servers.length} connected
            </span>
            {attention > 0 && <span className="text-amber-700 dark:text-amber-400">{attention} need attention</span>}
            <span>{toolsOn} tools on</span>
          </p>
        )}
      </header>
      {servers.length > 0 ? (
        <ul className="border-t">
          {servers.map((s) => (
            <ServerRow key={s.id} server={s} open={expanded.includes(s.id)} onToggle={() => setExpanded((e) => (e.includes(s.id) ? e.filter((x) => x !== s.id) : [...e, s.id]))} now={at} props={props} />
          ))}
        </ul>
      ) : (
        <div className="border-t px-5 py-10 text-center">
          <p className="text-[14px] font-medium">No MCP servers yet</p>
          <p className="mx-auto mt-1 max-w-xs text-[13px] text-muted-foreground">Connect one and its tools show up here, each with Off, Ask or Auto.</p>
          {onAdd && (
            <Button variant="secondary" size="sm" icon={<PlusIcon />} className="mt-4" onClick={() => setAdding(true)}>
              Add server
            </Button>
          )}
        </div>
      )}
      {onAdd && <AddServerDialog open={adding} onOpenChange={setAdding} onAdd={onAdd} onTest={onTest} />}
    </section>
  );
}

export default McpServers;
