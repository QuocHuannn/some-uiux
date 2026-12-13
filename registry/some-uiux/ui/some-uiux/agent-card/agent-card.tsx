"use client";
/** @registry name="agent-card" type="ui" title="Agent Card" description="A remote agent you can connect to, from its agent card: name, provider and version, what it can do as skills with examples, capabilities, auth and modes, its endpoint to copy, and Connect with connecting, connected and failed states." */
// Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/agent-card.tsx @37792a4.

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";

export interface AgentSkill {
  /** Default: the name. */
  id?: string;
  name: string;
  description?: string;
  tags?: string[];
  /** Prompts that use the skill. */
  examples?: string[];
}

export interface AgentCardData {
  name: string;
  description?: string;
  provider?: string;
  version?: string;
  /** The endpoint the agent answers on. */
  url?: string;
  model?: string;
  skills?: AgentSkill[];
  capabilities?: { streaming?: boolean; pushNotifications?: boolean; stateHistory?: boolean };
  /** Auth schemes it accepts, e.g. "Bearer token", "OAuth 2.0". */
  auth?: string[];
  inputModes?: string[];
  outputModes?: string[];
}

export type AgentConnection = "disconnected" | "connecting" | "connected" | "error";

export interface AgentCardProps {
  agent: AgentCardData;
  /** Default "disconnected". */
  status?: AgentConnection;
  /** Why connecting failed, shown with Retry. */
  error?: string;
  onConnect?: () => void;
  onDisconnect?: () => void;
  /** Avatar content in place of the monogram. */
  icon?: ReactNode;
  /** Skills shown before "Show all". Default 3. */
  skillsShown?: number;
  className?: string;
}

const STATUS: Record<AgentConnection, { label: string; dot: string; text: string }> = {
  disconnected: { label: "Not connected", dot: "bg-muted-foreground/50", text: "text-muted-foreground" },
  connecting: { label: "Connecting", dot: "bg-sky-500 animate-pulse motion-reduce:animate-none", text: "text-foreground" },
  connected: { label: "Connected", dot: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-400" },
  error: { label: "Failed to connect", dot: "bg-red-500", text: "text-red-700 dark:text-red-400" },
};

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const CheckGlyph = () => (
  <svg {...S} className="size-3.5">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const DashGlyph = () => (
  <svg {...S} className="size-3.5">
    <path d="M4.5 8h7" />
  </svg>
);
const CopyGlyph = () => (
  <svg {...S} className="size-3.5">
    <rect x="5.25" y="5.25" width="8" height="8" rx="1.75" />
    <path d="M10.75 5.25V4A1.75 1.75 0 0 0 9 2.25H4A1.75 1.75 0 0 0 2.25 4v5A1.75 1.75 0 0 0 4 10.75h1.25" />
  </svg>
);

const CAPS: [keyof NonNullable<AgentCardData["capabilities"]>, string][] = [
  ["streaming", "Streaming"],
  ["pushNotifications", "Push notifications"],
  ["stateHistory", "State history"],
];

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-[11.5px] text-muted-foreground">{label}</dt>
      <dd className="m-0 min-w-0 text-[12.5px] text-foreground">{children}</dd>
    </div>
  );
}

