"use client";
/** @registry name="anchored-comments" type="ui" title="Anchored comments" description="Comments pinned to text in a document: highlighted ranges, cards level with them in the margin, a connector, J and K to step." */

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { AuthorMark, AuthorName } from "../comment-kit/comment-author";
import { CommentBody } from "../comment-kit/comment-thread";
import type { CommentAuthor } from "../comment-kit/comment-types";

export interface AnchoredNote {
  id: string;
  author: CommentAuthor;
  /** The first comment. */
  body: string;
  /** Right of the name on the card: "3 replies", "Suggestion". */
  meta?: string;
}

export interface AnchoredCommentsProps {
  /** The document. Wrap each commented range in <CommentMark id>. */
  children: ReactNode;
  /** One per mark: who started it and the first comment. */
  notes: AnchoredNote[];
  /** The selected comment. */
  active?: string | null;
  onActiveChange?: (id: string | null) => void;
  /** What the selected card shows: the whole thread, a reply box. */
  renderActive?: (note: AnchoredNote) => ReactNode;
  /** Width of the margin column. Default 300. */
  marginWidth?: number;
  /** Below this width the cards go under the text. Default 720. */
  narrowAt?: number;
  className?: string;
}

interface Ctx {
  notes: AnchoredNote[];
  active: string | null;
  select: (id: string | null) => void;
  register: (id: string, el: HTMLElement | null) => void;
}
const AnchorCtx = createContext<Ctx | null>(null);

/** A commented range of the document. `id` is the note's id. */
export function CommentMark({ id, children }: { id: string; children: ReactNode }) {
  const ctx = useContext(AnchorCtx);
  if (!ctx) return <>{children}</>;
  const index = ctx.notes.findIndex((n) => n.id === id);
  const on = ctx.active === id;
  return (
    <mark
      ref={(el) => ctx.register(id, el)}
      data-comment-anchor={id}
      role="button"
      tabIndex={0}
      aria-pressed={on}
      aria-label={`Comment ${index + 1}`}
      onClick={() => ctx.select(on ? null : id)}
      onKeyDown={(e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        ctx.select(id);
      }}
      className={cn(
        "cursor-pointer rounded-[3px] text-inherit decoration-2 underline-offset-[5px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none [box-decoration-break:clone]",
        on ? "bg-amber-400/35 underline decoration-amber-500 dark:bg-amber-400/25" : "bg-amber-400/15 underline decoration-amber-500/50 hover:bg-amber-400/25 dark:bg-amber-400/10",
      )}
    >
      {children}
      <sup aria-hidden="true" className="ml-0.5 text-[10.5px] font-semibold text-amber-700 tabular-nums dark:text-amber-300">
        {index + 1}
      </sup>
    </mark>
  );
}

const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

interface Place {
  y: number;
  /** Where the connector starts, in root coordinates. */
  from: { x: number; y: number };
}

