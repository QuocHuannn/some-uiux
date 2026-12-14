"use client";
/** @registry name="task-detail" type="block" title="Task Detail" description="A task's own page, built on a page header: breadcrumbs, status, owner and meta, progress, a milestone list, steps, activity and files - inline or in a side sheet, for people's cards and agents' tasks alike." */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { Progress } from "@/components/ui/some-uiux/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import type { KanbanCard, KanbanColumn, KanbanPerson } from "./kanban-types";
import { FileList, GlyphMark, PersonMark, TaskDrawer, TaskGlyphs, type TaskDrawerProps } from "./task-drawer";
import {
  cardStatus,
  foldActions,
  formatDay,
  moveTargets,
  newestFirst,
  nextColumn,
  progressOf,
  relTime,
  toLabel,
  type DetailActivity,
  type DetailChecklistItem,
  type DetailFile,
  type DetailStatus,
  type DetailStep,
  type DetailStepStatus,
  type PageHeaderAction,
  type PageHeaderMeta,
} from "./task-detail-utils";

export type { DetailActivity, DetailChecklistItem, DetailFile, DetailStatus, DetailStep, PageHeaderAction, PageHeaderMeta } from "./task-detail-utils";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export interface TaskDetailProps {
  card: KanbanCard;
  people?: KanbanPerson[];
  columns?: KanbanColumn[];
  /** First breadcrumb: "Invoicing revamp". */
  boardTitle?: string;
  /** Under the title. */
  description?: ReactNode;
  /** Extra meta items, after the owner, labels, due and points. */
  meta?: PageHeaderMeta[];
  /** Overrides the card's assignee in the meta row. */
  owner?: KanbanPerson;
  /** Overrides the pill (a live card state, else the column). */
  status?: DetailStatus;
  /** The Overview's milestone list and its progress. Without it, card.checklist counts give the progress. */
  checklist?: DetailChecklistItem[];
  /** A Steps tab and the Overview list (first six). Rows with `expand` open in place. */
  steps?: DetailStep[];
  /** Newest first; the Overview shows three. */
  activity?: DetailActivity[];
  /** A Files tab; lost ones struck through. */
  files?: DetailFile[];
  /** The Comments tab: any thread component. */
  comments?: ReactNode;
  commentsCount?: number;
  /** Generic primary "Move to <next unlocked column>" and a Move to › submenu. Locked cards don't move. */
  onMove?: (column: KanbanColumn) => void;
  /** Generic Assign action. */
  onAssign?: () => void;
  /** Generic Delete in the ⋯ menu. */
  onDelete?: () => void;
  /** Generic Copy link action. */
  link?: string;
  /** Replaces the generic primary action; null for none. */
  primaryAction?: PageHeaderAction | null;
  /** Replaces the generic secondary actions (Assign, Copy link). */
  actions?: PageHeaderAction[];
  /** Replaces the generic ⋯ menu (Move to ›, Delete). */
  moreActions?: PageHeaderAction[];
  /** Where the header condenses into a bar on scroll. Default the window. */
  scrollContainer?: RefObject<HTMLElement | null>;
  /** At the end of the action row (the sheet's close button). */
  trailing?: ReactNode;
  /** The clock for relative times. Default Date.now() at mount. */
  now?: number;
  /** The first tab. Default "overview". */
  defaultTab?: string;
  /** "drawer": the compact side-sheet body (TaskDrawer). Default "page". */
  layout?: "page" | "drawer";
  /** TaskDrawer props for layout="drawer", over the ones taken from the card. */
  drawer?: Partial<TaskDrawerProps>;
  className?: string;
}

/* ── Bits ── */

const SECTION_TITLE = "mb-1.5 flex items-baseline gap-2 text-[13.5px] font-semibold text-foreground";
const DIVIDE = "divide-y divide-[color-mix(in_srgb,var(--foreground)_8%,transparent)]";
const CONDENSED_BAR = 52;

const STEP_SR: Record<DetailStepStatus, string> = { done: ", done", running: ", in progress", planned: ", planned", failed: ", failed" };

