"use client";
/** @registry name="media-between-text" type="ui" title="Media Between Text" description="A line of text whose words part to let an image or a muted video open up between them, on hover and focus, when the line comes into view, or on your cue. The line is laid out open from the start, so nothing around it moves: only the words slide and the picture unclips. Reduced motion shows it open and still." */
/* Adapted from danielpetho/fancy (MIT, © 2024 Daniel Petho) src/fancy/components/blocks/media-between-text.tsx @adde0de. */

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface MediaBetweenTextProps {
  /** The words before the media. */
  before: string;
  /** The words after the media. */
  after: string;
  /** Image or video URL. */
  src: string;
  /** What `src` is. Default: "video" for .mp4, .webm, .mov and .m4v, else "image". */
  type?: "image" | "video";
  /** A still for the video: shown before it loads and under reduced motion. */
  poster?: string;
  /** Describes the media for screen readers. Default "" (decorative): they hear only the words. */
  alt?: string;
  /** Element to render. Default "p". */
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";
  /**
   * When the media opens. "hover" (default): while the pointer is over the line or focus is on it (or on the link or
   * button around it); screens without hover open it when it comes into view. "view": once, when the line is mostly
   * in view. "manual": follows `open`.
   */
  trigger?: "hover" | "view" | "manual";
  /** Open state for trigger="manual". */
  open?: boolean;
  /** Ms the words take to part. Default 600. */
  duration?: number;
  /** Classes for the media box: its size and radius, in em so it follows the type. Default h-[0.8em] w-[1.6em]. */
  mediaClassName?: string;
  className?: string;
  style?: CSSProperties;
}

