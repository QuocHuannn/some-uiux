"use client";
/** @registry part-of="model-router" */
// Original some-uiux design.

import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Input } from "@/components/ui/some-uiux/input";
import { Menu } from "@/components/ui/some-uiux/menu";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Switch } from "@/components/ui/some-uiux/switch";
import { cn } from "@/lib/some-uiux/utils";
import { CACHE_TTLS, OUTCOME_TEXT, SERIES, TRIGGERS, monogramOf, move, msText, shares, type FallbackTrigger, type ModelRoute, type RouteErrors, type RouteStrategy, type RouterModel, type TestHop } from "./model-router-utils";

const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);
const UP = "M8 12.5v-9M4.5 7 8 3.5 11.5 7";
const DOWN = "M8 3.5v9M4.5 9 8 12.5 11.5 9";
const X = "M4.5 4.5l7 7M11.5 4.5l-7 7";
const PLUS = "M8 3.5v9M3.5 8h9";
const PLAY = "M5 3.5v9l7-4.5-7-4.5z";
const ERROR = "text-[12.5px] text-red-600 dark:text-red-400";
const LABEL = "text-[12.5px] font-medium text-muted-foreground";

/** A neutral monogram of the model's provider. `stacked`: an opaque tile with a ring in the card colour, for overlapping rows of marks. */
export function Mark({ m, size = "md", stacked = false }: { m: RouterModel; size?: "sm" | "md"; stacked?: boolean }) {
  return (
    <span aria-hidden="true" className={cn("grid flex-none place-items-center rounded-[8px] border font-semibold tracking-tight text-foreground", stacked ? "bg-muted ring-2 ring-card" : "bg-muted/60", size === "sm" ? "size-5 rounded-[6px] text-[9.5px]" : "size-7 text-[11px]")}>
      {monogramOf(m)}
    </span>
  );
}

const OUTCOME_TONE: Record<TestHop["outcome"], string> = {
  ok: "bg-emerald-500 text-white",
  cached: "bg-emerald-500 text-white",
  error: "bg-red-500 text-white",
  timeout: "bg-amber-400 text-amber-950",
  "rate-limit": "bg-amber-400 text-amber-950",
  skipped: "border border-dashed border-muted-foreground/50 text-muted-foreground",
};

