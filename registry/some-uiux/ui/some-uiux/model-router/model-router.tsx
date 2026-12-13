"use client";
/** @registry name="model-router" type="ui" title="Model Router" description="Routing rules for model calls: routes matched in order, each an ordered fallback chain (on errors, timeouts or rate limits) or a weighted load balance, with retries, timeouts and a response cache; yesterday's traffic split per route, and a test request that shows which model answered and what failed on the way." */
/**
 * ModelRouter: how a gateway picks the model for each request. Routes are checked top to bottom and the catch-all
 * comes last; the selected route opens in an editor. Changes are drafts until Save.
 *
 * Original some-uiux design. Ideas checked against Mintplex-Labs/anything-llm (MIT, © Mintplex Labs Inc.)
 * frontend/src/pages/GeneralSettings/ModelRouters @eb64c15, Helicone/helicone (Apache-2.0, © 2023 Helicone Inc)
 * web/components/templates/gateway/routerUseDialog.tsx @9254d10 and BerriAI/litellm (MIT, © 2023 Berri AI)
 * litellm/ui/litellm-dashboard/src/components/{router_settings,routing_groups} @7490ecc; no code or markup taken.
 */
import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Empty } from "@/components/ui/some-uiux/empty";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Mark, RouteEditor } from "./model-router-editor";
import { SERIES, hasErrors, sameRoutes, validateRoute, type ModelRoute, type RouterModel, type TestHop } from "./model-router-utils";

export * from "./model-router-utils";

export interface ModelRouterProps {
  /** Every model the gateway can call. */
  models: RouterModel[];
  /** The saved routes at first, in the order they are checked. A route with `catchAll` stays last. */
  defaultRoutes: ModelRoute[];
  /** The route open at first. Default: the first. */
  defaultSelected?: string;
  /** Save pressed with valid routes. Throw to keep the draft and show the message. */
  onSave?: (routes: ModelRoute[]) => Promise<void> | void;
  /** Send test request: return what happened at each model. Leave out to hide the button. The draft is what gets tested. */
  onTest?: (route: ModelRoute) => Promise<TestHop[]>;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);
const PLUS = "M8 3.5v9M3.5 8h9";
const ROUTE = "M3.5 3.5v3a3 3 0 0 0 3 3h6M10 7l2.5 2.5L10 12M3.5 12.5v-1";

/** Requests in compact form: 18.4k. */
const compact = (n: number) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);

function TrafficBar({ route, models }: { route: ModelRoute; models: RouterModel[] }) {
  const traffic = route.traffic ?? [];
  const total = traffic.reduce((s, t) => s + t.requests, 0);
  if (total === 0) return <span className="text-[12px] text-muted-foreground">No traffic yet</span>;
  const name = (id: string) => models.find((m) => m.id === id)?.model ?? id;
  const ordered = route.targets.map((t) => traffic.find((x) => x.modelId === t.modelId)).filter((x): x is NonNullable<typeof x> => !!x && x.requests > 0);
  const summary = ordered.map((t) => `${name(t.modelId)} ${Math.round((t.requests / total) * 100)}%`).join(", ");
  return (
    <span className="flex min-w-0 flex-col gap-1">
      <span className="sr-only">Yesterday: {summary}.</span>
      <span aria-hidden="true" className="flex h-1.5 gap-px overflow-hidden rounded-full bg-muted">
        {ordered.map((t) => (
          <span key={t.modelId} className="h-full" style={{ flexGrow: t.requests, background: SERIES[route.targets.findIndex((x) => x.modelId === t.modelId) % SERIES.length] }} />
        ))}
      </span>
      <span aria-hidden="true" className="flex min-w-0 flex-wrap gap-x-2.5 text-[11.5px] text-muted-foreground tabular-nums">
        {ordered.map((t) => (
          <span key={t.modelId} className="flex min-w-0 items-center gap-1">
            <span className="size-1.5 flex-none rounded-full" style={{ background: SERIES[route.targets.findIndex((x) => x.modelId === t.modelId) % SERIES.length] }} />
            <span className="truncate">{name(t.modelId)}</span> {Math.round((t.requests / total) * 100)}%
          </span>
        ))}
      </span>
    </span>
  );
}

