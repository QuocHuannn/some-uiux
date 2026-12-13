"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn } from "@/lib/some-uiux/utils";
import {
  OUTCOME_COPY,
  evaluatePolicy,
  formatUsage,
  policySummary,
  type Policy,
  type PolicyCase,
  type PolicyDecision,
  type PolicyOutcome,
  type PolicyUsage,
  type ScopeRule,
  type ToolRule,
} from "./agent-policy-utils";

export * from "./agent-policy-utils";

export interface AgentPolicyProps {
  value: Policy;
  /** Every edit, with the whole new policy. Without it the editor is read-only. */
  onChange?: (policy: Policy) => void;
  title?: ReactNode;
  /** Line under the heading; null hides it. */
  description?: ReactNode | null;
  showTester?: boolean;
  testCase?: PolicyCase;
  defaultTestCase?: PolicyCase;
  onTestCaseChange?: (call: PolicyCase) => void;
  usage?: PolicyUsage;
  onDecision?: (decision: PolicyDecision) => void;
  className?: string;
}

type Group = "tools" | "files" | "hosts";
const TONE: Record<PolicyOutcome, BadgeTone> = { allow: "success", ask: "warning", deny: "danger" };
const OPTIONS = (["allow", "ask", "deny"] as const).map((o) => ({ value: o, label: OUTCOME_COPY[o].label }));
const DECIDES = "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_9%,transparent)] shadow-[0_0_0_1px_color-mix(in_srgb,var(--su-accent,var(--primary))_32%,transparent)]";
const MATCHES = "bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)]";
const ROW = "rounded-[10px] px-2 py-2 transition-[background-color] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";
const DEFAULT_CASE: PolicyCase = { tool: "shell", args: "git push origin main" };

let counter = 0;
const newId = () => `r${Date.now().toString(36)}${(counter++).toString(36)}`;

const XIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="m5 5 6 6m0-6-6 6" />
  </svg>
);
const PlusIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);

function Section({ g, id, name, hint, addLabel, empty, count, editable, onAdd, children }: { g: Group; id: string; name: string; hint: ReactNode; addLabel: string; empty: string; count: number; editable: boolean; onAdd: () => void; children: ReactNode }) {
  return (
    <section role="group" aria-labelledby={`${id}-${g}`} data-group={g} className="border-t px-3 py-4 @[560px]:px-5">
      <div className="mb-2 flex items-start justify-between gap-3 px-2">
        <div className="min-w-0">
          <h3 id={`${id}-${g}`} className="text-[13px] font-semibold text-foreground">
            {name}
          </h3>
          <p className="mt-0.5 text-[12px] text-muted-foreground">{hint}</p>
        </div>
        {editable && (
          <Button variant="ghost" size="sm" data-add="" icon={<PlusIcon />} onClick={onAdd}>
            {addLabel}
          </Button>
        )}
      </div>
      {count ? <ul className="flex flex-col gap-1">{children}</ul> : <p className="px-2 text-[12.5px] text-muted-foreground">{empty}</p>}
    </section>
  );
}

const capError = (text: string, int: boolean): string | undefined => {
  const t = text.trim();
  if (!t) return undefined;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0) return "Enter a number, 0 or more.";
  if (int && !Number.isInteger(n)) return "Enter a whole number.";
  return undefined;
};

