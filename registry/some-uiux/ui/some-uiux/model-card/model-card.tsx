"use client";
/** @registry name="model-card" type="ui" title="Model Card" description="The detail card for one AI model: modalities, limits, per-token prices, a monthly volume slider with a live cost estimate and benchmark bars that show each model's rank on hover or focus. Switching models rolls every number in place, and Compare flips the card into a two-column table where the stronger figure on each row gets a check. The card never changes size." */

/*
 * Model Card. All four bodies (details, compare, skeleton, error) overlap in a single CSS grid area, so the height comes
 * from the biggest one and switching views, models or benchmarks never moves anything around it. Numbers roll with
 * the kit Odometer; bars and the context gauge move by scaleX on the glide curve. Hidden panels stay mounted and inert.
 */

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, SwapText } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu } from "@/components/ui/some-uiux/menu";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Switch } from "@/components/ui/some-uiux/switch";

export type ModelCardModality = "text" | "image" | "pdf" | "audio" | "video" | "tools" | "reasoning";
export type ModelCardView = "details" | "compare";

export interface ModelCardModel {
  /** API model id, shown in the footer and copied by Copy model id. */
  id: string;
  name: string;
  provider: string;
  /** Decorative mark beside the name. A monogram of the provider without one. */
  mark?: ReactNode;
  /** One sentence of about 90 characters; two lines are reserved and longer text is clamped. */
  summary?: string;
  modalities?: ModelCardModality[];
  /** Tokens. 1_000_000 reads as 1M. */
  contextWindow?: number;
  maxOutput?: number;
  /** "YYYY-MM" renders as a short month and year ("2026-04" → Apr 2026); other labels pass through untouched. */
  knowledgeCutoff?: string;
  /** Per million tokens. */
  pricing?: { input: number; output: number; cachedInput?: number };
  /** Benchmark id → score. */
  scores?: Record<string, number>;
}

export interface ModelCardBenchmark {
  id: string;
  name: string;
  /** Label in the switcher. Default `name`. */
  shortName?: string;
  /** Follows the name in the caption. */
  description?: string;
  /** Fills a bar. Default 100. */
  max?: number;
  /** After each score. Default "%". */
  unit?: string;
}

export interface ModelCardProps {
  model: ModelCardModel;
  /** Other models. The first two sit under the model in the benchmark rows; any can be compared. The model itself is filtered out, so one pool works for every model. [] hides Compare. */
  rivals?: ModelCardModel[];
  benchmarks?: ModelCardBenchmark[];
  view?: ModelCardView;
  defaultView?: ModelCardView;
  onViewChange?: (view: ModelCardView) => void;
  compareWith?: string;
  defaultCompareWith?: string;
  onCompareWithChange?: (id: string) => void;
  defaultBenchmark?: string;
  onBenchmarkChange?: (id: string) => void;
  /** Starting monthly volume, snapped to the nearest stop (1M to 1B). Default 100M. */
  defaultMonthlyTokens?: number;
  onMonthlyTokensChange?: (tokens: number) => void;
  /** Share of the volume billed at the input price; the rest at the output price. Default 0.75. */
  inputShare?: number;
  /** ISO 4217 currency. Default "USD". */
  currency?: string;
  /** Labels prices and scores as samples. Default true; set false once the figures are real. */
  sample?: boolean;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  onCopyId?: (id: string) => void;
  /** Renders a primary select button in the footer, for pickers. */
  onSelect?: (model: ModelCardModel) => void;
  selected?: boolean;
  selectLabel?: string;
  className?: string;
  style?: CSSProperties;
}

/* ── Pure helpers ── */

