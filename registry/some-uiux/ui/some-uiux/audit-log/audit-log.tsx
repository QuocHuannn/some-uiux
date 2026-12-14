"use client";
/**
 * AuditLog: who did what, to what, and when. Events newest first in runs of one day, each one sentence (actor, verb,
 * target) with its time. A row opens to the change itself, field by field from before to after, and the request it
 * came from. Search, filter chips for actor, category and outcome, a period switch and CSV export of what is shown.
 *
 * Adapted from tremorlabs/template-insights (MIT, © 2025 Tremor Labs, Inc.) src/app/settings/audit @c94ef1f and
 * nextjs/saas-starter (MIT, © 2025 Vercel) app/(dashboard)/dashboard/activity/page.tsx @6e33e58. Upstream lists
 * actions with an icon and a relative time; the day runs, the diff, the filters and the export are new.
 */
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Empty } from "@/components/ui/some-uiux/empty";
import { FilterChips, type FilterField, type FilterValue } from "@/components/ui/some-uiux/filter-chips";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { clock, dayLabel, distinct, fullTime, groupByDay, inPeriod, matchesSearch, timeOf, toCsv, type AuditEvent, type AuditPeriod } from "./audit-log-utils";

export * from "./audit-log-utils";

export interface AuditLogProps {
  events: AuditEvent[];
  /** The clock the period switch and "Today" count from. Default the browser's clock, read after hydration (the block shows its loading rows until then); pass it when you render on the server and want the events in the HTML. */
  now?: number;
  /** Every time is shown in this zone, so the server and the browser agree. Default "UTC". */
  timeZone?: string;
  /** Events per page; "Show older" adds as many again. Default 15. */
  pageSize?: number;
  /** The period at first. Default "30d". */
  defaultPeriod?: AuditPeriod;
  /** Skeleton rows instead of events, while the first page loads. */
  loading?: boolean;
  /** Export pressed with the events that match. Default: downloads them as audit-log.csv. Pass null to hide Export. */
  onExport?: ((events: AuditEvent[]) => void) | null;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);
const SEARCH = "M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10.5 10.5l3 3";
const DOWNLOAD = "M8 2.5V10M5 7l3 3 3-3M3 12.5h10";
const CHEVRON = "M6 4l4 4-4 4";
const KEY = "M10 3.5a2.5 2.5 0 1 1-1.8 4.2L4 12v1.5H2.5V12l4.3-4.2A2.5 2.5 0 0 1 10 3.5zM10.5 5.5h.01";
const GEAR = "M8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4";

const PERIODS: { value: AuditPeriod; label: string }[] = [
  { value: "24h", label: "24h" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "all", label: "All" },
];

