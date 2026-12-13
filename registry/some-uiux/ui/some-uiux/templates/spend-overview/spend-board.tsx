"use client";

/**
 * SpendBoard: the four-column board of the Spend Overview. Cards drag between columns (pointer), move with the
 * keyboard (Space picks a card up, the arrow keys move it, Space drops it, Escape puts it back), and a dashed
 * row at the bottom of a column adds one.
 */
import { useId, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { cn } from "@/lib/some-uiux/utils";

export interface BoardColumn {
  id: string;
  title: string;
  /** Tailwind background class of the dot before the title. */
  dot: string;
  /** Shows the dashed Add row. Default true. */
  addable?: boolean;
}

export interface BoardCard {
  id: string;
  column: string;
  team: string;
  title: string;
  /** Short key beside the team, e.g. "INV-1104". */
  code?: string;
  status: { text: string; tone: BadgeTone };
  /** The large figure: "$41.20". */
  amount: string;
  /** Muted text on the right of the figure: "62% done". */
  meta?: string;
  /** 0..1 and the bar colour (Tailwind bg class). */
  progress?: { value: number; bar: string };
  /** The date line at the bottom. */
  foot: string;
  /** Shown under the Alerts tab. */
  alert?: boolean;
}

const Glyph = ({ d, className }: { d: string; className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-3.5 shrink-0", className)}>
    <path d={d} />
  </svg>
);

/** A glyph per team; unknown teams get the list glyph. */
export const TEAM_GLYPH: Record<string, string> = {
  Platform: "M3 4.5h10M3 8h10M3 11.5h6",
  Growth: "M2.5 11.5 6 8l2.5 2.5L13.5 5.5M10.5 5.5h3v3",
  Support: "M3 10V8a5 5 0 0 1 10 0v2M3 9.5h1.5v3H3zM11.5 9.5H13v3h-1.5z",
  Research: "M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10.5 10.5l3 3",
  Finance: "M2.5 4.5h11v7h-11zM2.5 7h11",
};

const CALENDAR = "M3 4h10v9H3zM3 6.5h10M5.5 2.5v3M10.5 2.5v3";

export interface SpendBoardProps {
  columns: BoardColumn[];
  cards: BoardCard[];
  onCardsChange: (cards: BoardCard[]) => void;
  /** Called with the column and the typed title when the Add row is used. */
  onAdd: (column: string, title: string) => void;
  /** Accessible name of the board. */
  label?: string;
  className?: string;
}

function Card({ card, grabbed, onKeyDown, onDragStart, onDragEnd, describedBy }: { card: BoardCard; grabbed: boolean; onKeyDown: (e: KeyboardEvent) => void; onDragStart: (e: DragEvent) => void; onDragEnd: () => void; describedBy: string }) {
  return (
    <li
      tabIndex={0}
      draggable
      aria-roledescription="Draggable card"
      aria-describedby={describedBy}
      aria-grabbed={grabbed}
      data-card={card.id}
      onKeyDown={onKeyDown}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={cn(
        "flex cursor-grab flex-col gap-2.5 rounded-xl border bg-card p-3 shadow-[0_1px_2px_rgb(0_0_0/0.04)] outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/60 active:cursor-grabbing",
        grabbed && "ring-2 ring-[color:var(--su-accent,var(--color-sky-500))] shadow-lg",
      )}
    >
      <div className="flex items-center gap-1.5 text-[11.5px] tracking-[0.08em] text-muted-foreground uppercase">
        <Glyph d={TEAM_GLYPH[card.team] ?? TEAM_GLYPH.Platform} className="size-3" />
        <span className="min-w-0 flex-1 truncate">{card.team}</span>
        {card.code && <span className="font-mono text-[11.5px] tracking-normal normal-case">{card.code}</span>}
        <Badge tone={card.status.tone} className="tracking-normal normal-case">
          {card.status.text}
        </Badge>
      </div>
      <p className="text-[14px] leading-[19px] font-medium">{card.title}</p>
      {card.progress && (
        <div className="h-1 overflow-hidden rounded-full bg-muted" role="presentation">
          <div className={cn("h-full rounded-full", card.progress.bar)} style={{ width: `${Math.min(1, card.progress.value) * 100}%` }} />
        </div>
      )}
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[17px] font-medium tabular-nums">{card.amount}</span>
        {card.meta && <span className="text-[12.5px] text-muted-foreground tabular-nums">{card.meta}</span>}
      </div>
      <p className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
        <Glyph d={CALENDAR} />
        {card.foot}
      </p>
    </li>
  );
}

function AddRow({ onAdd }: { onAdd: (title: string) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  if (open)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) onAdd(text.trim());
          setText("");
          setOpen(false);
        }}
      >
        <input
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => !text && setOpen(false)}
          onKeyDown={(e) => e.key === "Escape" && (setText(""), setOpen(false))}
          placeholder="Card title, Enter to add"
          aria-label="New card title"
          className="h-9 w-full rounded-lg border bg-card px-3 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        />
      </form>
    );
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="flex h-9 items-center gap-2 rounded-lg border border-dashed px-3 text-[13px] text-muted-foreground outline-none hover:bg-card hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <Glyph d="M8 3.5v9M3.5 8h9" />
      Add
    </button>
  );
}

