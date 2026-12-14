"use client";
/** @registry name="activity-graph" type="ui" title="Activity Graph" description="Which task each person is on right now, and whether an AI helps them: people on the left, tasks by project on the right, and the edges of a person drawn only when you point at or pin them, with the agent on the edge to their current task." */

import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn, focusRing, localRect } from "@/lib/some-uiux/utils";
import {
  DEFAULT_CURRENT_WINDOW,
  RANGE_LABEL,
  agoShort,
  deriveActivity,
  joinNames,
  personSummary,
  taskWho,
  type ActivityActor,
  type ActivityEvent,
  type ActivityGroupBy,
  type ActivityObject,
  type ActivityRange,
  type PersonActivity,
  type TaskActivity,
} from "./activity-graph-utils";

export type { ActivityActor, ActivityEvent, ActivityGroupBy, ActivityObject, ActivityRange } from "./activity-graph-utils";

export interface ActivityGraphProps {
  actors: ActivityActor[];
  objects: ActivityObject[];
  events: ActivityEvent[];
  range?: ActivityRange;
  /** Default "1h". */
  defaultRange?: ActivityRange;
  onRangeChange?: (range: ActivityRange) => void;
  /** The options of the window switch. An empty list hides it. Default 15m, 1h, Today. */
  ranges?: ActivityRange[];
  /** End of the window (epoch ms). Default: the clock, refreshed every 30 seconds and on every new event. */
  now?: number;
  /** How recent an event must be to count as "on it now", in ms. Default 10 minutes. */
  currentWindow?: number;
  /** The task a person is on now; return undefined to keep the derived one, null for none. */
  currentOf?: (actorId: string, events: ActivityEvent[]) => string | null | undefined;
  /** The agents helping a person on their current task; return undefined to keep the derived ones. */
  pairsOf?: (personId: string, events: ActivityEvent[]) => string[] | undefined;
  /** The pinned person. */
  selected?: string | null;
  defaultSelected?: string | null;
  onSelect?: (personId: string | null) => void;
  /** How tasks are grouped. Default "group". */
  groupBy?: ActivityGroupBy;
  /** Click or Enter on a task row. Tasks with an href are links either way. */
  onOpenTask?: (task: ActivityObject) => void;
  /** Rows per group before "+N more"; the focused person's tasks always show. Default 5. */
  maxPerGroup?: number;
  /** Container width (px) below which edges go and picking a person filters the tasks. Default 720. */
  narrowAt?: number;
  /** Briefly marks a task that just got an event. Default true. */
  live?: boolean;
  /** The title; false hides the header line. Default "Activity". */
  header?: ReactNode | false;
  className?: string;
}

interface Edge {
  task: string;
  d: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  current: boolean;
  mid: { x: number; y: number };
}

const DEFAULT_RANGES: ActivityRange[] = ["15m", "1h", "today"];
const FLASH_MS = 1200;
const CLOCK_MS = 30_000;

const BotIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
    <path d="M12 3v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <circle cx="12" cy="3" r="1.4" fill="currentColor" />
    <rect x="4" y="7" width="16" height="13" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
    <circle cx="9" cy="13" r="1.6" fill="currentColor" />
    <circle cx="15" cy="13" r="1.6" fill="currentColor" />
    <path d="M9.5 17h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/** Container width, measured before paint so the first frame already has the right layout. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.offsetWidth);
    const ro = new ResizeObserver(() => setWidth(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Tasks that just got an event (ids new since the last render), each marked for FLASH_MS. */
function useFlash(events: ActivityEvent[], enabled: boolean) {
  const seen = useRef<Set<string> | null>(null);
  const [flash, setFlash] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    const prev = seen.current;
    seen.current = new Set(events.map((e) => e.id));
    if (!prev || !enabled) return;
    const fresh = [...new Set(events.filter((e) => !prev.has(e.id)).map((e) => e.objectId))];
    if (!fresh.length) return;
    setFlash((s) => new Set([...s, ...fresh]));
    const t = setTimeout(() => setFlash((s) => new Set([...s].filter((id) => !fresh.includes(id)))), FLASH_MS);
    return () => clearTimeout(t);
  }, [events, enabled]);
  return flash;
}

