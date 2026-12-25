"use client";
/** @registry name="agent-board" type="ui" title="Agent board" description="The run as a board. Agent tasks move themselves from Running to Needs review to Done; approve right on the card, and keep your own cards alongside them." */

import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { actorIcon } from "@/lib/some-uiux/icons/actor-icon";
import { toolIcon } from "@/lib/some-uiux/icons/tool-icons";
import { useAgentSnapshot, type AgentRun } from "@/lib/some-uiux/run";
import type { Approval, Task } from "@/lib/some-uiux/types";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { PersonGlyph, TaskSheet } from "./task-sheet";
import {
  DEFAULT_COLUMNS,
  FAILED_COLUMN,
  agentItems,
  defaultSummary,
  formatElapsed,
  newCardId,
  plural,
  progressOf,
  taskSpans,
  type AgentItem,
  type BoardItem,
  type GroupBy,
  type KanbanCard,
  type KanbanColumn,
  type KanbanPerson,
} from "./board-utils";

export * from "./board-utils";

export interface AgentBoardProps {
  /** Tasks and approvals to show; decisions are emitted back to it. */
  run?: AgentRun;
  cards?: KanbanCard[];
  defaultCards?: KanbanCard[];
  /** Only people's own cards come back here. */
  onCardsChange?: (cards: KanbanCard[]) => void;
  /** Extra people for your cards, merged with the run's agents and humans. */
  people?: KanbanPerson[];
  /** Agent work goes to the ids queued, running, review, done and failed. */
  columns?: KanbanColumn[];
  /** Leave out columns with no card. A column comes back as soon as a card lands in it. */
  hideEmpty?: boolean;
  /** Failed tasks get their own column instead of a red card in Done. */
  failedColumn?: boolean;
  /** Progress on running cards (held under 95%); without it the bar is indeterminate. */
  expectedDuration?: number | ((task: Task) => number);
  /** Default: emit approval.resolve on the run. */
  onApprove?: (approval: Approval) => void;
  onDeny?: (approval: Approval) => void;
  /** A card was opened; agent cards come with what is behind them. Without it a TaskDetail sheet opens. */
  onCardOpen?: (card: KanbanCard, ctx: { task?: Task; approval?: Approval }) => void;
  /** Open the sheet even with onCardOpen (true), or never (false). Default: true without onCardOpen. */
  detail?: boolean;
  onRetry?: (task: Task) => void;
  onOpenInRun?: (task: Task) => void;
  /** Header text. Default: "3 agents working · 1 needs you · $0.54". */
  summary?: ReactNode;
  surface?: "none" | "panel";
  /** The narrowest column before the board scrolls. Default 210. */
  columnMinWidth?: number;
  /** From "Add card" at the bottom of open columns. Default: adds your own card. */
  onAddCard?: (column: string, title: string) => void;
  groupBy?: GroupBy;
  defaultGroupBy?: GroupBy;
  onGroupByChange?: (g: GroupBy) => void;
  /** Finished agent cards to keep, newest first. Default 12. */
  maxDone?: number;
  title?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

const KEYFRAMES = `
@keyframes su-ab-slide { from { transform: translateX(-110%); } to { transform: translateX(260%); } }
@keyframes su-ab-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
[data-su-ab-card] { animation: su-ab-in 220ms var(--su-ease-out, ease-out) backwards; }
@media (prefers-reduced-motion: reduce) { [data-su-ab-card], [data-su-ab-slide] { animation: none !important; } }
`;

const ic = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Lock = () => (
  <svg {...ic} className="size-3.5">
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.6" />
    <path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" />
  </svg>
);
const Plus = () => (
  <svg {...ic} strokeWidth={1.6} className="size-4">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const Cal = () => (
  <svg {...ic} className="size-3.5">
    <rect x="2.5" y="3.5" width="11" height="10" rx="2" />
    <path d="M2.5 7h11M5.5 2v3M10.5 2v3" />
  </svg>
);
const CheckSq = () => (
  <svg {...ic} className="size-3.5">
    <rect x="2.5" y="2.5" width="11" height="11" rx="2.5" />
    <path d="M5.5 8.2l1.8 1.8 3.2-3.6" />
  </svg>
);
const Clock = () => (
  <svg {...ic} className="size-3">
    <circle cx="8" cy="8" r="6" />
    <path d="M8 4.8V8l2 1.3" />
  </svg>
);
const ArrowRight = () => (
  <svg {...ic} className="size-3">
    <path d="M3 8h10M9.5 4.5L13 8l-3.5 3.5" />
  </svg>
);
const Spin = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="size-3 animate-spin motion-reduce:animate-none">
    <circle cx="8" cy="8" r="6" strokeOpacity=".25" />
    <path d="M14 8a6 6 0 0 0-6-6" />
  </svg>
);

const UNASSIGNED = "__unassigned";

/** A summary cut at a word boundary to `max` characters, with an ellipsis. */
const clip = (text: string, max: number) => {
  if (text.length <= max) return text;
  const words = text.split(" ");
  let out = words[0] ?? "";
  for (const w of words.slice(1)) {
    if (`${out} ${w}`.length > max) break;
    out += ` ${w}`;
  }
  return `${out}…`;
};

/** Re-renders on an interval while `active`, returning the clock (null until mounted, so the server render matches). */
function useNow(active: boolean, every = 500) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setNow(Date.now());
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(t);
  }, [active, every]);
  return now;
}

