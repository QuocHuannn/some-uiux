"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */
/** @registry name="photo-reflow" type="ui" title="Photo Reflow" description="A small set of photos in one frame that rearranges instead of opening a viewer: switch between a mosaic, a feature with a strip and an even row, press any photo to give it the large place, press the large one to fill the frame. Photos glide and re-crop without stretching." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/photo-reflow at dae24ee. */

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, MotionStyle, prefersReducedMotion, SwapText } from "@/lib/some-uiux/motion";
import { SegmentedControl } from "../segmented-control";
import { coverIn, mixBox, reflowBoxes, sameBox, type Box, type ReflowLayout } from "./photo-reflow-utils";

export { reflowBoxes, type ReflowLayout } from "./photo-reflow-utils";

export interface ReflowPhoto {
  id: string;
  src: string;
  /** What the photo shows; names its button. */
  alt: string;
  /** The file's own size, so a photo can re-crop while it moves without a jump. */
  width: number;
  height: number;
  /** Shown under the frame while this photo has the large place. Default: the alt text. */
  caption?: string;
  /** The part to keep when cropped, in percent from the left and the top. Default [50, 50]. */
  focus?: readonly [number, number];
}

export interface PhotoReflowProps {
  /** Two to eight photos. */
  photos: readonly ReflowPhoto[];
  /** Names the set for screen readers. */
  label: string;
  layout?: ReflowLayout;
  defaultLayout?: ReflowLayout;
  onLayoutChange?: (layout: ReflowLayout) => void;
  /** The photo in the large place. */
  lead?: string;
  defaultLead?: string;
  onLeadChange?: (id: string) => void;
  /** The layout switch above the frame. Turn it off to drive `layout` yourself. Default true. */
  controls?: boolean;
  /** The caption line under the frame. Default true. */
  captions?: boolean;
  /** Classes for the frame: its shape and corner size, e.g. "aspect-[2/1]". */
  frameClassName?: string;
  className?: string;
}

const LAYOUTS: { value: ReflowLayout; label: string }[] = [
  { value: "mosaic", label: "Mosaic" },
  { value: "feature", label: "Feature" },
  { value: "row", label: "Row" },
];

/** A box in fractions of the frame as CSS custom properties, one set for wide frames and one for narrow ones. */
const boxVars = (wide: Box, narrow: Box) =>
  ({ "--su-x": wide.x, "--su-y": wide.y, "--su-w": wide.w, "--su-h": wide.h, "--su-nx": narrow.x, "--su-ny": narrow.y, "--su-nw": narrow.w, "--su-nh": narrow.h }) as CSSProperties;

// The frame is treated as one gap larger each way, so every box owns the gap to its right and below it.
const PLACE = cn(
  "start-[calc(var(--su-nx)*(100%+var(--su-gap)))] top-[calc(var(--su-ny)*(100%+var(--su-gap)))] h-[calc(var(--su-nh)*(100%+var(--su-gap))-var(--su-gap))] w-[calc(var(--su-nw)*(100%+var(--su-gap))-var(--su-gap))]",
  "@lg:start-[calc(var(--su-x)*(100%+var(--su-gap)))] @lg:top-[calc(var(--su-y)*(100%+var(--su-gap)))] @lg:h-[calc(var(--su-h)*(100%+var(--su-gap))-var(--su-gap))] @lg:w-[calc(var(--su-w)*(100%+var(--su-gap))-var(--su-gap))]",
);

interface Glide {
  /** After a commit or a resize: glide whatever moved. */
  commit(root: HTMLElement): void;
  stop(): void;
}

/**
 * The glide: remembers where every photo is, and after a commit that moved them draws each from its old box to the new
 * one. The button takes its new place at once (so presses and focus are right); only its picture is drawn on the way,
 * with a transform for place and size and a clip for the crop. Once landed the picture goes back to plain object-fit.
 */