export function AnchoredComments({ children, notes, active: activeProp, onActiveChange, renderActive, marginWidth = 300, narrowAt = 720, className }: AnchoredCommentsProps) {
  const [inner, setInner] = useState<string | null>(notes[0]?.id ?? null);
  const controlled = activeProp !== undefined;
  const active = controlled ? activeProp : inner;
  const select = useCallback(
    (id: string | null) => {
      if (!controlled) setInner(id);
      onActiveChange?.(id);
    },
    [controlled, onActiveChange],
  );

  const root = useRef<HTMLDivElement>(null);
  const marks = useRef(new Map<string, HTMLElement>());
  const cards = useRef(new Map<string, HTMLElement>());
  const register = useCallback((id: string, el: HTMLElement | null) => {
    if (el) marks.current.set(id, el);
    else marks.current.delete(id);
  }, []);
  const [narrow, setNarrow] = useState(true);
  const [places, setPlaces] = useState<Record<string, Place>>({});
  const [height, setHeight] = useState(0);
  const [width, setWidth] = useState(0);
  const lastKey = useRef("");
  const [cardY, setCardY] = useState<Record<string, number>>({});

  const measure = useCallback(() => {
    const el = root.current;
    if (!el) return;
    const w = el.getBoundingClientRect().width;
    const isNarrow = w < narrowAt;
    setNarrow(isNarrow);
    setWidth(w);
    if (isNarrow) {
      lastKey.current = "";
      return;
    }
    const o = el.getBoundingClientRect();
    const next: Record<string, Place> = {};
    const ys: Record<string, number> = {};
    let cursor = 0;
    for (const n of notes) {
      const m = marks.current.get(n.id);
      const c = cards.current.get(n.id);
      if (!m || !c) continue;
      const rects = m.getClientRects();
      const first = rects[0];
      const last = rects[rects.length - 1];
      if (!first || !last) continue;
      const wanted = first.top - o.top - 6;
      const y = Math.max(wanted, cursor);
      cursor = y + c.offsetHeight + 12;
      ys[n.id] = y;
      next[n.id] = { y, from: { x: last.right - o.left - (m.querySelector("sup")?.getBoundingClientRect().width ?? 0), y: last.top - o.top + last.height / 2 } };
    }
    const h = Math.max(cursor - 12, 0);
    const key = JSON.stringify([next, h]);
    if (key === lastKey.current) return;
    lastKey.current = key;
    setPlaces(next);
    setCardY(ys);
    setHeight(h);
  }, [notes, narrowAt]);

  useLayoutEffect(() => {
    measure();
  });
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    cards.current.forEach((c) => ro.observe(c));
    return () => ro.disconnect();
  }, [measure, narrow, notes]);

  const step = (dir: 1 | -1) => {
    if (!notes.length) return;
    const i = notes.findIndex((n) => n.id === active);
    const n = notes[i < 0 ? (dir === 1 ? 0 : notes.length - 1) : (i + dir + notes.length) % notes.length];
    select(n.id);
    marks.current.get(n.id)?.scrollIntoView({ block: "nearest" });
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === "j" || key === "k") {
      e.preventDefault();
      step(key === "j" ? 1 : -1);
    } else if (e.key === "Escape" && active) select(null);
  };

  const ctx = useMemo(() => ({ notes, active, select, register }), [notes, active, select, register]);
  const activeIndex = notes.findIndex((n) => n.id === active);
  const line = active ? places[active] : undefined;

  const card = (n: AnchoredNote, i: number, style?: { transform: string }) => {
    const on = n.id === active;
    return (
      <div
        key={n.id}
        ref={(el) => {
          if (el) cards.current.set(n.id, el);
          else cards.current.delete(n.id);
        }}
        data-comment-card={n.id}
        style={style}
        className={cn(
          "rounded-xl bg-card ring-1 transition-[box-shadow,transform] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
          on ? "shadow-md ring-foreground/70" : "cursor-pointer ring-foreground/10 hover:ring-foreground/25",
          !narrow && "absolute top-0 right-0 left-0",
        )}
      >
        <div data-comment-head="" className={cn("min-w-0 items-center gap-2 px-3 pt-2.5", on ? "hidden" : "flex")}>
          <AuthorMark author={n.author} size="xs" />
          <AuthorName author={n.author} className="flex-1" />
          {n.meta && <span className="flex-none text-[12px] text-muted-foreground">{n.meta}</span>}
          <span aria-hidden="true" className={cn("flex size-[18px] flex-none items-center justify-center rounded-full text-[10.5px] font-semibold tabular-nums", on ? "bg-foreground text-background" : "bg-foreground/8 text-muted-foreground")}>
            {i + 1}
          </span>
        </div>
        {on ? (
          <div className="px-1 pt-1 pb-1">{renderActive ? renderActive(n) : <CommentBody body={n.body} className="px-2 py-1.5" />}</div>
        ) : (
          <button type="button" aria-label={`Comment ${i + 1}, ${n.author.name}`} onClick={() => select(n.id)} className="block w-full rounded-b-xl px-3 pt-1 pb-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <CommentBody body={n.body} className="line-clamp-3 text-[13px]" />
          </button>
        )}
      </div>
    );
  };

  return (
    <AnchorCtx.Provider value={ctx}>
      <div
        ref={root}
        data-slot="anchored-comments"
        onKeyDown={onKeyDown}
        className={cn("relative", !narrow && "grid gap-10", className)}
        style={narrow ? undefined : { gridTemplateColumns: `minmax(0, 1fr) ${marginWidth}px` }}
      >
        <div className="min-w-0">{children}</div>
        <section aria-label={`${notes.length} comments`} className={narrow ? "mt-6 flex flex-col gap-2" : "relative"} style={narrow ? undefined : { minHeight: height }}>
          {notes.map((n, i) => card(n, i, narrow ? undefined : { transform: `translateY(${cardY[n.id] ?? 0}px)` }))}
        </section>
        {!narrow && line && (
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible" width="100%" height="100%">
            <ConnectorPath from={line.from} toX={width - marginWidth} toY={line.y + 34} />
          </svg>
        )}
        <p className="sr-only" aria-live="polite">
          {activeIndex >= 0 ? `Comment ${activeIndex + 1} of ${notes.length}` : ""}
        </p>
      </div>
    </AnchorCtx.Provider>
  );
}

function ConnectorPath({ from, toX, toY }: { from: { x: number; y: number }; toX: number; toY: number }) {
  const elbow = toX - 28;
  return (
    <>
      <path d={`M ${from.x} ${from.y} L ${elbow} ${from.y} L ${elbow + 16} ${toY} L ${toX} ${toY}`} fill="none" stroke="currentColor" strokeWidth="1" className="text-foreground/60" />
      <circle cx={from.x} cy={from.y} r="2.5" className="fill-foreground/60" />
    </>
  );
}

export default AnchoredComments;
