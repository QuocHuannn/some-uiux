"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */

/**
 * FolderStack: a folder with its photos showing over its edge. Point at it (mouse) or press it and the frosted front
 * falls open while the photos lift and spread like a hand of cards; point at or focus a photo and it lifts while its neighbours make
 * room. Pressing a photo flies it out of the hand into a preview over the stage, and closing flies it back. Every pose
 * is a CSS transform in units of the folder width, eased with spring curves, so a pose changed mid-flight turns from
 * where the cards are and the whole thing scales with its container.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { springEasing } from "@/lib/some-uiux/motion-utils";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface FolderStackItem {
  id: string;
  src: string;
  /** What the photo shows. */
  alt: string;
  /** Short name: names the photo's button and captions the preview. Default alt. */
  title?: string;
}

export interface FolderStackProps {
  items: readonly FolderStackItem[];
  /** Folder name under the folder; also names its button. */
  label: string;
  /** Controlled open state. */
  open?: boolean;
  /** First open state when uncontrolled. Default false. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** A mouse pointer over the folder opens it and moving away shuts it (not after a press). Touch and keys use presses. Default true. */
  openOnHover?: boolean;
  /** The photo now in the preview, or null when the preview closes. */
  onPreview?: (item: FolderStackItem | null) => void;
  /** Most photos in the hand. Default 5. */
  maxVisible?: number;
  /** Word after the count under the folder. Default "photos" ("photo" for one). */
  unit?: string;
  className?: string;
}

const FAN = springEasing({ stiffness: 320, damping: 21 });
const GLIDE = springEasing({ stiffness: 380, damping: 36 });
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A pose in folder widths: where photo `i` of `k` sits for the open state and the photo under the hand. */
function cardPose(i: number, k: number, open: boolean, hot: number | null) {
  const t = i - (k - 1) / 2;
  if (!open) return { x: t * 0.05, y: Math.abs(t) * 0.02, r: t * 2.5, s: 1 };
  const spread = k <= 3 ? 0.4 : 0.34;
  let x = t * spread;
  let y = -0.5 + t * t * 0.035;
  let s = 1;
  if (hot !== null) {
    if (i === hot) {
      y -= 0.07;
      s = 1.05;
    } else x += Math.sign(i - hot) * 0.06;
  }
  return { x, y, r: t * (k <= 3 ? 11 : 9), s };
}

const CLOSE = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", "aria-hidden": true, className: "size-4" } as const;