function createGlide(tiles: Map<string, HTMLButtonElement>, photos: RefObject<Map<string, ReflowPhoto>>): Glide {
  let boxes = new Map<string, Box>();
  let flight = new Map<string, { from: Box; to: Box }>();
  let frame = { w: 0, h: 0 };
  let radius = 10;
  const picture = (id: string) => tiles.get(id)?.querySelector("img");

  const draw = (t: number) => {
    for (const [id, { from, to }] of flight) {
      const img = picture(id);
      const photo = photos.current.get(id);
      if (!img || !photo) continue;
      const now = mixBox(from, to, t);
      const fit = coverIn(photo, now);
      const k = fit.w / coverIn(photo, to).w;
      img.style.transform = `translate(${now.x - to.x + fit.x}px, ${now.y - to.y + fit.y}px) scale(${k})`;
      img.style.clipPath = `inset(${-fit.y / k}px ${(fit.w + fit.x - now.w) / k}px ${(fit.h + fit.y - now.h) / k}px ${-fit.x / k}px round ${radius / k}px)`;
    }
  };
  const land = () => {
    for (const id of flight.keys()) {
      const el = tiles.get(id);
      const img = picture(id);
      if (el) el.style.overflow = el.style.zIndex = el.style.background = "";
      if (img) img.style.cssText = `object-position:${img.style.objectPosition}`;
    }
    flight = new Map();
  };
  const spring = createSpring(1, { onUpdate: draw, onRest: land });

  return {
    commit(root: HTMLElement) {
      const t = spring.running ? spring.value : 1;
      const next = new Map<string, Box>();
      for (const [id, el] of tiles) next.set(id, { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
      const resized = frame.w !== root.clientWidth || frame.h !== root.clientHeight;
      frame = { w: root.clientWidth, h: root.clientHeight };
      if (!resized && next.size === boxes.size && [...next].every(([id, b]) => sameBox(b, boxes.get(id)))) return;

      const moves = new Map<string, { from: Box; to: Box }>();
      for (const [id, to] of next) {
        const f = flight.get(id);
        const from = f ? mixBox(f.from, f.to, t) : boxes.get(id);
        if (from && !sameBox(from, to)) moves.set(id, { from, to });
      }
      boxes = next;
      land();
      // A resize is not a move: the boxes follow the frame, so nothing glides.
      if (resized || !moves.size || prefersReducedMotion()) return spring.stop();
      radius = parseFloat(getComputedStyle(root).getPropertyValue("--su-tile-r")) || 0;
      flight = moves;
      for (const [id, { from, to }] of moves) {
        const el = tiles.get(id);
        const img = picture(id);
        const photo = photos.current.get(id);
        if (!el || !img || !photo) continue;
        const rest = coverIn(photo, to);
        el.style.overflow = "visible";
        // No empty plate where the picture has yet to arrive.
        el.style.background = "none";
        // Whatever grows passes over whatever shrinks.
        el.style.zIndex = to.w * to.h > from.w * from.h ? "2" : "1";
        Object.assign(img.style, { position: "absolute", left: "0", top: "0", width: `${rest.w}px`, height: `${rest.h}px`, maxWidth: "none", transformOrigin: "0 0", willChange: "transform" });
      }
      spring.jump(0);
      spring.set(1);
    },
    stop() {
      spring.stop();
      land();
    },
  };
}

/**
 * PhotoReflow: the same photos in a new arrangement. Each photo is drawn from its box to its new one by moving and
 * scaling the picture and cutting it to the box on the way, so it re-crops like a real print being reframed and never
 * stretches. A change in mid-flight starts from where each photo is drawn.
 */
export function PhotoReflow({ photos, label, layout: layoutProp, defaultLayout = "mosaic", onLayoutChange, lead: leadProp, defaultLead, onLeadChange, controls = true, captions = true, frameClassName, className }: PhotoReflowProps) {
  const [ownLayout, setOwnLayout] = useState(defaultLayout);
  const [ownLead, setOwnLead] = useState(defaultLead);
  const [solo, setSolo] = useState(false);
  const [said, setSaid] = useState("");
  const layout = layoutProp ?? ownLayout;
  const leadId = leadProp ?? ownLead;
  const at = Math.max(0, photos.findIndex((p) => p.id === leadId));
  const lead = photos[at];

  const frame = useRef<HTMLDivElement>(null);
  const tiles = useRef(new Map<string, HTMLButtonElement>());
  const byId = useRef(new Map<string, ReflowPhoto>());
  const glide = useRef<Glide | null>(null);
  useLayoutEffect(() => {
    byId.current = new Map(photos.map((p) => [p.id, p]));
    glide.current ??= createGlide(tiles.current, byId);
    if (frame.current) glide.current.commit(frame.current);
  });
  // A resize without a render still has to refresh the remembered boxes, or the next change would glide from old ones.
  useEffect(() => {
    const root = frame.current;
    if (!root) return;
    const ro = new ResizeObserver(() => glide.current?.commit(root));
    ro.observe(root);
    return () => {
      ro.disconnect();
      glide.current?.stop();
    };
  }, []);

  const pickLayout = (next: ReflowLayout) => {
    setSolo(false);
    if (layoutProp === undefined) setOwnLayout(next);
    onLayoutChange?.(next);
    setSaid(`${LAYOUTS.find((l) => l.value === next)?.label ?? next} layout`);
  };
  const press = (photo: ReflowPhoto) => {
    if (photo.id === lead?.id) {
      setSolo(!solo);
      setSaid(solo ? `Back to all ${photos.length} photos` : `${photo.alt}, filling the frame`);
      return;
    }
    if (leadProp === undefined) setOwnLead(photo.id);
    onLeadChange?.(photo.id);
    setSaid(`${photo.alt}, large`);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !solo) return;
    e.stopPropagation();
    setSolo(false);
    setSaid(`Back to all ${photos.length} photos`);
  };

  const wide = reflowBoxes(photos.length, layout, at);
  const narrow = reflowBoxes(photos.length, layout, at, true);
  const full = { x: 0, y: 0, w: 1, h: 1 };

  return (
    <div className={cn("@container grid w-full gap-3", className)} onKeyDown={onKeyDown}>
      <MotionStyle />
      {controls ? <SegmentedControl aria-label={`${label}: layout`} size="sm" className="justify-self-start" options={LAYOUTS} value={layout} onValueChange={(v) => pickLayout(v as ReflowLayout)} /> : null}
      <div ref={frame} role="group" aria-label={label} data-su-photo-reflow={layout} className={cn("relative isolate aspect-[4/5] w-full [--su-gap:6px] [--su-tile-r:10px] @lg:aspect-[16/9] @lg:[--su-gap:8px]", frameClassName)}>
        {photos.map((photo, i) => {
          const isLead = i === at;
          const behind = solo && !isLead;
          return (
            <button
              key={photo.id}
              ref={(el) => {
                if (el) tiles.current.set(photo.id, el);
                else tiles.current.delete(photo.id);
              }}
              type="button"
              aria-label={photo.alt}
              aria-pressed={isLead}
              aria-expanded={isLead ? solo : undefined}
              inert={behind || undefined}
              data-behind={behind || undefined}
              onClick={() => press(photo)}
              style={boxVars(isLead && solo ? full : wide[i]!, isLead && solo ? full : narrow[i]!)}
              className={cn(
                "group/tile absolute block overflow-hidden rounded-(--su-tile-r) bg-muted transition-opacity duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none",
                PLACE,
                isLead ? (solo ? "z-[3] cursor-zoom-out" : "cursor-zoom-in") : "cursor-pointer",
                // Covered by the full photo: gone once it has grown over them.
                behind && "opacity-0",
                focusRing,
                "focus-visible:z-[4]",
              )}
            >
              <img src={photo.src} alt="" width={photo.width} height={photo.height} draggable={false} style={{ objectPosition: `${photo.focus?.[0] ?? 50}% ${photo.focus?.[1] ?? 50}%` }} className="size-full object-cover select-none" />
              {/* A light veil says the small ones can be pressed. */}
              {!isLead ? <span aria-hidden="true" className="absolute inset-0 rounded-[inherit] bg-background/0 transition-colors duration-(--su-dur) group-hover/tile:bg-background/15 motion-reduce:transition-none" /> : null}
            </button>
          );
        })}
      </div>
      {captions && lead ? (
        <p className="flex items-baseline justify-between gap-4 text-[13px] leading-5 text-muted-foreground">
          <SwapText value={lead.id} className="min-w-0 text-foreground">
            {lead.caption ?? lead.alt}
          </SwapText>
          <bdi className="flex-none tabular-nums">
            {at + 1} of {photos.length}
          </bdi>
        </p>
      ) : null}
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}

export default PhotoReflow;