export function SpendBoard({ columns, cards, onCardsChange, onAdd, label = "Budget board", className }: SpendBoardProps) {
  const hint = useId();
  const [grabbed, setGrabbed] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const origin = useRef<BoardCard[] | null>(null);
  const dragId = useRef<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const cols = columns.map((c) => c.id);

  const focusCard = (id: string) => requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-card="${id}"]`)?.focus());

  /** Moves a card to `column` at `index` within that column's visible cards. */
  const move = (id: string, column: string, index?: number) => {
    const card = cards.find((c) => c.id === id);
    if (!card) return;
    const rest = cards.filter((c) => c.id !== id);
    const inCol = rest.filter((c) => c.column === column);
    const at = index === undefined || index >= inCol.length ? -1 : rest.indexOf(inCol[Math.max(0, index)]);
    const next = { ...card, column };
    const list = at < 0 ? [...rest, next] : [...rest.slice(0, at), next, ...rest.slice(at)];
    onCardsChange(list);
    const title = columns.find((c) => c.id === column)?.title ?? column;
    setAnnounce(`${card.title}, ${title}, position ${(index ?? inCol.length) + 1} of ${inCol.length + 1}`);
  };

  const onKey = (card: BoardCard) => (e: KeyboardEvent) => {
    const held = grabbed === card.id;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (held) {
        setGrabbed(null);
        origin.current = null;
        setAnnounce(`${card.title} dropped`);
      } else {
        setGrabbed(card.id);
        origin.current = cards;
        setAnnounce(`${card.title} picked up. Arrow keys move it, Space drops it, Escape cancels.`);
      }
      return;
    }
    if (!held) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if (origin.current) onCardsChange(origin.current);
      origin.current = null;
      setGrabbed(null);
      setAnnounce(`${card.title} put back`);
      focusCard(card.id);
      return;
    }
    const inCol = cards.filter((c) => c.column === card.column);
    const pos = inCol.findIndex((c) => c.id === card.id);
    const ci = cols.indexOf(card.column);
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const to = cols[ci + (e.key === "ArrowLeft" ? -1 : 1)];
      if (to) move(card.id, to, pos);
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const to = pos + (e.key === "ArrowUp" ? -1 : 1);
      if (to >= 0 && to < inCol.length) move(card.id, card.column, to);
    } else return;
    focusCard(card.id);
  };

  const dropIndex = (e: DragEvent, column: string) => {
    const items = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>("[data-card]")].filter((el) => el.dataset.card !== dragId.current);
    const i = items.findIndex((el) => {
      const r = el.getBoundingClientRect();
      return e.clientY < r.top + r.height / 2;
    });
    return i < 0 ? cards.filter((c) => c.column === column && c.id !== dragId.current).length : i;
  };

  return (
    <div ref={root} role="group" aria-label={label} className={cn("overflow-x-auto", className)}>
      <div className="grid auto-cols-[minmax(236px,1fr)] grid-flow-col gap-3">
        {columns.map((col) => {
          const list = cards.filter((c) => c.column === col.id);
          return (
            <section key={col.id} aria-label={`${col.title}, ${list.length}`} className="flex min-w-0 flex-col gap-3">
              <h3 className="flex items-center gap-2 px-1.5 text-[14px] font-medium">
                <span aria-hidden="true" className={cn("size-2 rounded-full", col.dot)} />
                {col.title}
                <span className="text-[13px] font-normal text-muted-foreground tabular-nums">{list.length}</span>
              </h3>
              <div
                onDragOver={(e) => {
                  if (!dragId.current) return;
                  e.preventDefault();
                  setOver(col.id);
                }}
                onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragId.current) move(dragId.current, col.id, dropIndex(e, col.id));
                  dragId.current = null;
                  setOver(null);
                }}
                className={cn("flex min-h-24 flex-1 flex-col gap-2 rounded-xl bg-[color-mix(in_srgb,var(--muted)_55%,transparent)] p-1.5 transition-colors", over === col.id && "bg-[color-mix(in_srgb,var(--muted)_100%,transparent)]")}
              >
                <ul className="flex flex-col gap-2">
                  {list.map((card) => (
                    <Card
                      key={card.id}
                      card={card}
                      grabbed={grabbed === card.id}
                      describedBy={hint}
                      onKeyDown={onKey(card)}
                      onDragStart={(e) => {
                        dragId.current = card.id;
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", card.id);
                      }}
                      onDragEnd={() => {
                        dragId.current = null;
                        setOver(null);
                      }}
                    />
                  ))}
                </ul>
                {col.addable !== false && list.length > 0 && <AddRow onAdd={(t) => onAdd(col.id, t)} />}
              </div>
            </section>
          );
        })}
      </div>
      <p id={hint} className="sr-only">
        Space picks the card up; then the arrow keys move it and Space drops it.
      </p>
      <p aria-live="assertive" className="sr-only">
        {announce}
      </p>
    </div>
  );
}
