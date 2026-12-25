"use client";
/** @registry name="canvas-comments" type="ui" title="Canvas comments" description="Numbered comment pins on a canvas, a mock or an image: a card beside the open pin, J and K to step, comment mode to drop a pin." */

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { AuthorMark, AuthorName } from "../comment-kit/comment-author";
import { CommentBody } from "../comment-kit/comment-thread";
import type { CommentAuthor } from "../comment-kit/comment-types";

export interface CanvasPin {
  id: string;
  /** 0 to 1 across. */
  x: number;
  /** 0 to 1 down. */
  y: number;
  author: CommentAuthor;
  body: string;
  /** "2 replies". */
  meta?: string;
  /** Drawn hollow. */
  resolved?: boolean;
}

export interface CanvasCommentsProps {
  /** The canvas: an image, a mock, a board. It sets the size. */
  children: ReactNode;
  pins: CanvasPin[];
  /** The open pin. */
  active?: string | null;
  onActiveChange?: (id: string | null) => void;
  /** What the open card shows. Default: the first comment. */
  renderActive?: (pin: CanvasPin) => ReactNode;
  /** Comment mode: a click calls onAdd with where it landed. */
  adding?: boolean;
  onAdd?: (x: number, y: number) => void;
  /** The list of pins beside the canvas, under it when narrow. Default true. */
  list?: boolean;
  className?: string;
}

const CARD_W = 288;
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export function CanvasComments({ children, pins, active: activeProp, onActiveChange, renderActive, adding, onAdd, list = true, className }: CanvasCommentsProps) {
  const [inner, setInner] = useState<string | null>(pins[0]?.id ?? null);
  const controlled = activeProp !== undefined;
  const active = controlled ? activeProp : inner;
  const select = (id: string | null) => {
    if (!controlled) setInner(id);
    onActiveChange?.(id);
  };

  const stage = useRef<HTMLDivElement>(null);
  const cardEl = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0, ch: 0 });
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const read = () => setBox({ w: el.clientWidth, h: el.clientHeight, ch: cardEl.current?.offsetHeight ?? 0 });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    if (cardEl.current) ro.observe(cardEl.current);
    return () => ro.disconnect();
  }, [active, pins]);

  const index = pins.findIndex((p) => p.id === active);
  const open = index >= 0 ? pins[index] : null;

  const step = (dir: 1 | -1) => {
    if (!pins.length) return;
    select(pins[index < 0 ? (dir === 1 ? 0 : pins.length - 1) : (index + dir + pins.length) % pins.length].id);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "j" || e.key === "J") {
      e.preventDefault();
      step(1);
    } else if (e.key === "k" || e.key === "K") {
      e.preventDefault();
      step(-1);
    } else if (e.key === "Escape" && active) select(null);
  };

  // The card sits to the right of the pin, flips to the left near the edge, and stays inside the canvas vertically.
  const cardPos = (p: CanvasPin) => {
    const px = p.x * box.w;
    const py = p.y * box.h;
    const left = px + 36 + CARD_W <= box.w ? px + 36 : Math.max(0, px - CARD_W - 44);
    const top = Math.max(0, Math.min(py - 28, box.h - box.ch));
    return { left, top, width: CARD_W };
  };

  return (
    <div data-slot="canvas-comments" className={cn("@container", className)} onKeyDown={onKeyDown}>
      <div className="flex flex-col gap-4 @3xl:flex-row @3xl:items-start">
        <div
          ref={stage}
          onClick={(e) => {
            if (e.target instanceof Element && e.target.closest("[data-pin],[data-pin-card]")) return;
            if (adding) {
              const r = e.currentTarget.getBoundingClientRect();
              onAdd?.((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
            } else select(null);
          }}
          className={cn("relative min-w-0 flex-1 overflow-hidden rounded-2xl ring-1 ring-foreground/10", adding && "cursor-crosshair")}
        >
          {children}
          {pins.map((p, i) => {
            const on = p.id === active;
            return (
              <button
                key={p.id}
                type="button"
                data-pin={p.id}
                aria-pressed={on}
                aria-label={`Comment ${i + 1} of ${pins.length}, ${p.author.name}`}
                onClick={() => select(on ? null : p.id)}
                style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
                className={cn(
                  "absolute z-10 flex size-7 -translate-y-full items-center justify-center rounded-full rounded-bl-[3px] text-[12px] font-semibold tabular-nums shadow-sm ring-2 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) outline-none focus-visible:ring-ring motion-reduce:transition-none",
                  on ? "bg-foreground text-background ring-background" : p.resolved ? "bg-background text-muted-foreground ring-foreground/30" : "bg-primary text-primary-foreground ring-background hover:bg-primary/90",
                )}
              >
                {i + 1}
              </button>
            );
          })}
          {open && (
            <div ref={cardEl} data-pin-card="" role="dialog" aria-label={`Comment ${index + 1} of ${pins.length}, ${open.author.name}`} style={cardPos(open)} className="absolute z-20 rounded-xl bg-popover shadow-lg ring-1 ring-foreground/10">
              <div className="flex min-w-0 items-center gap-2 px-3 pt-2.5">
                <AuthorMark author={open.author} size="xs" />
                <AuthorName author={open.author} className="flex-1" />
                <span className="flex-none text-[12px] text-muted-foreground tabular-nums">
                  {index + 1} of {pins.length}
                </span>
              </div>
              <div className="px-3 pt-1 pb-3">
                {renderActive ? renderActive(open) : <CommentBody body={open.body} className="text-[13px]" />}
                <p className="mt-2 text-[11.5px] text-muted-foreground">J and K to move, Esc to close</p>
              </div>
            </div>
          )}
        </div>
        {list && (
          <section aria-label={`${pins.length} comments`} className="flex flex-col gap-1 rounded-2xl bg-card p-2 ring-1 ring-foreground/10 @3xl:w-72 @3xl:flex-none">
            <p className="px-2 pt-1 pb-1 text-[12px] font-medium text-muted-foreground">{pins.length} comments on this canvas</p>
            {pins.map((p, i) => {
              const on = p.id === active;
              return (
                <button key={p.id} type="button" aria-pressed={on} onClick={() => select(on ? null : p.id)} className={cn("flex items-start gap-2.5 rounded-lg px-2 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring", on ? "bg-muted" : "hover:bg-foreground/[0.03]")}>
                  <span aria-hidden="true" className={cn("mt-0.5 flex size-5 flex-none items-center justify-center rounded-full text-[11px] font-semibold tabular-nums", on ? "bg-foreground text-background" : p.resolved ? "text-muted-foreground ring-1 ring-foreground/20" : "bg-primary/12 text-primary")}>
                    {i + 1}
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="flex items-baseline gap-1.5">
                      <AuthorName author={p.author} />
                      {p.meta && <span className="flex-none text-[12px] text-muted-foreground">{p.meta}</span>}
                    </span>
                    <CommentBody body={p.body} className="line-clamp-2 text-[12.5px] leading-[18px] text-muted-foreground" />
                  </span>
                </button>
              );
            })}
          </section>
        )}
      </div>
    </div>
  );
}

export default CanvasComments;
