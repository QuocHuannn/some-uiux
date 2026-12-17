"use client";
/** @registry name="ai-service-status" type="ui" title="AI Service Status" description="A status page for an AI product's own services: an overall state, one uptime bar per service, the response time of the one you select, and a timeline of incidents, including traffic failing over to a second model." */

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold } from "@/lib/some-uiux/motion";
import { LatencyChart } from "./latency-chart";
import {
  OVERALL_LABEL,
  SEVERITY_LABEL,
  STATE_LABEL,
  UPDATE_LABEL,
  daySentence,
  formatClock,
  formatDateTime,
  formatDuration,
  isOpen,
  ms,
  overallState,
  serviceState,
  uptimePercent,
  type ServiceState,
  type StatusIncident,
  type StatusService,
  type TimeInput,
} from "./status-utils";

export { daysFromIncidents, overallState, serviceState, uptimePercent, isOpen } from "./status-utils";
export type { IncidentUpdate, Latency, ServiceState, Severity, StatusIncident, StatusService, UpdateKind, UptimeDay } from "./status-utils";

export interface AiServiceStatusProps {
  /** The product, e.g. Northwind AI: the small line over the overall state. */
  title: string;
  services: StatusService[];
  incidents: StatusIncident[];
  selected?: string;
  defaultSelected?: string;
  onSelect?: (id: string) => void;
  /** The moment Updated and a running incident count from. Default now. */
  now?: TimeInput;
  /** A control at the right of the header, e.g. a subscribe button. */
  action?: ReactNode;
  /** Incidents shown before Show older. Default 4. */
  incidentLimit?: number;
  /**
   * Counts down to the next check in the header, with Check now beside it. `onRefresh` returns fresh services and incidents (or nothing,
   * when you update the props yourself); a throw keeps the last results on screen and retries sooner. Starting a check
   * cancels any check still in flight, and the countdown pauses whenever the card scrolls out of view or the browser tab
   * is in the background.
   */
  refresh?: AiServiceStatusRefresh;
  /** Shows each service's latest p50 response time in its row. Default false. */
  latencyInRow?: boolean;
  className?: string;
}

export interface AiServiceStatusRefresh {
  onRefresh: (signal: AbortSignal) => Promise<{ services?: StatusService[]; incidents?: StatusIncident[] } | void>;
  /** Milliseconds between checks. Default 30000; null checks only on Check now. */
  every?: number | null;
}