const iconBox = "grid place-items-center rounded-md border bg-card text-foreground [&>*]:size-full [&_svg]:size-full";

function Person({ person, size = 20, letter }: { person?: KanbanPerson | { name: string; icon?: ReactNode }; size?: number; letter?: boolean }) {
  return (
    <span className="grid flex-none place-items-center rounded-full bg-muted text-muted-foreground [&_svg]:size-3/5" style={{ width: size, height: size }}>
      {person?.icon ?? (letter && person ? <span className="text-[11px] font-medium leading-none">{person.name.charAt(0).toUpperCase()}</span> : <PersonGlyph />)}
    </span>
  );
}

function Footer({ left, right }: { left: ReactNode; right?: ReactNode }) {
  return (
    <div className="mt-3 flex items-center justify-between gap-2 text-[12px] text-muted-foreground">
      <span className="flex min-w-0 items-center gap-1.5">{left}</span>
      {right}
    </div>
  );
}

interface CardCtx {
  now: number | null;
  snap: ReturnType<typeof useAgentSnapshot>;
  expected: AgentBoardProps["expectedDuration"];
  personOf: (id?: string) => { name: string; icon?: ReactNode } | undefined;
  open: (item: BoardItem) => void;
  approve: (a: Approval) => void;
  deny: (a: Approval) => void;
  onRetry?: (t: Task) => void;
}