export function FolderStack({ items, label, open: openProp, defaultOpen = false, onOpenChange, openOnHover = true, onPreview, maxVisible = 5, unit, className }: FolderStackProps) {
  const [openState, setOpenState] = useState(defaultOpen);
  const open = openProp ?? openState;
  const [pinned, setPinned] = useState(false);
  const [hot, setHot] = useState<number | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const reduced = useReducedMotion();
  const uid = useId();
  const listId = `${uid}-files`;
  const titleId = `${uid}-title`;

  const shown = items.slice(0, Math.max(1, maxVisible));
  const k = shown.length;
  const word = unit ?? (items.length === 1 ? "photo" : "photos");

  const folderBtn = useRef<HTMLButtonElement>(null);
  const fileBtns = useRef<(HTMLButtonElement | null)[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const flight = useRef<Animation | null>(null);
  const returnTo = useRef<number | null>(null);
  const onPreviewRef = useRef(onPreview);
  useLayoutEffect(() => {
    onPreviewRef.current = onPreview;
  });

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOpenState(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  // A preview whose photo is gone (items shrank) stops rendering: report it and give focus to the folder.
  const previewItem = preview !== null ? shown[preview] : undefined;
  const lost = preview !== null && !previewItem;
  useEffect(() => {
    if (!lost) return;
    onPreviewRef.current?.(null);
    folderBtn.current?.focus({ preventScroll: true });
  }, [lost]);
  const hotIndex = hot !== null && hot < k ? hot : null;

  // The hand turns inert when the folder shuts (also when a controlled `open` drops): a photo holding focus hands it to
  // the folder button instead of losing it to the page.
  useLayoutEffect(() => {
    if (!open && listRef.current?.contains(document.activeElement)) folderBtn.current?.focus({ preventScroll: true });
  }, [open]);

  /** Where the photo's card is, relative to the preview panel, as a transform the panel can fly from. */
  const fromCard = (i: number) => {
    const card = fileBtns.current[i];
    const panel = panelRef.current;
    if (!card || !panel) return null;
    const c = card.getBoundingClientRect();
    const p = panel.getBoundingClientRect();
    if (!p.width) return null;
    const pose = cardPose(i, k, true, null);
    return `translate(${c.left + c.width / 2 - (p.left + p.width / 2)}px, ${c.top + c.height / 2 - (p.top + p.height / 2)}px) rotate(${pose.r}deg) scale(${card.offsetWidth / p.width})`;
  };

  // Fly the panel out of the card once it is in the layout.
  useLayoutEffect(() => {
    if (preview === null || closing || reduced) return;
    const from = fromCard(preview);
    const panel = panelRef.current;
    if (!from || !panel) return;
    flight.current?.cancel();
    flight.current = panel.animate([{ transform: from }, { transform: "none" }], { duration: FAN.ms, easing: GLIDE.css });
    // fromCard reads the layout; it only needs to run when a preview opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview, closing]);

  useEffect(() => {
    if (preview !== null && !closing) closeRef.current?.focus({ preventScroll: true });
  }, [preview, closing]);

  // Back to the photo once the list is no longer inert (after the render that closes the preview).
  useEffect(() => {
    if (preview !== null || returnTo.current === null) return;
    fileBtns.current[returnTo.current]?.focus({ preventScroll: true });
    returnTo.current = null;
  }, [preview]);

  useEffect(() => () => flight.current?.cancel(), []);

  const openPreview = (i: number) => {
    const item = shown[i];
    if (!item) return;
    setClosing(false);
    setPreview(i);
    onPreviewRef.current?.(item);
  };

  const closePreview = useCallback(() => {
    if (preview === null || closing) return;
    const i = preview;
    if (!shown[i]) return setPreview(null);
    const done = () => {
      returnTo.current = i;
      setPreview(null);
      setClosing(false);
    };
    onPreviewRef.current?.(null);
    const to = fromCard(i);
    const panel = panelRef.current;
    if (reduced || !to || !panel) return done();
    setClosing(true);
    flight.current?.cancel();
    const anim = panel.animate([{ transform: "none" }, { transform: to }], { duration: GLIDE.ms, easing: GLIDE.css, fill: "forwards" });
    flight.current = anim;
    anim.onfinish = done;
    // fromCard reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview, closing, reduced]);

  const toggleFolder = () => {
    if (open && !pinned && openOnHover) {
      // Opened by hover: a press pins it open instead of shutting it under the hand.
      setPinned(true);
      return;
    }
    const next = !open;
    setPinned(next);
    if (!next) setHot(null);
    setOpen(next);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      if (previewItem) {
        e.preventDefault();
        closePreview();
      } else if (open) {
        e.preventDefault();
        setPinned(false);
        setHot(null);
        setOpen(false);
        folderBtn.current?.focus({ preventScroll: true });
      }
      return;
    }
    if (previewItem) {
      // The preview is modal inside the stage: Tab stays on its close button.
      if (e.key === "Tab") {
        e.preventDefault();
        closeRef.current?.focus();
      }
      return;
    }
    const at = fileBtns.current.findIndex((b) => b === document.activeElement);
    if (at < 0) return;
    const to = e.key === "ArrowRight" ? at + 1 : e.key === "ArrowLeft" ? at - 1 : e.key === "Home" ? 0 : e.key === "End" ? k - 1 : null;
    if (to === null) return;
    e.preventDefault();
    fileBtns.current[clamp(to, 0, k - 1)]?.focus();
  };

  const hover = (inside: boolean) => {
    if (!openOnHover || pinned || previewItem) return;
    // Keys are working through the hand: the pointer drifting off must not shut it under them.
    if (!inside && listRef.current?.querySelector(":focus-visible")) return;
    if (!inside) setHot(null);
    if (inside !== open) setOpen(inside);
  };

  const order = (i: number) => Math.abs(i - (k - 1) / 2);
  const dur = reduced ? "0ms" : open ? `${FAN.ms}ms` : `${GLIDE.ms}ms`;
  const ease = open ? FAN.css : GLIDE.css;

  return (
    <div
      data-slot="folder-stack"
      data-open={open || undefined}
      onKeyDown={onKeyDown}
      className={cn("@container relative w-full overflow-x-clip [--su-fs-f:clamp(148px,42cqw,216px)]", className)}
    >
      <div className="relative h-(--folder-stack-height,380px) min-h-72 [perspective:1100px]">
        {/* Hover zone: the folder and, once open, the hand above it. */}
        <div
          className={cn("absolute bottom-0 left-1/2 w-[calc(var(--su-fs-f)*1.9)] max-w-full -translate-x-1/2", open ? "top-0" : "h-[calc(var(--su-fs-f)*0.76+64px)]")}
          onPointerEnter={(e) => e.pointerType === "mouse" && hover(true)}
          onPointerLeave={(e) => e.pointerType === "mouse" && hover(false)}
        >
          {/* First in the DOM so Tab goes from the folder into the hand. */}
          <button
            ref={folderBtn}
            type="button"
            aria-expanded={open}
            aria-controls={listId}
            aria-label={`${label}, ${items.length} ${word}`}
            onClick={toggleFolder}
            className={cn("absolute bottom-0 left-1/2 z-40 flex w-[calc(var(--su-fs-f)*1.06)] -translate-x-1/2 flex-col items-center justify-end rounded-xl pb-2", open ? "h-[calc(var(--su-fs-f)*0.3+64px)]" : "h-[calc(var(--su-fs-f)*0.48+64px)]", focusRing)}
          >
            <span className="max-w-full truncate text-sm font-medium text-foreground">{label}</span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {items.length} {word}
            </span>
          </button>
          <div className="absolute bottom-16 left-1/2 aspect-[10/7] w-(--su-fs-f) -translate-x-1/2 [transform-style:preserve-3d]">
            {/* Back of the folder with its tab. */}
            <div aria-hidden className="absolute top-0 left-0 h-[16%] w-[40%] rounded-t-lg border border-b-0 border-border bg-[color-mix(in_oklab,var(--muted-foreground)_30%,var(--muted))]" />
            <div aria-hidden className="absolute inset-x-0 top-[9%] bottom-0 rounded-xl rounded-tl-none border border-border bg-[color-mix(in_oklab,var(--muted-foreground)_30%,var(--muted))] shadow-sm" />

            <ul ref={listRef} id={listId} aria-label={`${label}, photos`} inert={!open || !!previewItem} className="absolute inset-0">
              {shown.map((it, i) => {
                const p = cardPose(i, k, open, hotIndex);
                const style: CSSProperties = {
                  transform: `translate(calc(var(--su-fs-f) * ${p.x.toFixed(4)}), calc(var(--su-fs-f) * ${p.y.toFixed(4)})) rotate(${p.r}deg) scale(${p.s})`,
                  transitionDuration: dur,
                  transitionTimingFunction: ease,
                  transitionDelay: open && !reduced && hotIndex === null ? `${Math.round(order(i)) * 35}ms` : "0ms",
                  zIndex: hotIndex === i ? 20 : 10 - Math.round(order(i)),
                };
                return (
                  <li key={it.id} style={style} className="absolute bottom-[6%] left-1/2 -ml-[25%] w-1/2 origin-bottom transition-transform will-change-transform">
                    <button
                      ref={(el) => {
                        fileBtns.current[i] = el;
                      }}
                      type="button"
                      aria-label={`Preview ${it.title ?? it.alt}`}
                      onClick={() => openPreview(i)}
                      onPointerEnter={(e) => e.pointerType === "mouse" && open && setHot(i)}
                      onPointerLeave={(e) => e.pointerType === "mouse" && setHot((h) => (h === i ? null : h))}
                      onFocus={() => setHot(i)}
                      onBlur={() => setHot((h) => (h === i ? null : h))}
                      className={cn(
                        "block aspect-[4/5] w-full overflow-hidden rounded-lg border-2 border-background bg-muted shadow-[0_10px_24px_-12px_rgb(0_0_0/0.45)] transition-opacity duration-(--su-dur-fast)",
                        preview === i && "opacity-0",
                        focusRing,
                      )}
                    >
                      <img src={it.src} alt="" draggable={false} decoding="async" className="size-full object-cover" />
                    </button>
                  </li>
                );
              })}
            </ul>

            {/* Frosted front that falls open toward you. */}
            <div
              aria-hidden
              style={{ transform: open ? "rotateX(-42deg) translateY(4%)" : "none", transitionDuration: dur, transitionTimingFunction: ease }}
              className="pointer-events-none absolute inset-x-[-3%] bottom-0 z-30 h-[68%] origin-bottom rounded-xl border border-white/50 bg-background/55 shadow-[0_8px_22px_-10px_rgb(0_0_0/0.35)] backdrop-blur-md transition-transform dark:border-white/10 dark:bg-background/60"
            />
          </div>

        </div>

        {previewItem && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-4">
            <div
              aria-hidden
              onClick={closePreview}
              className={cn("absolute inset-0 rounded-2xl bg-background/60 backdrop-blur-sm motion-safe:animate-[su-folder-stack-scrim_var(--su-dur,180ms)_ease-out_both]", closing && "opacity-0 transition-opacity duration-(--su-dur)")}
            />
            <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={titleId} className="relative flex max-h-full w-[min(100%,calc((var(--folder-stack-height,380px)-96px)*0.8))] flex-col">
              <div className="relative aspect-[4/5] min-h-0 overflow-hidden rounded-xl border-2 border-background bg-muted shadow-2xl">
                <img src={previewItem.src} alt={previewItem.alt} draggable={false} decoding="async" className="size-full object-cover" />
                <button
                  ref={closeRef}
                  type="button"
                  aria-label="Close preview"
                  onClick={closePreview}
                  className={cn("absolute top-2 right-2 inline-flex size-8 items-center justify-center rounded-full bg-background/85 text-foreground shadow-sm backdrop-blur-md hover:bg-background", focusRing)}
                >
                  <svg {...CLOSE}>
                    <path d="m4 4 8 8M12 4l-8 8" />
                  </svg>
                </button>
              </div>
              <p id={titleId} className={cn("mt-2 truncate text-center text-sm font-medium text-foreground transition-opacity duration-(--su-dur-fast)", closing && "opacity-0")}>
                {previewItem.title ?? previewItem.alt}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