/** Done, running (a slowly turning dashed ring), planned or failed. */
export function StepMark({ status }: { status: DetailStepStatus }) {
  if (status === "done")
    return (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-4 flex-none text-emerald-600 dark:text-emerald-400">
        <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.4" />
        <path d="M5.4 8.2 7.2 10l3.4-3.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  if (status === "running")
    return (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-4 flex-none text-sky-600 motion-safe:animate-[spin_6s_linear_infinite] dark:text-sky-400">
        <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2.6 2.3" />
      </svg>
    );
  if (status === "failed")
    return (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-4 flex-none text-red-600 dark:text-red-400">
        <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.4" />
        <path d="m6 6 4 4m0-4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-4 flex-none text-muted-foreground/60">
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function StepRow({ step }: { step: DetailStep }) {
  const [open, setOpen] = useState(false);
  const inner = (
    <>
      <StepMark status={step.status} />
      {step.icon && (
        <span aria-hidden="true" className="grid size-4 flex-none place-items-center text-muted-foreground [&>*]:size-full [&_svg]:size-full">
          {step.icon}
        </span>
      )}
      <span className={cn("min-w-0 flex-1 truncate text-[13.5px]", step.status === "failed" ? "text-red-600 dark:text-red-400" : step.status === "planned" ? "text-foreground/75" : "text-foreground")}>
        {step.title}
        <span className="sr-only">{STEP_SR[step.status]}</span>
      </span>
      {step.meta !== undefined && <span className="flex-none text-[12.5px] text-muted-foreground tabular-nums">{step.meta}</span>}
    </>
  );
  if (!step.expand)
    return (
      <li>
        <div className="flex items-center gap-3 py-2.5">{inner}</div>
      </li>
    );
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "-mx-1.5 flex w-[calc(100%+0.75rem)] items-center gap-3 rounded-lg px-1.5 py-2.5 text-left transition-colors ease-(--su-ease-out) duration-(--su-dur-fast) hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)]",
          open && "bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)]",
          focusRing,
        )}
      >
        {inner}
        <span className={cn("grid size-3.5 flex-none place-items-center text-muted-foreground transition-[rotate] duration-(--su-dur) ease-(--su-ease-out) [&>svg]:size-full", open && "rotate-90")}>
          <TaskGlyphs.chevron />
        </span>
      </button>
      {open && <div className="pt-1 pb-2">{step.expand}</div>}
    </li>
  );
}

function StepList({ steps, label = "Steps" }: { steps: DetailStep[]; label?: string }) {
  if (!steps.length) return <p className="text-[13.5px] text-muted-foreground">Nothing yet.</p>;
  return (
    <ul aria-label={label} className={DIVIDE}>
      {steps.map((s) => (
        <StepRow key={s.id} step={s} />
      ))}
    </ul>
  );
}

function ChecklistList({ items }: { items: DetailChecklistItem[] }) {
  return (
    <ul aria-label="Checklist" className={DIVIDE}>
      {items.map((c) => (
        <li key={c.id}>
          <div className="flex items-center gap-3 py-2.5">
            <StepMark status={c.done ? "done" : "planned"} />
            <span className={cn("min-w-0 flex-1 truncate text-[13.5px]", c.done ? "text-foreground" : "text-foreground/75")}>
              {c.title}
              <span className="sr-only">{c.done ? ", done" : ", planned"}</span>
            </span>
            {c.meta !== undefined && <span className="flex-none text-[12.5px] text-muted-foreground tabular-nums">{c.meta}</span>}
          </div>
        </li>
      ))}
    </ul>
  );
}

function ActivityList({ items, now }: { items: DetailActivity[]; now: number | null }) {
  return (
    <ol aria-label="Activity" className="flex flex-col">
      {items.map((a) => (
        <li key={a.id} className="flex items-center gap-3 py-2">
          {a.person ? <PersonMark person={a.person} /> : a.icon ? <GlyphMark>{a.icon}</GlyphMark> : <span aria-hidden="true" className="grid size-6 flex-none place-items-center"><span className="size-2 rounded-full bg-muted-foreground/70" /></span>}
          <span className="min-w-0 flex-1 text-[13.5px] leading-snug text-muted-foreground">
            <span className="font-medium text-foreground">{a.who}</span> {a.text}
          </span>
          <time className="flex-none text-[12.5px] text-muted-foreground tabular-nums">{now === null ? "" : relTime(a.at, now)}</time>
        </li>
      ))}
    </ol>
  );
}

