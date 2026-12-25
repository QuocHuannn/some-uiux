"use client";
/** @registry name="kanban-board" type="block" title="Kanban Board" description="A task board for people and agents: columns with soft WIP limits, smooth drag and drop on mouse and touch, a full keyboard path, swimlanes per assignee and quick add." */

import {
  closestCenter,
  type CollisionDetection,
  DndContext,
  type DragMoveEvent,
  DragOverlay,
  type DragOverEvent,
  type DragStartEvent,
  MouseSensor,
  pointerWithin,
  rectIntersection,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { KanbanCardView, KanbanPersonAvatar, LockGlyph } from "./kanban-card-view";
import type { KanbanCard, KanbanColumn, KanbanGroupBy, KanbanMove, KanbanPerson, KanbanRenderContext } from "./kanban-types";
import {
  ALL_LANE,
  announce,
  boardLanes,
  cardLabel,
  cardPlace,
  cellCards,
  columnCount,
  type KanbanLane,
  laneOf,
  moveBetween,
  placeCard,
  placeText,
  plural,
  stepColumn,
  stepLane,
  TONE_DOT,
} from "./kanban-utils";

export type { KanbanCard, KanbanColumn, KanbanGroupBy, KanbanLabel, KanbanMove, KanbanPerson, KanbanRenderContext } from "./kanban-types";
export { KanbanCardView, type KanbanCardViewProps } from "./kanban-card-view";

export interface KanbanBoardProps {
  /** { id, title, tone?, limit?, locked? }. Over the soft limit the count reads "4/3" and says "Over limit"; locked columns refuse drops. */
  columns: KanbanColumn[];
  /** People and agents who own cards. Agents show their model icon. Enables the Status / Assignee switch. */
  people?: KanbanPerson[];
  /** Controlled cards. Order within a column is array order. */
  cards?: KanbanCard[];
  /** Initial cards when uncontrolled. */
  defaultCards?: KanbanCard[];
  onCardsChange?: (cards: KanbanCard[]) => void;
  /** After a drop or keyboard move. Return false to reject it (the card goes back). */
  onMove?: (move: KanbanMove) => boolean | void;
  groupBy?: KanbanGroupBy;
  defaultGroupBy?: KanbanGroupBy;
  onGroupByChange?: (groupBy: KanbanGroupBy) => void;
  /** Shows "Add card" under each unlocked column (status grouping). Uncontrolled boards also add the card. */
  onAddCard?: (column: string, title: string) => void;
  /** Click, or Enter on a focused card. Locked cards still open. */
  onCardOpen?: (card: KanbanCard) => void;
  /** Custom card body; the board keeps drag, focus and keyboard. */
  renderCard?: (card: KanbanCard, ctx: KanbanRenderContext) => ReactNode;
  /** Header left. */
  title?: ReactNode;
  /** Header right, after the group switch. */
  actions?: ReactNode;
  /** Columns share the board width but never get narrower than this (px). Default 248. */
  columnMinWidth?: number;
  /** Every column exactly this wide: px or a CSS length ("18rem"). Overrides `columnMinWidth`; the board scrolls sideways when they don't fit. */
  columnWidth?: number | string;
  /** Accessible name of the board when `title` is not plain text. */
  "aria-label"?: string;
  className?: string;
}

/** Narrowest a column gets before the board scrolls sideways. */
const COLUMN_W = 248;
const GAP = 12;
const SURFACE = "bg-card dark:bg-[color-mix(in_srgb,var(--muted)_18%,var(--card))]";
const CELL_BG = "bg-[color-mix(in_srgb,var(--muted)_55%,transparent)] dark:bg-[color-mix(in_srgb,var(--muted)_40%,transparent)]";
const CELL_OVER = "bg-[color-mix(in_srgb,var(--muted)_80%,transparent)] dark:bg-[color-mix(in_srgb,var(--muted)_60%,transparent)]";
const cellKey = (column: string, lane: string) => `${column}::${lane}`;
/** The id of a card added here: the time, and how many cards the board already has. */
const newCardId = (count: number) => `kb-${Date.now().toString(36)}-${count}`;

interface Lift {
  id: string;
  /** The board before the card was picked up: a cancel goes back to it, and the move is measured against it. */
  before: KanbanCard[];
  by: "pointer" | "keyboard";
}

/**
 * Pointer: the cell under the pointer, then the card in it nearest the dragged card. Gaps between cards still land
 * between them, and an empty cell takes the card.
 */
const collide: CollisionDetection = (args) => {
  const isCell = (id: unknown) => args.droppableContainers.find((c) => c.id === id)?.data.current?.type === "cell";
  const cell = pointerWithin(args).find((h) => isCell(h.id)) ?? rectIntersection(args).find((h) => isCell(h.id));
  if (!cell) return [];
  const inCell = args.droppableContainers.filter((c) => c.data.current?.type === "card" && c.data.current.cell === cell.id);
  return inCell.length ? closestCenter({ ...args, droppableContainers: inCell }) : [cell];
};

export function KanbanBoard({
  columns,
  people = [],
  cards: controlled,
  defaultCards = [],
  onCardsChange,
  onMove,
  groupBy: groupByProp,
  defaultGroupBy = "status",
  onGroupByChange,
  onAddCard,
  onCardOpen,
  renderCard,
  title,
  actions,
  columnMinWidth = COLUMN_W,
  columnWidth,
  "aria-label": ariaLabel,
  className,
}: KanbanBoardProps) {
  const [own, setOwn] = useState(defaultCards);
  const cards = controlled ?? own;
  const [ownGroup, setOwnGroup] = useState<KanbanGroupBy>(defaultGroupBy);
  const groupBy = people.length ? (groupByProp ?? ownGroup) : "status";
  const lanes = useMemo(() => boardLanes(groupBy, people), [groupBy, people]);
  const personOf = useCallback((id?: string) => (id ? people.find((p) => p.id === id) : undefined), [people]);

  const [lift, setLift] = useState<Lift | null>(null);
  /** Where the lifted card is shown while it moves; committed on drop. */
  const [draft, setDraft] = useState<KanbanCard[] | null>(null);
  const shown = draft ?? cards;
  const [live, setLive] = useState("");
  const [adding, setAdding] = useState<string | null>(null);
  const hintId = useId();
  const dndId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const refocus = useRef<string | null>(null);
  /** Card rects before a keyboard move, so every card that moved glides from where it was. */
  const flip = useRef<Map<string, DOMRect> | null>(null);
  const justDragged = useRef(0);

  const setCards = useCallback(
    (next: KanbanCard[]) => {
      if (controlled === undefined) setOwn(next);
      onCardsChange?.(next);
    },
    [controlled, onCardsChange],
  );

  const columnTitle = useCallback((id: string) => columns.find((c) => c.id === id)?.title ?? id, [columns]);
  const laneTitle = (id: string) => (groupBy === "status" ? undefined : lanes.find((l) => l.id === id)?.title);
  /** "To do, position 2 of 4" for a card on a board. */
  const placeOf = (board: KanbanCard[], id: string) => {
    const p = cardPlace(board, id, groupBy, people);
    return p ? placeText(columnTitle(p.column), laneTitle(p.lane), p.index, p.count) : "";
  };
  const whereOf = (board: KanbanCard[], id: string) => {
    const p = cardPlace(board, id, groupBy, people);
    return p ? [columnTitle(p.column), laneTitle(p.lane)].filter(Boolean).join(", ") : "";
  };

  /* ── Commit ── */

  const finish = (l: Lift, next: KanbanCard[]) => {
    const card = l.before.find((c) => c.id === l.id);
    setLift(null);
    setDraft(null);
    if (!card) return;
    const move = moveBetween(l.before, next, l.id, groupBy, people);
    if (move && onMove?.(move) === false) {
      setLive(announce.rejected(card.title, whereOf(l.before, l.id)));
      return;
    }
    if (move) setCards(next);
    setLive(announce.drop(card.title, placeOf(move ? next : l.before, l.id)));
  };
  const cancel = (l: Lift) => {
    const card = l.before.find((c) => c.id === l.id);
    setLift(null);
    setDraft(null);
    if (card) setLive(announce.cancel(card.title, whereOf(l.before, l.id)));
  };

  // A lifted card moves to another cell and remounts there: keep the keyboard on it.
  useLayoutEffect(() => {
    const id = refocus.current;
    if (!id) return;
    refocus.current = null;
    // `CSS` here is dnd-kit's helper, so the DOM one is reached through globalThis.
    rootRef.current?.querySelector<HTMLElement>(`[data-kb-open="${globalThis.CSS.escape(id)}"]`)?.focus();
    const before = flip.current;
    flip.current = null;
    if (!before || prefersReducedMotion()) return;
    rootRef.current?.querySelectorAll<HTMLElement>("[data-kb-card]").forEach((el) => {
      const was = before.get(el.dataset.kbCard ?? "");
      if (!was) return;
      const now = el.getBoundingClientRect();
      const dx = was.left - now.left;
      const dy = was.top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      el.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { duration: MOTION.glide, easing: EASE.glide });
    });
  });

  /* ── Keyboard ── */

  const onCardKey = (e: KeyboardEvent, card: KanbanCard) => {
    const lifted = lift?.by === "keyboard" && lift.id === card.id ? lift : null;
    if (!lifted) {
      if (e.key === "Enter") {
        e.preventDefault();
        onCardOpen?.(card);
      } else if (e.key === " ") {
        e.preventDefault();
        if (lift) return;
        if (card.locked || columns.find((c) => c.id === card.column)?.locked) {
          setLive(announce.locked(card.title));
          return;
        }
        setLift({ id: card.id, before: cards, by: "keyboard" });
        setDraft(cards);
        setLive(announce.lift(card.title, placeOf(cards, card.id)));
      }
      return;
    }
    const board = draft ?? cards;
    const at = cardPlace(board, card.id, groupBy, people);
    if (!at) return;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      refocus.current = card.id;
      finish(lifted, board);
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      refocus.current = card.id;
      cancel(lifted);
      return;
    }
    let target: { column: string; lane: string; index: number } | null = null;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      const dir = e.key === "ArrowUp" ? -1 : 1;
      if (e.shiftKey) {
        const lane = stepLane(lanes, at.lane, dir);
        if (lane) target = { column: at.column, lane, index: Math.min(at.index, cellCards(board, at.column, lane, groupBy, people).length) };
      } else {
        const index = at.index + dir;
        if (index >= 0 && index < at.count) target = { column: at.column, lane: at.lane, index };
      }
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const column = stepColumn(columns, at.column, e.key === "ArrowLeft" ? -1 : 1);
      if (column) target = { column, lane: at.lane, index: Math.min(at.index, cellCards(board, column, at.lane, groupBy, people).length) };
    } else return;
    e.preventDefault();
    if (!target) return;
    const next = placeCard(board, card.id, target.column, target.lane, target.index, groupBy, people);
    const rects = new Map<string, DOMRect>();
    rootRef.current?.querySelectorAll<HTMLElement>("[data-kb-card]").forEach((el) => rects.set(el.dataset.kbCard ?? "", el.getBoundingClientRect()));
    flip.current = rects;
    refocus.current = card.id;
    setDraft(next);
    setLive(announce.move(placeOf(next, card.id)));
  };

  /* ── Pointer ── */

  const sensors = useSensors(
    // 4px before a mouse drag starts, so a click still opens the card.
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    // A 200ms hold on touch, so a swipe scrolls the board instead.
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
  );
  const [tilt, setTilt] = useState(0);
  const lastMove = useRef({ x: 0, t: 0 });
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);

  const onDragStart = ({ active }: DragStartEvent) => {
    const id = String(active.id);
    setLift({ id, before: cards, by: "pointer" });
    setDraft(cards);
    setAdding(null);
    lastMove.current = { x: 0, t: performance.now() };
    const card = cards.find((c) => c.id === id);
    if (card) setLive(announce.lift(card.title, placeOf(cards, id)));
  };

  // The card leans into the direction it moves, more the faster it goes, and straightens when it stops.
  const onDragMove = ({ delta }: DragMoveEvent) => {
    if (prefersReducedMotion()) return;
    const now = performance.now();
    const dt = Math.max(8, now - lastMove.current.t);
    const vx = (delta.x - lastMove.current.x) / dt;
    lastMove.current = { x: delta.x, t: now };
    setTilt(Math.max(-6, Math.min(6, vx * 4)));
    clearTimeout(settle.current);
    settle.current = setTimeout(() => setTilt(0), 90);
  };

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || !draft || active.id === over.id) return;
    const id = String(active.id);
    const from = cardPlace(draft, id, groupBy, people);
    if (!from) return;
    const data = over.data.current as { type: "cell" | "card"; column: string; lane: string } | undefined;
    if (!data || columns.find((c) => c.id === data.column)?.locked) return;
    const cell = cellCards(draft, data.column, data.lane, groupBy, people);
    let index = cell.length;
    if (data.type === "card") {
      const overIndex = cell.findIndex((c) => c.id === over.id);
      const sameCell = from.column === data.column && from.lane === data.lane;
      const dragged = active.rect.current.translated;
      const below = !!dragged && dragged.top + dragged.height / 2 > over.rect.top + over.rect.height / 2;
      index = sameCell ? overIndex : overIndex + (below ? 1 : 0);
    } else if (from.column === data.column && from.lane === data.lane) return;
    if (from.column === data.column && from.lane === data.lane && from.index === index) return;
    setDraft(placeCard(draft, id, data.column, data.lane, index, groupBy, people));
  };

  const onDragEnd = () => {
    justDragged.current = performance.now();
    clearTimeout(settle.current);
    setTilt(0);
    if (lift?.by === "pointer") finish(lift, draft ?? cards);
  };
  const onDragCancel = () => {
    justDragged.current = performance.now();
    setTilt(0);
    if (lift?.by === "pointer") cancel(lift);
  };

  /* ── Group switch, quick add ── */

  const setGroup = (v: string) => {
    if (lift) cancel(lift);
    if (groupByProp === undefined) setOwnGroup(v as KanbanGroupBy);
    onGroupByChange?.(v as KanbanGroupBy);
  };

  const addCard = (column: string, text: string) => {
    const t = text.trim();
    if (!t) return;
    onAddCard?.(column, t);
    if (controlled === undefined) {
      const card: KanbanCard = { id: newCardId(cards.length), column, title: t };
      setCards([...cards, card]);
    }
    setLive(`Added ${t} to ${columnTitle(column)}.`);
  };

  /* ── Edge fades ── */

  const scrollRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: true });
  const readEdges = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const left = el.scrollLeft > 1;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setEdges((e) => (e.left === left && e.right === right ? e : { left, right }));
  }, []);
  useEffect(() => {
    readEdges();
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(readEdges);
    ro.observe(el);
    return () => ro.disconnect();
  }, [readEdges, columns.length]);
  const fade = `linear-gradient(to right, ${edges.left ? "transparent, #000 36px" : "#000"}, ${edges.right ? "#000 calc(100% - 36px), transparent" : "#000"})`;

  const activeCard = lift?.by === "pointer" ? shown.find((c) => c.id === lift.id) : undefined;
  const body = (card: KanbanCard, dragging: boolean) => {
    const person = personOf(card.assignee);
    return renderCard ? renderCard(card, { dragging, person }) : <KanbanCardView card={card} person={person} dragging={dragging} />;
  };
  const name = ariaLabel ?? (typeof title === "string" ? title : "Board");

  return (
    <section
      ref={rootRef}
      aria-label={name}
      className={cn(
        "flex min-w-0 flex-col overflow-hidden text-foreground rounded-2xl",
        SURFACE,
        "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent),0_1px_2px_rgb(0_0_0/0.04)]",
        className,
      )}
    >
      <header className="flex flex-wrap items-center gap-3 border-b border-[color-mix(in_srgb,var(--foreground)_8%,transparent)] px-4 py-3">
        {title !== undefined && <h2 className="min-w-0 truncate text-[15px] font-semibold tracking-tight">{title}</h2>}
        <span className="text-[12.5px] text-muted-foreground tabular-nums">{plural(cards.length, "card")}</span>
        <div className="flex-1" />
        {people.length > 0 && (
          <SegmentedControl
            size="sm"
            aria-label="Group by"
            value={groupBy}
            onValueChange={setGroup}
            options={[
              { value: "status", label: "Status" },
              { value: "assignee", label: "Assignee" },
            ]}
          />
        )}
        {actions}
      </header>

      <div ref={scrollRef} onScroll={readEdges} className="min-h-0 flex-1 overflow-auto overscroll-contain px-3 pb-3" style={{ maskImage: fade, WebkitMaskImage: fade }}>
        <DndContext
          id={dndId}
          sensors={sensors}
          collisionDetection={collide}
          onDragStart={onDragStart}
          onDragMove={onDragMove}
          onDragOver={onDragOver}
          onDragEnd={onDragEnd}
          onDragCancel={onDragCancel}
          // The board speaks for itself through its own live region.
          accessibility={{ announcements: SILENT, screenReaderInstructions: { draggable: "" } }}
        >
          <div
            className={cn("grid gap-y-2", columnWidth === undefined ? "w-full" : "w-max")}
            style={{
              columnGap: GAP,
              gridTemplateColumns:
                columnWidth === undefined
                  ? `repeat(${columns.length}, minmax(0, 1fr))`
                  : `repeat(${columns.length}, ${typeof columnWidth === "number" ? `${columnWidth}px` : columnWidth})`,
              minWidth: columnWidth === undefined ? columns.length * columnMinWidth + (columns.length - 1) * GAP : undefined,
            }}
          >
            {columns.map((col, i) => {
              const count = columnCount(cards.filter((c) => c.column === col.id).length, col.limit);
              return (
                <div
                  key={col.id}
                  className={cn(
                    "sticky top-0 z-10 flex h-9 items-center gap-2 px-1.5",
                    SURFACE,
                    // The header row paints edge to edge, gaps and side padding included, so cards never show through while they scroll under it.
                    "after:pointer-events-none after:absolute after:inset-y-0 after:-right-3 after:w-3 after:bg-inherit",
                    i === 0 && "before:pointer-events-none before:absolute before:inset-y-0 before:-left-3 before:w-3 before:bg-inherit",
                  )}
                >
                  {col.icon ? (
                    <span aria-hidden="true" className="grid size-3.5 flex-none place-items-center text-muted-foreground [&_svg]:size-3.5">
                      {col.icon}
                    </span>
                  ) : (
                    col.tone && <span aria-hidden="true" className={cn("size-2 flex-none rounded-full", TONE_DOT[col.tone])} />
                  )}
                  <h3 className="min-w-0 truncate text-[13px] font-medium text-foreground">{col.title}</h3>
                  <span className="text-[12px] tabular-nums text-muted-foreground" aria-label={count.label}>
                    {count.text}
                  </span>
                  {count.over && <span className="text-[11.5px] text-red-600 dark:text-red-400">Over limit</span>}
                  {col.locked && (
                    <span className="ml-auto inline-flex">
                      <span
                        tabIndex={0}
                        role="img"
                        aria-label="Locked: cards can't be dropped here"
                        title="Locked: cards can't be dropped here"
                        className={cn("grid rounded-sm text-muted-foreground/80 outline-none [&_svg]:size-3.5", focusRing)}
                      >
                        <LockGlyph />
                      </span>
                    </span>
                  )}
                </div>
              );
            })}

            {lanes.map((lane) => (
              <LaneRow
                key={lane.id}
                lane={lane}
                groupBy={groupBy}
                count={groupBy === "status" ? 0 : cards.filter((c) => laneOf(c, groupBy, people) === lane.id).length}
              >
                {columns.map((col) => {
                  const list = cellCards(shown, col.id, lane.id, groupBy, people);
                  return (
                    <Cell
                      key={col.id}
                      column={col}
                      lane={lane}
                      groupBy={groupBy}
                      dragging={lift?.by === "pointer"}
                      ids={list.map((c) => c.id)}
                      quickAdd={
                        groupBy === "status" && !col.locked && onAddCard ? (
                          <QuickAdd
                            column={col}
                            open={adding === col.id}
                            onOpenChange={(o) => setAdding(o ? col.id : null)}
                            onAdd={(t) => addCard(col.id, t)}
                          />
                        ) : null
                      }
                    >
                      {list.map((card) => (
                        <CardItem
                          key={card.id}
                          card={card}
                          cell={cellKey(col.id, lane.id)}
                          column={col.id}
                          lane={lane.id}
                          hintId={hintId}
                          locked={!!card.locked || !!col.locked}
                          lifted={lift?.id === card.id ? lift.by : null}
                          onKeyDown={(e) => onCardKey(e, card)}
                          onOpen={() => {
                            if (performance.now() - justDragged.current < 250) return;
                            onCardOpen?.(card);
                          }}
                        >
                          {(dragging) => body(card, dragging)}
                        </CardItem>
                      ))}
                    </Cell>
                  );
                })}
              </LaneRow>
            ))}
          </div>
          {typeof document !== "undefined" &&
            createPortal(
              <DragOverlay>
                {activeCard ? (
                  <div
                    className="cursor-grabbing transition-[rotate] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none"
                    style={{ rotate: `${tilt}deg` }}
                  >
                    {body(activeCard, true)}
                  </div>
                ) : null}
              </DragOverlay>,
              document.body,
            )}
        </DndContext>
      </div>

      <p id={hintId} className="sr-only">
        Space picks the card up; then the arrow keys move it and Space drops it. Enter opens it.
      </p>
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        <span>{live}</span>
      </div>
    </section>
  );
}