const VIDEO = /\.(mp4|webm|mov|m4v)(\?|#|$)/i;

/**
 * The control the hover trigger listens on: the link or button the line sits in. Not any [tabindex]: a dialog's content
 * or a scroll area is focusable too, and hovering anywhere in it would open the media.
 */
const HOVER_HOST = "a[href], button, label, summary, [role='button'], [role='link'], [role='menuitem'], [role='tab']";

const CSS = `
[data-su-mbt] [data-su-mbt-word] { transform: translateX(var(--su-mbt-dx, 0px)); transition: transform var(--su-mbt-dur) var(--su-ease-out, cubic-bezier(.22,1,.36,1)); }
[data-su-mbt] [data-su-mbt-media] { clip-path: inset(0 50% 0 50%); transition: clip-path var(--su-mbt-dur) var(--su-ease-out, cubic-bezier(.22,1,.36,1)); }
[data-su-mbt] [data-su-mbt-media] > * { transform: scale(1.18); transition: transform calc(var(--su-mbt-dur) * 1.4) var(--su-ease-out, cubic-bezier(.22,1,.36,1)); }
[data-su-mbt][data-open="true"] [data-su-mbt-word] { transform: none; }
[data-su-mbt][data-open="true"] [data-su-mbt-media] { clip-path: inset(0 0 0 0); }
[data-su-mbt][data-open="true"] [data-su-mbt-media] > * { transform: none; }
@media (prefers-reduced-motion: reduce) { [data-su-mbt] [data-su-mbt-word], [data-su-mbt] [data-su-mbt-media], [data-su-mbt] [data-su-mbt-media] > * { transition: none; } }
@media (forced-colors: active) { [data-su-mbt][data-open="true"] [data-su-mbt-media] { outline: 1px solid CanvasText; } }
`;

/**
 * Two runs of words with a picture between them. The line is always laid out with the media at full size, so opening
 * it never moves the text around it: while closed, the words beside the media are slid together over it by
 * transform (measured from the open layout, only when they share its line), and the media is clipped to nothing at
 * its centre. Opening slides the words back and unclips the media. A video plays only while open, on screen and in
 * a visible tab, and never under reduced motion, which shows the line open and still. Screen readers hear the words
 * once as plain text (plus `alt` when given).
 */
export function MediaBetweenText({ before, after, src, type, poster, alt = "", as: Tag = "p", trigger = "hover", open: openProp, duration = 600, mediaClassName, className, style }: MediaBetweenTextProps) {
  const root = useRef<HTMLElement>(null);
  const first = useRef<HTMLSpanElement>(null);
  const media = useRef<HTMLSpanElement>(null);
  const second = useRef<HTMLSpanElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const { live, reduced } = useLive(root);
  const isVideo = type ? type === "video" : VIDEO.test(src);
  const [hovered, setHovered] = useState(false);
  const [seen, setSeen] = useState(false);
  const [noHover, setNoHover] = useState(false);
  const mode = trigger === "hover" && noHover ? "view" : trigger;
  const open = reduced || (mode === "manual" ? Boolean(openProp) : mode === "view" ? seen : hovered);

  useEffect(() => {
    const mq = matchMedia("(hover: none)");
    const read = () => setNoHover(mq.matches);
    read();
    mq.addEventListener("change", read);
    return () => mq.removeEventListener("change", read);
  }, []);

  // Where each run of words sits while closed: slid toward the media's centre, a word space apart, when it shares the media's line.
  useLayoutEffect(() => {
    const el = root.current;
    const m = media.current;
    if (!el || !m) return;
    const measure = () => {
      const mx = m.offsetLeft + m.offsetWidth / 2;
      const my = m.offsetTop + m.offsetHeight / 2;
      const space = (parseFloat(getComputedStyle(el).fontSize) || 16) * 0.28;
      for (const w of [first.current, second.current]) {
        if (!w) continue;
        const wy = w.offsetTop + w.offsetHeight / 2;
        // A run that wrapped onto another line stays put.
        if (!w.offsetWidth || Math.abs(wy - my) > m.offsetHeight) {
          w.style.setProperty("--su-mbt-dx", "0px");
          continue;
        }
        const leftOf = w.offsetLeft + w.offsetWidth / 2 < mx;
        const dx = leftOf ? mx - space / 2 - (w.offsetLeft + w.offsetWidth) : mx + space / 2 - w.offsetLeft;
        w.style.setProperty("--su-mbt-dx", `${dx.toFixed(2)}px`);
      }
    };
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    let gone = false;
    document.fonts?.ready.then(() => !gone && measure()).catch(() => {});
    return () => {
      gone = true;
      ro?.disconnect();
    };
  }, [before, after]);

  // Hover and focus: the line itself, or the link or button it sits in.
  useEffect(() => {
    const el = root.current;
    if (!el || mode !== "hover") return;
    const host = (el.closest(HOVER_HOST) as HTMLElement | null) ?? el;
    let pointer = false;
    let focus = false;
    const sync = () => setHovered(pointer || focus);
    const enter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointer = true;
      sync();
    };
    const leave = () => {
      pointer = false;
      sync();
    };
    const focusIn = () => {
      focus = true;
      sync();
    };
    const focusOut = (e: FocusEvent) => {
      if (host.contains(e.relatedTarget as Node | null)) return;
      focus = false;
      sync();
    };
    host.addEventListener("pointerenter", enter);
    host.addEventListener("pointerleave", leave);
    host.addEventListener("focusin", focusIn);
    host.addEventListener("focusout", focusOut);
    focus = host.matches(":focus-within");
    sync();
    return () => {
      host.removeEventListener("pointerenter", enter);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("focusin", focusIn);
      host.removeEventListener("focusout", focusOut);
    };
  }, [mode]);

  // In view: opens once, when most of the line is visible.
  useEffect(() => {
    const el = root.current;
    if (!el || mode !== "view" || seen || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setSeen(true), { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, [mode, seen]);

  // A video plays only while open, on screen and in a visible tab (live is false under reduced motion).
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (open && live) v.play().catch(() => {});
    else v.pause();
  }, [open, live, src]);

  return (
    <Tag
      ref={root as never}
      data-su-mbt=""
      data-open={open}
      className={cn("relative", className)}
      style={{ ...style, "--su-mbt-dur": `${Math.max(0, duration)}ms` } as CSSProperties}
    >
      <style href="su-media-between-text" precedence="default">
        {CSS}
      </style>
      <span className="sr-only select-none">
        {before} {alt && <span role="img" aria-label={alt} />} {after}
      </span>
      <span aria-hidden="true">
        <span ref={first} data-su-mbt-word="" className="inline-block">
          {before}
        </span>
        <span ref={media} data-su-mbt-media="" className={cn("relative mx-[0.14em] inline-block h-[0.8em] w-[1.6em] overflow-hidden rounded-[0.16em] bg-muted align-[-0.06em]", mediaClassName)}>
          {isVideo ? (
            <video ref={video} src={src} poster={poster} muted loop playsInline preload="metadata" className="absolute inset-0 size-full object-cover" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
          )}
        </span>
        <span ref={second} data-su-mbt-word="" className="inline-block">
          {after}
        </span>
      </span>
    </Tag>
  );
}

export default MediaBetweenText;