export const MODEL_CARD_VOLUMES = [1e6, 2e6, 5e6, 1e7, 2e7, 5e7, 1e8, 2e8, 5e8, 1e9];
const MODALITIES: { id: ModelCardModality; label: string }[] = [
  { id: "text", label: "Text" },
  { id: "image", label: "Image" },
  { id: "audio", label: "Audio" },
  { id: "video", label: "Video" },
  { id: "pdf", label: "PDF" },
  { id: "reasoning", label: "Thinking" },
  { id: "tools", label: "Tool use" },
];
/** Rough English words per token, for the plain-language size under the context bar. */
const WORDS_PER_TOKEN = 0.75;
/** 900_000 → "900K", 1_500_000 → "1.5M". */
const compactWords = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(/\.0$/, "")}M` : `${Math.round(n / 1e3)}K`);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** 1_000_000 → { value: 1, suffix: "M" }; 128_000 → { value: 128, suffix: "K" }. */
export function compactTokens(n: number): { value: number; suffix: string } {
  if (n >= 1e9) return { value: n / 1e9, suffix: "B" };
  if (n >= 1e6) return { value: n / 1e6, suffix: "M" };
  if (n >= 1e3) return { value: n / 1e3, suffix: "K" };
  return { value: n, suffix: "" };
}

export function formatCutoff(cutoff: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(cutoff);
  return m ? `${MONTHS[Number(m[2]) - 1] ?? m[2]} ${m[1]}` : cutoff;
}

/** Monthly cost of `tokens`, billed `inputShare` at the input price and the rest at the output price (per million). */
export function monthlyCost(pricing: ModelCardModel["pricing"], tokens: number, inputShare: number): number | undefined {
  if (!pricing) return undefined;
  return ((tokens * inputShare) / 1e6) * pricing.input + ((tokens * (1 - inputShare)) / 1e6) * pricing.output;
}

export function nearestVolume(tokens: number): number {
  let best = 0;
  for (let i = 1; i < MODEL_CARD_VOLUMES.length; i++) if (Math.abs(Math.log(MODEL_CARD_VOLUMES[i] / tokens)) < Math.abs(Math.log(MODEL_CARD_VOLUMES[best] / tokens))) best = i;
  return best;
}

/** The margin on the better of two values: +2.3 for scores, 2x for large ratios, otherwise a percentage. */
export function margin(a: number, b: number, kind: "higher" | "lower", score: boolean): string {
  if (score) return `+${Math.abs(a - b).toFixed(1)}`;
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  if (small <= 0) return "";
  const ratio = big / small;
  if (ratio >= 2) return `${ratio >= 10 ? Math.round(ratio) : +ratio.toFixed(1)}x`;
  return kind === "higher" ? `+${Math.round((ratio - 1) * 100)}%` : `−${Math.round((1 - small / big) * 100)}%`;
}

/** Rank of each model with a score for `benchmark`, best first. */
export function rankModels(models: ModelCardModel[], benchmark: string): { id: string; score: number; rank: number }[] {
  return models
    .filter((m) => typeof m.scores?.[benchmark] === "number")
    .map((m) => ({ id: m.id, score: m.scores![benchmark] }))
    .sort((a, b) => b.score - a.score)
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

/* ── Component ── */

export function ModelCard({
  model,
  rivals = [],
  benchmarks = [],
  view: viewProp,
  defaultView = "details",
  onViewChange,
  compareWith: compareProp,
  defaultCompareWith,
  onCompareWithChange,
  defaultBenchmark,
  onBenchmarkChange,
  defaultMonthlyTokens = 5e7,
  onMonthlyTokensChange,
  inputShare = 0.75,
  currency = "USD",
  sample = true,
  loading = false,
  error,
  onRetry,
  onCopyId,
  onSelect,
  selected = false,
  selectLabel = "Use model",
  className,
  style,
}: ModelCardProps) {
  const pool = rivals.filter((r) => r.id !== model.id);
  const [ownView, setOwnView] = useState<ModelCardView>(defaultView);
  const view: ModelCardView = pool.length ? (viewProp ?? ownView) : "details";
  const [ownRival, setOwnRival] = useState(defaultCompareWith);
  const rival = pool.find((r) => r.id === (compareProp ?? ownRival)) ?? pool[0];
  const offered = benchmarks.filter((b) => typeof model.scores?.[b.id] === "number");
  const [ownBench, setOwnBench] = useState(defaultBenchmark);
  const bench = offered.find((b) => b.id === ownBench) ?? offered[0];
  const [volume, setVolume] = useState(() => nearestVolume(defaultMonthlyTokens));
  const [focusRow, setFocusRow] = useState<string | null>(null);
  const [live, setLive] = useState("");
  const [copied, setCopied] = useState(false);
  const [copyLive, setCopyLive] = useState("");
  const titleId = useId();

  const money = (n: number, digits = 2) => new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
  const tokens = MODEL_CARD_VOLUMES[volume];
  const cost = monthlyCost(model.pricing, tokens, inputShare);

  // On first sight (40% visible) the bars fill from empty; after that they only slide between values.
  const root = useRef<HTMLElement>(null);
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const el = root.current;
    if (!el || grown) return;
    if (typeof IntersectionObserver === "undefined") {
      setGrown(true); // eslint-disable-line react-hooks/set-state-in-effect -- no observer: show the end state
      return;
    }
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setGrown(true), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [grown]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  const setView = (next: ModelCardView) => {
    if (viewProp === undefined) setOwnView(next);
    onViewChange?.(next);
    setLive(next === "compare" && rival ? `Comparing ${model.name} with ${rival.name}.` : `Showing details for ${model.name}.`);
  };
  const pickRival = (id: string) => {
    if (compareProp === undefined) setOwnRival(id);
    onCompareWithChange?.(id);
    const r = pool.find((p) => p.id === id);
    if (r) setLive(`Comparing ${model.name} with ${r.name}.`);
  };
  const pickBench = (id: string) => {
    setOwnBench(id);
    onBenchmarkChange?.(id);
    const b = offered.find((x) => x.id === id);
    if (b) setLive(`Benchmark: ${b.name}.`);
  };
  const copy = async () => {
    try {
      await navigator.clipboard?.writeText(model.id);
    } catch {
      // Clipboard can be blocked (permissions, insecure origin); the id stays visible to copy by hand.
    }
    setCopied(true);
    setCopyLive(`Copied ${model.id}.`);
    onCopyId?.(model.id);
  };

  const unit = bench?.unit ?? "%";
  const benchRows = bench ? [model, ...pool.slice(0, 2)] : [];
  const ranks = bench ? rankModels([model, ...pool], bench.id) : [];
  const leader = ranks[0];
  const readoutFor = (m: ModelCardModel) => {
    const score = bench ? m.scores?.[bench.id] : undefined;
    if (!bench || score === undefined) return `${m.name}: no ${bench?.shortName ?? "benchmark"} score listed.`;
    const r = ranks.find((x) => x.id === m.id)!;
    const gap = leader.id === m.id ? (ranks[1] ? `leads by ${(score - ranks[1].score).toFixed(1)}` : "the only score") : `${(leader.score - score).toFixed(1)} behind the leader`;
    return `${m.name}: ${score.toFixed(1)}${unit}, rank ${r.rank} of ${ranks.length}, ${gap}.`;
  };
  const readout = readoutFor(benchRows.find((m) => m.id === focusRow) ?? model);
  const maxContext = Math.max(...[model, ...pool].map((m) => m.contextWindow ?? 0), 1);

  const panel = (active: boolean) => ({
    inert: !active,
    "aria-hidden": !active || undefined,
    className: cn("[grid-area:1/1] min-w-0 transition-opacity motion-reduce:transition-none", active ? "opacity-100 duration-160 ease-out delay-100" : "pointer-events-none opacity-0 duration-100"),
  });
  const active: "details" | "compare" | "loading" | "error" = loading ? "loading" : error ? "error" : view;

  return (
    <article ref={root} aria-labelledby={titleId} aria-busy={loading || undefined} style={style} className={cn("@container w-full max-w-[640px] rounded-[14px] bg-card p-4 text-card-foreground shadow-[0_0_0_1px_var(--border)] @min-[480px]:p-6", className)}>
      <MotionStyle />
      <header className="flex items-center gap-3">
        <span aria-hidden="true" className="inline-flex size-8 shrink-0 items-center justify-center [&_svg]:size-7">
          {model.mark ?? <Monogram text={model.provider} />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={titleId} className="truncate text-[17px] font-semibold leading-6 tracking-[-0.01em]">
            <SwapText value={model.name}>{model.name}</SwapText>
          </h3>
          <p className="truncate text-[12.5px] leading-4 text-muted-foreground">
            <SwapText value={model.provider}>{model.provider}</SwapText>
          </p>
        </div>
        {pool.length > 0 && <Switch checked={view === "compare"} onCheckedChange={(on) => setView(on ? "compare" : "details")} disabled={loading || !!error} label="Compare" />}
      </header>

      <div className="mt-4 grid">
        {/* Details */}
        <div {...panel(active === "details")}>
          <p className="line-clamp-2 min-h-[2lh] text-[13.5px] leading-5 text-muted-foreground @max-[419px]:line-clamp-3 @max-[419px]:min-h-[3lh]">
            <SwapText value={model.summary}>{model.summary ?? "No summary yet."}</SwapText>
          </p>
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Modalities">
            {MODALITIES.map((m) => {
              const on = model.modalities?.includes(m.id) ?? false;
              return (
                <li key={m.id} className={cn("inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[12px] transition-colors duration-160", on ? "text-foreground shadow-[0_0_0_1px_var(--border)]" : "text-muted-foreground outline-1 -outline-offset-1 outline-dashed outline-border")}>
                  <ModalityGlyph id={m.id} />
                  {m.label}
                  <span className="sr-only">{on ? ", supported" : ", not supported"}</span>
                </li>
              );
            })}
          </ul>

          <dl className="mt-4 border-t border-border">
            <Spec label="Context window">
              <Tokens n={model.contextWindow} />
            </Spec>
            <Spec label="Max output">
              <Tokens n={model.maxOutput} />
            </Spec>
            <Spec label="Knowledge cutoff">
              <SwapText value={model.knowledgeCutoff}>{model.knowledgeCutoff ? formatCutoff(model.knowledgeCutoff) : <NotListed />}</SwapText>
            </Spec>
          </dl>
          <div className="flex items-center gap-3 py-3">
            <div aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
              <div className="h-full origin-left rounded-full bg-foreground transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none" style={{ transform: `scaleX(${grown ? (model.contextWindow ?? 0) / maxContext : 0})` }} />
            </div>
            <p className="shrink-0 text-[12px] text-muted-foreground tabular-nums">
              {model.contextWindow ? (
                <>
                  Roughly <Odometer value={Math.round((model.contextWindow * WORDS_PER_TOKEN) / 1e4) * 1e4} format={compactWords} /> words
                </>
              ) : (
                "Context not listed"
              )}
            </p>
          </div>

          <dl className="border-t border-border">
            <Spec label="Input price">{model.pricing ? <PerMillion><Odometer value={model.pricing.input} format={(n) => money(n)} /></PerMillion> : <NotListed />}</Spec>
            <Spec label="Output price">{model.pricing ? <PerMillion><Odometer value={model.pricing.output} format={(n) => money(n)} /></PerMillion> : <NotListed />}</Spec>
            <Spec label="Cache read price">{model.pricing?.cachedInput !== undefined ? <PerMillion><Odometer value={model.pricing.cachedInput} format={(n) => money(n)} /></PerMillion> : <NotListed />}</Spec>
          </dl>

          <div className="pt-3">
            <Slider
              label="Tokens a month"
              min={0}
              max={MODEL_CARD_VOLUMES.length - 1}
              step={1}
              largeStep={2}
              value={volume}
              onValueChange={(i) => {
                setVolume(i);
                onMonthlyTokensChange?.(MODEL_CARD_VOLUMES[i]);
              }}
              formatValue={(i) => {
                const c = compactTokens(MODEL_CARD_VOLUMES[i]);
                return `${c.value}${c.suffix} tokens`;
              }}
            />
            <div className="mt-3 flex items-baseline justify-between gap-3">
              <span className="text-[12.5px] text-muted-foreground">Projected bill</span>
              <span className="text-[20px] font-medium leading-7 tracking-[-0.01em] tabular-nums">
                {cost !== undefined ? <Odometer value={Math.round(cost)} format={(n) => money(n, 0)} /> : <NotListed />}
                <span className="ml-0.5 text-[12.5px] font-normal text-muted-foreground">/mo</span>
              </span>
            </div>
          </div>

          {bench && (
            <section aria-label="Benchmarks" className="mt-4 border-t border-border pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-[13.5px] font-medium">Benchmarks</h4>
                {offered.length > 1 && <SegmentedControl aria-label="Benchmark" size="sm" value={bench.id} onValueChange={pickBench} options={offered.map((b) => ({ value: b.id, label: b.shortName ?? b.name }))} />}
              </div>
              <ul className="mt-3 grid gap-1" onPointerLeave={() => setFocusRow(null)}>
                {benchRows.map((m, i) => {
                  const score = m.scores?.[bench.id];
                  const dim = focusRow !== null && focusRow !== m.id;
                  return (
                    <li
                      key={i}
                      tabIndex={0}
                      aria-label={readoutFor(m)}
                      onPointerEnter={() => setFocusRow(m.id)}
                      onFocus={() => setFocusRow(m.id)}
                      onBlur={() => setFocusRow(null)}
                      className={cn("grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)_3.5rem] items-center gap-3 rounded-[8px] px-2 py-1.5 transition-[opacity,background-color] duration-160 motion-reduce:transition-none @max-[359px]:grid-cols-[minmax(0,1fr)_3.5rem]", focusRing, focusRow === m.id && "bg-muted", dim && "opacity-50")}
                    >
                      <span className="flex min-w-0 items-center gap-2 text-[13px]">
                        <span aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center [&_svg]:size-4">
                          {m.mark ?? <Monogram text={m.provider} small />}
                        </span>
                        <span className={cn("truncate", i === 0 && "font-medium")}>
                          <SwapText value={m.name}>{m.name}</SwapText>
                        </span>
                      </span>
                      <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted @max-[359px]:order-last @max-[359px]:col-span-2">
                        <span
                          className={cn("block h-full origin-left rounded-full transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", i === 0 ? "bg-foreground" : "bg-muted-foreground/45")}
                          style={{ transform: `scaleX(${grown && score !== undefined ? Math.min(1, score / (bench.max ?? 100)) : 0})`, transitionDelay: `${i * 40}ms` }}
                        />
                      </span>
                      <span className="text-end text-[13px] tabular-nums">{score !== undefined ? <Odometer value={Math.round(score * 10)} format={(n) => `${(n / 10).toFixed(1)}${unit}`} /> : <span className="text-muted-foreground">None</span>}</span>
                    </li>
                  );
                })}
              </ul>
              <p aria-hidden="true" className="mt-2 min-h-[2lh] text-[12px] leading-[18px] text-muted-foreground @max-[479px]:min-h-[3lh]">
                <SwapText value={readout}>{readout}</SwapText>
              </p>
              {/* Every caption is laid out in the same cell, so switching benchmarks never changes the height. */}
              <p className="mt-1 grid text-[12px] leading-[18px] text-muted-foreground">
                {offered.map((b) => (
                  <span key={b.id} aria-hidden={b.id !== bench.id || undefined} className={cn("[grid-area:1/1]", b.id !== bench.id && "invisible")}>
                    {b.name}
                    {b.description ? `, ${b.description}` : ""}.{sample ? " Sample prices and scores, for illustration only." : ""}
                  </span>
                ))}
              </p>
            </section>
          )}
        </div>

        {/* Compare */}
        {rival && (
          <div {...panel(active === "compare")}>
            <CompareTable model={model} rival={rival} pool={pool} onPick={pickRival} benchmarks={benchmarks} tokens={tokens} inputShare={inputShare} money={money} sample={sample} />
          </div>
        )}

        {/* Loading */}
        <div {...panel(active === "loading")} aria-hidden="true">
          <div className="grid gap-3">
            {[90, 60, 100, 100, 100, 70, 100, 100, 100, 85].map((w, i) => (
              <div key={i} className="h-4 animate-pulse rounded-[6px] bg-muted motion-reduce:animate-none" style={{ width: `${w}%` }} />
            ))}
          </div>
        </div>

        {/* Error */}
        <div {...panel(active === "error")}>
          {error && (
            <div role="alert" className="flex flex-col items-start gap-3 rounded-[10px] bg-muted/60 p-4">
              <p className="text-[13.5px] font-medium">Couldn&apos;t load model details</p>
              <p className="text-[13px] text-muted-foreground">{error}</p>
              {onRetry && (
                <Button variant="secondary" size="sm" onClick={onRetry}>
                  Retry
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      <footer className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <code className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-muted-foreground">
          <SwapText value={model.id}>{model.id}</SwapText>
        </code>
        <Button variant="secondary" size="sm" onClick={copy} icon={copied ? <CheckGlyph /> : <CopyGlyph />}>
          <span className="inline-grid">
            <span aria-hidden="true" className="invisible [grid-area:1/1]">
              Copy id
            </span>
            <span className="[grid-area:1/1]">{copied ? "Copied" : "Copy id"}</span>
          </span>
        </Button>
        {onSelect && (
          <Button variant={selected ? "secondary" : "primary"} size="sm" aria-pressed={selected} onClick={() => onSelect(model)} icon={selected ? <CheckGlyph /> : undefined}>
            {selected ? "Selected" : selectLabel}
          </Button>
        )}
      </footer>
      <p className="sr-only" role="status" aria-live="polite">
        {loading ? "Loading model details." : live}
      </p>
      <p className="sr-only" role="status" aria-live="polite">
        {copyLive}
      </p>
    </article>
  );
}

/** A price with its unit: dollars for a million tokens. */
function PerMillion({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <span className="ml-0.5 text-[12px] font-normal text-muted-foreground">/M tokens</span>
    </>
  );
}

function Spec({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border py-2.5 last:border-b-0">
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="text-[13.5px] tabular-nums">{children}</dd>
    </div>
  );
}

function Tokens({ n }: { n?: number }) {
  if (n === undefined) return <NotListed />;
  const c = compactTokens(n);
  return (
    <span className="inline-flex items-baseline gap-1">
      <Odometer value={c.value * 10} format={(v) => `${+(v / 10).toFixed(1)}${c.suffix}`} />
      <span className="text-muted-foreground">tokens</span>
    </span>
  );
}

function NotListed() {
  return <span className="text-muted-foreground">Not listed</span>;
}

interface CompareRow {
  label: string;
  a?: number;
  b?: number;
  show: (n: number) => ReactNode;
  better: "higher" | "lower";
  score?: boolean;
  text?: [string | undefined, string | undefined];
}

function CompareTable({ model, rival, pool, onPick, benchmarks, tokens, inputShare, money, sample }: { model: ModelCardModel; rival: ModelCardModel; pool: ModelCardModel[]; onPick: (id: string) => void; benchmarks: ModelCardBenchmark[]; tokens: number; inputShare: number; money: (n: number, digits?: number) => string; sample: boolean }) {
  const vol = compactTokens(tokens);
  const cutoffNum = (s?: string) => (s && /^\d{4}-\d{2}$/.test(s) ? Number(s.replace("-", "")) : undefined);
  const tokenCell = (n: number) => {
    const c = compactTokens(n);
    return `${+c.value.toFixed(1)}${c.suffix}`;
  };
  const rows: CompareRow[] = [
    { label: "Context window", a: model.contextWindow, b: rival.contextWindow, show: tokenCell, better: "higher" },
    { label: "Max output", a: model.maxOutput, b: rival.maxOutput, show: tokenCell, better: "higher" },
    { label: "Knowledge cutoff", a: cutoffNum(model.knowledgeCutoff), b: cutoffNum(rival.knowledgeCutoff), show: () => "", better: "higher", text: [model.knowledgeCutoff && formatCutoff(model.knowledgeCutoff), rival.knowledgeCutoff && formatCutoff(rival.knowledgeCutoff)] },
    { label: "Input price", a: model.pricing?.input, b: rival.pricing?.input, show: (n) => `${money(n)}/M`, better: "lower" },
    { label: "Output price", a: model.pricing?.output, b: rival.pricing?.output, show: (n) => `${money(n)}/M`, better: "lower" },
    { label: `Cost at ${vol.value}${vol.suffix}/mo`, a: monthlyCost(model.pricing, tokens, inputShare), b: monthlyCost(rival.pricing, tokens, inputShare), show: (n) => money(Math.round(n), 0), better: "lower" },
    ...benchmarks.map((bm) => ({ label: bm.shortName ?? bm.name, a: model.scores?.[bm.id], b: rival.scores?.[bm.id], show: (n: number) => `${n.toFixed(1)}${bm.unit ?? "%"}`, better: "higher" as const, score: true })),
  ];
  let leadA = 0;
  let leadB = 0;
  const winner = (r: CompareRow): "a" | "b" | null => {
    if (r.a === undefined || r.b === undefined || r.a === r.b) return null;
    return (r.better === "higher") === r.a > r.b ? "a" : "b";
  };
  for (const r of rows) {
    const w = winner(r);
    if (w === "a") leadA++;
    if (w === "b") leadB++;
  }
  const cell = (r: CompareRow, side: "a" | "b") => {
    const v = side === "a" ? r.a : r.b;
    const t = r.text?.[side === "a" ? 0 : 1];
    const w = winner(r) === side;
    return (
      <td className="py-2 text-end align-top text-[13px] tabular-nums @max-[519px]:py-0.5">
        <span className={cn("inline-flex items-center justify-end gap-1", w && "font-medium")}>
          {w && <CheckGlyph className="size-3.5 text-primary" />}
          {t ?? (v !== undefined ? <SwapText value={v}>{r.show(v)}</SwapText> : <span className="text-muted-foreground">Not listed</span>)}
          {w && <span className="sr-only"> better</span>}
        </span>
        {w && r.a !== undefined && r.b !== undefined && !r.text && <span className="block text-[11.5px] font-normal text-muted-foreground @max-[519px]:hidden">{margin(r.a, r.b, r.better, !!r.score)}</span>}
      </td>
    );
  };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] text-muted-foreground">Compared with</span>
        <Menu
          aria-label="Compare with"
          items={pool.map((p) => ({ id: p.id, label: p.name, description: p.provider, kind: "radio" as const, checked: p.id === rival.id }))}
          onSelect={(item) => onPick(item.id)}
          trigger={
            <Button variant="secondary" size="sm" aria-label={`${rival.name}, compare with another model`} iconRight={<ChevronGlyph />}>
              <span className="max-w-[12rem] truncate">{rival.name}</span>
            </Button>
          }
        />
      </div>
      <table className="mt-3 w-full table-fixed border-collapse">
        <caption className="sr-only">
          {model.name} compared with {rival.name}
        </caption>
        <thead>
          <tr className="border-b border-border text-[12px] text-muted-foreground">
            <th scope="col" className="w-[38%] py-2 text-start font-normal @max-[519px]:w-[34%]">
              <span className="sr-only">Spec</span>
            </th>
            <th scope="col" className="truncate py-2 text-end font-medium text-foreground">
              {model.name}
            </th>
            <th scope="col" className="truncate py-2 text-end font-medium text-foreground">
              {rival.name}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-b border-border last:border-b-0">
              <th scope="row" className="py-2 text-start align-top text-[13px] font-normal text-muted-foreground">
                {r.label}
              </th>
              {cell(r, "a")}
              {cell(r, "b")}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-[12px] leading-[18px] text-muted-foreground">
        {model.name} is ahead on {leadA}, {rival.name} on {leadB} of {rows.length}.{sample ? " Sample figures, not official." : ""}
      </p>
    </div>
  );
}

/** A neutral monogram for a provider without a mark. */
function Monogram({ text, small }: { text: string; small?: boolean }) {
  return (
    <span className={cn("inline-flex items-center justify-center rounded-[6px] bg-muted font-semibold text-foreground", small ? "size-4 rounded-[4px] text-[9px]" : "size-7 text-[12px]")}>
      {text.trim().charAt(0).toUpperCase()}
    </span>
  );
}

function ModalityGlyph({ id }: { id: ModelCardModality }) {
  const d: Record<ModelCardModality, ReactNode> = {
    text: <path d="M3.5 4h9M8 4v8.5" />,
    image: (
      <>
        <rect x="2.5" y="3" width="11" height="10" rx="1.5" />
        <path d="M2.8 11l3.2-3 2.5 2.3 1.8-1.6 2.9 2.6" />
      </>
    ),
    pdf: <path d="M4 2.5h5l3 3v8H4zM9 2.5v3h3M6 9h4M6 11.2h3" />,
    audio: <path d="M3 7v2M5.5 5v6M8 3v10M10.5 5.5v5M13 7v2" />,
    video: (
      <>
        <rect x="2.5" y="4" width="8" height="8" rx="1.5" />
        <path d="M10.5 7l3-1.8v5.6l-3-1.8" />
      </>
    ),
    tools: <path d="M9.6 3.2a3 3 0 0 0 3.2 3.9L8 11.9a1.6 1.6 0 1 1-2.2-2.2l4.8-4.8a3 3 0 0 1-1-1.7z" />,
    reasoning: <path d="M6 13h4M6.5 11c0-1.2-2-2.2-2-4.3a3.5 3.5 0 0 1 7 0c0 2.1-2 3.1-2 4.3z" />,
  };
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5 shrink-0">
      {d[id]}
    </svg>
  );
}

function CopyGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
    </svg>
  );
}

function CheckGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}

function ChevronGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 6.5L8 10l3.5-3.5" />
    </svg>
  );
}
