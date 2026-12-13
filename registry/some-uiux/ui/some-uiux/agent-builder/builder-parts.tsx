"use client";
/** @registry part-of="agent-builder" */

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { BotGlyph } from "@/lib/some-uiux/icons/actor-icon";
import { Button } from "@/components/ui/some-uiux/button";
import { Popover } from "@/components/ui/some-uiux/popover";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { fieldClass } from "@/components/ui/some-uiux/field-class";
import type { AgentConfig, BuilderTool, CheckCase, CheckResult, ModelOption, TestStep } from "./builder-utils";

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const ChevronDown = ({ className }: { className?: string }) => (
  <svg {...svg} className={cn("size-4", className)}>
    <path d="M4 6l4 4 4-4" />
  </svg>
);
export const CheckMark = ({ className }: { className?: string }) => (
  <svg {...svg} strokeWidth={1.8} className={cn("size-3.5", className)}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
export const CrossMark = ({ className }: { className?: string }) => (
  <svg {...svg} strokeWidth={1.8} className={cn("size-3.5", className)}>
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
);
export const FileGlyph = ({ className }: { className?: string }) => (
  <svg {...svg} className={cn("size-4", className)}>
    <path d="M4.5 1.75h4.75L12.5 5v8.25a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-10.5a1 1 0 0 1 1-1z" />
    <path d="M9 1.9V5h3.3" />
  </svg>
);
export const ToolGlyph = ({ className }: { className?: string }) => (
  <svg {...svg} className={cn("size-4", className)}>
    <path d="M9.6 3.4a3 3 0 0 0-3.8 3.8L2.5 10.5a1.4 1.4 0 0 0 2 2l3.3-3.3a3 3 0 0 0 3.8-3.8L9.7 7.3 8.4 6l1.2-2.6z" />
  </svg>
);
const Search = () => (
  <svg {...svg} className="size-4 shrink-0 text-muted-foreground">
    <circle cx="7" cy="7" r="4.25" />
    <path d="M10.2 10.2L13.5 13.5" />
  </svg>
);

/* ── Model picker ── */

function Bars({ level }: { level: 1 | 2 | 3 }) {
  return (
    <span aria-hidden="true" className="flex items-end gap-px">
      {[1, 2, 3].map((n) => (
        <span key={n} className={cn("w-[3px] rounded-[1px]", n <= level ? "bg-foreground" : "bg-foreground/20")} style={{ height: 3 + n * 2 }} />
      ))}
    </span>
  );
}

const optionFact = (m: ModelOption) =>
  [m.provider, m.context && `${m.context} token context`, m.price && `${m.price.replace(" / ", " in · ")} out per 1M tokens`, m.speed?.label, m.capabilities?.join(", ")].filter(Boolean).join(". ");

export function ModelPicker({ models, value, onChange, label = "Model" }: { models: ModelOption[]; value: string; onChange: (id: string) => void; label?: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [caps, setCaps] = useState<string[]>([]);
  const listId = useId();
  const current = models.find((m) => m.id === value);
  const allCaps = useMemo(() => [...new Set(models.flatMap((m) => m.capabilities ?? []))], [models]);
  const shown = models.filter((m) => m.name.toLowerCase().includes(query.trim().toLowerCase()) && caps.every((c) => m.capabilities?.includes(c)));
  const groups = shown.reduce<Map<string, ModelOption[]>>((acc, m) => acc.set(m.provider ?? "", [...(acc.get(m.provider ?? "") ?? []), m]), new Map());
  const hasPrice = models.some((m) => m.price);

  const onListKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="option"]')];
    const i = items.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    items[Math.max(0, Math.min(items.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))]?.focus();
  };

  return (
    <Popover
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) {
          setQuery("");
          setCaps([]);
        }
      }}
      aria-label="Choose a model"
      className="w-[385px] max-w-[calc(100vw-2rem)] p-2"
      trigger={
        <button
          type="button"
          aria-label={current ? `${label}: ${current.name}` : `${label}: none chosen`}
          className={cn("inline-flex h-8 cursor-pointer items-center gap-2 rounded-[9px] bg-card pr-3.5 pl-2 text-[13.5px] font-medium text-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.05)] transition-colors hover:bg-muted/50 pointer-coarse:h-10", focusRing)}
        >
          <span className="grid size-[18px] shrink-0 place-items-center [&>svg]:size-4">{current ? (current.icon ?? <BotGlyph />) : <BotGlyph />}</span>
          {current ? (
            <>
              <span>{current.name}</span>
              {current.context && <span className="text-muted-foreground">{current.context}</span>}
            </>
          ) : (
            <span className="text-muted-foreground">Choose a model</span>
          )}
          <ChevronDown className="text-muted-foreground" />
        </button>
      }
    >
      <div className="flex flex-col gap-2.5">
        <label className={cn(fieldClass, "flex h-9 items-center gap-2 px-3")}>
          <Search />
          <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search models" aria-label="Search models" aria-controls={listId} className="min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-muted-foreground" />
        </label>
        {allCaps.length > 0 && (
          <div role="group" aria-label="Filter by ability" className="flex flex-wrap gap-1.5">
            {allCaps.map((c) => {
              const on = caps.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setCaps((cur) => (on ? cur.filter((x) => x !== c) : [...cur, c]))}
                  className={cn("h-6 cursor-pointer rounded-full px-2.5 text-[12px] transition-colors", on ? "bg-foreground/8 text-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_30%,transparent)]" : "text-muted-foreground shadow-[0_0_0_1px_var(--border)] hover:text-foreground", focusRing)}
                >
                  {c}
                </button>
              );
            })}
          </div>
        )}
        <div id={listId} role="listbox" aria-label="Models" onKeyDown={onListKey} className="flex max-h-72 flex-col gap-0.5 overflow-auto">
          {shown.length === 0 && <p className="px-2 py-4 text-center text-[13px] text-muted-foreground">No model matches.</p>}
          {[...groups].map(([provider, list]) => (
            <div key={provider} role="group" aria-label={provider || "Models"} className="flex flex-col gap-0.5">
              {provider && <p className="px-2 pt-1.5 pb-1 text-[12px] text-muted-foreground">{provider}</p>}
              {list.map((m) => {
                const on = m.id === value;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="option"
                    aria-selected={on}
                    aria-label={`${m.name}. ${optionFact(m)}`}
                    onClick={() => {
                      onChange(m.id);
                      setOpen(false);
                    }}
                    className={cn("flex w-full cursor-pointer items-start gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-muted/60 focus-visible:bg-muted/60", on && "bg-muted/60", focusRing)}
                  >
                    <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-lg border border-border bg-card [&>svg]:size-4">
                      {m.icon ?? <BotGlyph />}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="flex items-center gap-1.5 text-[14px] font-medium text-foreground">
                        {m.name}
                        {on && <CheckMark />}
                      </span>
                      {m.capabilities && m.capabilities.length > 0 && (
                        <span aria-hidden="true" className="flex flex-wrap gap-1">
                          {m.capabilities.map((c) => (
                            <span key={c} className="rounded-md bg-muted px-1.5 py-0.5 text-[11.5px] leading-none text-muted-foreground">
                              {c}
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                    <span aria-hidden="true" className="flex shrink-0 flex-col items-end gap-1 text-[12.5px] leading-[18px] text-muted-foreground">
                      {m.context && <span className="text-foreground">{m.context} <span className="text-muted-foreground">context</span></span>}
                      {m.price && <span>{m.price}</span>}
                      {m.speed && (
                        <span className="flex items-center gap-1.5">
                          {m.speed.label}
                          <Bars level={m.speed.level} />
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        {hasPrice && <p className="border-t border-border px-2 pt-2.5 pb-1 text-[12px] text-muted-foreground">Prices per 1M tokens, input / output.</p>}
      </div>
    </Popover>
  );
}

/* ── Test ── */

type Decision = "approved" | "denied";
type Shown = TestStep & { decision?: Decision; key: string };
type Turn = { id: string; message: string; steps: Shown[]; done: boolean; error?: string };

function isAsyncIterable(v: unknown): v is AsyncIterable<TestStep> {
  return !!v && typeof (v as AsyncIterable<TestStep>)[Symbol.asyncIterator] === "function";
}

export function TestPanel({
  config,
  tools,
  samplePrompts,
  onTest,
}: {
  config: AgentConfig;
  tools: BuilderTool[];
  samplePrompts?: string[];
  onTest?: (message: string, config: AgentConfig, signal: AbortSignal) => Promise<TestStep[]> | AsyncIterable<TestStep>;
}) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const abort = useRef<AbortController | null>(null);
  const seq = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);
  const busy = turns.some((t) => !t.done);
  const waiting = turns.reduce((n, t) => n + t.steps.filter((s) => s.kind === "tool" && s.risky && !s.decision).length, 0);
  const asked = new Set(turns.map((t) => t.message));

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (turns.length) endRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [turns]);

  const patch = (id: string, fn: (t: Turn) => Turn) => setTurns((all) => all.map((t) => (t.id === id ? fn(t) : t)));

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || busy || !onTest) return;
    abort.current?.abort();
    const ctl = (abort.current = new AbortController());
    const id = `t${++seq.current}`;
    setDraft("");
    setTurns((all) => [...all, { id, message, steps: [], done: false }]);
    const add = (s: TestStep) => patch(id, (t) => ({ ...t, steps: [...t.steps, { ...s, key: `${id}-${t.steps.length}` }] }));
    try {
      const out = onTest(message, config, ctl.signal);
      if (isAsyncIterable(out)) for await (const s of out) add(s);
      else for (const s of await out) add(s);
      patch(id, (t) => ({ ...t, done: true }));
    } catch (e) {
      if (ctl.signal.aborted) return;
      patch(id, (t) => ({ ...t, done: true, error: e instanceof Error ? e.message : "The simulation failed." }));
    }
  };

  const decide = (turn: string, key: string, d: Decision) => patch(turn, (t) => ({ ...t, steps: t.steps.map((s) => (s.key === key ? { ...s, decision: d } : s)) }));

  return (
    <div className="flex flex-col gap-4 px-6 py-5">
      <p className="text-[13.5px] leading-[21px] text-muted-foreground">A simulation. The agent shows the tool calls it would make with these settings. Nothing is sent and nothing changes.</p>
      {samplePrompts && samplePrompts.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {turns.length > 0 && <span className="text-[13px] text-muted-foreground">Try another:</span>}
          {samplePrompts.map((p) => (
            <button
              key={p}
              type="button"
              disabled={busy}
              onClick={() => void send(p)}
              className={cn("h-8 cursor-pointer rounded-full px-3.5 text-[13px] text-foreground shadow-[0_0_0_1px_var(--border)] transition-colors hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-60", asked.has(p) && "bg-muted/70", focusRing)}
            >
              {p}
            </button>
          ))}
        </div>
      )}
      {turns.length > 0 && (
        <div role="log" aria-label="Test conversation" className="flex flex-col gap-3">
          {turns.map((t) => (
            <div key={t.id} className="flex flex-col gap-3">
              <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2 text-[14px] text-foreground">{t.message}</p>
              {t.steps.map((s) =>
                s.kind === "text" ? (
                  <p key={s.key} className="text-[14px] leading-[22px] text-foreground">
                    {s.text}
                  </p>
                ) : (
                  <div key={s.key} className="flex gap-3 rounded-xl border border-border px-3.5 py-3">
                    <span className="mt-0.5 shrink-0 text-muted-foreground [&>svg]:size-4">{tools.find((x) => x.id === s.id)?.icon ?? <ToolGlyph />}</span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <p className="text-[14px] leading-5 font-medium text-foreground">
                        Would call {s.tool}
                        {s.decision && <span className="font-normal text-muted-foreground"> ({s.decision})</span>}
                      </p>
                      <p className="font-mono text-[13px] leading-5 break-words text-muted-foreground">{s.input}</p>
                      {s.risky && !s.decision && (
                        <div className="flex items-center justify-between gap-3 pt-1">
                          <p className="text-[13.5px] text-foreground">This one changes something. It waits for your OK.</p>
                          <div className="flex shrink-0 gap-2">
                            <Button variant="secondary" size="sm" aria-label={`Deny ${s.tool}`} onClick={() => decide(t.id, s.key, "denied")}>
                              Deny
                            </Button>
                            <Button size="sm" aria-label={`Approve ${s.tool}`} onClick={() => decide(t.id, s.key, "approved")}>
                              Approve
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ),
              )}
              {!t.done && <Spinner label="The agent is working" className="size-4 text-muted-foreground" />}
              {t.error && (
                <p role="alert" className="text-[13px] text-red-600 dark:text-red-400">
                  {t.error}
                </p>
              )}
            </div>
          ))}
          <div ref={endRef} />
        </div>
      )}
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void send(draft);
        }}
      >
        <input aria-label="Ask the agent" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask the agent" className={cn(fieldClass, "h-9 flex-1 px-4")} />
        <Button type="submit" variant="secondary" disabled={!draft.trim() || busy || !onTest}>
          Send
        </Button>
      </form>
      {turns.length > 0 && (
        <div>
          <Button
            variant="quiet"
            size="md"
            onClick={() => {
              abort.current?.abort();
              setTurns([]);
            }}
          >
            Clear conversation
          </Button>
        </div>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {waiting > 0 ? `${waiting} tool ${waiting === 1 ? "call is" : "calls are"} waiting for approval.` : ""}
      </p>
    </div>
  );
}

/* ── Check before publish ── */

export type CheckState = { status: "pending" | "running" | "done"; result?: CheckResult };

export function CheckSection({
  checks,
  states,
  running,
  evalHref,
  onRun,
  canRun,
}: {
  checks: CheckCase[];
  states: Record<string, CheckState>;
  running: boolean;
  evalHref?: string;
  onRun: () => void;
  canRun: boolean;
}) {
  const done = checks.filter((c) => states[c.id]?.status === "done");
  const passed = done.filter((c) => states[c.id]?.result?.pass).length;
  const ran = done.length > 0 || running;
  const line = running ? `Running ${Math.min(done.length + 1, checks.length)} of ${checks.length}` : done.length === 0 ? "Not run yet" : `${passed} of ${checks.length} passed`;
  return (
    <section className="px-6 py-5" aria-label="Check before publish">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div>
          <h3 className="text-[14px] leading-6 font-medium text-foreground">Check before publish</h3>
          <p role="status" aria-live="polite" className="text-[13px] leading-[18px] text-muted-foreground">
            {line}
          </p>
        </div>
        <div className="flex items-center gap-2 pt-1">
          {evalHref && (
            <a href={evalHref} className={cn("rounded text-[13px] text-muted-foreground transition-colors hover:text-foreground", focusRing)}>
              Open eval suite
            </a>
          )}
          <Button variant="secondary" size="sm" disabled={running || !canRun} icon={running ? <Spinner label="" /> : undefined} onClick={onRun}>
            {ran ? "Run again" : "Run check"}
          </Button>
        </div>
      </div>
      <ul className="mt-2">
        {checks.map((c) => {
          const s = states[c.id] ?? { status: "pending" };
          return (
            <li key={c.id} className="flex items-start gap-2.5 border-b border-border py-2.5 last:border-b-0">
              <span aria-hidden="true" className="mt-0.5 grid size-4 shrink-0 place-items-center">
                {s.status === "running" ? (
                  <span className="size-2 rounded-full bg-muted-foreground" />
                ) : s.status === "done" ? (
                  s.result?.pass ? (
                    <CheckMark className="text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <CrossMark className="text-red-600 dark:text-red-400" />
                  )
                ) : (
                  <span className="size-2 rounded-full border border-border" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-[14px] leading-5 text-foreground">{c.prompt}</p>
                <p className="text-[13px] leading-[18px] text-muted-foreground">
                  {s.status === "running" ? "Running" : s.status === "done" ? `${s.result?.pass ? "Passed" : "Failed"}${s.result?.note ? `: ${s.result.note}` : ""}` : c.expect}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Section({ title, aside, children, className }: { title: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-2 px-6 py-5", className)}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[14px] leading-6 font-medium text-foreground">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}