export function ActivityGraph({
  actors,
  objects,
  events,
  range: rangeProp,
  defaultRange = "1h",
  onRangeChange,
  ranges = DEFAULT_RANGES,
  now: nowProp,
  currentWindow = DEFAULT_CURRENT_WINDOW,
  currentOf,
  pairsOf,
  selected: selectedProp,
  defaultSelected = null,
  onSelect,
  groupBy = "group",
  onOpenTask,
  maxPerGroup = 5,
  narrowAt = 720,
  live = true,
  header = "Activity",
  className,
}: ActivityGraphProps) {
  const [ownRange, setOwnRange] = useState<ActivityRange>(defaultRange);
  const range = rangeProp ?? ownRange;
  const [ownSelected, setOwnSelected] = useState<string | null>(defaultSelected);
  const selected = selectedProp !== undefined ? selectedProp : ownSelected;
  const select = useCallback(
    (id: string | null) => {
      setOwnSelected(id);
      onSelect?.(id);
    },
    [onSelect],
  );
  const [hovered, setHovered] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  // The clock: every 30 seconds, and again whenever a new event arrives.
  // It starts after mount: reading Date.now() while rendering would not match the server HTML.
  const [clock, setClock] = useState<number | null>(null);
  const lastEventId = events[events.length - 1]?.id;
  useEffect(() => {
    if (nowProp !== undefined) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setClock(Date.now());
    const t = setInterval(() => setClock(Date.now()), CLOCK_MS);
    return () => clearInterval(t);
  }, [nowProp, lastEventId]);
  // Before the clock starts, no event falls in the window, so the graph renders empty rather than wrong.
  const now = nowProp ?? clock ?? 0;

  const snap = useMemo(
    () => deriveActivity({ actors, objects, events, now, range, currentWindow, currentOf, pairsOf, groupBy }),
    [actors, objects, events, now, range, currentWindow, currentOf, pairsOf, groupBy],
  );
  const objectById = useMemo(() => new Map(objects.map((o) => [o.id, o])), [objects]);
  const flash = useFlash(events, live);

  const [rootRef, width] = useWidth<HTMLDivElement>();
  const narrow = width === null || width < narrowAt;
  const focusId = narrow ? selected : (hovered ?? selected);
  const focus = snap.people.find((p) => p.actor.id === focusId) ?? null;
  const related = useMemo(() => new Set(focus ? [focus.current, ...focus.earlier].filter((x): x is string => !!x) : []), [focus]);

  // Edges: measured from the rows after layout, redrawn when the focus, the data or the size changes.
  const bodyRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<Edge[]>([]);
  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (narrow || !focus || !body) {
      setEdges([]);
      return;
    }
    const personEl = body.querySelector<HTMLElement>(`[data-person="${CSS.escape(focus.actor.id)}"]`);
    const col = body.querySelector<HTMLElement>("[data-people-col]");
    if (!personEl || !col) return setEdges([]);
    const p = localRect(personEl, body);
    const x1 = localRect(col, body).right;
    const y1 = p.top + p.height / 2;
    const targets = [focus.current, ...focus.earlier].filter((x): x is string => !!x);
    const next: Edge[] = [];
    for (const id of targets) {
      const el = body.querySelector<HTMLElement>(`[data-task="${CSS.escape(id)}"]`);
      if (!el) continue;
      const r = localRect(el, body);
      const x2 = r.left - 3;
      const y2 = r.top + r.height / 2;
      const dx = (x2 - x1) / 2;
      next.push({
        task: id,
        d: `M${x1} ${y1} C${x1 + dx} ${y1} ${x2 - dx} ${y2} ${x2} ${y2}`,
        x1,
        y1,
        x2,
        y2,
        current: id === focus.current,
        mid: { x: (x1 + x2) / 2, y: (y1 + y2) / 2 },
      });
    }
    setEdges(next);
  }, [narrow, focus, snap, width, expanded]);

  const setRange = (r: string) => {
    setOwnRange(r as ActivityRange);
    onRangeChange?.(r as ActivityRange);
  };

  const onPeopleKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("[data-person]")];
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    e.preventDefault();
    buttons[Math.min(buttons.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1)))]?.focus();
  };

  const summary = `${snap.people.length} ${snap.people.length === 1 ? "person" : "people"}, ${snap.withAI} with AI · ${snap.agents} ${snap.agents === 1 ? "agent" : "agents"} · ${snap.taskCount} ${snap.taskCount === 1 ? "task" : "tasks"}`;
  const dim = !narrow && !!focus;

  const people = (
    <ul data-people-col="" onKeyDown={onPeopleKey} className={cn("flex flex-col gap-0.5 p-2", !narrow && "border-r border-border")} aria-label="People">
      {snap.people.map((p) => (
        <li key={p.actor.id}>
          <PersonRow
            p={p}
            now={now}
            objects={objectById}
            pinned={selected === p.actor.id}
            active={focusId === p.actor.id}
            dimmed={dim && focusId !== p.actor.id}
            narrow={narrow}
            onPreview={narrow ? undefined : setHovered}
            onToggle={() => select(selected === p.actor.id ? null : p.actor.id)}
          />
        </li>
      ))}
    </ul>
  );

  const narrowList = narrow && focus;
  const taskList = narrowList ? (
    <div className="px-2 pt-3 pb-2">
      <div className="flex items-center justify-between px-2 pb-1.5">
        <span className="text-[12.5px] text-muted-foreground">{focus.actor.name}</span>
        <button type="button" onClick={() => select(null)} className={cn("rounded-md px-1.5 py-0.5 text-[12.5px] text-muted-foreground transition-colors duration-(--su-dur-fast) hover:text-foreground", focusRing)}>
          All tasks
        </button>
      </div>
      <ul className="flex flex-col">
        {[focus.current, ...focus.earlier].flatMap((id) => {
          const t = id ? snap.tasks.get(id) : undefined;
          return t ? [<TaskRow key={t.object.id} t={t} inline={t.object.id === focus.current} muted={t.object.id !== focus.current} flash={flash.has(t.object.id)} onOpen={onOpenTask} />] : [];
        })}
      </ul>
    </div>
  ) : (
    <div className={cn("flex flex-col gap-3 pt-4 pb-2", narrow ? "px-2" : "pr-4 pl-[100px]")}>
      {snap.groups.length === 0 && <p className="px-2 py-6 text-center text-[13px] text-muted-foreground">Nothing touched in this window.</p>}
      {snap.groups.map((g) => {
        const open = expanded.has(g.key);
        const shown = open ? g.tasks : g.tasks.filter((t, i) => i < maxPerGroup || related.has(t.object.id));
        const hidden = g.tasks.length - shown.length;
        return (
          <section key={g.key} aria-label={`${g.key}, ${g.tasks.length} ${g.tasks.length === 1 ? "task" : "tasks"}`}>
            <h3 className={cn("flex items-baseline gap-1.5 px-2 pb-1 text-[12.5px] font-normal text-muted-foreground transition-opacity duration-(--su-dur-fast) motion-reduce:transition-none", dim && "opacity-60")}>
              <span>{g.key}</span>
              <span className="tabular-nums">{g.tasks.length}</span>
            </h3>
            <ul className="flex flex-col">
              {shown.map((t) => {
                const on = related.has(t.object.id);
                return <TaskRow key={t.object.id} t={t} highlight={dim && on} dimmed={dim && !on} flash={flash.has(t.object.id)} onOpen={onOpenTask} />;
              })}
            </ul>
            {hidden > 0 && (
              <button
                type="button"
                onClick={() => setExpanded((s) => new Set([...s, g.key]))}
                className={cn("ml-2 mt-0.5 rounded-md px-1.5 py-0.5 text-[12px] text-muted-foreground transition-colors duration-(--su-dur-fast) hover:text-foreground", focusRing)}
              >
                +{hidden} more
              </button>
            )}
          </section>
        );
      })}
    </div>
  );

  return (
    <div
      ref={rootRef}
      data-narrow={narrow || undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape" && (selected || hovered)) {
          setHovered(null);
          if (selected) select(null);
        }
      }}
      className={cn("overflow-hidden rounded-2xl border border-border bg-card text-card-foreground", className)}
    >
      {(header !== false || ranges.length > 0) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-4 py-3">
          {header !== false && <h2 className="text-[14px] font-semibold leading-5 tracking-[-0.005em]">{header}</h2>}
          <p className="text-[12px] text-muted-foreground">{summary}</p>
          {ranges.length > 0 && (
            <div className={cn(narrow && width !== null && width < 480 ? "basis-full" : !narrow && "ml-auto")}>
              <SegmentedControl aria-label="Window" size="sm" value={range} onValueChange={setRange} options={ranges.map((r) => ({ value: r, label: RANGE_LABEL[r] }))} />
            </div>
          )}
        </div>
      )}
      {narrow ? (
        <div>
          {people}
          <div className="border-t border-border">{taskList}</div>
        </div>
      ) : (
        <div ref={bodyRef} className="relative grid grid-cols-[minmax(200px,260px)_minmax(0,1fr)]">
          {people}
          {taskList}
          {focus && edges.length > 0 && (
            <div key={focus.actor.id} aria-hidden="true" className="pointer-events-none absolute inset-0 animate-[su-ag-edge-in_var(--su-dur-fast)_var(--su-ease-out)] motion-reduce:animate-none">
              <svg className="absolute inset-0 size-full overflow-visible">
                {edges
                  .filter((e) => !e.current)
                  .map((e) => (
                    <Fragment key={e.task}>
                      <path d={e.d} fill="none" stroke="var(--muted-foreground)" strokeOpacity={0.6} strokeWidth={1.25} strokeDasharray="3 3" />
                      <circle cx={e.x2} cy={e.y2} r={2} fill="var(--muted-foreground)" fillOpacity={0.7} />
                    </Fragment>
                  ))}
                {edges
                  .filter((e) => e.current)
                  .map((e) => (
                    <Fragment key={e.task}>
                      <path d={e.d} fill="none" stroke="var(--foreground)" strokeWidth={1.5} />
                      <circle cx={e.x2} cy={e.y2} r={2.5} fill="var(--foreground)" />
                    </Fragment>
                  ))}
                <circle cx={edges[0]!.x1} cy={edges[0]!.y1} r={3} fill="var(--foreground)" />
              </svg>
              {focus.helpers.length > 0 &&
                edges
                  .filter((e) => e.current)
                  .map((e) => (
                    <span
                      key={e.task}
                      style={{ left: e.mid.x, top: e.mid.y }}
                      className="absolute flex h-5 -translate-x-1/2 -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-full border border-border bg-card px-2 text-[11px] text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.06)]"
                    >
                      <BotIcon className="size-3" />
                      {joinNames(focus.helpers.map((h) => h.name))}
                    </span>
                  ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PersonRow({
  p,
  now,
  objects,
  pinned,
  active,
  dimmed,
  narrow,
  onPreview,
  onToggle,
}: {
  p: PersonActivity;
  now: number;
  objects: Map<string, ActivityObject>;
  pinned: boolean;
  active: boolean;
  dimmed: boolean;
  narrow: boolean;
  onPreview?: (id: string | null) => void;
  onToggle: () => void;
}) {
  const id = p.actor.id;
  const current = p.current ? objects.get(p.current) : undefined;
  const sub = current ? `${current.short ?? current.label} · ${p.helpers.length ? `with ${joinNames(p.helpers.map((h) => h.name))}` : "solo"}` : p.lastAt != null ? "Idle" : "No activity";
  const at = p.currentAt ?? p.lastAt;
  return (
    <button
      type="button"
      data-person={id}
      aria-pressed={pinned}
      onClick={onToggle}
      onPointerEnter={onPreview && (() => onPreview(id))}
      onPointerLeave={onPreview && (() => onPreview(null))}
      onFocus={onPreview && (() => onPreview(id))}
      onBlur={onPreview && (() => onPreview(null))}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl px-3 text-left transition-[opacity,background-color] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
        narrow ? "py-2.5" : "py-2",
        focusRing,
        (pinned || (active && !narrow)) && "bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)] dark:bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)]",
        !pinned && "hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)]",
        dimmed && "opacity-45",
      )}
    >
      <Avatar label={p.actor.name} initials={p.actor.initials} src={p.actor.src} shape="circle" size="md" decorative />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] leading-5 text-foreground">{p.actor.name}</span>
        <span aria-hidden="true" className="block truncate text-[12px] leading-4 text-muted-foreground">
          {sub}
        </span>
        <span className="sr-only">{personSummary(p, objects, now)}</span>
      </span>
      {narrow && at != null && (
        <span aria-hidden="true" className="flex-none text-[12.5px] tabular-nums text-muted-foreground">
          {agoShort(now - at)}
        </span>
      )}
      <span aria-hidden="true" className={cn("size-1.5 flex-none rounded-full", p.helpers.length ? "bg-foreground" : "bg-transparent")} />
    </button>
  );
}

function TaskRow({
  t,
  inline,
  muted,
  highlight,
  dimmed,
  flash,
  onOpen,
}: {
  t: TaskActivity;
  /** Narrow, pinned: the helpers as a chip under the title instead of a mark. */
  inline?: boolean;
  muted?: boolean;
  highlight?: boolean;
  dimmed?: boolean;
  flash: boolean;
  onOpen?: (task: ActivityObject) => void;
}) {
  const o = t.object;
  const who = taskWho(t);
  const body = (
    <>
      <span className={cn("w-[40px] flex-none pt-px font-mono text-[11px] tracking-[-0.01em] text-muted-foreground", inline && "self-center")}>{o.short ?? ""}</span>
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate text-[13px] leading-5", muted ? "text-muted-foreground" : "text-foreground")}>{o.label}</span>
        {inline && t.helpers.length > 0 && (
          <span aria-hidden="true" className="mt-1 inline-flex h-5 items-center gap-1 rounded-full border border-border px-2 text-[11px] text-foreground">
            <BotIcon className="size-3" />
            with {joinNames(t.helpers.map((h) => h.name))}
          </span>
        )}
        {who && <span className="sr-only">, {who}</span>}
      </span>
      <TaskMarks t={t} inline={inline} />
    </>
  );
  const cls = cn(
    "flex w-full items-center gap-2 rounded-lg px-2 text-left transition-[opacity,background-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
    inline ? "py-1.5" : "min-h-[38px] py-1.5",
    highlight && "bg-[color-mix(in_srgb,var(--foreground)_6%,var(--card))] shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_18%,transparent)] dark:bg-[color-mix(in_srgb,var(--foreground)_9%,var(--card))]",
    !highlight && flash && "bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] duration-0",
    dimmed && "opacity-45",
    (o.href || onOpen) && cn("hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)]", focusRing),
  );
  return (
    <li data-task={o.id} data-flash={flash || undefined}>
      {o.href ? (
        <a href={o.href} onClick={() => onOpen?.(o)} className={cls}>
          {body}
        </a>
      ) : onOpen ? (
        <button type="button" onClick={() => onOpen(o)} className={cls}>
          {body}
        </button>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </li>
  );
}

function TaskMarks({ t, inline }: { t: TaskActivity; inline?: boolean }) {
  if (!t.people.length && !t.alone.length) return null;
  return (
    <span aria-hidden="true" className="flex flex-none items-center gap-0.5 [--avatar-ring:var(--card)]">
      {t.people.map((p) => (
        <Avatar key={p.id} label={p.name} initials={p.initials} src={p.src} shape="circle" size="xs" decorative className="text-[9px]" />
      ))}
      {!inline &&
        t.helpers.map((h) => (
          <span key={h.id} title={h.name} className="grid size-5 place-items-center rounded-full bg-foreground text-background">
            <BotIcon className="size-3" />
          </span>
        ))}
      {t.alone.map((a) => (
        <span key={a.id} title={a.name} className="grid size-5 place-items-center rounded-md border border-border bg-muted text-muted-foreground">
          <BotIcon className="size-3" />
        </span>
      ))}
    </span>
  );
}