const fmtLatency = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(2)} s` : `${Math.round(v)} ms`);

/** The countdown, Check now and the result of the last check. */
function RefreshControl({ refresh, onFresh, rootRef }: { refresh: AiServiceStatusRefresh; onFresh: (data: { services?: StatusService[]; incidents?: StatusIncident[] } | void) => void; rootRef: RefObject<HTMLElement | null> }) {
  const every = refresh.every === undefined ? 30_000 : refresh.every;
  const [left, setLeft] = useState(every === null ? null : Math.round(every / 1000));
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState("");
  const [active, setActive] = useState(true);
  const ctl = useRef<AbortController | null>(null);
  const latest = useRef({ refresh, onFresh });
  useEffect(() => {
    latest.current = { refresh, onFresh };
  });
  useEffect(() => () => ctl.current?.abort(), []);

  // Off screen or in a hidden tab the countdown waits.
  useEffect(() => {
    const el = rootRef.current;
    let onScreen = true;
    const sync = () => setActive(onScreen && document.visibilityState !== "hidden");
    const io = el && typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(([e]) => ((onScreen = e.isIntersecting), sync())) : null;
    if (el) io?.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [rootRef]);

  const check = async (byHand: boolean) => {
    // Check now is aria-disabled while a check runs: a press then does nothing.
    if (byHand && checking) return;
    ctl.current?.abort();
    const c = new AbortController();
    ctl.current = c;
    setChecking(true);
    if (byHand) setLive("Checking now.");
    try {
      const data = await latest.current.refresh.onRefresh(c.signal);
      if (c.signal.aborted) return;
      latest.current.onFresh(data);
      setError(null);
      if (byHand) setLive("Checked. Status is up to date.");
      setLeft(every === null ? null : Math.round(every / 1000));
    } catch (err) {
      if (c.signal.aborted) return;
      const message = err instanceof Error && err.message ? err.message : "The check failed.";
      setError(message);
      setLive(`Couldn't check. ${message} Showing the last results.`);
      // After a failure the next try comes sooner, at most 10 seconds away.
      setLeft(every === null ? null : Math.min(10, Math.round(every / 1000)));
    } finally {
      if (!c.signal.aborted) setChecking(false);
    }
  };
  const checkRef = useRef(check);
  useEffect(() => {
    checkRef.current = check;
  });

  useEffect(() => {
    if (left === null || checking || !active) return;
    const t = setTimeout(() => {
      if (left <= 1) void checkRef.current(false);
      else setLeft(left - 1);
    }, 1000);
    return () => clearTimeout(t);
  }, [left, checking, active]);

  const label = checking ? "Checking…" : error ? (left === null ? "Couldn't check" : `Couldn't check · again in ${left}s`) : left === null ? "Checked" : `Checking again in ${left}s`;
  return (
    <div className="flex flex-col items-end gap-0.5">
      <div className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
        {error && !checking && <StateMark state="degraded" className="size-3.5" />}
        <span className="tabular-nums">{label}</span>
        <button
          type="button"
          onClick={() => void check(true)}
          aria-label="Check now"
          aria-disabled={checking || undefined}
          className={cn("inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground pointer-coarse:size-9", focusRing)}
        >
          <svg {...svg} className={cn("size-3.5", checking && "animate-spin motion-reduce:animate-none")}>
            <path d="M13.2 8a5.2 5.2 0 1 1-1.6-3.8M13.2 2.5v2.8h-2.8" />
          </svg>
        </button>
      </div>
      {error && !checking && <p className="max-w-[16rem] text-end text-[12px] leading-4 text-amber-700 dark:text-amber-400">{error} Showing the last results.</p>}
      <p className="sr-only" role="status" aria-live="polite">
        {live}
      </p>
    </div>
  );
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** A mark per state; the word always sits beside it. */
function StateMark({ state, className }: { state: ServiceState; className?: string }) {
  const tone = state === "operational" ? "text-emerald-600 dark:text-emerald-400" : state === "degraded" ? "text-amber-600 dark:text-amber-400" : "text-red-600 dark:text-red-400";
  return (
    <svg {...svg} className={cn("shrink-0", tone, className)}>
      <circle cx="8" cy="8" r="6.25" />
      {state === "operational" ? <path d="M5.3 8.2l1.9 1.9 3.6-4" /> : state === "degraded" ? <path d="M8 4.8v3.6M8 10.9v.1" /> : <path d="M5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4" />}
    </svg>
  );
}

const BAR: Record<ServiceState, string> = { operational: "bg-emerald-500/50", degraded: "bg-amber-500", outage: "bg-red-500" };

