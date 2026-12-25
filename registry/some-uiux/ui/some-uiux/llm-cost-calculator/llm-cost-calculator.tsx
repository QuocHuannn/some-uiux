"use client";
/* LLM Cost Calculator: describe a workload (prompt and reply size, calls a day, how much of the prompt the cache
   serves) and every model in the list is priced for a month and ranked, cheapest first. Rows glide to their new rank,
   bars follow their share of the dearest model and the figures count to their new values. Prices are an input. */

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { MotionStyle, Odometer, SwapText, TickNumber, useFlip } from "@/lib/some-uiux/motion";
import { initials } from "@/lib/some-uiux/status";
import { cn } from "@/lib/some-uiux/utils";

/** A model and its prices in US dollars per million tokens. */
export interface CostModel {
  id: string;
  name: string;
  /** Who serves it, shown after the name. */
  vendor?: string;
  /** A 16px mark. Defaults to a monogram of the name. */
  mark?: ReactNode;
  input: number;
  output: number;
  /** Price of prompt tokens served from the cache. Without it they bill at the input price. */
  cachedInput?: number;
}

export interface Workload {
  /** Tokens sent with each call (system prompt, context and question). */
  promptTokens: number;
  /** Tokens the model writes per call. */
  replyTokens: number;
  callsPerDay: number;
  /** Share of prompt tokens read from the cache, 0 to 1. */
  cacheHit: number;
}

export interface WorkloadPreset {
  id: string;
  label: string;
  workload: Workload;
}

export interface MonthlyCost {
  /** Uncached prompt tokens, per month. */
  input: number;
  /** Prompt tokens read from the cache, per month. */
  cached: number;
  output: number;
  total: number;
  /** One call. */
  perCall: number;
}

/** What `model` costs a month for `workload`, in dollars. Pure: use it on a server or in a test for the same figures. */
export function monthlyCost(model: CostModel, workload: Workload, daysPerMonth = 30): MonthlyCost {
  const hit = Math.min(1, Math.max(0, workload.cacheHit));
  const perM = 1_000_000;
  const callIn = (workload.promptTokens * (1 - hit) * model.input) / perM;
  const callCached = (workload.promptTokens * hit * (model.cachedInput ?? model.input)) / perM;
  const callOut = (workload.replyTokens * model.output) / perM;
  const calls = workload.callsPerDay * daysPerMonth;
  return { input: callIn * calls, cached: callCached * calls, output: callOut * calls, total: (callIn + callCached + callOut) * calls, perCall: callIn + callCached + callOut };
}

/** Slider stops: a workload jumps across orders of magnitude, so each slider walks a fixed ladder. */
export const PROMPT_STOPS = [200, 500, 1_000, 2_000, 4_000, 8_000, 12_000, 24_000, 48_000, 96_000, 160_000];
export const REPLY_STOPS = [50, 150, 300, 600, 1_200, 2_500, 5_000, 10_000];
export const CALL_STOPS = [20, 100, 400, 1_500, 6_000, 25_000, 100_000, 400_000, 1_500_000];

export const COST_PRESETS: WorkloadPreset[] = [
  { id: "help-desk", label: "Help desk", workload: { promptTokens: 2_000, replyTokens: 300, callsPerDay: 6_000, cacheHit: 0.7 } },
  { id: "doc-qa", label: "Doc Q&A", workload: { promptTokens: 24_000, replyTokens: 600, callsPerDay: 1_500, cacheHit: 0.4 } },
  { id: "code-agent", label: "Code agent", workload: { promptTokens: 48_000, replyTokens: 2_500, callsPerDay: 400, cacheHit: 0.85 } },
];