/** Routes for model calls with an editor, traffic split and test requests. */
export function ModelRouter({
  models,
  defaultRoutes,
  defaultSelected,
  onSave,
  onTest,
  title = "Model routing",
  description = "Which model answers each kind of request, and what happens when it cannot. Routes are checked top to bottom.",
  className,
}: ModelRouterProps) {
  const uid = useId();
  const [saved, setSaved] = useState(defaultRoutes);
  const [routes, setRoutes] = useState(defaultRoutes);
  const [selected, setSelected] = useState<string | null>(defaultSelected ?? defaultRoutes[0]?.id ?? null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [announce, setAnnounce] = useState("");
  const [testing, setTesting] = useState(false);
  const [trace, setTrace] = useState<{ routeId: string; hops: TestHop[] } | null>(null);
  const [confirm, setConfirm] = useState<{ open: boolean; id: string; seq: number } | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  // Ids of routes made here: unique for the life of the block, whatever is deleted in between.
  const seq = useRef(0);

  // The catch-all always sits last, whatever order the routes came in.
  const ordered = useMemo(() => [...routes.filter((r) => !r.catchAll), ...routes.filter((r) => r.catchAll)], [routes]);
  const route = routes.find((r) => r.id === selected) ?? null;
  const errorsOf = (r: ModelRoute) => validateRoute(r, routes.filter((o) => o.id !== r.id));
  const invalid = routes.filter((r) => hasErrors(errorsOf(r)));
  const dirty = !sameRoutes(routes, saved);
  const changed = (r: ModelRoute) => JSON.stringify(r) !== JSON.stringify(saved.find((s) => s.id === r.id));

  const update = (next: ModelRoute) => {
    setRoutes((rs) => rs.map((r) => (r.id === next.id ? next : r)));
    if (trace?.routeId === next.id) setTrace(null);
  };

  const addRoute = () => {
    const n = routes.filter((r) => !r.catchAll).length + 1;
    const id = `${uid}-route-${++seq.current}`;
    const fresh: ModelRoute = { id, name: `Route ${n}`, match: "", strategy: "fallback", targets: [], fallbackOn: ["error", "timeout", "rate-limit"], retries: 1, cache: { enabled: false, ttlSec: 3600 } };
    setRoutes((rs) => [...rs.filter((r) => !r.catchAll), fresh, ...rs.filter((r) => r.catchAll)]);
    setSelected(id);
    setStatus("");
    requestAnimationFrame(() => document.getElementById(`${uid}-editor`)?.querySelector<HTMLInputElement>("input")?.focus());
  };

  const save = async () => {
    if (invalid.length > 0) {
      setShowErrors(true);
      setSelected(invalid[0]!.id);
      const msg = `Fix ${invalid.map((r) => r.name || "the unnamed route").join(", ")} to save.`;
      setStatus(msg);
      setAnnounce(msg);
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      await onSave?.(ordered);
      setSaved(ordered);
      setRoutes(ordered);
      setShowErrors(false);
      setStatus("Routes saved. New requests use them now.");
      setAnnounce("Routes saved. New requests use them now.");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not save. Try again.";
      setSaveError(msg);
      setAnnounce(msg);
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    if (!route || !onTest) return;
    setTesting(true);
    setTrace(null);
    try {
      const hops = await onTest(route);
      setTrace({ routeId: route.id, hops });
      const ok = hops.find((h) => h.outcome === "ok" || h.outcome === "cached");
      const name = (id: string) => models.find((m) => m.id === id)?.model ?? id;
      setAnnounce(ok ? `Test answered by ${name(ok.modelId)}${hops.filter((h) => h.outcome !== "skipped").length > 1 ? " after a fallback" : ""}.` : "Test: no model answered.");
    } catch (e) {
      setAnnounce(`Test failed: ${e instanceof Error ? e.message : "no answer"}`);
    } finally {
      setTesting(false);
    }
  };

  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const items = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>("[data-route]") ?? []);
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : null;
    if (next == null || i < 0) return;
    e.preventDefault();
    const el = items[Math.max(0, Math.min(items.length - 1, next))];
    el?.focus();
    if (el?.dataset.route) setSelected(el.dataset.route);
  };

  const removing = confirm ? routes.find((r) => r.id === confirm.id) : undefined;

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("@container relative flex flex-col rounded-2xl border bg-card text-[13.5px] text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <header className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="min-w-0">
          <h2 id={`${uid}-title`} className="text-[15px] font-semibold">
            {title}
          </h2>
          {description && <p className="mt-1 max-w-[62ch] text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        <Button size="sm" variant="secondary" icon={glyph(PLUS)} className="shrink-0" disabled={models.length === 0 || saving} onClick={addRoute}>
          New route
        </Button>
      </header>
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>

      {ordered.length === 0 ? (
        <div className="mt-4 border-t">
          <Empty size="sm" className="py-10" icon={glyph(ROUTE, "size-5")} title="No routes" description="Every request goes to the model it names. Add a route to send requests to a chain of models or split them between several." />
        </div>
      ) : (
        <div className="mt-4 grid border-t @[60rem]:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <div className="min-w-0 @[60rem]:border-r">
            <ul ref={listRef} aria-label="Routes, in the order they are checked" onKeyDown={onListKey} className="flex flex-col">
              {ordered.map((r, i) => {
                const on = r.id === selected;
                const bad = showErrors && hasErrors(errorsOf(r));
                return (
                  <li key={r.id} className="border-b last:border-b-0 @[60rem]:last:border-b">
                    <button
                      type="button"
                      data-route={r.id}
                      aria-current={on ? "true" : undefined}
                      aria-controls={`${uid}-editor`}
                      tabIndex={on || (!ordered.some((x) => x.id === selected) && i === 0) ? 0 : -1}
                      onClick={() => setSelected(r.id)}
                      className={cn("grid w-full grid-cols-[1.25rem_minmax(0,1fr)] gap-x-2.5 gap-y-2 px-4 py-3 text-left transition-colors duration-(--su-dur-fast) hover:bg-muted/50 sm:px-5", on && "bg-muted/70 hover:bg-muted/70", focusRing, "focus-visible:-outline-offset-2")}
                    >
                      <span className="pt-px text-[12px] text-muted-foreground tabular-nums">{r.catchAll ? "∗" : i + 1}</span>
                      <span className="flex min-w-0 flex-col gap-1">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="truncate font-medium">{r.name || "Unnamed route"}</span>
                          {changed(r) && <span className="flex-none text-[11.5px] text-amber-700 dark:text-amber-400">Edited</span>}
                          {bad && <span className="flex-none text-[11.5px] text-red-600 dark:text-red-400">Needs a fix</span>}
                        </span>
                        <span className="truncate font-mono text-[12px] text-muted-foreground">{r.catchAll ? "everything else" : r.match || "no match yet"}</span>
                        <span className="flex min-w-0 items-center gap-1.5 text-[12px] text-muted-foreground">
                          <span className="flex -space-x-1">
                            {r.targets.slice(0, 4).map((t) => {
                              const m = models.find((x) => x.id === t.modelId);
                              return m ? <Mark key={t.modelId} m={m} size="sm" stacked /> : null;
                            })}
                          </span>
                          {r.strategy === "fallback" ? `Fallback chain of ${r.targets.length}` : `Split across ${r.targets.length}`}
                          {r.cache.enabled ? " · cached" : ""}
                          {r.traffic?.length ? ` · ${compact(r.traffic.reduce((s, t) => s + t.requests, 0))} yesterday` : ""}
                        </span>
                        <TrafficBar route={saved.find((s) => s.id === r.id) ?? r} models={models} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <div id={`${uid}-editor`} role="region" aria-label={route ? `${route.name || "Unnamed route"} settings` : "Route settings"} className="min-w-0 border-t px-4 py-4 sm:px-5 @[60rem]:border-t-0">
            {route ? (
              // Locked while a save is in flight, so nothing typed then is overwritten by what was sent.
              <fieldset disabled={saving} aria-busy={saving || undefined} className="m-0 min-w-0 border-0 p-0">
              <RouteEditor
                key={route.id}
                route={route}
                models={models}
                errors={errorsOf(route)}
                showErrors={showErrors}
                onChange={update}
                onDelete={route.catchAll ? undefined : () => setConfirm((c) => ({ open: true, id: route.id, seq: (c?.seq ?? 0) + 1 }))}
                onTest={onTest ? () => void test() : undefined}
                testing={testing}
                trace={trace?.routeId === route.id ? trace.hops : null}
              />
              </fieldset>
            ) : (
              <p className="py-6 text-center text-[13px] text-muted-foreground">Pick a route to edit it.</p>
            )}
          </div>
        </div>
      )}

      {(dirty || saveError || status) && (
        <div className={cn("bottom-0 z-[2] flex flex-wrap items-center justify-end gap-x-3 gap-y-2 rounded-b-2xl border-t bg-[color-mix(in_srgb,var(--card)_94%,transparent)] px-4 py-3 backdrop-blur-sm sm:px-5", dirty && "sticky")}>
          <p className="mr-auto min-w-0 text-[12.5px] text-muted-foreground">{saveError ? <span className="text-red-600 dark:text-red-400">{saveError}</span> : showErrors && invalid.length ? <span className="text-red-600 dark:text-red-400">{status}</span> : dirty ? "Unsaved changes" : status}</p>
          {dirty && (
            <>
              <Button
                variant="ghost"
                size="sm"
                disabled={saving}
                onClick={() => {
                  setRoutes(saved);
                  setShowErrors(false);
                  setSaveError(null);
                  setStatus("");
                  setTrace(null);
                  if (!saved.some((r) => r.id === selected)) setSelected(saved[0]?.id ?? null);
                }}
              >
                Discard
              </Button>
              <Button size="sm" loading={saving} onClick={() => void save()}>
                Save routes
              </Button>
            </>
          )}
        </div>
      )}

      {confirm && removing && (
        <Dialog
          key={confirm.seq}
          open={confirm.open}
          size="sm"
          onOpenChange={(o) => !o && setConfirm((c) => (c ? { ...c, open: false } : c))}
          title={`Delete ${removing.name || "this route"}?`}
          description="Requests it took fall through to the routes below it. Nothing changes until you save."
          footer={
            <>
              <Button size="sm" variant="ghost" onClick={() => setConfirm((c) => (c ? { ...c, open: false } : c))}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => {
                  const i = ordered.findIndex((r) => r.id === removing.id);
                  const next = ordered.filter((r) => r.id !== removing.id);
                  setRoutes((rs) => rs.filter((r) => r.id !== removing.id));
                  setSelected(next[Math.min(i, next.length - 1)]?.id ?? null);
                  setConfirm((c) => (c ? { ...c, open: false } : c));
                  setStatus(`${removing.name} removed. Save to apply.`);
                  setAnnounce(`${removing.name} removed. Save to apply.`);
                  requestAnimationFrame(() => listRef.current?.querySelector<HTMLButtonElement>("[aria-current=true]")?.focus());
                }}
              >
                Delete route
              </Button>
            </>
          }
        />
      )}
    </section>
  );
}

export default ModelRouter;