/** The permission rules for an agent: Allow, Ask or Deny per tool, file and host, a spend and a step cap, and a panel that tries a call. */
export function AgentPolicy({ value, onChange, title = "Agent policy", description, showTester = true, testCase, defaultTestCase = DEFAULT_CASE, onTestCaseChange, usage, onDecision, className }: AgentPolicyProps) {
  const editable = !!onChange;
  const root = useRef<HTMLDivElement>(null);
  const focusNext = useRef<{ group: Group | "caps"; index: number; add?: boolean } | null>(null);
  const [ownCase, setOwnCase] = useState(defaultTestCase);
  const call = testCase ?? ownCase;
  const setCall = (c: PolicyCase) => {
    if (testCase === undefined) setOwnCase(c);
    onTestCaseChange?.(c);
  };
  const [spendText, setSpendText] = useState(value.caps.spendUsd === undefined ? "" : String(value.caps.spendUsd));
  const [stepsText, setStepsText] = useState(value.caps.steps === undefined ? "" : String(value.caps.steps));
  const capSig = `${value.caps.spendUsd}|${value.caps.steps}`;
  const lastCaps = useRef(capSig);
  // The value changed from outside (a preset): show it.
  useEffect(() => {
    if (lastCaps.current === capSig) return;
    lastCaps.current = capSig;
    setSpendText(value.caps.spendUsd === undefined ? "" : String(value.caps.spendUsd));
    setStepsText(value.caps.steps === undefined ? "" : String(value.caps.steps));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [capSig]);

  const decision = useMemo(() => evaluatePolicy(value, call, usage), [value, call, usage]);
  const sig = `${decision.outcome}|${decision.reason}|${decision.rule.kind}|${decision.rule.id ?? ""}`;
  const onDecisionRef = useRef(onDecision);
  onDecisionRef.current = onDecision;
  useEffect(() => {
    onDecisionRef.current?.(decision);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  useEffect(() => {
    const f = focusNext.current;
    if (!f) return;
    focusNext.current = null;
    const group = root.current?.querySelector<HTMLElement>(`[data-group="${f.group}"]`);
    if (!group) return;
    if (f.add) {
      const rows = group.querySelectorAll<HTMLElement>("li");
      rows[rows.length - 1]?.querySelector<HTMLInputElement>("input")?.focus();
      return;
    }
    const removes = group.querySelectorAll<HTMLElement>("[data-remove]");
    (removes[Math.min(f.index, removes.length - 1)] ?? group.querySelector<HTMLElement>("[data-add]"))?.focus();
  });

  const showMarks = showTester;
  const decidesFallback = showMarks && decision.rule.kind === "fallback";
  const overCap = showMarks && decision.rule.kind === "cap";
  const marks = (id: string) => (!showMarks ? "" : decision.rule.id === id && decision.rule.kind !== "cap" ? DECIDES : decision.matches.includes(id) ? MATCHES : "");
  const badge = (id: string) => (!showMarks ? null : decision.rule.id === id && decision.rule.kind !== "cap" ? "Decides" : decision.matches.includes(id) ? "Matches" : null);

  const set = (patch: Partial<Policy>) => onChange?.({ ...value, ...patch });
  const setTool = (id: string, p: Partial<ToolRule>) => set({ tools: value.tools.map((r) => (r.id === id ? { ...r, ...p } : r)) });
  const setScope = (g: "files" | "hosts", id: string, p: Partial<ScopeRule>) => set({ [g]: value[g].map((r) => (r.id === id ? { ...r, ...p } : r)) } as Partial<Policy>);
  const add = (g: Group) => {
    focusNext.current = { group: g, index: 0, add: true };
    if (g === "tools") set({ tools: [...value.tools, { id: newId(), tool: "", outcome: "ask" }] });
    else set({ [g]: [...value[g], { id: newId(), pattern: "", outcome: "ask" }] } as Partial<Policy>);
  };
  const remove = (g: Group, id: string, index: number) => {
    focusNext.current = { group: g, index };
    set({ [g]: value[g].filter((r) => r.id !== id) } as Partial<Policy>);
  };
  const removeKey = (g: Group, id: string, index: number) => (e: KeyboardEvent) => {
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      remove(g, id, index);
    }
  };

  const setCap = (key: "spendUsd" | "steps", text: string) => {
    if (key === "spendUsd") setSpendText(text);
    else setStepsText(text);
    const err = capError(text, key === "steps");
    if (err) return;
    const n = text.trim() === "" ? undefined : Number(text);
    lastCaps.current = `${key === "spendUsd" ? n : value.caps.spendUsd}|${key === "steps" ? n : value.caps.steps}`;
    set({ caps: { ...value.caps, [key]: n } });
  };
  const spendErr = capError(spendText, false);
  const stepsErr = capError(stepsText, true);

  const desc = description === undefined ? policySummary(value) : description;
  const ids = useId();

  const outcomeControl = (label: string, v: PolicyOutcome, on: (o: PolicyOutcome) => void) => (
    <SegmentedControl size="sm" aria-label={`Outcome for ${label || "empty rule"}`} disabled={!editable} value={v} onValueChange={(o) => on(o as PolicyOutcome)} options={OPTIONS} className="flex-none" />
  );

  const rowTail = (g: Group, id: string, index: number, label: string, outcome: PolicyOutcome, on: (o: PolicyOutcome) => void) => {
    const b = badge(id);
    return (
      <span className="flex items-center justify-between gap-1 @[560px]:justify-end">
        <span className="flex w-16 flex-none @[560px]:justify-end">
          {b && (
            <Badge size="sm" tone={b === "Decides" ? "accent" : "neutral"}>
              {b}
            </Badge>
          )}
        </span>
        <span className="flex items-center gap-1">
          {outcomeControl(label, outcome, on)}
          {editable && <Button variant="ghost" size="sm" data-remove="" icon={<XIcon />} aria-label={`Remove ${label || "empty rule"}`} onClick={() => remove(g, id, index)} onKeyDown={removeKey(g, id, index)} />}
        </span>
      </span>
    );
  };

  const code = (t: string) => <code className="font-mono text-[11.5px]">{t}</code>;
  const mono = "font-mono text-[12.5px]";
  const grid = "grid grid-cols-1 items-center gap-2";

  return (
    <div ref={root} className={cn("@container overflow-hidden rounded-2xl border border-border bg-card text-[13px] text-foreground shadow-xs", className)}>
      <header className="flex flex-col gap-3 px-5 py-4 @[560px]:flex-row @[560px]:items-center @[560px]:justify-between">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {desc && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{desc}</p>}
        </div>
        <div className={cn(ROW, "-mx-2 flex items-center gap-2", decidesFallback && DECIDES)}>
          <span className="text-[12.5px] text-muted-foreground">Anything else</span>
          <SegmentedControl size="sm" aria-label="Outcome when no rule matches" disabled={!editable} value={value.fallback} onValueChange={(o) => set({ fallback: o as PolicyOutcome })} options={OPTIONS} className="flex-none" />
        </div>
      </header>

      <Section g="tools" id={ids} count={value.tools.length} editable={editable} onAdd={() => add("tools")} name="Tools" hint={<>Tool name and arguments. {code("*")} matches any text. The strictest match wins.</>} addLabel="Add rule" empty="No tool rules. Calls follow the default.">
        {value.tools.map((r, i) => (
          <li key={r.id} className={cn(ROW, marks(r.id))}>
            <div className={cn(grid, "@[560px]:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)_auto]")}>
              <Input size="sm" className={mono} aria-label={`Tool pattern ${i + 1}`} placeholder="shell" value={r.tool} readOnly={!editable} onChange={(e) => setTool(r.id, { tool: e.target.value })} />
              <Input size="sm" className={mono} aria-label={`Arguments pattern ${i + 1}`} placeholder="Any arguments" value={r.args ?? ""} readOnly={!editable} onChange={(e) => setTool(r.id, { args: e.target.value || undefined })} />
              {rowTail("tools", r.id, i, r.args ? `${r.tool} ${r.args}` : r.tool, r.outcome, (o) => setTool(r.id, { outcome: o }))}
            </div>
          </li>
        ))}
      </Section>

      {(["files", "hosts"] as const).map((g) => (
        <Section
          key={g}
          g={g}
          id={ids}
          count={value[g].length}
          editable={editable}
          onAdd={() => add(g)}
          name={g === "files" ? "Files" : "Network"}
          hint={g === "files" ? <>Paths the agent reads or writes. {code("**")} crosses folders.</> : <>Hosts the agent may reach. {code("*.acme.dev")} is every subdomain.</>}
          addLabel={g === "files" ? "Add path" : "Add host"}
          empty={g === "files" ? "No file scopes. Paths follow the tool rules and the default." : "No network scopes. Hosts follow the tool rules and the default."}
        >
          {value[g].map((r, i) => {
            const bad = g === "hosts" && /\s/.test(r.pattern.trim());
            return (
              <li key={r.id} className={cn(ROW, marks(r.id))}>
                <div className={cn(grid, "@[560px]:grid-cols-[minmax(0,1fr)_auto]")}>
                  <div>
                    <Input
                      size="sm"
                      className={mono}
                      aria-label={`${g === "files" ? "Path" : "Host"} pattern ${i + 1}`}
                      placeholder={g === "files" ? "~/acme/**" : "*.acme.dev"}
                      value={r.pattern}
                      invalid={bad}
                      readOnly={!editable}
                      onChange={(e) => setScope(g, r.id, { pattern: e.target.value })}
                    />
                    {bad && <p className="mt-1 text-[12px] text-red-600 dark:text-red-400">A host has no spaces.</p>}
                  </div>
                  {rowTail(g, r.id, i, r.pattern, r.outcome, (o) => setScope(g, r.id, { outcome: o }))}
                </div>
              </li>
            );
          })}
        </Section>
      ))}

      <section role="group" aria-labelledby={`${ids}-caps`} data-group="caps" className="border-t px-3 py-4 @[560px]:px-5">
        <div className="mb-2 flex items-start justify-between gap-3 px-2">
          <div className="min-w-0">
            <h3 id={`${ids}-caps`} className="text-[13px] font-semibold text-foreground">
              Caps
            </h3>
            <p className="mt-0.5 text-[12px] text-muted-foreground">A call that would pass a cap is blocked. Leave a field empty for no cap.</p>
          </div>
        </div>
        <div className={cn(ROW, "grid grid-cols-2 gap-3 @[560px]:max-w-md", overCap && DECIDES)}>
          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-[12px] text-muted-foreground">Spend per run</span>
            <Input size="sm" className="tabular-nums" prefix="$" inputMode="decimal" placeholder="No cap" value={spendText} disabled={!editable} invalid={!!spendErr} onChange={(e) => setCap("spendUsd", e.target.value)} />
            {spendErr && <span className="text-[12px] text-red-600 dark:text-red-400">{spendErr}</span>}
          </label>
          <label className="flex min-w-0 flex-col gap-1.5">
            <span className="text-[12px] text-muted-foreground">Steps per run</span>
            <Input size="sm" className="tabular-nums" suffix="calls" inputMode="decimal" placeholder="No cap" value={stepsText} disabled={!editable} invalid={!!stepsErr} onChange={(e) => setCap("steps", e.target.value)} />
            {stepsErr && <span className="text-[12px] text-red-600 dark:text-red-400">{stepsErr}</span>}
          </label>
        </div>
      </section>

      {showTester && (
        <section aria-labelledby={`${ids}-try`} className="border-t bg-[color-mix(in_srgb,var(--muted)_45%,var(--card))] px-5 py-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 id={`${ids}-try`} className="text-[13px] font-semibold">
              Try a case
            </h3>
            {usage && (usage.spentUsd !== undefined || usage.steps !== undefined) && <p className="text-[12px] text-muted-foreground tabular-nums">{formatUsage(value, usage)}</p>}
          </div>
          <div className="mt-3 grid gap-2 @[560px]:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)]">
            <Input size="sm" className={mono} aria-label="Tool to try" placeholder="Tool" value={call.tool} onChange={(e) => setCall({ ...call, tool: e.target.value })} />
            <Input size="sm" className={mono} aria-label="Arguments to try" placeholder="Arguments, e.g. git push origin main" value={call.args ?? ""} onChange={(e) => setCall({ ...call, args: e.target.value })} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2" aria-live="polite">
            <Badge dot tone={TONE[decision.outcome]}>
              {OUTCOME_COPY[decision.outcome].label}
            </Badge>
            <p className="min-w-0 text-[13px]">{decision.reason}</p>
          </div>
        </section>
      )}
    </div>
  );
}
