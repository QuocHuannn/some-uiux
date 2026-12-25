"use client";
/** @registry name="autonomy-dial" type="ui" title="Autonomy & Permissions" description="Decide how much an agent may do on its own, per tool (AutonomyDial), and answer its requests with the exact command, the risk and how long your answer holds (PermissionRequest)." */

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { tokenize } from "@/components/ui/some-uiux/code-block/code-block-utils";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { toolIcon } from "@/lib/some-uiux/icons/tool-icons";
import { cn } from "@/lib/some-uiux/utils";

export type AutonomyLevel = "ask" | "risky" | "auto";
export type ToolAutonomy = "inherit" | "ask" | "auto";
export type Risk = "low" | "medium" | "high";
export type PermissionScope = "once" | "session" | "always";
export type PermissionDecision = "allow" | "deny";

export interface AutonomyTool {
  id: string;
  label: string;
  icon?: ReactNode;
  risk?: Risk;
  /** Override: `inherit` (Default) follows the dial. */
  autonomy?: ToolAutonomy;
  description?: string;
}

export interface AutonomyCopy {
  label?: string;
  explain?: ReactNode;
}

const LEVELS: AutonomyLevel[] = ["ask", "risky", "auto"];
const DEFAULT_COPY: Record<AutonomyLevel, { label: string; explain: ReactNode }> = {
  ask: { label: "Ask every time", explain: "The agent stops before every tool call and waits for you to allow it." },
  risky: { label: "Ask for risky", explain: "Reading and low-risk tools run on their own. Anything that writes, spends money or reaches outside asks first." },
  auto: { label: "Auto", explain: "Every tool runs without asking. You can still pause or stop the run at any time." },
};
const LEVEL_TEXT: Record<AutonomyLevel, string> = {
  ask: "text-emerald-700 dark:text-emerald-400",
  risky: "text-[color:var(--su-accent,var(--primary))]",
  auto: "text-amber-700 dark:text-amber-400",
};
const GAUGE: Record<AutonomyLevel, { fill: number; deg: number }> = { ask: { fill: 1 / 3, deg: 30 }, risky: { fill: 2 / 3, deg: 90 }, auto: { fill: 1, deg: 150 } };

const RISK_LABEL: Record<Risk, string> = { low: "Low risk", medium: "Medium risk", high: "High risk" };
const RISK_PILL: Record<Risk, string> = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  high: "bg-red-500/10 text-red-700 dark:text-red-400",
};

/** Whether a tool stops to ask, given the dial and its own override. */
export function asksFirst(level: AutonomyLevel, risk: Risk | undefined, override: ToolAutonomy | undefined): boolean {
  if (override === "ask") return true;
  if (override === "auto") return false;
  if (level === "ask") return true;
  if (level === "auto") return false;
  return (risk ?? "medium") !== "low";
}

export interface AutonomyDialProps {
  value?: AutonomyLevel;
  defaultValue?: AutonomyLevel;
  onValueChange?: (value: AutonomyLevel) => void;
  tools?: AutonomyTool[];
  onToolChange?: (id: string, autonomy: ToolAutonomy) => void;
  copy?: Partial<Record<AutonomyLevel, AutonomyCopy>>;
  title?: string;
  className?: string;
}

function Gauge({ level }: { level: AutonomyLevel }) {
  const g = GAUGE[level];
  return (
    <svg aria-hidden="true" viewBox="0 0 36 22" className={cn("h-[22px] w-9 flex-none", LEVEL_TEXT[level])}>
      <path d="M4 19a14 14 0 0 1 28 0" fill="none" stroke="currentColor" strokeOpacity={0.18} strokeWidth={3} strokeLinecap="round" />
      <path d="M4 19a14 14 0 0 1 28 0" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" pathLength={1} strokeDasharray={`${g.fill} 1`} className="transition-[stroke-dasharray] duration-(--su-dur-slow) ease-[var(--su-ease-out,cubic-bezier(.22,1,.36,1))] motion-reduce:transition-none" />
      <circle cx="18" cy="19" r="2" fill="currentColor" />
      <line x1="18" y1="19" x2="8" y2="19" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="transition-transform duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none" style={{ transform: `rotate(${g.deg}deg)`, transformOrigin: "18px 19px" }} />
    </svg>
  );
}