/** Invented models at illustrative prices. Replace with your own list. */
export const COST_SAMPLE_MODELS: CostModel[] = [
  { id: "orion-max", name: "Orion Max", vendor: "Northlight", input: 6, cachedInput: 0.6, output: 24 },
  { id: "orion", name: "Orion", vendor: "Northlight", input: 2.2, cachedInput: 0.22, output: 9 },
  { id: "orion-lite", name: "Orion Lite", vendor: "Northlight", input: 0.35, cachedInput: 0.035, output: 1.6 },
  { id: "tern-pro", name: "Tern Pro", vendor: "Saltmarsh", input: 1.2, cachedInput: 0.6, output: 10 },
  { id: "tern-mini", name: "Tern Mini", vendor: "Saltmarsh", input: 0.15, cachedInput: 0.075, output: 0.6 },
  { id: "basalt-72b", name: "Basalt 72B", vendor: "Open weights", input: 0.2, output: 0.9 },
];

export interface LlmCostCalculatorProps {
  models?: CostModel[];
  /** Controlled workload. Values between stops still price exactly; each slider shows the nearest stop. */
  workload?: Workload;
  defaultWorkload?: Workload;
  onWorkloadChange?: (workload: Workload) => void;
  /** Controlled selected model id. Unknown ids select the cheapest row. */
  selected?: string;
  defaultSelected?: string;
  onSelectedChange?: (id: string, model: CostModel) => void;
  /** Workload shortcuts. Moving a slider off every preset marks Custom. false hides the row. */
  presets?: WorkloadPreset[] | false;
  daysPerMonth?: number;
  /** loading keeps the list's height with placeholder rows; error shows `error` with Try again when onRetry is set. */
  status?: "ready" | "loading" | "error";
  error?: string;
  onRetry?: () => void;
  title?: string;
  description?: string;
  /** Fine print at the bottom. null hides it. */
  footnote?: ReactNode;
  className?: string;
}

const usd = (n: number, digits = 0) => `$${n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
/** Cents under $10 (a light workload would otherwise read $0 on every row), whole dollars up to a million, then $1.24M. */
const money = (n: number) => (n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : n < 9.995 ? usd(n, 2) : usd(Math.round(n)));
const perCallText = (n: number) => (n >= 0.1 ? usd(n, 2) : n >= 0.001 ? usd(n, 4) : usd(n, 5));
const tokens = (n: number) => (n >= 1_000 ? `${n / 1_000 >= 10 ? Math.round(n / 1_000) : +(n / 1_000).toFixed(1)}K` : String(n));
const count = (n: number) => (n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)}M` : n.toLocaleString("en-US"));
const nearest = (stops: number[], v: number) => stops.reduce((best, s, i) => (Math.abs(s - v) < Math.abs((stops[best] ?? 0) - v) ? i : best), 0);
const same = (a: Workload, b: Workload) => a.promptTokens === b.promptTokens && a.replyTokens === b.replyTokens && a.callsPerDay === b.callsPerDay && Math.abs(a.cacheHit - b.cacheHit) < 0.001;
const ordinal = (n: number) => `${n}${n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th"}`;

const CSS = `
.su-llmc-bar { transform-origin: left center; transition: transform var(--su-dur-slow, 280ms) var(--su-ease-out, cubic-bezier(0.22, 1, 0.36, 1)); }
.su-llmc-pulse { animation: su-llm-cost-pulse 1.4s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .su-llmc-bar { transition: none; } .su-llmc-pulse { animation: none; } }
`;

function Monogram({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-foreground/[0.07] text-[10px] font-semibold tracking-tight text-foreground/80">
      {initials(name)}
    </span>
  );
}

export function LlmCostCalculator(props: LlmCostCalculatorProps) {
  // Data that comes after the sample starts afresh.
  return <LlmCostCalculatorView key={props.models ? "data" : "sample"} {...props} />;
}