const CARD = "relative w-full rounded-xl border bg-card p-3 text-left shadow-[0_1px_2px_rgb(0_0_0/0.05)] outline-none transition-[box-shadow,border-color,opacity] duration-(--su-dur-fast) focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function AgentCard({ item, cx }: { item: AgentItem; cx: CardCtx }) {
  const { task, approval, actor, status } = item;
  const spans = task && cx.snap ? taskSpans(cx.snap, task) : [];
  const tools = [...new Set(spans.map((s) => cx.snap?.actors.find((a) => a.id === s.to)?.label).filter((l): l is string => !!l))];
  const live = spans.find((s) => !s.endedAt);
  const liveTool = live ? cx.snap?.actors.find((a) => a.id === live.to)?.label : undefined;
  const started = task?.startedAt ?? approval?.requestedAt ?? cx.now;
  const end = task?.endedAt ?? cx.now;
  const elapsed = started === null || end === null ? "" : formatElapsed(end - started);
  const spend = actor?.spend;
  const progress = status === "running" && task && cx.now !== null ? progressOf(task, cx.expected, cx.now) : undefined;
  const handoff = task?.handoffTo ? cx.snap?.actors.find((a) => a.id === task.handoffTo) : undefined;
  const failText = task?.summary ?? [...spans].reverse().find((s) => s.error)?.error ?? "Failed";
  const pill =
    status === "running" ? { label: "Live", cls: "bg-sky-500/10 text-sky-700 dark:text-sky-300", icon: <Spin /> }
    : status === "review" ? { label: "Review", cls: "bg-amber-500/12 text-amber-800 dark:text-amber-300", dot: true }
    : status === "failed" ? { label: "Failed", cls: "bg-red-500/10 text-red-700 dark:text-red-300", x: true }
    : { label: "Done", cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300", check: true };

  // The card is not a button itself: it holds Deny / Approve / Retry, and a control may not sit inside another. Its one
  // Tab stop is the title button, which opens the sheet; a click anywhere else on the card reaches the same handler.
  return (
    <div
      data-su-ab-card
      data-status={status}
      onClick={() => cx.open(item)}
      className={cn(
        CARD,
        "cursor-pointer hover:border-foreground/25",
        status === "running" && "border-sky-300/60 shadow-[0_0_0_3px_rgb(14_165_233/0.09)] dark:border-sky-500/40 dark:shadow-[0_0_0_3px_rgb(14_165_233/0.12)]",
        status === "review" && "border-amber-300/60 shadow-[0_0_0_3px_rgb(245_158_11/0.10)] dark:border-amber-500/40 dark:shadow-[0_0_0_3px_rgb(245_158_11/0.12)]",
        status === "failed" && "border-red-300/70 dark:border-red-500/40",
      )}
    >
      <div className="grid grid-cols-[26px_minmax(0,1fr)] gap-x-2">
        <span className={cn(iconBox, "row-span-2 size-[26px] self-start p-1")}>{actor ? actorIcon(actor) : null}</span>
        <span className="block truncate text-[13px] font-medium leading-[15px]">{actor?.label ?? "Agent"}</span>
        <span className="flex items-end justify-between gap-2">
          <span className="min-w-0 flex-1 text-[12px] leading-[15px] text-muted-foreground">{actor?.model}</span>
          <span className={cn("inline-flex h-5 flex-none items-center gap-1 rounded-md px-1.5 text-[11.5px] font-medium", pill.cls)}>
            {"icon" in pill && pill.icon}
            {"dot" in pill && <span aria-hidden="true" className="size-1.5 rounded-full bg-amber-500" />}
            {"check" in pill && (
              <svg {...ic} strokeWidth={1.8} className="size-3">
                <path d="M3.5 8.5l3 3 6-7" />
              </svg>
            )}
            {"x" in pill && (
              <svg {...ic} strokeWidth={1.8} className="size-3">
                <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
              </svg>
            )}
            {pill.label}
          </span>
        </span>
      </div>
      <h4 className={cn("mt-2.5 text-[13.5px] font-semibold leading-[18px]", status === "done" && "font-medium text-muted-foreground")}>
        {/* No onClick of its own: Enter / Space click it, and the click bubbles to the card's handler. */}
        <button type="button" aria-label={`${item.title}, ${actor?.label ?? "agent"}, ${pill.label}`} className={cn("block w-full cursor-pointer rounded-sm text-left outline-none", focusRing)}>
          {item.title}
        </button>
      </h4>

      {status === "running" && (
        <>
          {actor?.activity ? (
            <p className="mt-2.5 flex items-center gap-2 text-[12px] text-muted-foreground">
              {liveTool && (
                <span className={cn(iconBox, "size-5 flex-none p-[3px] text-[10px] font-semibold")}>{toolIcon(liveTool) ?? liveTool.charAt(0).toUpperCase()}</span>
              )}
              <span className="truncate">{actor.activity}</span>
            </p>
          ) : (
            tools.length > 0 && (
              <div className="mt-2 flex gap-1">
                {tools.slice(0, 4).map((t) => (
                  <span key={t} title={t} className={cn(iconBox, "size-[18px] p-[2px]")}>
                    {toolIcon(t)}
                  </span>
                ))}
              </div>
            )
          )}
          <div className="mt-2.5 h-[3px] overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`${item.title} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress === undefined ? undefined : Math.round(progress * 100)}>
            {progress === undefined ? <div data-su-ab-slide className="h-full w-2/5 rounded-full bg-sky-500" style={{ animation: "su-ab-slide 1.4s ease-in-out infinite" }} /> : <div className="h-full rounded-full bg-sky-500 transition-[width] duration-500 ease-linear" style={{ width: `${progress * 100}%` }} />}
          </div>
        </>
      )}

      {status === "review" && approval?.detail && <p className="mt-2 line-clamp-2 border-l-2 border-amber-400 pl-2.5 text-[13px] leading-[19px] text-muted-foreground">{approval.detail}</p>}
      {status === "review" && approval && (
        <div className="mt-2.5 grid grid-cols-2 gap-2" onClick={(e) => e.stopPropagation()}>
          <Button variant="secondary" size="sm" aria-label={`Deny ${item.title}`} onClick={() => cx.deny(approval)}>
            Deny
          </Button>
          <Button size="sm" aria-label={`Approve ${item.title}`} onClick={() => cx.approve(approval)}>
            Approve
          </Button>
        </div>
      )}

      {status === "done" && task?.summary && <p className="mt-2 truncate text-[13px] text-muted-foreground">{clip(task.summary, 28)}</p>}
      {status === "failed" && <p className="mt-2 line-clamp-2 text-[13px] leading-[18px] text-red-700 dark:text-red-300">{failText}</p>}

      {task && (
        <Footer
          left={
            <>
              <Clock />
              <span className="tabular-nums">{elapsed}</span>
              {spend !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">${spend.toFixed(2)}</span>
                </>
              )}
            </>
          }
          right={spans.length > 0 && status !== "review" ? <span className="flex-none">{plural(spans.length, "step")}</span> : undefined}
        />
      )}

      {status === "failed" && task && cx.onRetry && (
        <div className="mt-2.5" onClick={(e) => e.stopPropagation()}>
          <Button variant="secondary" size="sm" className="w-full" onClick={() => cx.onRetry?.(task)}>
            Retry
          </Button>
        </div>
      )}

      {handoff && (
        <div className="mt-2.5 inline-flex max-w-full items-center gap-1.5 rounded-md bg-muted px-1.5 py-0.5 text-[12px] font-medium text-foreground/80">
          <ArrowRight />
          <span className={cn(iconBox, "size-4 flex-none border-0 bg-card/80 p-[2px]")}>{actorIcon(handoff)}</span>
          <span className="truncate">{handoff.label}</span>
        </div>
      )}
    </div>
  );
}

