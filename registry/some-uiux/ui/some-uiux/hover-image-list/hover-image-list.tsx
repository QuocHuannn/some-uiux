"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */
/** @registry name="hover-image-list" type="ui" title="Hover Image List" description="An index of links set as large lines of type, where pointing at a line shows its picture: the picture trails the pointer with a little weight and rolls like a reel from one line to the next. Keyboard focus shows it beside the line; on touch and narrow screens each line carries its own thumbnail." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/hover-image-list at dae24ee. */

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, prefersReducedMotion, SPRING, type SpringHandle } from "@/lib/some-uiux/motion";

export interface HoverImageItem {
  id: string;
  title: string;
  href: string;
  /** The picture. It repeats what the line says, so it is hidden from screen readers. */
  image: string;
  /** The part to keep when cropped, as a CSS object-position. */
  focus?: string;
  /** A short line under the title. */
  note?: ReactNode;
  /** The far end of the line: a year, a place, a price. */
  meta?: ReactNode;
}

export interface HoverImageListProps {
  items: readonly HoverImageItem[];
  /** Names the list for screen readers. */
  label: string;
  /** `pointer` (default): the picture trails the pointer. `aside`: it stays at the end of the list, level with the line. */
  picture?: "pointer" | "aside";
  /** Width of the picture in px, never more than 40% of the list. Default 260. */
  imageWidth?: number;
  /** Shape of the picture, width over height. Default 4 / 3. */
  imageRatio?: number;
  /** A line was followed; call preventDefault for client-side routing. */
  onSelect?: (item: HoverImageItem, event: MouseEvent<HTMLAnchorElement>) => void;
  /** The line whose picture shows, or null. */
  onActiveChange?: (id: string | null) => void;
  className?: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(lo, hi), Math.max(lo, v));
/** Room between the pointer and the picture, so the line under the pointer stays readable. */
const GAP = 28;

/**
 * HoverImageList: all pictures sit in one column inside a small window, and the window's column rolls to the line you
 * point at. Two springs carry the window; its lean comes from their speed. Nothing renders while the pointer moves.
 */