function OwnerValue({ person }: { person: KanbanPerson }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <PersonMark person={person} size="xs" />
      <span className="text-foreground">{person.name}</span>
      {person.kind === "agent" && person.model && <span className="text-muted-foreground">{person.model}</span>}
    </span>
  );
}

/** One person as a meta value: their mark and name. Exported for agentDetailProps ("Handed to"). */
export function PersonMeta({ person }: { person: KanbanPerson }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <PersonMark person={person} size="xs" />
      <span className="text-foreground">{person.name}</span>
    </span>
  );
}

const toMenuItems = (actions: PageHeaderAction[]): MenuItem[] =>
  actions.map((a) => ({ id: a.id, label: a.label, icon: a.icon, danger: a.danger || a.variant === "destructive", disabled: a.disabled, items: a.items && toMenuItems(a.items) }));

function findAction(actions: PageHeaderAction[], id: string): PageHeaderAction | undefined {
  for (const a of actions) {
    if (a.id === id) return a;
    const hit = a.items && findAction(a.items, id);
    if (hit) return hit;
  }
  return undefined;
}

function MoreMenu({ actions, label }: { actions: PageHeaderAction[]; label: string }) {
  return (
    <Menu
      aria-label={label}
      align="end"
      items={toMenuItems(actions)}
      onSelect={(item) => findAction(actions, item.id)?.onSelect?.()}
      trigger={<Button variant="secondary" aria-label={label} icon={<TaskGlyphs.more />} />}
    />
  );
}

function ActionButton({ action, iconOnly }: { action: PageHeaderAction; iconOnly?: boolean }) {
  const variant = action.variant ?? "secondary";
  if (iconOnly && action.icon)
    return (
      <Tooltip content={action.label}>
        <Button variant={variant} aria-label={action.label} icon={action.icon} disabled={action.disabled} onClick={action.onSelect} />
      </Tooltip>
    );
  return (
    <Button variant={variant} icon={action.icon} disabled={action.disabled} onClick={action.onSelect}>
      {action.label}
    </Button>
  );
}

/* ── TaskDetail ── */

/**
 * A task's own page: breadcrumbs (board › column › key), the title and status pill, owner and meta, the actions
 * (fold to icons, then into ⋯, by width), tabs for overview, steps, activity, files and comments. The header sticks
 * and condenses into a bar with the title, pill and primary action once the top scrolls away.
 * layout="drawer" renders the compact TaskDrawer instead.
 */
export function TaskDetail(props: TaskDetailProps) {
  if (props.layout === "drawer") return <DrawerLayout {...props} />;
  return <PageLayout {...props} />;
}

function DrawerLayout({ card, people = [], boardTitle, description, activity, files, link, trailing, now, drawer, className }: TaskDetailProps) {
  const labels = (card.labels ?? []).map(toLabel);
  return (
    <TaskDrawer
      keyText={card.key}
      project={boardTitle}
      title={card.title}
      rows={{
        assignee: card.assignee ? { value: card.assignee, people } : undefined,
        labels: labels.length ? { value: labels } : undefined,
        due: card.due ? { value: card.due } : undefined,
      }}
      description={description}
      activity={activity}
      files={files}
      people={people}
      onCopyLink={link ? () => void writeClipboard(link).catch(() => {}) : undefined}
      trailing={trailing}
      now={now}
      className={className}
      {...drawer}
    />
  );
}