function OwnCard({
  item,
  cx,
  picked,
  dragging,
  onDragStart,
  onDragEnd,
  onKey,
}: {
  item: Extract<BoardItem, { kind: "own" }>;
  cx: CardCtx;
  picked: boolean;
  dragging: boolean;
  onDragStart: (e: DragEvent) => void;
  onDragEnd: () => void;
  onKey: (e: KeyboardEvent<HTMLDivElement>) => void;
}) {
  const c = item.card;
  const who = cx.personOf(c.assignee);
  return (
    <div
      data-su-ab-card
      data-card-id={c.id}
      role="button"
      tabIndex={0}
      draggable
      aria-roledescription="draggable card"
      aria-pressed={picked}
      aria-label={`${c.key ? `${c.key}, ` : ""}${c.title}`}
      onClick={() => cx.open(item)}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onKeyDown={onKey}
      className={cn(CARD, "cursor-grab hover:border-foreground/25 active:cursor-grabbing", dragging && "opacity-40", picked && "border-foreground/50 shadow-[0_0_0_3px_color-mix(in_srgb,var(--foreground)_12%,transparent)]")}
    >
      {(c.key || c.tags?.length) && (
        <div className="flex items-center gap-2">
          {c.key && <span className="font-mono text-[11.5px] text-muted-foreground">{c.key}</span>}
          {c.tags?.map((t) => (
            <span key={t} className="rounded-md bg-muted px-1.5 py-0.5 text-[11.5px] leading-4 text-muted-foreground">
              {t}
            </span>
          ))}
        </div>
      )}
      <h4 className={cn("text-[13.5px] font-semibold leading-[18px]", c.key || c.tags?.length ? "mt-2.5" : "")}>{c.title}</h4>
      {(who || c.due || c.checklist) && (
        <Footer
          left={
            who && (
              <>
                <Person person={who} />
                <span className="truncate">{who.name}</span>
              </>
            )
          }
          right={
            c.due ? (
              <span className="flex flex-none items-center gap-1">
                <Cal />
                {c.due}
              </span>
            ) : c.checklist ? (
              <span className="flex flex-none items-center gap-1">
                <CheckSq />
                {c.checklist.done}/{c.checklist.total}
              </span>
            ) : undefined
          }
        />
      )}
    </div>
  );
}