const SILENT = { onDragStart: () => undefined, onDragOver: () => undefined, onDragEnd: () => undefined, onDragCancel: () => undefined };

/* ── Rows and cells ── */

function LaneRow({ lane, groupBy, count, children }: { lane: KanbanLane; groupBy: KanbanGroupBy; count: number; children: ReactNode }) {
  if (groupBy === "status") return <>{children}</>;
  return (
    <>
      <div className="pt-2" style={{ gridColumn: "1 / -1" }}>
        <div className="sticky left-0 inline-flex items-center gap-2 px-1">
          {lane.person ? <KanbanPersonAvatar person={lane.person} size="xs" /> : <Avatar label="" size="xs" shape="circle" decorative />}
          <span className="text-[13px] font-medium">{lane.title}</span>
          <span className="text-[12px] text-muted-foreground tabular-nums">{count}</span>
        </div>
      </div>
      {children}
    </>
  );
}

function Cell({
  column,
  lane,
  groupBy,
  dragging,
  ids,
  quickAdd,
  children,
}: {
  column: KanbanColumn;
  lane: KanbanLane;
  groupBy: KanbanGroupBy;
  dragging: boolean;
  ids: string[];
  quickAdd: ReactNode;
  children: ReactNode;
}) {
  const id = cellKey(column.id, lane.id);
  const { setNodeRef, isOver, active, over } = useDroppable({ id, disabled: !!column.locked, data: { type: "cell", column: column.id, lane: lane.id } });
  // The cell under the pointer (or holding the card it is over) lights up while a card is dragged.
  const target = dragging && !column.locked && (isOver || (!!active && over?.data.current?.type === "card" && over.data.current.cell === id));
  return (
    <div
      ref={setNodeRef}
      data-kb-cell="true"
      data-col={column.id}
      data-lane={lane.id}
      role="group"
      aria-label={groupBy === "status" || lane.id === ALL_LANE ? column.title : `${column.title}, ${lane.title}`}
      className={cn(
        "flex min-h-24 flex-col rounded-xl p-2 transition-[background-color,box-shadow,opacity] duration-(--su-dur) ease-(--su-ease-out)",
        target ? CELL_OVER : CELL_BG,
        dragging && column.locked && "opacity-50",
      )}
    >
      <SortableContext id={id} items={ids} strategy={verticalListSortingStrategy}>
        <div data-kb-list="true" className="relative flex min-h-10 flex-col gap-2">
          {children}
        </div>
      </SortableContext>
      {quickAdd}
    </div>
  );
}

const PlusGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);

/* ── Card ── */

function CardItem({
  card,
  cell,
  column,
  lane,
  hintId,
  locked,
  lifted,
  onKeyDown,
  onOpen,
  children,
}: {
  card: KanbanCard;
  cell: string;
  column: string;
  lane: string;
  hintId: string;
  locked: boolean;
  lifted: "pointer" | "keyboard" | null;
  onKeyDown: (e: KeyboardEvent) => void;
  onOpen: () => void;
  children: (dragging: boolean) => ReactNode;
}) {
  // Read through a hook with a server snapshot: a matchMedia call during render gives the server and the client different styles.
  const reduced = useReducedMotion();
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({
    id: card.id,
    data: { type: "card", cell, column, lane },
    disabled: { draggable: locked, droppable: locked },
    // Neighbours glide aside in 180ms; reduced motion just jumps.
    transition: reduced ? null : { duration: MOTION.base, easing: EASE.out },
    animateLayoutChanges: () => true,
  });
  const style: CSSProperties = { transform: CSS.Translate.toString(transform), transition: transition ?? undefined };
  const keyboardLift = lifted === "keyboard";

  if (isDragging || lifted === "pointer") {
    // The slot the card will settle into: a recessed outline the card's own height.
    return (
      <div ref={setNodeRef} style={style} data-kb-slot="true" aria-hidden="true" className="rounded-xl bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]">
        <div className="invisible">{children(false)}</div>
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-kb-card={card.id}
      role="group"
      aria-roledescription="card"
      aria-label={card.title}
      onClick={onOpen}
      {...(locked ? {} : listeners)}
      className={cn(
        "relative rounded-xl select-none [-webkit-touch-callout:none]",
        "has-[>[data-kb-open]:focus-visible]:outline-solid has-[>[data-kb-open]:focus-visible]:outline-2 has-[>[data-kb-open]:focus-visible]:outline-offset-2 has-[>[data-kb-open]:focus-visible]:outline-ring",
        keyboardLift && "z-10 outline-solid outline-2 outline-offset-2 outline-ring",
        locked ? "cursor-pointer" : "cursor-grab active:cursor-grabbing",
      )}
    >
      <button
        type="button"
        data-kb-open={card.id}
        aria-label={cardLabel(card)}
        aria-describedby={hintId}
        aria-pressed={keyboardLift || undefined}
        onKeyDown={onKeyDown}
        className="pointer-events-none absolute inset-0 rounded-xl outline-none"
      />
      <div className="relative">{children(keyboardLift)}</div>
    </div>
  );
}

/* ── Quick add ── */

function QuickAdd({ column, open, onOpenChange, onAdd }: { column: KanbanColumn; open: boolean; onOpenChange: (open: boolean) => void; onAdd: (title: string) => void }) {
  const [text, setText] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(open);
  useEffect(() => {
    if (open) field.current?.focus();
    else if (wasOpen.current) trigger.current?.focus();
    wasOpen.current = open;
  }, [open]);
  const submit = () => {
    if (!text.trim()) return;
    onAdd(text);
    setText("");
    field.current?.focus();
  };
  const close = () => {
    setText("");
    onOpenChange(false);
  };

  if (!open)
    return (
      <Button ref={trigger} variant="ghost" icon={<PlusGlyph />} onClick={() => onOpenChange(true)} className="mt-2 w-full justify-start! px-2! font-normal">
        {column.addLabel ?? "Add card"}
      </Button>
    );
  return (
    <div className="mt-2 flex flex-col gap-2 animate-[su-rise_var(--su-dur)_var(--su-ease-out)_both] motion-reduce:animate-none">
      <Textarea
        ref={field}
        minRows={2}
        resize="none"
        aria-label={`New card in ${column.title}`}
        placeholder="Card title"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          } else if (e.key === "Escape") {
            e.preventDefault();
            close();
          }
        }}
        className="px-2.5 py-2 leading-snug"
      />
      <div className="flex items-center gap-1.5">
        <Button size="sm" disabled={!text.trim()} onClick={submit}>
          Add
        </Button>
        <Button size="sm" variant="ghost" onClick={close}>
          Cancel
        </Button>
        <span className="ml-auto text-[11px] text-muted-foreground">Enter to add</span>
      </div>
    </div>
  );
}

export default KanbanBoard;