function PageLayout({
  card,
  people = [],
  columns = [],
  boardTitle,
  description,
  meta: extraMeta = [],
  owner: ownerProp,
  status: statusProp,
  checklist,
  steps,
  activity,
  files,
  comments,
  commentsCount,
  onMove,
  onAssign,
  onDelete,
  link,
  primaryAction: primaryProp,
  actions: actionsProp,
  moreActions: moreProp,
  scrollContainer,
  trailing,
  now: nowProp,
  defaultTab = "overview",
  className,
}: TaskDetailProps) {
  const [mountNow, setMountNow] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setMountNow(Date.now()), []);
  const now = nowProp ?? mountNow;
  const [tab, setTab] = useState(defaultTab);
  const [said, setSaid] = useState("");
  // A fresh message each time, so a second copy is announced again.
  const announce = (text: string) => setSaid((p) => (p === text ? `${text}\u200b` : text));

  /* Generic actions, each replaced by its prop. */
  const next = onMove ? nextColumn(columns, card) : undefined;
  const targets = onMove ? moveTargets(columns, card) : [];
  const primary: PageHeaderAction | null =
    primaryProp !== undefined ? primaryProp : next && onMove ? { id: "move-next", label: `Move to ${next.title}`, icon: <TaskGlyphs.arrow />, variant: "primary", onSelect: () => onMove(next) } : null;
  const genericActions: PageHeaderAction[] = [];
  if (onAssign) genericActions.push({ id: "assign", label: "Assign", icon: <TaskGlyphs.person />, onSelect: onAssign });
  if (link) genericActions.push({ id: "copy-link", label: "Copy link", icon: <TaskGlyphs.link />, onSelect: () => void writeClipboard(link).then(() => announce("Link copied"), () => announce("Could not copy the link")) });
  const genericMore: PageHeaderAction[] = [];
  if (onMove && targets.length > 0) genericMore.push({ id: "move-to", label: "Move to", icon: <TaskGlyphs.columns />, items: targets.map((c) => ({ id: `move-${c.id}`, label: c.title, onSelect: () => onMove(c) })) });
  if (onDelete) genericMore.push({ id: "delete", label: "Delete", icon: <TaskGlyphs.trash />, danger: true, onSelect: onDelete });
  const actions = actionsProp ?? genericActions;
  const more = moreProp ?? genericMore;
  const primaryAction = primary ? { ...primary, variant: primary.variant ?? "primary" } : null;

  /* Fold the actions by width. */
  const rowRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [fold, setFold] = useState<"full" | "icons" | "menu">("full");
  const actionKey = actions.map((a) => a.id + a.label).join("|") + (primaryAction?.label ?? "") + more.length;
  const measure = useCallback(() => {
    const row = rowRef.current;
    const m = measureRef.current;
    if (!row || !m) return;
    const w = (sel: string) => [...m.querySelectorAll<HTMLElement>(sel)].map((e) => e.offsetWidth);
    const next = foldActions(row.clientWidth, { actions: w('[data-measure="action"]'), icon: w('[data-measure="icon"]')[0] ?? 32, primary: w('[data-measure="primary"]')[0] ?? 0, more: more.length ? (w('[data-measure="icon"]')[0] ?? 32) : 0 }, actions.map((a) => !!a.icon));
    setFold((p) => (p === next ? p : next));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionKey]);
  useIsoLayoutEffect(() => {
    measure();
    const row = rowRef.current;
    if (!row || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(row);
    return () => ro.disconnect();
  }, [measure]);
  const shownActions = fold === "menu" ? [] : actions;
  const menuActions = fold === "menu" ? [...actions, ...more] : more;

  /* Sticky header: it sticks with only the condensed bar and the tabs showing. */
  const headerRef = useRef<HTMLElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [geom, setGeom] = useState({ stick: 0, tabs: 36 });
  const [condensed, setCondensed] = useState(false);
  useIsoLayoutEffect(() => {
    const h = headerRef.current;
    const t = tabsRef.current;
    if (!h || !t) return;
    const read = () => {
      const tabs = t.offsetHeight;
      const stick = Math.max(0, h.offsetHeight - tabs - CONDENSED_BAR);
      setGeom((p) => (p.stick === stick && p.tabs === tabs ? p : { stick, tabs }));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(h);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const target: HTMLElement | Window = scrollContainer?.current ?? window;
    const onScroll = () => {
      const s = sentinelRef.current;
      if (!s) return;
      const top = target === window ? 0 : (target as HTMLElement).getBoundingClientRect().top;
      const offset = s.getBoundingClientRect().top - top;
      setCondensed(geom.stick > 0 && offset <= -geom.stick + 1);
    };
    onScroll();
    target.addEventListener("scroll", onScroll, { passive: true });
    return () => target.removeEventListener("scroll", onScroll);
  }, [scrollContainer, geom.stick]);

  /* Header content. */
  const column = columns.find((c) => c.id === card.column);
  const crumbs = [boardTitle, column?.title, card.key].filter((c): c is string => !!c);
  const status = statusProp ?? cardStatus(card, columns);
  const owner = ownerProp ?? people.find((p) => p.id === card.assignee);
  const labels = (card.labels ?? []).map(toLabel);
  const meta: PageHeaderMeta[] = [
    ...(owner ? [{ id: "owner", value: <OwnerValue person={owner} /> }] : []),
    ...(labels.length
      ? [
          {
            id: "labels",
            value: (
              <span className="inline-flex flex-wrap gap-1">
                {labels.map((l) => (
                  <Badge key={l.text} size="sm" tone={l.tone ?? "neutral"}>
                    {l.text}
                  </Badge>
                ))}
              </span>
            ),
          },
        ]
      : []),
    ...(card.due ? [{ id: "due", icon: <TaskGlyphs.calendar />, label: "Due", value: formatDay(card.due) }] : []),
    ...(card.points !== undefined ? [{ id: "points", label: "Points", value: String(card.points) }] : []),
    ...extraMeta,
  ];
  const pill = status && (
    <Badge tone={status.tone ?? "accent"} shape="pill" dot className="flex-none">
      {status.label}
    </Badge>
  );

  /* Tabs. */
  const progress = progressOf(checklist, steps, card);
  const recent = activity ? [...activity].sort(newestFirst) : [];
  const tabs = [
    { value: "overview", label: "Overview" },
    steps && { value: "steps", label: "Steps", count: steps.length },
    activity && { value: "activity", label: "Activity", count: activity.length },
    files && files.length > 0 && { value: "files", label: "Files", count: files.length },
    comments !== undefined && { value: "comments", label: "Comments", count: commentsCount },
  ].filter((t): t is { value: string; label: string; count?: number } => !!t);

  return (
    <Tabs value={tabs.some((t) => t.value === tab) ? tab : "overview"} onValueChange={setTab} className={className}>
      <div className="relative">
        <div ref={sentinelRef} aria-hidden="true" className="h-0" />
        <header ref={headerRef} className="@container sticky z-20 bg-background pt-5" style={{ top: -geom.stick }}>
          <div role="status" className="sr-only">
            {said}
          </div>
          <div className={cn("flex flex-col gap-3 pt-1 pb-4 transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", condensed && "opacity-0")}>
            <div ref={rowRef} className="flex min-h-8 items-center gap-4">
              <div className="min-w-0 flex-1">
                {crumbs.length > 0 && (
                  <nav aria-label={`Breadcrumb: ${card.title}`} className="min-w-0">
                    <ol className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-muted-foreground">
                      {crumbs.map((c, i) => {
                        const last = i === crumbs.length - 1;
                        // Middle crumbs (the column) show once the header is wide.
                        const middle = i > 0 && !last;
                        return [
                          i > 0 && (
                            <li key={`sep-${i}`} aria-hidden="true" className={cn("flex flex-none items-center", middle && "hidden @[720px]:flex")}>
                              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="size-3 flex-none text-muted-foreground/50">
                                <path d="M10 3 6 13" />
                              </svg>
                            </li>
                          ),
                          <li key={c + i} className={cn(last ? "min-w-0 truncate" : "min-w-0 flex-none", middle && "hidden @[720px]:list-item")} aria-current={last ? "page" : undefined}>
                            <span className={cn(last && "truncate text-foreground/80")}>{c}</span>
                          </li>,
                        ];
                      })}
                    </ol>
                  </nav>
                )}
              </div>
              <div className="flex flex-none items-center gap-2">
                {shownActions.map((a) => (
                  <ActionButton key={a.id} action={a} iconOnly={fold === "icons"} />
                ))}
                {menuActions.length > 0 && <MoreMenu actions={menuActions} label="More actions" />}
                {primaryAction && <ActionButton action={primaryAction} />}
                {trailing}
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                  <h1 className="min-w-0 text-[28px] leading-[1.12] font-semibold tracking-[-0.022em] text-balance @[560px]:text-[36px]">{card.title}</h1>
                  {pill}
                </div>
                {description && <div className="max-w-[68ch] text-[14px] leading-relaxed text-muted-foreground">{description}</div>}
              </div>
            </div>
            {meta.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <ul aria-label="Details" className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px]">
                  {meta.map((m) => (
                    <li key={m.id} className="flex min-w-0 items-center gap-1.5">
                      {m.icon && <span className="grid size-3.5 flex-none place-items-center text-muted-foreground [&>*]:size-full">{m.icon}</span>}
                      {m.label && <span className="text-muted-foreground">{m.label}</span>}
                      <span className="min-w-0 truncate text-foreground/85">{m.value}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          {/* The condensed bar: title, pill and the primary action, over the top's last 52px once it scrolls away. */}
          <div
            aria-hidden={!condensed}
            inert={!condensed}
            style={{ height: CONDENSED_BAR, bottom: geom.tabs }}
            className={cn(
              "absolute inset-x-0 flex items-center gap-2.5 bg-background transition-[opacity,translate] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:translate-y-0 motion-reduce:transition-none",
              condensed ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-1 opacity-0",
            )}
          >
            <span className="min-w-0 truncate text-[15px] font-semibold tracking-tight" title={card.title}>
              {card.title}
            </span>
            {pill}
            <span className="flex-1" />
            {primaryAction && (
              <Tooltip content={primaryAction.label}>
                <Button variant={primaryAction.variant} aria-label={primaryAction.label} icon={primaryAction.icon ?? <TaskGlyphs.arrow />} disabled={primaryAction.disabled} onClick={primaryAction.onSelect} />
              </Tooltip>
            )}
          </div>
          <div ref={tabsRef} className="-mx-1 px-1">
            <TabsList flush aria-label={`${card.title} sections`}>
              {tabs.map((t) => (
                <TabsTrigger key={t.value} value={t.value} badge={t.count}>
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {/* Off-screen copies of the actions, measured to decide how they fold. */}
          <div ref={measureRef} aria-hidden="true" inert className="pointer-events-none invisible absolute top-0 left-0 flex h-0 gap-2 overflow-hidden whitespace-nowrap">
            {actions.map((a) => (
              <span key={a.id} data-measure="action" className="inline-flex">
                <Button variant="secondary" icon={a.icon} tabIndex={-1}>
                  {a.label}
                </Button>
              </span>
            ))}
            <span data-measure="icon" className="inline-flex">
              <Button variant="secondary" icon={<span className="size-4" />} tabIndex={-1} />
            </span>
            {primaryAction && (
              <span data-measure="primary" className="inline-flex">
                <Button icon={primaryAction.icon} tabIndex={-1}>
                  {primaryAction.label}
                </Button>
              </span>
            )}
          </div>
        </header>

        <TabsContent value="overview" className="flex flex-col gap-8 pt-6 pb-2">
          {progress && progress.total > 0 && (
            <div className="flex max-w-[480px] flex-col gap-2">
              <div className="flex items-baseline justify-between text-[13.5px]">
                <span className="text-foreground/85">
                  {progress.done} of {progress.total} {progress.noun === "steps" ? "steps done" : "done"}
                </span>
              </div>
              <Progress aria-label={progress.noun === "steps" ? "Steps done" : "Checklist done"} value={progress.done} max={progress.total} valueLabel="none" size="sm" />
            </div>
          )}
          {checklist && checklist.length > 0 && (
            <section>
              <h3 className={SECTION_TITLE}>Checklist</h3>
              <ChecklistList items={checklist} />
            </section>
          )}
          {steps && (
            <section>
              <h3 className={SECTION_TITLE}>Steps</h3>
              <StepList steps={steps.slice(0, 6)} />
            </section>
          )}
          {recent.length > 0 && (
            <section>
              <h3 className={SECTION_TITLE}>Recent activity</h3>
              <ActivityList items={recent.slice(0, 3)} now={now} />
            </section>
          )}
        </TabsContent>
        {steps && (
          <TabsContent value="steps" className="pt-6 pb-2">
            <StepList steps={steps} />
          </TabsContent>
        )}
        {activity && (
          <TabsContent value="activity" className="pt-6 pb-2">
            {recent.length ? <ActivityList items={recent} now={now} /> : <p className="text-[13.5px] text-muted-foreground">Nothing yet.</p>}
          </TabsContent>
        )}
        {files && files.length > 0 && (
          <TabsContent value="files" className="pt-6 pb-2">
            <FileList files={files} />
          </TabsContent>
        )}
        {comments !== undefined && (
          <TabsContent value="comments" className="pt-6 pb-2">
            {comments}
          </TabsContent>
        )}
      </div>
    </Tabs>
  );
}

export default TaskDetail;