function AddCard({ column, onAdd }: { column: string; onAdd: (column: string, title: string) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);
  const done = () => {
    setOpen(false);
    setText("");
  };
  const add = () => {
    const t = text.trim();
    if (t) onAdd(column, t);
    done();
  };
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13.5px] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring">
        <Plus />
        Add card
      </button>
    );
  return (
    <div className="grid gap-2">
      <textarea
        ref={ref}
        rows={2}
        value={text}
        aria-label="Card title"
        placeholder="Card title"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            add();
          } else if (e.key === "Escape") {
            e.stopPropagation();
            done();
          }
        }}
        className="w-full resize-none rounded-xl border border-foreground/40 bg-card px-2.5 py-2 text-[13.5px] outline-none ring-2 ring-foreground/10 placeholder:text-muted-foreground"
      />
      <div className="flex items-center gap-2 text-[12.5px]">
        <Button variant="secondary" size="sm" disabled={!text.trim()} onClick={add}>
          Add
        </Button>
        <Button variant="ghost" size="sm" onClick={done}>
          Cancel
        </Button>
        <span className="ml-auto text-muted-foreground">Enter to add</span>
      </div>
    </div>
  );
}

/** The run as a board: agent tasks move themselves between columns, people keep their own cards beside them. */
export function AgentBoard(props: AgentBoardProps) {
  const {
    run,
    people: extraPeople,
    columns: columnsProp,
    hideEmpty = false,
    failedColumn = false,
    expectedDuration,
    onApprove,
    onDeny,
    onCardOpen,
    detail,
    onRetry,
    onOpenInRun,
    summary,
    surface = "none",
    columnMinWidth = 210,
    onAddCard,
    maxDone = 12,
    title = "Board",
    actions,
    className,
    cards: cardsProp,
    onCardsChange,
  } = props;
  const snap = useAgentSnapshot(run);

  const [ownState, setOwnState] = useState<KanbanCard[]>(props.defaultCards ?? []);
  const cards = cardsProp ?? ownState;
  const setCards = useCallback(
    (next: KanbanCard[]) => {
      if (cardsProp === undefined) setOwnState(next);
      onCardsChange?.(next);
    },
    [cardsProp, onCardsChange],
  );
  const [groupState, setGroupState] = useState<GroupBy>(props.defaultGroupBy ?? "status");
  const groupBy = props.groupBy ?? groupState;
  const setGroup = (g: GroupBy) => {
    if (props.groupBy === undefined) setGroupState(g);
    props.onGroupByChange?.(g);
  };

  const allColumns = useMemo(() => {
    const base = columnsProp ?? DEFAULT_COLUMNS;
    return failedColumn && !base.some((c) => c.id === "failed") ? [...base, FAILED_COLUMN] : base;
  }, [columnsProp, failedColumn]);

  const agent = useMemo(() => (snap ? agentItems(snap, { failedColumn, maxDone }) : []), [snap, failedColumn, maxDone]);
  const colIds = useMemo(() => new Set(allColumns.map((c) => c.id)), [allColumns]);
  const items: BoardItem[] = useMemo(() => {
    const first = allColumns[0]?.id ?? "queued";
    const own = cards.map((card): BoardItem => ({ kind: "own", id: card.id, card, column: colIds.has(card.column) ? card.column : first }));
    return [...own, ...agent.filter((a) => colIds.has(a.column))];
  }, [cards, agent, allColumns, colIds]);

  const people = useMemo(() => {
    const m = new Map<string, KanbanPerson>();
    for (const a of snap?.actors ?? []) if (a.type !== "tool") m.set(a.id, { id: a.id, name: a.label, icon: a.type === "agent" ? actorIcon(a) : undefined });
    for (const p of extraPeople ?? []) m.set(p.id, p);
    return [...m.values()];
  }, [snap, extraPeople]);
  const personOf = useCallback((id?: string) => people.find((p) => p.id === id), [people]);

  const hasRunning = agent.some((a) => a.status === "running" || a.status === "review");
  const [sheet, setSheet] = useState<BoardItem | null>(null);
  const now = useNow(hasRunning || !!sheet);

  const approve = (a: Approval) => (onApprove ? onApprove(a) : run?.emit({ type: "approval.resolve", id: a.id, decision: "approved" }));
  const deny = (a: Approval) => (onDeny ? onDeny(a) : run?.emit({ type: "approval.resolve", id: a.id, decision: "denied" }));

  const open = (item: BoardItem) => {
    if (onCardOpen) {
      const card: KanbanCard = item.kind === "own" ? item.card : { id: item.id, title: item.title, column: item.column, assignee: item.task?.actor ?? item.approval?.actor };
      onCardOpen(card, item.kind === "agent" ? { task: item.task, approval: item.approval } : {});
    }
    if (detail ?? !onCardOpen) setSheet(item);
  };
  // Keep an open sheet in step with the run: the latest version of the item it shows.
  const sheetItem = sheet ? (items.find((i) => i.id === sheet.id) ?? sheet) : null;

  const move = useCallback(
    (id: string, column: string, assignee?: string | null) => {
      setCards(cards.map((c) => (c.id === id ? { ...c, column, ...(assignee === undefined ? {} : { assignee: assignee === null ? undefined : assignee }) } : c)));
    },
    [cards, setCards],
  );
  const addCard = (column: string, t: string) => {
    if (onAddCard) return onAddCard(column, t);
    setCards([...cards, { id: newCardId(), title: t, column }]);
  };

  // Which columns show.
  const count = (col: string) => items.filter((i) => i.column === col).length;
  const columns = hideEmpty ? allColumns.filter((c) => count(c.id) > 0) : allColumns;
  const minW = Math.max(120, columnMinWidth - 10);

  // Drag and drop (people's own cards only; locked columns refuse a drop).
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [picked, setPicked] = useState<{ id: string; from: { column: string; assignee?: string } } | null>(null);
  const [live, setLive] = useState("");
  const cellKey = (col: string, lane?: string) => `${lane ?? ""}|${col}`;
  const dropOn = (col: KanbanColumn, lane?: string) => ({
    onDragOver: (e: DragEvent) => {
      if (!dragId || col.locked) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      setOver(cellKey(col.id, lane));
    },
    onDragLeave: () => setOver((o) => (o === cellKey(col.id, lane) ? null : o)),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      if (dragId && !col.locked) move(dragId, col.id, groupBy === "assignee" ? (lane === UNASSIGNED || lane === undefined ? null : lane) : undefined);
      setDragId(null);
      setOver(null);
    },
  });

  const lanes: { id: string; person?: KanbanPerson }[] = useMemo(() => [...people.map((p) => ({ id: p.id, person: p })), { id: UNASSIGNED }], [people]);
  const laneOf = (i: BoardItem) => {
    const id = i.kind === "own" ? i.card.assignee : (i.task?.actor ?? i.approval?.actor);
    return id && people.some((p) => p.id === id) ? id : UNASSIGNED;
  };

  const onKey = (item: Extract<BoardItem, { kind: "own" }>) => (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const c = item.card;
    const isPicked = picked?.id === c.id;
    if (e.key === "Enter" && !isPicked) {
      e.preventDefault();
      open(item);
    } else if (e.key === " ") {
      e.preventDefault();
      if (isPicked) {
        setPicked(null);
        setLive(`Dropped ${c.title} in ${columns.find((x) => x.id === item.column)?.title}.`);
      } else {
        setPicked({ id: c.id, from: { column: c.column, assignee: c.assignee } });
        setLive(`Picked up ${c.title}. Use the arrow keys to move it, Space to drop it.`);
      }
    } else if (isPicked && e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setCards(cards.map((x) => (x.id === c.id ? { ...x, column: picked.from.column, assignee: picked.from.assignee } : x)));
      setPicked(null);
      setLive("Move cancelled.");
    } else if (isPicked && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      e.preventDefault();
      const open_ = columns.filter((x) => !x.locked);
      const at = open_.findIndex((x) => x.id === item.column);
      const target = open_[at === -1 ? 0 : Math.min(open_.length - 1, Math.max(0, at + (e.key === "ArrowRight" ? 1 : -1)))];
      if (target) {
        move(c.id, target.id);
        setLive(`${c.title} in ${target.title}.`);
        requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-card-id="${c.id}"]`)?.focus());
      }
    } else if (isPicked && groupBy === "assignee" && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      const ids = lanes.map((l) => l.id);
      const at = ids.indexOf(laneOf(item));
      const next = ids[Math.min(ids.length - 1, Math.max(0, at + (e.key === "ArrowDown" ? 1 : -1)))];
      move(c.id, item.column, next === UNASSIGNED ? null : next);
      requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-card-id="${c.id}"]`)?.focus());
    }
  };

  const cx: CardCtx = { now, snap, expected: expectedDuration, personOf, open, approve, deny, onRetry };
  const renderItem = (i: BoardItem) =>
    i.kind === "agent" ? (
      <AgentCard key={i.id} item={i} cx={cx} />
    ) : (
      <OwnCard
        key={i.id}
        item={i}
        cx={cx}
        picked={picked?.id === i.id}
        dragging={dragId === i.id}
        onDragStart={(e) => {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", i.id);
          setDragId(i.id);
        }}
        onDragEnd={() => {
          setDragId(null);
          setOver(null);
        }}
        onKey={onKey(i)}
      />
    );

  // The scroller fades where more columns hide.
  const scroller = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState({ l: false, r: false });
  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const l = el.scrollLeft > 2;
    const r = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setFade((f) => (f.l === l && f.r === r ? f : { l, r }));
  }, []);
  useEffect(() => {
    measure();
    const el = scroller.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [measure, columns.length, groupBy]);
  const mask = fade.l || fade.r ? `linear-gradient(to right, ${fade.l ? "transparent, #000 28px" : "#000, #000 0"}, ${fade.r ? "#000 calc(100% - 28px), transparent" : "#000 100%, #000"})` : undefined;

  const text = summary ?? (snap ? defaultSummary(agent, snap) : "");
  const grid = { gridTemplateColumns: `repeat(${Math.max(1, columns.length)}, minmax(${minW}px, 1fr))` };

  const ColumnHeader = ({ col }: { col: KanbanColumn }) => (
    <div className="flex h-6 items-center gap-2 px-1.5 text-[13.5px]">
      {col.color && <span aria-hidden="true" className="size-2 flex-none rounded-full" style={{ background: col.color }} />}
      <h4 className="font-medium">{col.title}</h4>
      <span className="text-muted-foreground tabular-nums">{count(col.id)}</span>
      {col.locked && (
        <span className="ml-auto text-muted-foreground" title="Agent work only" role="img" aria-label={`${col.title}: agent work only`}>
          <Lock />
        </span>
      )}
    </div>
  );
  const boxCls = (key: string, col: KanbanColumn) => cn("flex flex-col gap-2 rounded-2xl bg-foreground/[0.016] p-2 transition-shadow dark:bg-foreground/[0.04]", over === key && "ring-2 ring-foreground/25", dragId && col.locked && "opacity-60");

  return (
    <section aria-label={typeof title === "string" ? title : "Board"} className={cn("text-card-foreground", surface === "panel" && "rounded-2xl border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <style href="su-agent-board" precedence="default">
        {KEYFRAMES}
      </style>
      <header className="flex items-center justify-between gap-3 px-1 pb-[18px]">
        <h3 className="min-w-0 truncate text-[16px] font-medium tracking-tight">{title}</h3>
        <div className="flex flex-none items-center gap-3">
          {text && <span className="hidden text-[13px] text-muted-foreground sm:inline">{text}</span>}
          {actions}
          <SegmentedControl
            aria-label="Group by"
            size="sm"
            value={groupBy}
            onValueChange={(v) => setGroup(v as GroupBy)}
            options={[
              { value: "status", label: "Status" },
              { value: "assignee", label: "Assignee" },
            ]}
          />
        </div>
      </header>

      <div ref={scroller} onScroll={measure} className="overflow-x-auto overscroll-x-contain pb-1" style={{ maskImage: mask, WebkitMaskImage: mask }}>
        {groupBy === "status" ? (
          <div className="grid items-stretch gap-3" style={grid}>
            {columns.map((col) => {
              const list = items.filter((i) => i.column === col.id);
              const k = cellKey(col.id);
              return (
                <div key={col.id} className="flex min-w-0 flex-col gap-3" data-column={col.id}>
                  <ColumnHeader col={col} />
                  <div className={cn(boxCls(k, col), "flex-1")} {...dropOn(col)}>
                    {list.map(renderItem)}
                    {!col.locked && <AddCard column={col.id} onAdd={addCard} />}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid gap-y-5">
            <div className="grid gap-3" style={grid}>
              {columns.map((col) => (
                <ColumnHeader key={col.id} col={col} />
              ))}
            </div>
            {lanes.map((lane) => {
              const inLane = items.filter((i) => laneOf(i) === lane.id);
              return (
                <div key={lane.id} className="grid gap-3" data-lane={lane.id}>
                  <div className="sticky left-0 flex w-fit items-center gap-2 px-1.5 text-[13.5px]">
                    <Person person={lane.person ?? { name: "Unassigned" }} size={20} letter={lane.person && !lane.person.icon && snap?.actors.find((a) => a.id === lane.person?.id)?.type === "human"} />
                    <h4 className="font-medium">{lane.person?.name ?? "Unassigned"}</h4>
                    <span className="text-muted-foreground tabular-nums">{inLane.length}</span>
                  </div>
                  <div className="grid items-stretch gap-3" style={grid}>
                    {columns.map((col) => {
                      const list = inLane.filter((i) => i.column === col.id);
                      return (
                        <div key={col.id} className={cn(boxCls(cellKey(col.id, lane.id), col), "min-h-24")} {...dropOn(col, lane.id)}>
                          {list.map(renderItem)}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <p className="sr-only">Space picks the card up; then the arrow keys move it and Space drops it. Enter opens it.</p>
      <p className="sr-only" role="status" aria-live="polite">
        {live || `Grouped by ${groupBy}`}
      </p>

      <TaskSheet
        item={sheetItem}
        onClose={() => setSheet(null)}
        snapshot={snap}
        boardTitle={title}
        columns={allColumns}
        people={people}
        now={now ?? 0}
        onApprove={approve}
        onDeny={deny}
        onRetry={onRetry}
        onOpenInRun={onOpenInRun}
        onMove={(id, col) => move(id, col)}
      />
    </section>
  );
}

export default AgentBoard;