const REDUCED = "(prefers-reduced-motion: reduce)";
const onMotionChange = (cb: () => void) => {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** The result of a test request: one line per model tried, revealed one by one (all at once with reduced motion). */
function TestTrace({ hops, models, running }: { hops: TestHop[] | null; models: RouterModel[]; running: boolean }) {
  const reduced = useSyncExternalStore(onMotionChange, () => window.matchMedia(REDUCED).matches, () => false);
  const linesAtStart = hops && reduced ? hops.length : 0;
  const [shown, setShown] = useState(linesAtStart);
  const [played, setPlayed] = useState(hops);
  // A new result starts over; while the next one is awaited the count stays.
  if (hops !== played) {
    setPlayed(hops);
    if (hops) setShown(linesAtStart);
  }
  const playing = hops != null && shown < hops.length;
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setShown((n) => n + 1), 380);
    return () => window.clearInterval(id);
  }, [hops, playing]);
  if (!hops && !running) return null;
  const answered = hops?.find((h) => h.outcome === "ok" || h.outcome === "cached");
  const tried = hops?.filter((h) => h.outcome !== "skipped") ?? [];
  const total = tried.reduce((s, h) => s + (h.ms ?? 0), 0);
  const name = (id: string) => models.find((m) => m.id === id)?.model ?? id;
  const done = hops != null && shown >= hops.length;
  return (
    <div className="rounded-xl border bg-muted/25 p-3">
      <p className="text-[12.5px] font-medium">
        {running || !done ? (
          <span className="text-muted-foreground">Sending a test request…</span>
        ) : answered ? (
          <>
            Answered by {name(answered.modelId)}
            <span className="font-normal text-muted-foreground">
              {" "}
              · {answered.outcome === "cached" ? "from cache" : tried.length > 1 ? `after ${tried.length - 1} ${tried.length === 2 ? "fallback" : "fallbacks"}` : "first try"} · {msText(total)}
            </span>
          </>
        ) : (
          <span className="text-red-600 dark:text-red-400">No model answered · {msText(total)}</span>
        )}
      </p>
      {hops && (
        <ol className="mt-2 flex flex-col gap-1.5" aria-label="Models tried">
          {hops.slice(0, shown).map((h, i) => (
            <li key={i} className="flex min-w-0 items-center gap-2 text-[12.5px] motion-safe:animate-[su-mr-in_240ms_var(--su-ease-out,ease-out)_both]">
              <span aria-hidden="true" className={cn("grid size-4 flex-none place-items-center rounded-full text-[9px] font-bold", OUTCOME_TONE[h.outcome])}>
                {h.outcome === "ok" || h.outcome === "cached" ? "✓" : h.outcome === "skipped" ? "" : "!"}
              </span>
              <span className="min-w-0 truncate">{name(h.modelId)}</span>
              <span className={cn("ml-auto flex-none tabular-nums", h.outcome === "ok" || h.outcome === "cached" ? "text-emerald-700 dark:text-emerald-400" : h.outcome === "skipped" ? "text-muted-foreground" : h.outcome === "error" ? "text-red-600 dark:text-red-400" : "text-amber-800 dark:text-amber-300")}>
                {OUTCOME_TEXT[h.outcome]}
                {h.status && h.outcome !== "ok" && h.outcome !== "cached" ? ` ${h.status}` : ""}
                {h.ms != null ? ` · ${msText(h.ms)}` : ""}
                {h.attempts && h.attempts > 1 ? ` · ${h.attempts} tries` : ""}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export interface RouteEditorProps {
  route: ModelRoute;
  models: RouterModel[];
  errors: RouteErrors;
  showErrors: boolean;
  onChange: (route: ModelRoute) => void;
  onDelete?: () => void;
  onTest?: () => void;
  testing: boolean;
  trace: TestHop[] | null;
}

/** Everything about one route: name and match, strategy, the models in order or by weight, fallback triggers, retries, cache, test. */
export function RouteEditor({ route, models, errors, showErrors, onChange, onDelete, onTest, testing, trace }: RouteEditorProps) {
  const uid = useId();
  const listRef = useRef<HTMLOListElement>(null);
  const focusAfterMove = useRef<{ index: number; dir: "up" | "down" } | null>(null);
  const modelOf = (id: string) => models.find((m) => m.id === id) ?? { id, model: id, provider: "?" };
  const pct = shares(route.targets.map((t) => t.weight));
  const set = (next: Partial<ModelRoute>) => onChange({ ...route, ...next });
  const setTarget = (i: number, next: Partial<ModelRoute["targets"][number]>) => set({ targets: route.targets.map((t, j) => (j === i ? { ...t, ...next } : t)) });
  const err = (m?: string) => (showErrors ? m : undefined);
  const available = models.filter((m) => !route.targets.some((t) => t.modelId === m.id));
  const fallback = route.strategy === "fallback";

  // After a move the row re-renders at its new index; keep focus on the same move button there (or its twin at the ends).
  useEffect(() => {
    const moved = focusAfterMove.current;
    if (!moved) return;
    focusAfterMove.current = null;
    const row = listRef.current?.querySelectorAll<HTMLElement>("[data-hop]")[moved.index];
    const btn = row?.querySelector<HTMLButtonElement>(`[data-move=${moved.dir}]:not(:disabled)`) ?? row?.querySelector<HTMLButtonElement>("[data-move]:not(:disabled)");
    btn?.focus();
  }, [route.targets]);

  const moveHop = (i: number, dir: "up" | "down") => {
    const to = dir === "up" ? i - 1 : i + 1;
    if (to < 0 || to >= route.targets.length) return;
    focusAfterMove.current = { index: to, dir };
    set({ targets: move(route.targets, i, to) });
  };
  const onRowKey = (e: KeyboardEvent<HTMLLIElement>, i: number) => {
    if (!fallback || !e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    moveHop(i, e.key === "ArrowUp" ? "up" : "down");
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 @[40rem]:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor={`${uid}-name`} className="text-[13px] font-medium">
            Route name
          </label>
          <Input id={`${uid}-name`} size="sm" value={route.name} invalid={!!err(errors.name)} onChange={(e) => set({ name: e.target.value })} />
          {err(errors.name) && <p className={ERROR}>{errors.name}</p>}
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor={`${uid}-match`} className="text-[13px] font-medium">
            Takes requests where
          </label>
          {route.catchAll ? (
            <p className="flex h-7 items-center text-[13px] text-muted-foreground">Everything no route above matched</p>
          ) : (
            <Input id={`${uid}-match`} size="sm" className="font-mono" placeholder='model = "chat-default"' value={route.match} invalid={!!err(errors.match)} onChange={(e) => set({ match: e.target.value })} />
          )}
          {err(errors.match) && <p className={ERROR}>{errors.match}</p>}
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SegmentedControl
            size="sm"
            aria-label="Strategy"
            value={route.strategy}
            onValueChange={(v) => set({ strategy: v as RouteStrategy })}
            options={[
              { value: "fallback", label: "Fallback chain" },
              { value: "balance", label: "Load balance" },
            ]}
          />
          <p className="text-[12.5px] text-muted-foreground">{fallback ? "Tried in order; the next one takes over when one fails." : "Each request goes to one model, picked by weight."}</p>
        </div>

        {route.targets.length > 0 && (
          <ol ref={listRef} aria-label={fallback ? "Models, in the order they are tried" : "Models and their share of traffic"} className="flex flex-col">
            {route.targets.map((t, i) => {
              const m = modelOf(t.modelId);
              return (
                <li key={t.modelId} data-hop onKeyDown={(e) => onRowKey(e, i)} className="flex flex-col">
                  {fallback && i > 0 && (
                    <div aria-hidden="true" className="flex items-center gap-2 py-1 pl-[17px] text-[11.5px] text-muted-foreground">
                      <span className="h-4 w-px bg-border" />
                      <span>on {route.fallbackOn.length ? route.fallbackOn.map((f) => TRIGGERS.find((x) => x.value === f)!.label.toLowerCase()).join(", ") : "nothing: this model is never reached"}</span>
                    </div>
                  )}
                  <div className={cn("grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-xl border bg-card px-3 py-2.5 @[40rem]:grid-cols-[auto_minmax(0,1fr)_auto_auto]", !fallback && "mb-2")}>
                    <span className="flex items-center gap-2">
                      {fallback && <span className="w-3 text-center text-[12px] font-medium text-muted-foreground tabular-nums">{i + 1}</span>}
                      <Mark m={m} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{m.model}</span>
                      <span className="flex min-w-0 items-center gap-1.5 text-[12px] text-muted-foreground">
                        {!fallback && <span aria-hidden="true" className="size-1.5 flex-none rounded-full" style={{ background: SERIES[i % SERIES.length] }} />}
                        <span className="truncate">
                          {m.provider}
                          {fallback ? (i === 0 ? " · primary" : " · fallback") : ` · ${pct[i]}% of traffic`}
                        </span>
                      </span>
                    </span>
                    <div className="col-span-3 row-start-2 flex flex-wrap items-center gap-2 @[40rem]:col-span-1 @[40rem]:col-start-3 @[40rem]:row-start-1">
                      {!fallback && (
                        <NumberField size="sm" aria-label={`${m.model} weight`} prefix="weight" locale="en-US" min={0} max={100} stepper="none" value={t.weight} onValueChange={(v) => setTarget(i, { weight: v ?? 0 })} className="w-28" />
                      )}
                      <NumberField size="sm" aria-label={`${m.model} timeout, seconds`} suffix="s timeout" locale="en-US" min={1} max={600} stepper="none" value={t.timeoutSec} onValueChange={(v) => setTarget(i, { timeoutSec: v ?? 30 })} className="w-32" />
                    </div>
                    <span className="col-start-3 row-start-1 flex items-center @[40rem]:col-start-4">
                      {fallback && (
                        <>
                          <Button size="sm" variant="ghost" data-move="up" icon={glyph(UP, "size-3.5")} aria-label={`Move ${m.model} up`} aria-keyshortcuts="Alt+ArrowUp" disabled={i === 0} onClick={() => moveHop(i, "up")} />
                          <Button size="sm" variant="ghost" data-move="down" icon={glyph(DOWN, "size-3.5")} aria-label={`Move ${m.model} down`} aria-keyshortcuts="Alt+ArrowDown" disabled={i === route.targets.length - 1} onClick={() => moveHop(i, "down")} />
                        </>
                      )}
                      <Button size="sm" variant="ghost" icon={glyph(X, "size-3.5")} aria-label={`Remove ${m.model}`} onClick={() => set({ targets: route.targets.filter((_, j) => j !== i) })} />
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        {!fallback && route.targets.length > 0 && (
          <div aria-hidden="true" className="flex h-2 gap-0.5 overflow-hidden rounded-full">
            {route.targets.map((t, i) => (pct[i]! > 0 ? <span key={t.modelId} className="h-full transition-[flex-grow] duration-300 motion-reduce:transition-none" style={{ flexGrow: pct[i], background: SERIES[i % SERIES.length] }} /> : null))}
          </div>
        )}
        {err(errors.targets) && <p className={ERROR}>{errors.targets}</p>}
        {err(errors.weights) && <p className={ERROR}>{errors.weights}</p>}
        <Menu
          aria-label="Add a model"
          trigger={
            <Button size="xs" variant="secondary" icon={glyph(PLUS, "size-3.5")} disabled={available.length === 0} className="self-start">
              Add model
            </Button>
          }
          items={available.map((m) => ({ id: m.id, label: m.model, description: m.provider, icon: <Mark m={m} size="sm" /> }))}
          onSelect={(item) => set({ targets: [...route.targets, { modelId: item.id, weight: route.strategy === "balance" ? 10 : 0, timeoutSec: 30 }] })}
        />
      </div>

      <div className="grid gap-4 @[40rem]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <fieldset className="flex min-w-0 flex-col gap-2">
          <legend className={cn(LABEL, "mb-2")}>{fallback ? "Fall back on" : "Pick another model on"}</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {TRIGGERS.map((tr) => (
              <Checkbox
                key={tr.value}
                size="sm"
                label={tr.label}
                description={tr.hint}
                checked={route.fallbackOn.includes(tr.value)}
                onChange={(e) => set({ fallbackOn: e.target.checked ? [...route.fallbackOn, tr.value] : route.fallbackOn.filter((f): f is FallbackTrigger => f !== tr.value) })}
              />
            ))}
          </div>
        </fieldset>
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor={`${uid}-retries`} className="text-[13px]">
              Retries per model
            </label>
            <NumberField id={`${uid}-retries`} size="sm" locale="en-US" min={0} max={5} value={route.retries} onValueChange={(v) => set({ retries: v ?? 0 })} className="w-24" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <Switch checked={route.cache.enabled} onCheckedChange={(on) => set({ cache: { ...route.cache, enabled: on } })} label="Cache answers" />
            <Select size="sm" aria-label="Keep cached answers for" disabled={!route.cache.enabled} value={String(route.cache.ttlSec)} onChange={(e) => set({ cache: { ...route.cache, ttlSec: Number(e.target.value) } })} options={CACHE_TTLS} className="w-32" />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 border-t pt-4">
        <div className="flex flex-wrap items-center gap-2">
          {onTest && (
            <Button size="sm" variant="secondary" icon={glyph(PLAY, "size-3.5")} loading={testing} disabled={route.targets.length === 0} onClick={onTest}>
              Send test request
            </Button>
          )}
          {onDelete && (
            <Button size="sm" variant="ghost" className="ml-auto text-red-600 hover:text-red-700 dark:text-red-400" onClick={onDelete}>
              Delete route
            </Button>
          )}
        </div>
        <TestTrace hops={trace} models={models} running={testing} />
      </div>
    </div>
  );
}
