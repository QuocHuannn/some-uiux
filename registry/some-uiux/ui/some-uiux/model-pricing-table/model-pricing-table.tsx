"use client";
/**
 * ModelPricingTable: a pricing section for usage-based AI. Per-model rates for input, cached input and output tokens
 * per 1M or 1K, standard or batch, sortable and filterable by capability; an estimate of the monthly bill from your
 * own volume; and credit packs with bonus tiers that say how far each one goes on the model you picked.
 *
 * Original some-uiux design.
 */
import { useEffect, useId, useMemo, useState } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Slider } from "@/components/ui/some-uiux/slider";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { bestPack, contextLabel, estimate, packCredits, price, rate, type PriceMode, type PricePack, type PriceUnit, type PricedModel } from "./model-pricing-table-utils";

export * from "./model-pricing-table-utils";

type SortKey = "name" | "context" | "input" | "output";

export interface ModelPricingTableProps {
  models: PricedModel[];
  /** Credit packs under the estimate. Omit for rates only. */
  packs?: PricePack[];
  /** Batch price off the standard one, 0–1. Omit to hide the Standard / Batch switch. */
  batchDiscount?: number;
  /** Credits one dollar buys. Default 100. */
  creditsPerDollar?: number;
  defaultUnit?: PriceUnit;
  /** Where the estimate starts. */
  defaultEstimate?: { modelId?: string; input?: number; output?: number; cachedShare?: number };
  title?: string;
  description?: string;
  /** Buy on a pack. Use packHref for a plain link instead. */
  onBuyPack?: (pack: PricePack) => void;
  packHref?: (pack: PricePack) => string;
  currency?: string;
  locale?: string;
  className?: string;
}

const SORT_LABEL: Record<SortKey, string> = { name: "Model", context: "Context", input: "Input", output: "Output" };

export function ModelPricingTable(props: ModelPricingTableProps) {
  // The models can come after mount; until one is there, there is nothing to price.
  return props.models.length ? <PricingTable {...props} /> : null;
}