/** A remote agent's card with Connect. The block holds no connection; pass the status back from your client. */
export function AgentCard({ agent, status = "disconnected", error, onConnect, onDisconnect, icon, skillsShown = 3, className }: AgentCardProps) {
  const skills = agent.skills ?? [];
  const [all, setAll] = useState(false);
  const shown = all ? skills : skills.slice(0, skillsShown);
  const skillsId = useId();
  const st = STATUS[status];
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const caps = CAPS.filter(([k]) => agent.capabilities?.[k] !== undefined);
  const modes = [agent.inputModes?.length ? `In: ${agent.inputModes.join(", ")}` : null, agent.outputModes?.length ? `Out: ${agent.outputModes.join(", ")}` : null].filter(Boolean) as string[];

  return (
    <article data-slot="agent-card" aria-label={`${agent.name}, ${st.label.toLowerCase()}`} className={cn("@container flex min-w-0 flex-col overflow-hidden rounded-[14px] border border-border bg-card text-card-foreground", className)}>
      <div className="flex flex-col gap-3.5 px-4 pt-4 pb-3.5">
        <div className="flex items-start gap-3">
          <Avatar size="lg" label={agent.name} icon={icon} decorative />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
              <h3 className="m-0 min-w-0 text-[14.5px] leading-snug font-semibold break-words">{agent.name}</h3>
              {agent.version && <span className="font-mono text-[12px] text-muted-foreground">v{agent.version.replace(/^v/, "")}</span>}
            </div>
            {agent.provider && <p className="m-0 truncate text-[12.5px] text-muted-foreground">{agent.provider}</p>}
            <p className={cn("m-0 mt-1 flex items-center gap-1.5 text-[12px] font-medium", st.text)}>
              <span aria-hidden="true" className={cn("size-1.5 flex-none rounded-full", st.dot)} />
              {st.label}
            </p>
          </div>
        </div>
        {agent.description && <p className="m-0 text-[13px] leading-[1.55] text-muted-foreground">{agent.description}</p>}

        {skills.length > 0 && (
          <div className="flex flex-col gap-2">
            <h4 className="m-0 text-[12px] font-medium text-muted-foreground">
              {skills.length} {skills.length === 1 ? "skill" : "skills"}
            </h4>
            <ul id={skillsId} className="m-0 flex list-none flex-col gap-2 p-0">
              {shown.map((s) => (
                <li key={s.id ?? s.name} className="rounded-[10px] bg-foreground/[0.03] px-3 py-2.5 dark:bg-foreground/[0.05]">
                  <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[13px] font-medium text-foreground">{s.name}</span>
                    {s.tags?.map((t) => (
                      <span key={t} className="rounded-full border border-border px-1.5 text-[11px] leading-[18px] text-muted-foreground">
                        {t}
                      </span>
                    ))}
                  </div>
                  {s.description && <p className="m-0 mt-0.5 text-[12.5px] leading-snug text-muted-foreground">{s.description}</p>}
                  {s.examples?.length ? (
                    <p className="m-0 mt-1.5 text-[12.5px] leading-snug text-foreground/80">
                      <span className="sr-only">Example: </span>
                      <span aria-hidden="true" className="text-muted-foreground">“</span>
                      {s.examples[0]}
                      <span aria-hidden="true" className="text-muted-foreground">”</span>
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
            {skills.length > skillsShown && (
              <button type="button" aria-expanded={all} aria-controls={skillsId} onClick={() => setAll(!all)} className={cn("self-start rounded-[6px] text-[12.5px] font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline", focusRing)}>
                {all ? "Show fewer" : `Show all ${skills.length} skills`}
              </button>
            )}
          </div>
        )}

        {(caps.length > 0 || agent.auth?.length || modes.length || agent.model) && (
          <dl className="m-0 grid grid-cols-1 gap-x-4 gap-y-2.5 @[26rem]:grid-cols-2">
            {caps.length > 0 && (
              <Fact label="Capabilities">
                <ul className="m-0 flex list-none flex-wrap gap-x-3 gap-y-0.5 p-0">
                  {caps.map(([k, label]) => {
                    const on = !!agent.capabilities?.[k];
                    return (
                      <li key={k} className={cn("inline-flex items-center gap-1", !on && "text-muted-foreground")}>
                        <span className={on ? "text-emerald-700 dark:text-emerald-400" : undefined}>{on ? <CheckGlyph /> : <DashGlyph />}</span>
                        {label}
                        <span className="sr-only">{on ? ", supported" : ", not supported"}</span>
                      </li>
                    );
                  })}
                </ul>
              </Fact>
            )}
            {agent.auth?.length ? <Fact label="Auth">{agent.auth.join(", ")}</Fact> : null}
            {agent.model && (
              <Fact label="Model">
                <span className="font-mono text-[12px]">{agent.model}</span>
              </Fact>
            )}
            {modes.length > 0 && <Fact label="Modes">{modes.join(" · ")}</Fact>}
          </dl>
        )}
      </div>

      <div className="mt-auto flex flex-col gap-2.5 border-t border-border bg-muted/30 px-4 py-3">
        {agent.url && (
          <div className="flex min-w-0 items-center gap-1">
            <code className="min-w-0 flex-1 truncate font-mono text-[12px] text-muted-foreground" title={agent.url}>
              {agent.url}
            </code>
            <button
              type="button"
              onClick={async () => {
                try {
                  await writeClipboard(agent.url!);
                } catch {
                  return;
                }
                setCopied(true);
                clearTimeout(timer.current);
                timer.current = setTimeout(() => setCopied(false), 1600);
              }}
              aria-label={copied ? "Copied to clipboard" : "Copy endpoint"}
              className={cn("inline-flex size-7 flex-none cursor-pointer items-center justify-center rounded-[7px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.06] hover:text-foreground pointer-coarse:size-9", focusRing)}
            >
              {copied ? <CheckGlyph /> : <CopyGlyph />}
            </button>
          </div>
        )}
        {status === "error" && error && (
          <p role="alert" className="m-0 text-[12.5px] leading-snug text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
        {(onConnect || onDisconnect) && (
          <div className="flex items-center gap-2">
            {status === "connected" ? (
              onDisconnect && (
                <Button size="sm" variant="secondary" className="w-full" onClick={onDisconnect}>
                  Disconnect
                </Button>
              )
            ) : (
              onConnect && (
                <Button size="sm" className="w-full" loading={status === "connecting"} disabled={status === "connecting"} onClick={onConnect}>
                  {status === "connecting" ? "Connecting…" : status === "error" ? "Retry" : "Connect"}
                </Button>
              )
            )}
          </div>
        )}
      </div>
      {/* The failure itself is spoken by the alert above; these two only say what has no other voice. */}
      <span role="status" aria-live="polite" className="sr-only">
        {status === "connected" ? `Connected to ${agent.name}` : status === "error" && !error ? `Could not connect to ${agent.name}` : ""}
      </span>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? "Endpoint copied to clipboard" : ""}
      </span>
    </article>
  );
}
