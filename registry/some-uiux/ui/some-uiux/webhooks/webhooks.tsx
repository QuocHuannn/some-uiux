"use client";
/** @registry name="webhooks" type="ui" title="Webhooks" description="A console for the endpoints that receive your events: events, delivery rate and health per endpoint, the selected endpoint's signing secret, a 24 hour histogram and recent deliveries with Retry, and an inspector for the payload and headers of any delivery." */

import { createElement, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Fold } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import {
  AddForm,
  HealthMark,
  IconEye,
  IconPlus,
  IconRotate,
  Inspector,
  CopyButton,
  SecretOnce,
  Strip,
  TextButton,
  type InspectorState,
} from "./webhook-parts";
import {
  buckets,
  endpointStats,
  formatDuration,
  formatRate,
  isOk,
  maskedSecret,
  timeAgo,
  toMs,
  type Health,
  type WebhookDelivery,
  type WebhookEndpoint,
  type WebhooksProps,
} from "./webhook-utils";

export { endpointStats, buckets, stripSummary } from "./webhook-utils";
export type { AddInput, DeliveryDetail, WebhookDelivery, WebhookEndpoint, WebhooksProps } from "./webhook-utils";

const HEALTH_WORD: Record<Health, string> = { healthy: "Healthy", watch: "", risk: "", paused: "Paused" };
const DEFAULT_DESCRIPTION = "Where your events are delivered, and what happened to each one.";

type Retry = { status: "retrying" } | { status: "done"; code?: number } | { status: "failed"; message: string };
type Secret = { id: string; title: string; value: string } | null;

const errorText = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