function LlmCostCalculatorView({
  models = COST_SAMPLE_MODELS,
  workload: workloadProp,
  defaultWorkload,
  onWorkloadChange,
  selected: selectedProp,
  defaultSelected,
  onSelectedChange,
  presets = COST_PRESETS,
  daysPerMonth = 30,
  status = "ready",
  error,
  onRetry,
  title = "Cost by model",
  description = models === COST_SAMPLE_MODELS ? "Made-up rates in USD for every million tokens." : "Rates in USD for every million tokens.",
  footnote = "Planning figures only. The maths runs on this page and no data leaves it.",
  className,
}: LlmCostCalculatorProps) {
  const uid = useId();
  const [ownWorkload, setOwnWorkload] = useState<Workload>(() => defaultWorkload ?? (presets && presets[0] ? presets[0].workload : COST_PRESETS[0]!.workload));
  const workload = workloadProp ?? ownWorkload;
  const setWorkload = (next: Workload) => {
    if (!workloadProp) setOwnWorkload(next);
    onWorkloadChange?.(next);
  };

  const ranked = useMemo(
    () =>
      models
        .map((m) => ({ model: m, cost: monthlyCost(m, workload, daysPerMonth) }))
        .sort((a, b) => a.cost.total - b.cost.total || a.model.name.localeCompare(b.model.name)),
    [models, workload, daysPerMonth],
  );
  const top = ranked.length ? ranked[ranked.length - 1]!.cost.total : 0;

  const [ownSelected, setOwnSelected] = useState(defaultSelected);
  const wanted = selectedProp ?? ownSelected;
  const current = ranked.find((r) => r.model.id === wanted) ?? ranked[0];
  const select = (id: string, focus = false) => {
    const hit = ranked.find((r) => r.model.id === id);
    if (!hit) return;
    if (selectedProp === undefined) setOwnSelected(id);
    onSelectedChange?.(id, hit.model);
    if (focus) requestAnimationFrame(() => document.getElementById(`${uid}-row-${id}`)?.focus());
  };

  const list = useRef<HTMLUListElement>(null);
  useFlip(list, { selector: ":scope > [data-su-flip]" });

  // A row, Try again or a placeholder can vanish under focus when the status changes: the list area takes it.
  const area = useRef<HTMLDivElement>(null);
  const focusInArea = useRef(false);
  useEffect(() => {
    if (!focusInArea.current) return;
    if (!area.current?.contains(document.activeElement)) area.current?.focus();
  }, [status, models.length]);

  // One calm announcement once the figures settle, never per drag step.
  const ready = status === "ready" && !!current;
  const rank = current ? ranked.indexOf(current) + 1 : 0;
  const message = ready ? `${current!.model.name}: ${money(current!.cost.total)} a month, ${rank === 1 ? "the cheapest" : `${ordinal(rank)} cheapest`} of ${ranked.length}.` : status === "loading" ? "Loading prices." : status === "error" ? `Couldn't load prices. ${error ?? ""}` : "";
  const [said, setSaid] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setSaid(message), 500);
    return () => clearTimeout(t);
  }, [message]);

  const presetValue = presets ? (presets.find((p) => same(p.workload, workload))?.id ?? "custom") : "custom";

  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    if (!current) return;
    const i = ranked.indexOf(current);
    const to = e.key === "ArrowDown" || e.key === "ArrowRight" ? Math.min(ranked.length - 1, i + 1) : e.key === "ArrowUp" || e.key === "ArrowLeft" ? Math.max(0, i - 1) : e.key === "Home" ? 0 : e.key === "End" ? ranked.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    if (to !== i) select(ranked[to]!.model.id, true);
  };

  const slider = (label: string, stops: number[], value: number, fmt: (n: number) => string, put: (n: number) => Workload) => {
    const at = nearest(stops, value);
    return (
      <Slider
        size="sm"
        label={label}
        min={0}
        max={stops.length - 1}
        step={1}
        largeStep={2}
        value={at}
        formatValue={(i) => fmt(i === at ? value : (stops[i] ?? 0))}
        onValueChange={(i) => setWorkload(put(stops[i] ?? 0))}
      />
    );
  };

  const busy = status === "loading";
  const rows = busy ? Math.max(3, models.length || 6) : 0;

  return (
    <section aria-labelledby={`${uid}-title`} aria-busy={busy || undefined} className={cn("@container w-full max-w-[680px] rounded-[14px] bg-card p-4 text-card-foreground shadow-[0_0_0_1px_var(--border)] @min-[480px]:p-6", className)}>
      <MotionStyle />
      <style href="su-llm-cost-calculator" precedence="default">
        {CSS}
      </style>

      <header className="flex flex-col gap-3 @min-[520px]:flex-row @min-[520px]:items-start @min-[520px]:justify-between">
        <div className="min-w-0">
          <h2 id={`${uid}-title`} className="text-[15px] font-semibold leading-6">
            {title}
          </h2>
          {description && <p className="text-[13px] leading-5 text-muted-foreground">{description}</p>}
        </div>
        <div className="shrink-0 @min-[520px]:text-right" aria-hidden="true">
          <div className="text-[28px] font-semibold leading-8 tracking-tight tabular-nums">{ready ? <Odometer value={current!.cost.total} format={money} /> : <span className="text-muted-foreground">$–</span>}</div>
          <div className="text-[13px] leading-5 text-muted-foreground">
            {ready ? (
              <SwapText value={current!.model.id}>a month on {current!.model.name}</SwapText>
            ) : (
              "a month"
            )}
          </div>
        </div>
      </header>

      {presets && presets.length > 0 && (
        <div className="-mx-1 mt-4 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          <SegmentedControl
            aria-label="Workload"
            size="sm"
            value={presetValue}
            onValueChange={(v) => {
              const p = presets.find((x) => x.id === v);
              if (p) setWorkload(p.workload);
            }}
            options={[...presets.map((p) => ({ value: p.id, label: p.label })), { value: "custom", label: "Your mix" }]}
          />
        </div>
      )}

      <div className="mt-4 grid gap-x-8 gap-y-4 @min-[560px]:grid-cols-2">
        {slider("Prompt per call", PROMPT_STOPS, workload.promptTokens, (n) => `${tokens(n)} tokens`, (n) => ({ ...workload, promptTokens: n }))}
        {slider("Reply per call", REPLY_STOPS, workload.replyTokens, (n) => `${tokens(n)} tokens`, (n) => ({ ...workload, replyTokens: n }))}
        {slider("Calls a day", CALL_STOPS, workload.callsPerDay, count, (n) => ({ ...workload, callsPerDay: n }))}
        <Slider
          size="sm"
          label="Prompt from cache"
          min={0}
          max={95}
          step={5}
          value={Math.round(workload.cacheHit * 100)}
          formatValue={(v) => `${v}%`}
          onValueChange={(v) => setWorkload({ ...workload, cacheHit: v / 100 })}
        />
      </div>

      <div
        ref={area}
        tabIndex={-1}
        aria-label="Models"
        onFocus={() => (focusInArea.current = true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) focusInArea.current = false;
        }}
        className="mt-5 border-t pt-3 outline-none"
      >
        <div className="flex items-baseline justify-between px-2 pb-1.5 text-[12px] text-muted-foreground">
          <span id={`${uid}-list`}>Cheapest first</span>
          <span>Monthly</span>
        </div>

        {status === "error" ? (
          <div role="alert" className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-[10px] bg-muted/50 px-4 py-6 text-center">
            <p className="flex items-center gap-1.5 text-[14px] font-medium">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="size-4 text-destructive">
                <circle cx="8" cy="8" r="6" />
                <path d="M8 4.75v3.75M8 11h.01" />
              </svg>
              Couldn&apos;t load prices
            </p>
            {error && <p className="max-w-80 text-[13px] leading-5 text-muted-foreground">{error}</p>}
            {onRetry && (
              <Button size="sm" variant="secondary" onClick={onRetry} className="mt-1">
                Try again
              </Button>
            )}
          </div>
        ) : busy ? (
          <ul aria-hidden="true" className="flex flex-col gap-1">
            {Array.from({ length: rows }, (_, i) => (
              <li key={i} className="flex h-12 items-center gap-3 rounded-[10px] px-2">
                <span className="su-llmc-pulse size-6 rounded-full bg-muted" style={{ animationDelay: `${i * 90}ms` }} />
                <span className="flex flex-1 flex-col gap-2">
                  <span className="su-llmc-pulse h-2.5 w-28 rounded-full bg-muted" style={{ animationDelay: `${i * 90}ms` }} />
                  <span className="su-llmc-pulse h-1 w-full rounded-full bg-muted" style={{ animationDelay: `${i * 90}ms` }} />
                </span>
                <span className="su-llmc-pulse h-2.5 w-14 rounded-full bg-muted" style={{ animationDelay: `${i * 90}ms` }} />
              </li>
            ))}
          </ul>
        ) : ranked.length === 0 ? (
          <p className="flex min-h-40 items-center justify-center rounded-[10px] bg-muted/50 px-4 text-center text-[13px] text-muted-foreground">No models to compare yet.</p>
        ) : (
          <ul ref={list} role="radiogroup" aria-labelledby={`${uid}-list`} onKeyDown={onListKey} className="flex flex-col gap-1">
            {ranked.map(({ model, cost }, i) => {
              const on = model === current!.model;
              const share = top > 0 ? cost.total / top : 0;
              return (
                <li
                  key={model.id}
                  id={`${uid}-row-${model.id}`}
                  data-su-flip={model.id}
                  role="radio"
                  aria-checked={on}
                  tabIndex={on ? 0 : -1}
                  aria-label={`${model.name}${model.vendor ? `, ${model.vendor}` : ""}: ${money(cost.total)} a month, ${ordinal(i + 1)} cheapest`}
                  onClick={() => select(model.id)}
                  className={cn(
                    "relative grid cursor-pointer grid-cols-[1.25rem_1.5rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 rounded-[10px] px-2 py-2 outline-none transition-colors hover:bg-muted/60 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring @min-[520px]:grid-cols-[1.25rem_1.5rem_minmax(0,11rem)_minmax(0,1fr)_auto]",
                    on && "bg-muted hover:bg-muted",
                  )}
                >
                  <span className="text-[12px] tabular-nums text-muted-foreground">{i + 1}</span>
                  <span className="grid size-6 place-items-center">{model.mark ?? <Monogram name={model.name} />}</span>
                  <span className="min-w-0">
                    <span className={cn("block truncate text-[14px] leading-5", on && "font-medium")}>{model.name}</span>
                    {model.vendor && <span className="block truncate text-[12px] leading-4 text-muted-foreground">{model.vendor}</span>}
                  </span>
                  <span aria-hidden="true" className="col-span-2 col-start-3 row-start-2 h-1 overflow-hidden rounded-full bg-foreground/8 @min-[520px]:col-span-1 @min-[520px]:col-start-4 @min-[520px]:row-start-1">
                    <span className={cn("su-llmc-bar block h-full w-full rounded-full", on ? "bg-primary" : "bg-foreground/30")} style={{ transform: `scaleX(${Math.max(0.015, share)})` }} />
                  </span>
                  <span aria-hidden="true" className={cn("col-start-4 row-start-1 min-w-[4.5rem] text-right text-[14px] tabular-nums @min-[520px]:col-start-5", on && "font-medium")}>
                    <TickNumber value={cost.total} format={money} ms={240} />
                  </span>
                  {on && <span aria-hidden="true" className="absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-primary" />}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {ready && (
        <footer className="mt-4 border-t pt-4">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 @min-[520px]:grid-cols-4">
            {[
              ["Fresh prompt", money(current!.cost.input)],
              ["Cache reads", money(current!.cost.cached)],
              ["Replies", money(current!.cost.output)],
              ["One call", perCallText(current!.cost.perCall)],
            ].map(([k, v]) => (
              <div key={k} className="min-w-0">
                <dt className="text-[12px] text-muted-foreground">{k}</dt>
                <dd className="text-[14px] font-medium tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[12px] leading-5 text-muted-foreground">
            <SwapText value={current!.model.id}>
              Rates for {current!.model.name}, each million tokens: prompt {usd(current!.model.input, 2)}, cached prompt {usd(current!.model.cachedInput ?? current!.model.input, 2)}, reply {usd(current!.model.output, 2)}.
            </SwapText>
          </p>
          {footnote && <p className="mt-1 text-[12px] leading-5 text-muted-foreground">{footnote}</p>}
        </footer>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {said}
      </p>
    </section>
  );
}

export default LlmCostCalculator;