/** How much an agent may do on its own: one dial for every tool, and a per-tool override. */
export function AutonomyDial({ value, defaultValue = "risky", onValueChange, tools = [], onToolChange, copy, title = "Autonomy", className }: AutonomyDialProps) {
  const [own, setOwn] = useState<AutonomyLevel>(defaultValue);
  const level = value ?? own;
  const [overrides, setOverrides] = useState<Record<string, ToolAutonomy>>(() => Object.fromEntries(tools.map((t) => [t.id, t.autonomy ?? "inherit"])));
  // Other tools, or other settings for them, replace what was picked here.
  const seed = tools.map((t) => `${t.id}:${t.autonomy ?? "inherit"}`).join("|");
  const [shownSeed, setShownSeed] = useState(seed);
  if (seed !== shownSeed) {
    setShownSeed(seed);
    setOverrides(Object.fromEntries(tools.map((t) => [t.id, t.autonomy ?? "inherit"])));
  }
  const text = (l: AutonomyLevel) => ({ ...DEFAULT_COPY[l], ...copy?.[l] });
  const asking = tools.filter((t) => asksFirst(level, t.risk, overrides[t.id])).length;
  const summary = tools.length === 0 ? "" : asking === tools.length ? (tools.length === 1 ? "The tool asks first" : "Every tool asks first") : asking === 0 ? "No tool asks first" : `${asking} of ${tools.length} tools ask first`;
  const id = useId();
  const current = text(level);

  return (
    <section aria-labelledby={`${id}-t`} className={cn("@container flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 text-foreground", className)}>
      <div className="flex items-center justify-between gap-3">
        <div id={`${id}-t`} className="font-semibold">
          {title}
        </div>
        <div className="text-[12.5px] text-muted-foreground" aria-live="polite">
          {summary}
        </div>
      </div>
      <SegmentedControl
        aria-label={title}
        className="w-full"
        value={level}
        onValueChange={(v) => {
          const l = v as AutonomyLevel;
          if (value === undefined) setOwn(l);
          onValueChange?.(l);
        }}
        options={LEVELS.map((l) => ({ value: l, label: text(l).label }))}
      />
      <div aria-live="polite" className="flex items-start gap-3 rounded-xl bg-muted/50 px-3 py-2.5">
        <Gauge level={level} />
        <div className="min-w-0 text-[13px]">
          <div className={cn("font-medium", LEVEL_TEXT[level])}>{current.label}</div>
          <div className="text-muted-foreground">{current.explain}</div>
        </div>
      </div>
      {tools.length > 0 && (
        <ul className="-mx-1 flex flex-col divide-y" aria-label="Tools">
          {tools.map((t) => {
            const o = overrides[t.id] ?? "inherit";
            const asks = asksFirst(level, t.risk, o);
            const risk = t.risk ?? "medium";
            return (
              <li key={t.id} className="flex flex-col gap-2 px-1 py-2.5 @xl:flex-row @xl:items-center @xl:gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <span aria-hidden="true" className="grid size-7 flex-none place-items-center rounded-[8px] border border-border bg-card p-1.5 text-muted-foreground [&>svg]:size-full">
                    {t.icon ?? toolIcon(t.label)}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="min-w-0 truncate text-[13.5px] font-medium">{t.label}</span>
                      <span className={cn("flex-none rounded-full px-1.5 text-[11px] leading-[18px]", RISK_PILL[risk])}>{RISK_LABEL[risk]}</span>
                    </span>
                    {t.description && <span className="block truncate text-[12px] text-muted-foreground">{t.description}</span>}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 pl-[38px] @xl:pl-0">
                  <span className={cn("w-[72px] text-[12px] font-medium @xl:text-right", asks ? "text-foreground" : "text-muted-foreground")}>{asks ? "Asks first" : "Runs freely"}</span>
                  <SegmentedControl
                    size="sm"
                    aria-label={`${t.label} autonomy`}
                    value={o}
                    onValueChange={(v) => {
                      setOverrides((m) => ({ ...m, [t.id]: v as ToolAutonomy }));
                      onToolChange?.(t.id, v as ToolAutonomy);
                    }}
                    options={[
                      { value: "inherit", label: "Default" },
                      { value: "ask", label: "Always ask" },
                      { value: "auto", label: "Auto" },
                    ]}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

const SCOPE_LABEL: Record<PermissionScope, string> = { once: "Once", session: "This session", always: "Always" };
const SCOPE_EXPLAIN: Record<PermissionScope, string> = {
  once: "Just this call. It asks again next time.",
  session: "Allowed until this run ends.",
  always: "Allowed from now on. Change it any time in the autonomy settings.",
};
const ALLOW_LABEL: Record<PermissionScope, string> = { once: "Allow once", session: "Allow for session", always: "Always allow" };
const RECEIPT: Record<PermissionScope, string> = { once: "Allowed once", session: "Allowed for this session", always: "Always allowed" };

export interface PermissionRequestProps {
  agent: { name: string; model?: string; icon?: ReactNode };
  tool: { name: string; icon?: ReactNode };
  command: string;
  cwd?: string;
  reason?: ReactNode;
  risk?: Risk;
  riskNote?: ReactNode;
  scopes?: PermissionScope[];
  defaultScope?: PermissionScope;
  onDecide?: (decision: PermissionDecision, scope: PermissionScope) => void;
  /** Controlled: show a receipt instead of the buttons. */
  decision?: { decision: PermissionDecision; scope: PermissionScope } | null;
  /** `card`: keys work while the card has focus. `window`: page-wide (one prompt at a time). */
  hotkeys?: "card" | "window" | false;
  autoFocus?: boolean;
  className?: string;
}

const bashLines = (code: string) => tokenize(code, "bash");

/** An agent asks to use a tool: the exact command, its risk, how long to allow it, and Allow / Deny from the keyboard. */
export function PermissionRequest({ agent, tool, command, cwd, reason, risk, riskNote, scopes = ["once", "session", "always"], defaultScope, onDecide, decision, hotkeys = "card", autoFocus = false, className }: PermissionRequestProps) {
  const [scope, setScope] = useState<PermissionScope>(defaultScope && scopes.includes(defaultScope) ? defaultScope : scopes[0]);
  const [own, setOwn] = useState<{ decision: PermissionDecision; scope: PermissionScope } | null>(null);
  const done = decision !== undefined ? decision : own;
  const id = useId();
  const card = useRef<HTMLDivElement>(null);
  // Read by the buttons and the keys, also from the page-wide listener that outlives a render.
  const live = useRef({ scope, done, scopes, onDecide });
  useEffect(() => {
    live.current = { scope, done, scopes, onDecide };
  });
  const decide = (d: PermissionDecision) => {
    const s = live.current;
    if (s.done) return;
    setOwn({ decision: d, scope: s.scope });
    s.onDecide?.(d, s.scope);
  };
  useEffect(() => {
    if (autoFocus) card.current?.focus();
  }, [autoFocus]);

  const handle = (e: { key: string; preventDefault: () => void; target: EventTarget | null }) => {
    const s = live.current;
    if (s.done) return;
    const el = e.target instanceof HTMLElement ? e.target : null;
    if (e.key === "Escape") {
      e.preventDefault();
      decide("deny");
    } else if (e.key === "Enter") {
      if (el?.closest("button,[role=radio],a,input,textarea,[role=region]")) return;
      e.preventDefault();
      decide("allow");
    } else if (/^[1-9]$/.test(e.key)) {
      const next = s.scopes[Number(e.key) - 1];
      if (next) {
        e.preventDefault();
        setScope(next);
      }
    }
  };
  useEffect(() => {
    if (hotkeys !== "window") return;
    const on = (e: globalThis.KeyboardEvent) => {
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (el?.closest("input,textarea,select,[contenteditable=true]")) return;
      handle(e);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [hotkeys]); // eslint-disable-line react-hooks/exhaustive-deps

  const lines = useMemo(() => command.split("\n").map((l, i) => (i === 0 ? `$ ${l}` : l)).join("\n"), [command]);
  const agentLogo = agent.icon ?? modelIcon(agent.model);
  const toolLogo = tool.icon ?? toolIcon(tool.name);
  const keys = hotkeys !== false;

  return (
    <div
      ref={card}
      role="group"
      aria-labelledby={`${id}-t`}
      tabIndex={-1}
      onKeyDown={hotkeys === "card" ? (e: KeyboardEvent) => handle(e) : undefined}
      className={cn("flex flex-col gap-3 rounded-2xl border bg-card p-4 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/60", className)}
    >
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="relative mt-0.5 flex-none">
          <span className="grid size-8 place-items-center rounded-[9px] border bg-card p-1.5">
            <span className="grid size-full place-items-center text-foreground [&>svg]:size-full">{agentLogo}</span>
          </span>
          {toolLogo && <span className="absolute -right-1 -bottom-1 grid size-[18px] place-items-center rounded-[6px] border bg-card p-[3px] text-[10px] font-semibold text-muted-foreground shadow-sm [&>svg]:size-full">{toolLogo}</span>}
        </span>
        <div className="min-w-0 flex-1">
          <div id={`${id}-t`} className="text-[14px] leading-snug">
            <span className="font-semibold">{agent.name}</span> wants to use <span className="font-semibold">{tool.name}</span>
          </div>
          {reason && <div className="mt-0.5 text-[13px] text-muted-foreground">{reason}</div>}
        </div>
        {risk && <span className={cn("flex-none rounded-full px-2 text-[11.5px] leading-5 font-medium", RISK_PILL[risk === "low" ? "low" : risk])}>{RISK_LABEL[risk]}</span>}
      </div>
      <div className="overflow-hidden rounded-xl border bg-muted/40">
        {cwd && <div className="truncate border-b px-3 py-1.5 font-mono text-[11.5px] text-muted-foreground">{cwd}</div>}
        <CodeBlock flush copy={false} wrapToggle={false} wrap trim={false} code={lines} highlight={bashLines} maxHeight={176} aria-label="Command" className="[&_pre]:py-2.5! [&_[data-line]]:px-3!" />
      </div>
      {riskNote && (
        <div className="flex items-start gap-2 text-[12.5px] text-red-700 dark:text-red-400">
          <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-[3px] size-3.5 flex-none">
            <path d="M8 2.5l6 10.5H2z" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" />
            <path d="M8 6.5v3M8 11.3v.2" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
          </svg>
          <span>{riskNote}</span>
        </div>
      )}
      {done ? (
        <div role="status" className={cn("flex items-center gap-2 text-[13px] font-medium", done.decision === "allow" ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>
          <span aria-hidden="true" className={cn("size-1.5 rounded-full", done.decision === "allow" ? "bg-emerald-500" : "bg-muted-foreground/60")} />
          {done.decision === "allow" ? RECEIPT[done.scope] : "Denied"}
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-1.5">
            <SegmentedControl
              size="sm"
              aria-label="Allow for"
              className="w-full"
              value={scope}
              onValueChange={(v) => setScope(v as PermissionScope)}
              options={scopes.map((s, i) => ({
                value: s,
                label: (
                  <>
                    {keys && <span className="text-[11px] text-muted-foreground tabular-nums">{i + 1}</span>}
                    {SCOPE_LABEL[s]}
                  </>
                ),
              }))}
            />
            <div className={cn("text-[12px]", scope === "always" ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")} aria-live="polite">
              {SCOPE_EXPLAIN[scope]}
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => decide("deny")}>
              Deny
              {keys && <Kbd size="sm" className="ml-0.5">Esc</Kbd>}
            </Button>
            <Button size="sm" onClick={() => decide("allow")}>
              {ALLOW_LABEL[scope]}
              {keys && <Kbd size="sm" tone="inverse" className="ml-0.5">↵</Kbd>}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