/** A console for the endpoints that receive your events. */
export function Webhooks({
  endpoints,
  deliveries,
  eventTypes,
  selected: selectedProp,
  defaultSelected,
  onSelect,
  onAdd,
  onRotateSecret,
  onRetry,
  loadDelivery,
  asOf: asOfProp,
  pageSize = 8,
  description = DEFAULT_DESCRIPTION,
  title = "Webhooks",
  heading,
  headingLevel = 2,
  className,
}: WebhooksProps) {
  // Without `asOf` the clock is read after mount so the server render matches; until then the latest delivery stands in
  // and relative times stay blank.
  const [clock, setClock] = useState<number | null>(null);
  useEffect(() => {
    if (asOfProp === undefined) setClock(Date.now());
  }, [asOfProp]);
  const timed = asOfProp !== undefined || clock !== null;
  const asOf = asOfProp !== undefined ? toMs(asOfProp) : (clock ?? deliveries.reduce((m, d) => Math.max(m, toMs(d.at)), 0));
  const [own, setOwn] = useState<string | null>(defaultSelected === undefined ? (endpoints[0]?.id ?? null) : defaultSelected);
  const selectedId = selectedProp === undefined ? own : selectedProp;
  const endpoint = endpoints.find((e) => e.id === selectedId) ?? null;
  const uid = useId();

  const [adding, setAdding] = useState(false);
  const [secret, setSecret] = useState<Secret>(null);
  const [revealed, setRevealed] = useState(false);
  const [rotateAsk, setRotateAsk] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [rotateError, setRotateError] = useState<string | null>(null);
  const [shownCount, setShownCount] = useState(pageSize);
  const [deliveryId, setDeliveryId] = useState<string | null>(null);
  const [retries, setRetries] = useState<Record<string, Retry>>({});
  const [inspector, setInspector] = useState<InspectorState>({ status: "loading" });
  const [live, setLive] = useState("");
  const ctls = useRef<Set<AbortController>>(new Set());
  const loadCtl = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      ctls.current.forEach((c) => c.abort());
      loadCtl.current?.abort();
    },
    [],
  );
  const signal = () => {
    const c = new AbortController();
    ctls.current.add(c);
    return c;
  };

  const stats = useMemo(() => new Map(endpoints.map((e) => [e.id, endpointStats(e, deliveries, asOf)])), [endpoints, deliveries, asOf]);
  const failedEndpoints = endpoints.filter((e) => !e.paused && (stats.get(e.id)?.failed ?? 0) > 0).length;

  const mine = useMemo(
    () => (endpoint ? deliveries.filter((d) => d.endpointId === endpoint.id && toMs(d.at) <= asOf).sort((a, b) => toMs(b.at) - toMs(a.at)) : []),
    [deliveries, endpoint, asOf],
  );
  const shown = mine.slice(0, shownCount);
  const rest = mine.length - shown.length;
  const strip = useMemo(() => buckets(mine, asOf), [mine, asOf]);

  const select = (id: string) => {
    if (selectedProp === undefined) setOwn(id);
    onSelect?.(id);
  };

  // A new endpoint resets what belongs to the open one.
  useEffect(() => {
    setRevealed(false);
    setRotateAsk(false);
    setRotateError(null);
    setShownCount(pageSize);
    setDeliveryId(null);
  }, [selectedId, pageSize]);

  const openDelivery = (d: WebhookDelivery) => {
    setDeliveryId(d.id);
    if (!loadDelivery) return;
    loadCtl.current?.abort();
    const c = (loadCtl.current = new AbortController());
    setInspector({ status: "loading" });
    loadDelivery(d.id, c.signal).then(
      (detail) => {
        if (!c.signal.aborted) setInspector({ status: "ready", detail });
      },
      (e) => {
        if (!c.signal.aborted) setInspector({ status: "error", message: errorText(e, "The delivery could not be loaded.") });
      },
    );
  };
  const shownSecret = secret && secret.id === endpoint?.id ? secret : null;
  const open = deliveryId ? mine.find((d) => d.id === deliveryId) : undefined;

  const retry = async (d: WebhookDelivery) => {
    if (!onRetry || retries[d.id]?.status === "retrying") return;
    const c = signal();
    setRetries((r) => ({ ...r, [d.id]: { status: "retrying" } }));
    setLive(`Retrying ${d.id}.`);
    try {
      const code = await onRetry(d, c.signal);
      setRetries((r) => ({ ...r, [d.id]: { status: "done", code: typeof code === "number" ? code : undefined } }));
      setLive(`${d.id} delivered.`);
    } catch (e) {
      setRetries((r) => ({ ...r, [d.id]: { status: "failed", message: errorText(e, "Still failing") } }));
      setLive(`${d.id} failed again.`);
    } finally {
      ctls.current.delete(c);
    }
  };

  const rotate = async () => {
    if (!endpoint || !onRotateSecret) return;
    const c = signal();
    setRotating(true);
    setRotateError(null);
    try {
      const value = await onRotateSecret(endpoint, c.signal);
      setSecret({ id: endpoint.id, title: "New signing secret", value });
      setRotateAsk(false);
      setLive("The signing secret was changed.");
    } catch (e) {
      setRotateError(errorText(e, "The secret could not be changed."));
    } finally {
      ctls.current.delete(c);
      setRotating(false);
    }
  };

  const onListKey = (e: KeyboardEvent<HTMLElement>, selector: string) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>(selector)];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (i === -1) return;
    e.preventDefault();
    const n = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : Math.max(0, Math.min(items.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)));
    items[n]?.focus();
  };

  const H = (level: number, props: { className?: string; children: React.ReactNode; id?: string }) => createElement(`h${Math.min(6, level)}`, props);
  const summary = endpoints.length === 0 ? "No endpoints yet" : `${endpoints.length} ${endpoints.length === 1 ? "endpoint" : "endpoints"} · ${failedEndpoints} with failed deliveries`;
  const lastFailed = mine.find((d) => !isOk(d));

  return (
    <section aria-label={title} className={cn("overflow-hidden rounded-[16px] border border-border bg-card", className)}>
      <header className="flex flex-col gap-3 px-5 pt-[15px] pb-[11px]">
        <div>
          {H(headingLevel, { className: "text-[16px] leading-6 font-medium text-foreground", children: heading ?? title })}
          <p className="text-[14px] leading-6 text-muted-foreground">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="text-[13px] leading-[19.5px] text-muted-foreground">{summary}</p>
          <Button variant="secondary" size="xs" disabled={!onAdd} aria-expanded={adding} icon={adding ? <IconPlus className="rotate-45" /> : <IconPlus />} onClick={() => setAdding((v) => !v)}>
            {adding ? "Close" : "Add endpoint"}
          </Button>
        </div>
      </header>

      <Fold open={adding}>
        <div>
          {onAdd && (
            <AddForm
              eventTypes={eventTypes}
              onCancel={() => setAdding(false)}
              onAdd={async (input, sig) => {
                const made = await onAdd(input, sig);
                setAdding(false);
                setSecret({ id: made.id, title: "Signing secret", value: made.secret });
                setLive("The endpoint was added. Copy its signing secret now.");
                select(made.id);
              }}
            />
          )}
        </div>
      </Fold>

      {endpoints.length === 0 ? (
        <p className="border-t border-border px-5 py-8 text-[14px] text-muted-foreground">No endpoints yet. Add one to start receiving events.</p>
      ) : (
        <div className="@container border-t border-border">
          <div aria-hidden="true" className="hidden grid-cols-[minmax(0,179fr)_minmax(0,191fr)_88px_minmax(0,136px)] gap-x-4 px-4 py-2 text-[13px] leading-5 text-muted-foreground @[40rem]:grid">
            <span>Endpoint</span>
            <span>Events</span>
            <span className="text-right">Delivered</span>
            <span>Health</span>
          </div>
          <ul role="listbox" aria-label="Endpoints" onKeyDown={(e) => onListKey(e, '[role="option"]')} className="@[40rem]:border-t @[40rem]:border-border">
            {endpoints.map((ep) => {
              const st = stats.get(ep.id)!;
              const on = ep.id === endpoint?.id;
              const word = st.health === "watch" || st.health === "risk" ? `${st.failed} failing` : HEALTH_WORD[st.health];
              const first = ep.events.slice(0, 2);
              return (
                <li key={ep.id} className="border-b border-border last:border-b-0" role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={on}
                    aria-label={`${ep.name}, ${ep.url}. ${formatRate(st.rate)} delivered. ${word}.`}
                    onClick={() => select(ep.id)}
                    className={cn("grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3 text-left transition-colors @[40rem]:grid-cols-[minmax(0,179fr)_minmax(0,191fr)_88px_minmax(0,136px)] @[40rem]:gap-y-0 duration-(--su-dur-fast) hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid", on && "bg-muted/60")}
                  >
                    <span className="col-start-1 row-start-1 min-w-0 @[40rem]:col-start-auto @[40rem]:row-start-auto">
                      <span className="block truncate text-[14px] leading-5 font-medium text-foreground">{ep.name}</span>
                      <span className="block truncate font-mono text-[12.5px] leading-5 text-muted-foreground">{ep.url.replace(/^https:\/\//, "")}</span>
                    </span>
                    <span className="col-start-1 row-start-2 flex min-w-0 flex-wrap items-center gap-1 @[40rem]:col-start-auto @[40rem]:row-start-auto">
                      {first.map((ev) => (
                        <span key={ev} className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[12px] leading-4 text-muted-foreground">
                          {ev}
                        </span>
                      ))}
                      {ep.events.length > 2 && <span className="text-[13px] leading-5 text-muted-foreground">+{ep.events.length - 2}</span>}
                    </span>
                    <span className="col-start-2 row-start-1 text-right @[40rem]:col-start-auto @[40rem]:row-start-auto">
                      <span className="block text-[14px] leading-5 text-foreground tabular-nums">{formatRate(st.rate)}</span>
                      <span className="block text-[13px] leading-4 text-muted-foreground">delivered</span>
                    </span>
                    <span className="col-start-2 row-start-2 flex items-center justify-end gap-1.5 text-[13px] leading-5 whitespace-nowrap text-muted-foreground @[40rem]:col-start-auto @[40rem]:row-start-auto">
                      <HealthMark health={st.health} />
                      {word}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {endpoint && (
        <div className="border-t border-border">
          <section aria-labelledby={`${uid}-name`} className="px-5 pt-4 pb-3">
            {H(headingLevel + 1, { id: `${uid}-name`, className: "text-[14px] leading-6 font-medium text-foreground", children: endpoint.name })}
            {endpoint.description && <p className="text-[14px] leading-6 text-muted-foreground">{endpoint.description}</p>}
            <dl className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] leading-6">
              {endpoint.createdBy && (
                <div className="flex gap-1.5">
                  <dt className="text-muted-foreground">Added</dt>
                  <dd className="text-foreground">
                    by {endpoint.createdBy}
                    {endpoint.createdAt ? ` on ${endpoint.createdAt}` : ""}
                  </dd>
                </div>
              )}
              {endpoint.apiVersion && (
                <div className="flex gap-1.5">
                  <dt className="text-muted-foreground">API version</dt>
                  <dd className="text-foreground">{endpoint.apiVersion}</dd>
                </div>
              )}
              {!shownSecret && (
                <div className="flex flex-wrap items-center gap-x-1.5">
                  <dt className="text-muted-foreground">Signing secret</dt>
                  <dd>
                    <code className="font-mono text-[12.5px] leading-6 text-foreground">{revealed && endpoint.secret ? endpoint.secret : maskedSecret(endpoint.secretHint)}</code>
                  </dd>
                  <dd className="flex items-center gap-1">
                    {endpoint.secret && (
                      <TextButton onClick={() => setRevealed((v) => !v)} aria-pressed={revealed}>
                        <IconEye off={revealed} />
                        {revealed ? "Hide" : "Reveal"}
                      </TextButton>
                    )}
                    {revealed && endpoint.secret && <CopyButton text={endpoint.secret} className="text-[12px] font-medium" />}
                    <TextButton disabled={!onRotateSecret} aria-expanded={rotateAsk} onClick={() => setRotateAsk((v) => !v)}>
                      <IconRotate />
                      Rotate
                    </TextButton>
                  </dd>
                </div>
              )}
            </dl>
            <Fold open={rotateAsk && !shownSecret}>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-border px-5 py-3.5">
                <p className="max-w-[28rem] text-[14px] leading-[22px] text-foreground">Make a new secret? The current one stops working at once, so update your receiver first.</p>
                <div className="flex items-center gap-3">
                  <Button variant="quiet" size="md" onClick={() => { setRotateAsk(false); setRotateError(null); }}>
                    Cancel
                  </Button>
                  <Button variant="secondary" size="md" loading={rotating} onClick={() => void rotate()}>
                    Rotate secret
                  </Button>
                </div>
                {rotateError && (
                  <p role="alert" className="w-full text-[13.5px] text-red-600 dark:text-red-400">
                    {rotateError}
                  </p>
                )}
              </div>
            </Fold>
            {shownSecret && (
              <div className="mt-3">
                <SecretOnce title={shownSecret.title} secret={shownSecret.value} onDone={() => setSecret(null)} />
              </div>
            )}
          </section>

          <section aria-label="Last 24 hours" className="px-5 pt-1 pb-4">
            {H(headingLevel + 2, { className: "text-[13px] leading-5 font-normal text-muted-foreground", children: "Last 24 hours" })}
            <Strip data={strip} asOf={asOf} />
          </section>

          <section aria-label="Recent deliveries" className="border-t border-border">
            {H(headingLevel + 2, { className: "px-5 pt-3 pb-1 text-[14px] leading-6 font-medium text-foreground", children: "Recent deliveries" })}
            {mine.length === 0 ? (
              <p className="px-5 py-4 text-[13.5px] text-muted-foreground">No deliveries in the last 24 hours.</p>
            ) : (
              // A plain list, not a listbox: a failed row carries its own Retry button next to the row's open button, and
              // a listbox may hold options only. The open row is marked with aria-current; arrows still move between rows.
              <ul aria-label="Recent deliveries" onKeyDown={(e) => onListKey(e, "[data-su-delivery]")}>
                {shown.map((d) => {
                  const r = retries[d.id];
                  const ok = isOk(d) || r?.status === "done";
                  const code = r?.status === "done" && r.code != null ? r.code : d.statusCode;
                  const on = d.id === deliveryId;
                  return (
                    <li key={d.id} className="flex items-stretch border-b border-border last:border-b-0">
                      <button
                        type="button"
                        data-su-delivery=""
                        aria-current={on ? "true" : undefined}
                        onClick={() => openDelivery(d)}
                        className={cn("grid min-w-0 flex-1 cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-0.5 px-4 py-2.5 text-left transition-colors duration-(--su-dur-fast) hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid", on && "bg-muted/60")}
                      >
                        <span className={cn("row-span-1 inline-flex h-5 min-w-9 items-center justify-center rounded-md px-1.5 font-mono text-[12px] leading-3 tabular-nums", ok ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-red-500/10 text-red-700 dark:text-red-400")}>{code ?? "ERR"}</span>
                        <span className="truncate font-mono text-[13px] leading-5 text-foreground">{d.event}</span>
                        <span className="col-start-2 text-[13px] leading-5 text-muted-foreground">
                          {formatDuration(d.durationMs)}
                          {d.attempt && d.attempt > 1 ? ` · attempt ${d.attempt}` : ""}{timed ? ` · ${timeAgo(d.at, asOf)}` : ""}
                          {r?.status === "failed" ? ` · ${r.message}` : ""}
                        </span>
                      </button>
                      {!ok && onRetry && (
                        <div className="flex items-center pr-3">
                          {r?.status === "retrying" ? (
                            <span className="flex items-center gap-1.5 text-[12.5px] text-foreground">
                              <Spinner label="" className="size-3.5" />
                              Retrying
                            </span>
                          ) : (
                            <TextButton className="text-[12.5px]" onClick={() => void retry(d)} aria-label={`${r?.status === "failed" ? "Try again" : "Retry"}: ${d.event}`}>
                              {r?.status === "failed" ? (
                                "Try again"
                              ) : (
                                <>
                                  <IconRotate />
                                  Retry
                                </>
                              )}
                            </TextButton>
                          )}
                        </div>
                      )}
                      {ok && r?.status === "done" && (
                        <div className="flex items-center pr-4 text-[12.5px] text-emerald-700 dark:text-emerald-400">Delivered</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {rest > 0 && (
              <div className="border-t border-border px-5 py-2">
                <TextButton onClick={() => setShownCount((n) => n + pageSize)}>Show {Math.min(pageSize, rest)} more</TextButton>
              </div>
            )}
          </section>

          <section aria-label="Inspector" className="border-t border-border">
            {open && loadDelivery ? (
              <Inspector key={open.id} event={open.event} id={open.id} state={inspector} onRetry={() => openDelivery(open)} />
            ) : (
              <div className="flex flex-col items-start gap-3 px-4 py-6">
                <p className="text-[14px] leading-[21px] text-muted-foreground">Select a delivery to see what was sent and what came back.</p>
                {loadDelivery && mine.length > 0 && (
                  <Button variant="secondary" size="sm" onClick={() => openDelivery(lastFailed ?? mine[0])}>
                    {lastFailed ? "Open the latest failure" : "Open the latest delivery"}
                  </Button>
                )}
              </div>
            )}
          </section>
        </div>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {live}
      </p>
    </section>
  );
}

export type { WebhookEndpoint as Endpoint };
export default Webhooks;