function DayBars({ service, label, onPick }: { service: StatusService; label: string; onPick: () => void }) {
  const days = service.days;
  const [cursor, setCursor] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? cursor;
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = days.length - 1;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onPick();
      return;
    }
    const next = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (next || e.key === "Home" || e.key === "End") {
      e.preventDefault();
      setCursor((c) => Math.max(0, Math.min(last, e.key === "Home" ? 0 : e.key === "End" ? last : (c ?? last) + next)));
    }
  };
  return (
    <div className="relative">
      <div
        role="listbox"
        aria-label={`${label}, last ${days.length} days`}
        aria-activedescendant={cursor === null ? undefined : `${service.id}-day-${cursor}`}
        tabIndex={0}
        onKeyDown={onKey}
        onFocus={() => setCursor((c) => c ?? days.length - 1)}
        onBlur={() => setCursor(null)}
        className={cn("flex h-6 gap-[2px] rounded-[4px] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid")}
      >
        {days.map((d, i) => (
          <div
            key={d.date}
            id={`${service.id}-day-${i}`}
            role="option"
            aria-selected={cursor === i}
            aria-label={daySentence(d)}
            onClick={onPick}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            className={cn("min-w-0 flex-1 cursor-pointer rounded-[3px] transition-opacity", BAR[d.state], shown === i && "opacity-70")}
          />
        ))}
      </div>
      {shown !== null && days[shown] && (
        <p aria-hidden="true" className="pointer-events-none absolute bottom-full z-10 mb-1.5 w-max max-w-[min(18rem,100%)] rounded-md bg-popover px-2 py-1 text-[12px] leading-4 text-popover-foreground shadow-[0_0_0_1px_var(--border),0_2px_8px_rgb(0_0_0/0.1)]" style={{ left: `clamp(0px, calc(${((shown + 0.5) / days.length) * 100}% - 8rem), calc(100% - 16rem))` }}>
          {daySentence(days[shown])}
        </p>
      )}
    </div>
  );
}

function Incident({ incident, services, now, open, onToggle }: { incident: StatusIncident; services: StatusService[]; now: number | null; open: boolean; onToggle: () => void }) {
  const id = useId();
  const running = isOpen(incident);
  const names = incident.services.map((s) => services.find((x) => x.id === s)?.name ?? s).join(", ");
  const started = ms(incident.startedAt);
  const length = running ? now === null ? null : `Ongoing for ${formatDuration(Math.max(0, Math.round((now - started) / 60_000)))}` : incident.durationMinutes != null ? `Lasted ${formatDuration(incident.durationMinutes)}` : null;
  const updates = [...incident.updates].sort((a, b) => ms(b.at) - ms(a.at));
  const n = updates.length;
  return (
    <li className="border-b border-border py-[15px] last:border-b-0">
      <div className="flex items-start gap-3">
        <StateMark state={running ? "degraded" : "operational"} className="mt-[3px] size-3.5" />
        <div className="min-w-0 flex-1">
          <h5 className="text-[14px] leading-[21px] font-medium text-foreground">
            {incident.title}
            <span className="sr-only">{running ? ", ongoing" : ", resolved"}</span>
          </h5>
          <p className="mt-0.5 text-[13px] leading-[19.5px] text-muted-foreground">
            {[formatDateTime(incident.startedAt) , length, names, SEVERITY_LABEL[incident.severity]].filter(Boolean).join(" · ")}
          </p>
          <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle} className={cn("mt-1.5 -ml-0.5 inline-flex cursor-pointer items-center gap-1 rounded px-0.5 text-[13px] leading-[19.5px] text-muted-foreground transition-colors hover:text-foreground", focusRing)}>
            <svg {...svg} className={cn("size-3 transition-transform duration-(--su-dur-fast) motion-reduce:transition-none", open && "rotate-90")} strokeWidth={1.8}>
              <path d="M6 4l4 4-4 4" />
            </svg>
            {open ? `Hide ${n} ${n === 1 ? "update" : "updates"}` : `Show ${n} ${n === 1 ? "update" : "updates"}`}
          </button>
          <Fold open={open}>
            <ol id={id} className="mt-3.5 flex flex-col gap-3.5 pb-1">
              {updates.map((u, i) => (
                <li key={i} className="border-l border-border pl-4">
                  <p className="text-[13px] leading-[19.5px] font-medium text-foreground">
                    {UPDATE_LABEL[u.kind]} <span className="font-normal text-muted-foreground">· {formatClock(u.at)}</span>
                  </p>
                  <p className="text-[13px] leading-[19.5px] text-muted-foreground">{u.text}</p>
                </li>
              ))}
            </ol>
          </Fold>
        </div>
      </div>
    </li>
  );
}