export function HoverImageList({ items, label, picture = "pointer", imageWidth = 260, imageRatio = 4 / 3, onSelect, onActiveChange, className }: HoverImageListProps) {
  const [active, setActive] = useState<number | null>(null);
  // The reel keeps its place while the window fades out.
  const [last, setLast] = useState(0);
  if (active !== null && active !== last) setLast(active);

  const root = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const shown = useRef(false);
  // The line on show, ahead of the render: the pointer can move twice before React draws once.
  const now = useRef<number | null>(null);
  const springs = useRef<{ x: SpringHandle; y: SpringHandle } | null>(null);
  useEffect(() => {
    const paint = () => {
      const s = springs.current;
      if (!s || !pane.current) return;
      const lean = prefersReducedMotion() ? 0 : clamp(s.x.velocity / 260, -5, 5);
      pane.current.style.transform = `translate(${s.x.value.toFixed(2)}px, ${s.y.value.toFixed(2)}px) rotate(${lean.toFixed(2)}deg)`;
    };
    const config = { ...SPRING.glide, stiffness: 260, damping: 28 };
    springs.current = { x: createSpring(0, { config, onUpdate: paint, onRest: paint }), y: createSpring(0, { config, onUpdate: paint, onRest: paint }) };
    return () => {
      springs.current?.x.stop();
      springs.current?.y.stop();
      springs.current = null;
    };
  }, []);

  /** Sends the window to a point inside the list; the first time it is simply there. */
  const place = (x: number, y: number) => {
    const s = springs.current;
    const host = root.current;
    const el = pane.current;
    if (!s || !host || !el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const to = { x: clamp(x, 0, host.clientWidth - w), y: clamp(y - h / 2, -h * 0.25, host.clientHeight - h * 0.75) };
    if (!shown.current) {
      shown.current = true;
      s.x.jump(to.x);
      s.y.jump(to.y);
      return;
    }
    s.x.set(to.x);
    s.y.set(to.y);
  };
  const beside = (row: HTMLElement) => {
    const host = root.current;
    const el = pane.current;
    if (!host || !el) return;
    // The end of the line: the right, or the left in a right-to-left page.
    const inset = picture === "aside" ? 0 : host.clientWidth * 0.12;
    const x = getComputedStyle(host).direction === "rtl" ? inset : host.clientWidth - el.offsetWidth - inset;
    place(x, row.offsetTop + row.offsetHeight / 2);
  };
  const show = (i: number | null) => {
    if (i === now.current) return;
    now.current = i;
    if (i === null) shown.current = false;
    setActive(i);
    onActiveChange?.(i === null ? null : (items[i]?.id ?? null));
  };

  const follow = (e: PointerEvent<HTMLElement>, i: number) => {
    if (e.pointerType !== "mouse" || getComputedStyle(pane.current!).display === "none") return;
    const host = root.current!.getBoundingClientRect();
    if (picture === "aside" || prefersReducedMotion()) beside(e.currentTarget);
    else {
      // To the right of the pointer, or to its left when there is no room.
      const x = e.clientX - host.left;
      const w = pane.current!.offsetWidth;
      place(x + GAP + w <= host.width ? x + GAP : x - GAP - w, e.clientY - host.top);
    }
    show(i);
  };

  return (
    <div className="@container w-full">
      <div
        ref={root}
        className={cn("relative", className)}
        style={{ "--su-pic-w": `min(${imageWidth}px, 40cqw)`, "--su-pic-r": imageRatio } as CSSProperties}
        onPointerLeave={() => show(null)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && show(null)}
      >
        <ul aria-label={label} className="group/list">
          {items.map((item, i) => (
            <li key={item.id} className="border-b border-border first:border-t">
              <a
                href={item.href}
                data-active={i === active || undefined}
                onClick={(e) => onSelect?.(item, e)}
                onPointerMove={(e) => follow(e, i)}
                onFocus={(e) => {
                  if (!e.currentTarget.matches(":focus-visible")) return;
                  beside(e.currentTarget);
                  show(i);
                }}
                className={cn(
                  "flex min-h-14 items-center gap-4 rounded-md px-2 py-3.5 transition-colors duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none @lg:py-4",
                  active !== null && i !== active ? "text-muted-foreground" : "text-foreground",
                  focusRing,
                )}
              >
                {/* Touch and narrow lists: the picture is part of the line. */}
                <img src={item.image} alt="" loading="lazy" draggable={false} style={{ objectPosition: item.focus }} className="hidden aspect-(--su-pic-r) w-20 flex-none rounded-md bg-muted object-cover @max-lg:block [@media(hover:none)]:block" />
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="text-[19px] leading-6 font-medium tracking-[-0.01em] text-balance @lg:text-[26px] @lg:leading-8">{item.title}</span>
                  {item.note ? <span className="text-[13px] leading-5 text-pretty text-muted-foreground">{item.note}</span> : null}
                </span>
                {item.meta ? <span className="flex-none text-[13px] leading-5 text-muted-foreground tabular-nums">{item.meta}</span> : null}
              </a>
            </li>
          ))}
        </ul>
        <div
          ref={pane}
          aria-hidden="true"
          data-su-hover-pane=""
          className="pointer-events-none absolute top-0 left-0 z-10 aspect-(--su-pic-r) w-(--su-pic-w) @max-lg:hidden [@media(hover:none)]:hidden"
        >
          <div className={cn("size-full overflow-hidden rounded-lg bg-muted shadow-[0_18px_40px_-18px_rgb(0_0_0/0.5)] transition-[opacity,scale] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", active === null ? "scale-95 opacity-0" : "scale-100 opacity-100")}>
            {/* The reel: one picture per line, rolled to the one that shows. It only rolls while the window is up. */}
            <div className={cn("size-full", active !== null && "transition-[translate] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none")} style={{ translate: `0 ${-(active ?? last) * 100}%` }}>
              {items.map((item) => (
                <img key={item.id} src={item.image} alt="" loading="lazy" draggable={false} style={{ objectPosition: item.focus }} className="block size-full object-cover" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HoverImageList;