function PricingTable({
  models,
  packs = [],
  batchDiscount,
  creditsPerDollar = 100,
  defaultUnit = "1M",
  defaultEstimate = {},
  title = "Pay for the tokens you use",
  description = "Prices per model, billed from prepaid credits. No seats, no minimums.",
  onBuyPack,
  packHref,
  currency = "USD",
  locale = "en-US",
  className,
}: ModelPricingTableProps) {
  const uid = useId();
  const [unit, setUnit] = useState<PriceUnit>(defaultUnit);
  const [mode, setMode] = useState<PriceMode>("standard");
  const [tag, setTag] = useState<string | null>(null);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 } | null>(null);
  const [modelId, setModelId] = useState(defaultEstimate.modelId ?? models[0]?.id ?? "");
  const [inM, setInM] = useState<number | null>(defaultEstimate.input ?? 40);
  const [outM, setOutM] = useState<number | null>(defaultEstimate.output ?? 8);
  const [cachedPct, setCachedPct] = useState(Math.round((defaultEstimate.cachedShare ?? 0.3) * 100));

  const discount = batchDiscount ?? 0;
  const money = (n: number) => price(n, currency, locale);
  /** Pack prices are whole amounts: "$200", not "$200.00". */
  const whole = (n: number) => price(n, currency, locale).replace(/\.00$/, "");
  const tags = useMemo(() => [...new Set(models.flatMap((m) => m.tags ?? []))], [models]);
  const rows = useMemo(() => {
    const list = tag ? models.filter((m) => m.tags?.includes(tag)) : models;
    if (!sort) return list;
    const val = (m: PricedModel) => (sort.key === "name" ? m.name : sort.key === "context" ? m.context : sort.key === "input" ? m.input : (m.output ?? -1));
    return [...list].sort((a, b) => {
      const x = val(a);
      const y = val(b);
      return (typeof x === "string" ? x.localeCompare(y as string) : x - (y as number)) * sort.dir;
    });
  }, [models, tag, sort]);

  const model = models.find((m) => m.id === modelId) ?? models[0]!;
  const est = estimate(model, { input: inM ?? 0, output: outM ?? 0, cachedShare: cachedPct / 100 }, mode, discount);
  const credits = Math.ceil(est.total * creditsPerDollar);
  const pick = packs.length ? bestPack(packs, credits, creditsPerDollar) : undefined;
  const per = unit === "1K" ? "1K" : "1M";
  // Screen readers hear only the total, once the inputs settle, not the whole box on every slider step.
  const liveText = `Estimate: ${price(Math.round(est.total * 100) / 100, currency, locale)} a month`;
  const [spoken, setSpoken] = useState(liveText);
  useEffect(() => {
    const t = setTimeout(() => setSpoken(liveText), 700);
    return () => clearTimeout(t);
  }, [liveText]);

  const toggleSort = (key: SortKey) => setSort((s) => (s?.key !== key ? { key, dir: key === "name" ? 1 : -1 } : s.dir === (key === "name" ? 1 : -1) ? { key, dir: s.dir === 1 ? -1 : 1 } : null));
  const ariaSort = (key: SortKey) => (sort?.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none");
  const sortHead = (key: SortKey, align: "left" | "right", extra?: string) => {
    // The arrow sits on the outer side of the label, so right-aligned headers line up with their numbers.
    const arrow = (
      <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3 flex-none", sort?.key === key ? "text-foreground" : "opacity-40")} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d={sort?.key === key ? (sort.dir === 1 ? "M4.5 10 8 6.5l3.5 3.5" : "M4.5 6.5 8 10l3.5-3.5") : "M5 6.5 8 3.5l3 3M5 9.5l3 3 3-3"} />
      </svg>
    );
    return (
      <th scope="col" aria-sort={ariaSort(key)} className={cn("border-b px-3 py-2 font-medium whitespace-nowrap", align === "right" ? "text-right" : "text-left", extra)}>
        <button type="button" onClick={() => toggleSort(key)} className={cn("-mx-1 inline-flex items-center gap-1 rounded-[6px] px-1 hover:text-foreground", focusRing)}>
          {align === "right" && arrow}
          {SORT_LABEL[key]}
          {key === "input" || key === "output" ? <span className="font-normal">{`/ ${per}`}</span> : null}
          {align === "left" && arrow}
        </button>
      </th>
    );
  };
  const cell = (v: number | undefined) => (v === undefined ? <span className="text-muted-foreground">—</span> : money(rate(v, unit, mode, discount)));

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("@container flex flex-col gap-6", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 max-w-xl">
          <h2 id={`${uid}-title`} className="text-2xl font-semibold tracking-tight text-balance">
            {title}
          </h2>
          {description && <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {batchDiscount !== undefined && (
            <SegmentedControl
              aria-label="Pricing"
              size="sm"
              value={mode}
              onValueChange={(v) => setMode(v as PriceMode)}
              options={[
                { value: "standard", label: "Standard" },
                { value: "batch", label: `Batch −${Math.round(discount * 100)}%` },
              ]}
            />
          )}
          <SegmentedControl
            aria-label="Price per"
            size="sm"
            value={unit}
            onValueChange={(v) => setUnit(v as PriceUnit)}
            options={[
              { value: "1M", label: "Per 1M tokens" },
              { value: "1K", label: "Per 1K" },
            ]}
          />
        </div>
      </div>

      {/* ── Rates ── */}
      <div className="flex min-w-0 flex-col gap-3 rounded-2xl border bg-card py-4 text-card-foreground">
        {tags.length > 1 && (
          <div role="group" aria-label="Filter by capability" className="flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {[null, ...tags].map((t) => {
              const on = tag === t;
              return (
                <button
                  key={t ?? "all"}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setTag(t)}
                  className={cn(
                    "h-7 flex-none rounded-full border px-3 text-[12.5px] transition-colors duration-(--su-dur-fast) pointer-coarse:h-9",
                    on ? "border-foreground bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    focusRing,
                  )}
                >
                  {t ?? `All ${models.length}`}
                </button>
              );
            })}
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-separate border-spacing-0 text-[13px]">
            <caption className="sr-only">{`Prices in ${currency} per ${per} tokens, ${mode === "batch" ? "batch" : "standard"}${tag ? `, ${tag} models` : ""}. ${rows.length} models.`}</caption>
            <thead>
              <tr className="text-[12px] text-muted-foreground">
                {sortHead("name", "left", "sticky left-0 z-[1] bg-card pl-4")}
                {sortHead("context", "right")}
                {sortHead("input", "right")}
                <th scope="col" className="border-b px-3 py-2 text-right font-medium whitespace-nowrap">
                  Cached input <span className="font-normal">{`/ ${per}`}</span>
                </th>
                {sortHead("output", "right", "pr-4")}
              </tr>
            </thead>
            <tbody>
              {rows.map((m, i) => {
                const last = i === rows.length - 1;
                const b = !last && "border-b";
                return (
                  <tr key={m.id} className="group">
                    <th scope="row" className={cn("sticky left-0 z-[1] bg-card py-2.5 pr-3 pl-4 text-left font-normal group-hover:bg-[color-mix(in_srgb,var(--muted)_40%,var(--card))]", b)}>
                      <span className="flex items-center gap-2.5">
                        <span aria-hidden="true" className="grid size-7 flex-none place-items-center rounded-[8px] border bg-muted/50 text-[10.5px] font-semibold">
                          {m.mark ?? m.name.slice(0, 2).toUpperCase()}
                        </span>
                        <span className="min-w-0">
                          <span className="block font-medium whitespace-nowrap">{m.name}</span>
                          <span className="flex flex-wrap items-center gap-1 text-[12px] text-muted-foreground">
                            {m.provider && <span className="mr-0.5 whitespace-nowrap">{m.provider}</span>}
                            {m.tags?.map((t) => (
                              <Badge key={t} size="sm" variant="outline">
                                {t}
                              </Badge>
                            ))}
                          </span>
                        </span>
                      </span>
                    </th>
                    <td className={cn("px-3 py-2.5 text-right text-muted-foreground tabular-nums group-hover:bg-muted/40", b)}>{contextLabel(m.context)}</td>
                    <td className={cn("px-3 py-2.5 text-right tabular-nums group-hover:bg-muted/40", b)}>{cell(m.input)}</td>
                    <td className={cn("px-3 py-2.5 text-right tabular-nums group-hover:bg-muted/40", b)}>{cell(m.cached)}</td>
                    <td className={cn("py-2.5 pr-4 pl-3 text-right font-medium tabular-nums group-hover:bg-muted/40", b)}>{cell(m.output)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="px-4 text-[12px] text-muted-foreground">
          {mode === "batch" ? `Batch requests finish within 24 hours at ${Math.round(discount * 100)}% off. ` : ""}
          {`Cached input is the part of a prompt reused from a recent request. Prices in ${currency}, before tax.`}
        </p>
      </div>

      {/* ── Estimate ── */}
      <div className="grid gap-4 rounded-2xl border bg-card p-4 text-card-foreground sm:p-5 @3xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <div>
            <h3 className="text-[15px] font-semibold">Estimate a month</h3>
            <p className="mt-0.5 text-[13px] text-muted-foreground">Your monthly volume across every request. Cached input is billed at the cached rate.</p>
          </div>
          <div className="grid gap-3 @lg:grid-cols-3">
            <div className="flex flex-col gap-1.5 @lg:col-span-3">
              <label htmlFor={`${uid}-model`} className="text-[13px] font-medium">
                Model
              </label>
              <Select id={`${uid}-model`} value={model.id} onChange={(e) => setModelId(e.target.value)} options={models.map((m) => ({ value: m.id, label: m.provider ? `${m.name} · ${m.provider}` : m.name }))} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${uid}-in`} className="text-[13px] font-medium">
                Input tokens
              </label>
              <NumberField id={`${uid}-in`} value={inM} onValueChange={setInM} min={0} max={100_000} step={1} largeStep={10} suffix="M / mo" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${uid}-out`} className="text-[13px] font-medium">
                Output tokens
              </label>
              <NumberField id={`${uid}-out`} value={outM} onValueChange={setOutM} min={0} max={100_000} step={1} largeStep={10} disabled={model.output === undefined} suffix="M / mo" />
            </div>
            <div className="flex flex-col justify-end">
              <Slider
                label="Cached input"
                value={model.cached === undefined ? 0 : cachedPct}
                onValueChange={setCachedPct}
                disabled={model.cached === undefined}
                min={0}
                max={90}
                step={5}
                formatValue={(v) => `${v}%`}
                hint={model.cached === undefined ? "No cache on this model" : undefined}
              />
            </div>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-3 rounded-xl bg-muted/40 p-4">
          <p aria-live="polite" className="sr-only">
            {spoken}
          </p>
          <div>
            <p className="text-[12.5px] text-muted-foreground">{`${model.name}, ${mode === "batch" ? "batch" : "standard"}`}</p>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <span className="text-3xl font-semibold tracking-tight tabular-nums">{price(Math.round(est.total * 100) / 100, currency, locale)}</span>
              <span className="text-[13px] text-muted-foreground">a month</span>
            </p>
            <p className="mt-1 text-[12.5px] text-muted-foreground tabular-nums">{`≈ ${new Intl.NumberFormat(locale).format(credits)} credits`}</p>
          </div>
          <dl className="flex flex-col gap-1 text-[12.5px] tabular-nums">
            {[
              ["Input", est.input],
              ...(model.cached !== undefined ? [["Cached input", est.cached] as const] : []),
              ...(model.output !== undefined ? [["Output", est.output] as const] : []),
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{k}</dt>
                <dd>{price(Math.round((v as number) * 100) / 100, currency, locale)}</dd>
              </div>
            ))}
          </dl>
          {pick && credits > 0 && (
            <p className="border-t pt-3 text-[12.5px] leading-relaxed">
              {packCredits(pick, creditsPerDollar) >= credits
                ? `The ${whole(pick.price)} pack covers it, with ${new Intl.NumberFormat(locale).format(packCredits(pick, creditsPerDollar) - credits)} credits to spare.`
                : `That is more than the largest pack; buy ${Math.ceil(credits / packCredits(pick, creditsPerDollar))} × ${whole(pick.price)} or talk to us about a commitment.`}
            </p>
          )}
        </div>
      </div>

      {/* ── Packs ── */}
      {packs.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="text-[15px] font-semibold">Credit packs</h3>
          <ul className="grid gap-3 @md:grid-cols-2 @4xl:grid-cols-4">
            {packs.map((p) => {
              const c = packCredits(p, creditsPerDollar);
              const outTokens = model.output ? (c / creditsPerDollar / rate(model.output, "1M", mode, discount)) : 0;
              const recommended = pick?.id === p.id && credits > 0;
              return (
                <li key={p.id} className={cn("relative flex flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground", p.popular && "border-foreground/60 ring-1 ring-foreground/60")}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-2xl font-semibold tracking-tight tabular-nums">{whole(p.price)}</p>
                    <span className="flex flex-wrap justify-end gap-1">
                      {p.popular && <Badge size="sm" tone="accent">Most picked</Badge>}
                      {recommended && <Badge size="sm" tone="info">Fits your estimate</Badge>}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 text-[13px]">
                    <p className="font-medium tabular-nums">{`${new Intl.NumberFormat(locale).format(c)} credits`}</p>
                    <p className={cn("tabular-nums", p.bonus ? "text-emerald-700 dark:text-emerald-300" : "text-muted-foreground")}>{p.bonus ? `+${p.bonus}% bonus credits` : "No bonus"}</p>
                    {model.output !== undefined && <p className="text-muted-foreground tabular-nums">{`≈ ${outTokens >= 10 ? Math.round(outTokens) : +outTokens.toFixed(1)}M output tokens on ${model.name}`}</p>}
                  </div>
                  <div className="mt-auto pt-1">
                    {packHref ? (
                      <a href={packHref(p)} aria-label={`Buy the ${whole(p.price)} pack`} className={buttonClass(p.popular ? "primary" : "secondary", "md", false, "w-full")}>
                        Buy
                      </a>
                    ) : (
                      <Button variant={p.popular ? "primary" : "secondary"} className="w-full" aria-label={`Buy the ${whole(p.price)} pack`} onClick={() => onBuyPack?.(p)}>
                        Buy
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="text-[12px] text-muted-foreground">{`1 credit = ${price(1 / creditsPerDollar, currency, locale)}. Bought credits never expire and work on every model.`}</p>
        </div>
      )}
    </section>
  );
}

export default ModelPricingTable;