/** A status page for an AI product's own services: overall state, uptime bars, the response time of the selected service and an incident timeline. */
export function AiServiceStatus({ title, services: servicesProp, incidents: incidentsProp, selected: selectedProp, defaultSelected, onSelect, now: nowProp, action, incidentLimit = 4, refresh, latencyInRow = false, className }: AiServiceStatusProps) {
  // Data a refresh returned stands in for the props until the props themselves change.
  const [fresh, setFresh] = useState<{ base: [StatusService[], StatusIncident[]]; services?: StatusService[]; incidents?: StatusIncident[] } | null>(null);
  const current = fresh && fresh.base[0] === servicesProp && fresh.base[1] === incidentsProp ? fresh : null;
  const services = current?.services ?? servicesProp;
  const incidents = current?.incidents ?? incidentsProp;
  const rootRef = useRef<HTMLElement>(null);
  const [own, setOwn] = useState(defaultSelected ?? services[0]?.id);
  const selectedId = selectedProp ?? own;
  const service = services.find((s) => s.id === selectedId) ?? services[0];
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const [all, setAll] = useState(false);
  // Without `now` the clock is read after mount so the server render matches; the times wait for it.
  const [clock, setClock] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    if (nowProp === undefined) setClock(Date.now());
  }, [nowProp]);
  const now = nowProp !== undefined ? ms(nowProp) : clock;

  const overall = overallState(services, incidents);
  const running = incidents.filter(isOpen).length;
  const sorted = useMemo(() => [...incidents].sort((a, b) => ms(b.startedAt) - ms(a.startedAt)), [incidents]);
  const shown = all ? sorted : sorted.slice(0, incidentLimit);
  const hidden = sorted.length - shown.length;

  const select = (id: string) => {
    if (selectedProp === undefined) setOwn(id);
    onSelect?.(id);
  };

  const onFresh = (data: { services?: StatusService[]; incidents?: StatusIncident[] } | void) => {
    if (data && (data.services || data.incidents)) setFresh({ base: [servicesProp, incidentsProp], services: data.services, incidents: data.incidents });
    if (nowProp === undefined) setClock(Date.now());
  };

  return (
    <section ref={rootRef} aria-label={`${title} status`} className={cn("overflow-hidden rounded-[16px] border border-border bg-card", className)}>
      <header className="flex items-start justify-between gap-x-4 gap-y-3 px-6 pt-5 pb-4">
        <div className="min-w-0">
          <p className="text-[13px] leading-[19.5px] text-muted-foreground">{title}</p>
          <h3 className="mt-1 flex items-center gap-2 text-[20px] leading-7 font-normal tracking-[-0.02em] text-foreground">
            <StateMark state={overall} className="size-5" />
            {OVERALL_LABEL[overall]}
          </h3>
          <p role="status" className="mt-0.5 text-[13px] leading-[19.5px] text-muted-foreground">
            Updated {now === null ? "" : formatClock(now)}
            {running > 0 && ` · ${running} ${running === 1 ? "incident" : "incidents"} open`}
          </p>
        </div>
        {refresh ? (
          <div className="flex shrink-0 flex-col items-end gap-2">
            {action}
            <RefreshControl refresh={refresh} onFresh={onFresh} rootRef={rootRef} />
          </div>
        ) : (
          action && <div className="shrink-0">{action}</div>
        )}
      </header>

      <ul className="border-t border-border px-3 pt-1">
        {services.map((s) => {
          const state = serviceState(s, incidents);
          const on = s.id === service?.id;
          return (
            <li key={s.id} className="mb-1 border-b border-border pb-1 last:mb-0 last:border-b-0 last:pb-0">
              <div className={cn("rounded-xl px-3.5 pt-2 pb-3 transition-colors duration-(--su-dur-fast)", on && "bg-muted/60")}>
                <button type="button" aria-pressed={on} onClick={() => select(s.id)} className={cn("flex min-h-8 w-full cursor-pointer items-center justify-between gap-3 rounded-md py-1 text-left", focusRing)}>
                  <span className="flex min-w-0 items-baseline gap-2">
                    <span className="text-[14px] leading-5 font-medium text-foreground">{s.name}</span>
                    {s.description && <span className="truncate text-[13px] leading-[19.5px] text-muted-foreground">{s.description}</span>}
                  </span>
                  <span className="flex shrink-0 items-center gap-[25px]">
                    <span className="flex items-center gap-1.5 text-[13px] leading-[19.5px] text-muted-foreground">
                      <StateMark state={state} className="size-3.5" />
                      {STATE_LABEL[state]}
                    </span>
                    {latencyInRow && s.latency.p50.length > 0 && (
                      <span className="hidden min-w-[4.5rem] text-end text-[13px] leading-[19.5px] text-muted-foreground tabular-nums sm:inline">
                        <span className="sr-only">median response </span>
                        {fmtLatency(s.latency.p50[s.latency.p50.length - 1])}
                      </span>
                    )}
                    <span className="text-[14px] leading-[21px] text-foreground tabular-nums">
                      {uptimePercent(s.days)}
                      <span className="sr-only"> uptime</span>
                    </span>
                  </span>
                </button>
                <div className="mt-2">
                  <DayBars service={s} label={`${s.name} uptime`} onPick={() => select(s.id)} />
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {service && (
        <section aria-label="Response time" className="border-t border-border px-6 pt-6 pb-5">
          <div className="flex items-baseline justify-between gap-3">
            <h4 className="text-[14px] leading-[21px] font-medium text-foreground">
              Response time <span className="font-normal text-muted-foreground">· {service.name}</span>
            </h4>
            {service.secondary && (
              <p className="text-[13px] leading-[19.5px] text-muted-foreground">
                {service.secondary.label} <span className="text-foreground tabular-nums">{service.secondary.value}</span>
              </p>
            )}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-[13px] leading-[19.5px] text-muted-foreground">Last 24 hours</p>
            <ul className="flex items-center gap-4 text-[13px] leading-[19.5px] text-muted-foreground" aria-hidden="true">
              <li className="flex items-center gap-1.5">
                <span className="h-0.5 w-3.5 rounded bg-foreground/40" />p50
              </li>
              <li className="flex items-center gap-1.5">
                <span className="h-0.5 w-3.5 rounded bg-foreground" />p95
              </li>
              <li className="flex items-center gap-1.5">
                <span className="w-3.5 border-t border-dashed border-foreground/70" />Target
              </li>
            </ul>
          </div>
          <LatencyChart latency={service.latency} name={service.name} className="mt-2" />
        </section>
      )}

      <section aria-label="Incidents" className="border-t border-border px-6 pt-5 pb-5">
        <h4 className="text-[14px] leading-[21px] font-medium text-foreground">
          Incidents <span className="font-normal text-muted-foreground">· last 90 days</span>
        </h4>
        {sorted.length === 0 ? (
          <p className="mt-3 text-[13px] text-muted-foreground">No incidents in the last 90 days.</p>
        ) : (
          <ul className="mt-0.5">
            {shown.map((inc) => (
              <Incident key={inc.id} incident={inc} services={services} now={now} open={opened[inc.id] ?? isOpen(inc)} onToggle={() => setOpened((o) => ({ ...o, [inc.id]: !(o[inc.id] ?? isOpen(inc)) }))} />
            ))}
          </ul>
        )}
        {(hidden > 0 || (all && sorted.length > incidentLimit)) && (
          <button type="button" onClick={() => setAll((v) => !v)} className={cn("mt-2 -ml-0.5 cursor-pointer rounded px-0.5 text-[13px] leading-[19.5px] text-muted-foreground transition-colors hover:text-foreground", focusRing)}>
            {all ? "Show fewer" : `Show ${hidden} older`}
          </button>
        )}
      </section>
    </section>
  );
}

export default AiServiceStatus;