function ActorMark({ actor }: { actor: AuditEvent["actor"] }) {
  if (actor.kind === "person") return <Avatar label={actor.name} size="sm" shape="circle" decorative />;
  return <span className="grid size-6 flex-none place-items-center rounded-full bg-muted text-muted-foreground">{glyph(actor.kind === "api-key" ? KEY : GEAR, "size-3.5")}</span>;
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function AuditLog({
  events,
  now: nowProp,
  timeZone = "UTC",
  pageSize = 15,
  defaultPeriod = "30d",
  loading: loadingProp = false,
  onExport,
  title = "Audit log",
  description = "Every change to members, roles, billing and settings, and who made it.",
  className,
}: AuditLogProps) {
  const uid = useId();
  // Without `now` the clock is the browser's, read after hydration: the server cannot know it, so until then the block
  // shows its loading rows instead of day headings and periods that could disagree with the HTML.
  const [clientNow, setClientNow] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    if (nowProp === undefined) setClientNow(Date.now());
  }, [nowProp]);
  const now = nowProp ?? clientNow ?? 0;
  const loading = loadingProp || (nowProp === undefined && clientNow === null);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<FilterValue>({});
  const [period, setPeriod] = useState<AuditPeriod>(defaultPeriod);
  const [shown, setShown] = useState(pageSize);
  const [open, setOpen] = useState<string[]>([]);
  const [copied, setCopied] = useState<string | null>(null);

  const fields = useMemo<FilterField[]>(() => {
    const actors = distinct(events, (e) => e.actor.id).map((id) => events.find((e) => e.actor.id === id)!.actor);
    return [
      {
        id: "actor",
        label: "Actor",
        plural: "people",
        options: actors.map((a) => ({ value: a.id, label: a.name, keywords: a.email, avatar: <ActorMark actor={a} /> })),
      },
      { id: "category", label: "Category", plural: "categories", options: distinct(events, (e) => e.category).map((c) => ({ value: c, label: c })) },
      {
        id: "outcome",
        label: "Outcome",
        multiple: false,
        options: [
          { value: "success", label: "Succeeded" },
          { value: "failure", label: "Failed" },
        ],
      },
    ];
  }, [events]);

  const matching = useMemo(
    () =>
      events.filter(
        (e) =>
          inPeriod(e, period, now) &&
          matchesSearch(e, query) &&
          (!filters.actor?.length || filters.actor.includes(e.actor.id)) &&
          (!filters.category?.length || filters.category.includes(e.category)) &&
          (!filters.outcome?.length || filters.outcome.includes(e.outcome ?? "success")),
      ),
    [events, period, now, query, filters],
  );
  const days = useMemo(() => groupByDay(matching, timeZone), [matching, timeZone]);
  const filtered = query.trim() !== "" || Object.values(filters).some((v) => v.length > 0) || period !== defaultPeriod;

  // Only the first `shown` events, still in their day runs.
  let left = shown;
  const visible = days
    .map((d) => {
      const take = d.events.slice(0, Math.max(0, left));
      left -= take.length;
      return { ...d, events: take };
    })
    .filter((d) => d.events.length > 0);
  const visibleCount = Math.min(shown, matching.length);

  const reset = () => {
    setQuery("");
    setFilters({});
    setPeriod(defaultPeriod);
    setShown(pageSize);
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied((c) => (c === text ? null : c)), 1600);
    } catch {
      setCopied(null);
    }
  };

  const exportCsv = () => (onExport ? onExport(matching) : download("audit-log.csv", toCsv(matching)));

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("flex flex-col rounded-2xl border bg-card text-[13.5px] text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <header className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="min-w-0">
          <h2 id={`${uid}-title`} className="text-[15px] font-semibold">
            {title}
          </h2>
          {description && <p className="mt-1 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        {onExport !== null && (
          <Button size="sm" variant="secondary" icon={glyph(DOWNLOAD)} className="shrink-0" disabled={loading || matching.length === 0} onClick={exportCsv}>
            Export
          </Button>
        )}
      </header>

      <div className="flex flex-col gap-2.5 border-b px-4 pt-4 pb-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            size="sm"
            type="search"
            icon={glyph(SEARCH)}
            aria-label="Search events"
            placeholder="Search people, targets, IPs"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShown(pageSize);
            }}
            className="w-full sm:w-64"
          />
          <SegmentedControl
            aria-label="Period"
            size="sm"
            value={period}
            onValueChange={(v) => {
              setPeriod(v as AuditPeriod);
              setShown(pageSize);
            }}
            options={PERIODS}
            className="sm:ml-auto"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FilterChips
            aria-label="Filter events"
            fields={fields}
            value={filters}
            onChange={(v) => {
              setFilters(v);
              setShown(pageSize);
            }}
            className="min-w-0 flex-1"
          />
          <p aria-live="polite" className="ml-auto text-[12.5px] text-muted-foreground tabular-nums">
            {loading ? "Loading events" : `${matching.length} ${matching.length === 1 ? "event" : "events"}`}
          </p>
        </div>
      </div>

      {loading ? (
        <ul aria-hidden="true" className="flex flex-col gap-4 px-4 py-4 sm:px-5">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="flex items-center gap-3">
              <Skeleton className="size-6 rounded-full" />
              <Skeleton className="h-3.5 flex-1" style={{ maxWidth: `${60 - (i % 3) * 12}%` }} />
              <Skeleton className="ml-auto h-3 w-10" />
            </li>
          ))}
        </ul>
      ) : visible.length === 0 ? (
        <Empty
          size="sm"
          className="py-12"
          icon={glyph(SEARCH, "size-5")}
          title={events.length === 0 ? "No events yet" : "No events match"}
          description={events.length === 0 ? "Changes people make in the workspace show up here." : "Try a longer period, or clear the search and filters."}
          actions={
            filtered && events.length > 0 ? (
              <Button size="sm" variant="secondary" onClick={reset}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col pb-2">
          {visible.map((d) => (
            <section key={d.key} aria-labelledby={`${uid}-${d.key}`}>
              <h3 id={`${uid}-${d.key}`} className="sticky top-0 z-[1] bg-[color-mix(in_srgb,var(--card)_94%,transparent)] px-4 pt-4 pb-1.5 text-[12px] font-medium text-muted-foreground backdrop-blur-sm sm:px-5">
                {dayLabel(d.at, now, timeZone)}
              </h3>
              <ol className="flex flex-col">
                {d.events.map((e) => {
                  const t = timeOf(e);
                  const isOpen = open.includes(e.id);
                  const detailsId = `${uid}-${e.id}`;
                  const failed = e.outcome === "failure";
                  return (
                    <li key={e.id} className="group/ev">
                      <div className="relative flex items-start gap-3 px-4 py-2.5 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] sm:px-5">
                        <span className="mt-px">
                          <ActorMark actor={e.actor} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="leading-[22px] text-pretty">
                            <span className="font-medium">{e.actor.name}</span> <span className="text-muted-foreground">{e.verb}</span>{" "}
                            {e.target.type && <span className="text-muted-foreground">{e.target.type} </span>}
                            <span className="font-medium break-words">{e.target.name}</span>
                            {failed && (
                              <Badge size="sm" tone="danger" className="ml-1.5 align-[1px]">
                                Failed
                              </Badge>
                            )}
                          </p>
                          <p className="mt-0.5 flex flex-wrap gap-x-2 text-[12.5px] text-muted-foreground">
                            <span>{e.category}</span>
                            {e.location && (
                              <span className="hidden sm:contents">
                                <span aria-hidden="true">·</span>
                                <span>{e.location}</span>
                              </span>
                            )}
                            {e.ip && (
                              <span className="hidden md:contents">
                                <span aria-hidden="true">·</span>
                                <span className="font-mono text-[12px]">{e.ip}</span>
                              </span>
                            )}
                          </p>
                        </div>
                        <time dateTime={new Date(t).toISOString()} title={fullTime(t, timeZone)} className="mt-px flex-none text-[12.5px] leading-[22px] text-muted-foreground tabular-nums">
                          {clock(t, timeZone)}
                        </time>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={detailsId}
                          onClick={() => setOpen((o) => (isOpen ? o.filter((x) => x !== e.id) : [...o, e.id]))}
                          className={cn("-mr-1.5 grid size-7 flex-none place-items-center rounded-[8px] text-muted-foreground hover:text-foreground after:absolute after:inset-0 after:content-[''] pointer-coarse:size-9", focusRing)}
                        >
                          <span className="sr-only">
                            {isOpen ? "Hide" : "Show"} details of {e.actor.name} {e.verb} {e.target.name}
                          </span>
                          <span className={cn("transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", isOpen && "rotate-90")}>{glyph(CHEVRON, "size-3.5")}</span>
                        </button>
                      </div>
                      {isOpen && (
                        <div id={detailsId} className="mx-4 mb-3 ml-[52px] flex flex-col gap-3 rounded-xl border bg-muted/30 p-3 text-[12.5px] sm:mx-5 sm:ml-[56px]">
                          {e.changes && e.changes.length > 0 && (
                            <div className="overflow-x-auto">
                              <table className="w-full min-w-[280px] border-collapse">
                                <caption className="sr-only">What changed</caption>
                                <thead>
                                  <tr className="text-left text-[11.5px] text-muted-foreground">
                                    <th scope="col" className="w-[28%] pb-1.5 pr-3 font-medium">
                                      Field
                                    </th>
                                    <th scope="col" className="pb-1.5 pr-3 font-medium">
                                      Before
                                    </th>
                                    <th scope="col" className="pb-1.5 font-medium">
                                      After
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {e.changes.map((c) => (
                                    <tr key={c.field} className="border-t align-top">
                                      <th scope="row" className="py-1.5 pr-3 text-left font-medium">
                                        {c.field}
                                      </th>
                                      <td className="py-1.5 pr-3">
                                        {c.before === null || c.before === undefined ? (
                                          <span className="text-muted-foreground">None</span>
                                        ) : (
                                          <span className="inline-flex max-w-full items-baseline gap-1 rounded-[5px] bg-red-500/10 px-1.5 py-0.5 break-all text-red-800 dark:text-red-300">
                                            <span aria-hidden="true">−</span>
                                            <span className="sr-only">was</span>
                                            <del className="no-underline">{c.before}</del>
                                          </span>
                                        )}
                                      </td>
                                      <td className="py-1.5">
                                        {c.after === null || c.after === undefined ? (
                                          <span className="text-muted-foreground">None</span>
                                        ) : (
                                          <span className="inline-flex max-w-full items-baseline gap-1 rounded-[5px] bg-emerald-500/10 px-1.5 py-0.5 break-all text-emerald-800 dark:text-emerald-300">
                                            <span aria-hidden="true">+</span>
                                            <span className="sr-only">now</span>
                                            <ins className="no-underline">{c.after}</ins>
                                          </span>
                                        )}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                          <dl className={cn("grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1", e.changes?.length && "border-t pt-3")}>
                            <dt className="text-muted-foreground">Time</dt>
                            <dd className="tabular-nums">{fullTime(t, timeZone)}</dd>
                            <dt className="text-muted-foreground">Event</dt>
                            <dd className="font-mono text-[12px] break-all">{e.action}</dd>
                            <dt className="text-muted-foreground">Actor</dt>
                            <dd className="break-words">
                              {e.actor.name}
                              {e.actor.email ? <span className="text-muted-foreground"> · {e.actor.email}</span> : e.actor.kind === "api-key" ? <span className="text-muted-foreground"> · API key</span> : e.actor.kind === "system" ? <span className="text-muted-foreground"> · Automatic</span> : null}
                            </dd>
                            {(e.location || e.ip) && (
                              <>
                                <dt className="text-muted-foreground">From</dt>
                                <dd className="break-words">
                                  {e.location}
                                  {e.location && e.ip && " · "}
                                  {e.ip && <span className="font-mono text-[12px]">{e.ip}</span>}
                                </dd>
                              </>
                            )}
                            {e.userAgent && (
                              <>
                                <dt className="text-muted-foreground">Client</dt>
                                <dd className="break-words">{e.userAgent}</dd>
                              </>
                            )}
                            {e.requestId && (
                              <>
                                <dt className="text-muted-foreground">Request</dt>
                                <dd className="flex min-w-0 items-center gap-1.5">
                                  <span className="truncate font-mono text-[12px]">{e.requestId}</span>
                                  <button
                                    type="button"
                                    onClick={() => void copy(e.requestId!)}
                                    className={cn("flex-none rounded-[6px] px-1.5 py-0.5 text-[12px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}
                                  >
                                    <span aria-live="polite">{copied === e.requestId ? "Copied" : "Copy"}</span>
                                    <span className="sr-only"> request id</span>
                                  </button>
                                </dd>
                              </>
                            )}
                          </dl>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
          {visibleCount < matching.length && (
            <div className="flex items-center justify-between gap-3 border-t px-4 pt-3 pb-1 sm:px-5">
              <span className="text-[12.5px] text-muted-foreground tabular-nums">
                Showing {visibleCount} of {matching.length}
              </span>
              <Button size="sm" variant="secondary" onClick={() => setShown((n) => n + pageSize)}>
                Show older
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default AuditLog;
