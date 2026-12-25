"use client";
/** @registry name="reveal-group" type="ui" title="Reveal Group" description="A wrapper that fades, slides, scales or blurs its children in, one after another, when it scrolls into view, once or every time. IntersectionObserver plus CSS transitions (no animation library); focus inside shows an item at once; reduced motion and browsers without IntersectionObserver show everything immediately." */

// Adapted from ibelick/motion-primitives (MIT, © 2024 ibelick) components/core/in-view.tsx and
// components/core/animated-group.tsx @120f64f.

/**
 * RevealGroup wraps each child in an item element and gives it its index. One IntersectionObserver on the group flips
 * data-shown; CSS does the rest: every item transitions from its preset's hidden state (opacity 0 plus a transform or
 * a blur) to rest, delayed by its index times `stagger`. Upstream used motion variants with springs; here the presets
 * are plain transitions on transform, opacity and filter with the kit's ease-out, so nothing runs after the reveal and
 * the group costs no frames. The stagger counts at most ten items, so long lists do not keep people waiting. Focus
 * inside a hidden item shows it at once (a keyboard user never tabs into something invisible). Before hydration the
 * items render hidden (like upstream), except without JavaScript, where a noscript style shows them.
 */
import { Children, isValidElement, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";

export type RevealPreset = "fade" | "slide" | "scale" | "blur" | "blur-slide" | "zoom";

export interface RevealGroupProps {
  children: ReactNode;
  /** How each item enters. Default "slide" (fade and rise 16px). */
  preset?: RevealPreset;
  /** Ms between one item and the next. Default 80. */
  stagger?: number;
  /** Ms of each item's transition. Default 600. */
  duration?: number;
  /** Ms before the first item starts. Default 0. */
  delay?: number;
  /** Reveal once (default), or hide again when the group leaves the view and replay on the way back. */
  once?: boolean;
  /** How much of the group must be visible to start, 0 to 1. Default 0.15. */
  amount?: number;
  /** Shrinks or grows the view the group must enter, like IntersectionObserver's rootMargin. Default "0px 0px -8% 0px". */
  rootMargin?: string;
  /** Group element. Use "ul" or "ol" with itemAs "li" for a list. Default "div". */
  as?: "div" | "section" | "ul" | "ol";
  /** Element wrapped around each child. Default "div". */
  itemAs?: "div" | "li";
  className?: string;
  itemClassName?: string;
}

const STYLE = `
[data-su-reveal] > [data-su-reveal-item] {
  transition-property: opacity, transform, filter;
  transition-duration: var(--su-reveal-ms);
  transition-timing-function: var(--su-ease-out, cubic-bezier(.22,1,.36,1));
  transition-delay: calc(var(--su-reveal-delay) + min(var(--i), 10) * var(--su-reveal-stagger));
}
[data-su-reveal][data-shown="false"] > [data-su-reveal-item] { opacity: 0; transition-delay: 0ms; transition-duration: 0ms; }
[data-su-reveal="slide"][data-shown="false"] > [data-su-reveal-item] { transform: translateY(16px); }
[data-su-reveal="scale"][data-shown="false"] > [data-su-reveal-item] { transform: scale(.94); }
[data-su-reveal="zoom"][data-shown="false"] > [data-su-reveal-item] { transform: scale(.8); }
[data-su-reveal="blur"][data-shown="false"] > [data-su-reveal-item] { filter: blur(8px); }
[data-su-reveal="blur-slide"][data-shown="false"] > [data-su-reveal-item] { filter: blur(8px); transform: translateY(16px); }
[data-su-reveal][data-shown="false"] > [data-su-reveal-item]:focus-within { opacity: 1; transform: none; filter: none; }
@media (prefers-reduced-motion: reduce) {
  [data-su-reveal] > [data-su-reveal-item] { opacity: 1 !important; transform: none !important; filter: none !important; transition: none !important; }
}
`;

const never = () => () => {};
const canObserve = () => typeof IntersectionObserver !== "undefined";

const NOSCRIPT = "[data-su-reveal] > [data-su-reveal-item] { opacity: 1 !important; transform: none !important; filter: none !important; }";

/**
 * Reveals its children with a stagger as the group scrolls into view: cards in a grid, rows of a list, the blocks of
 * a landing section. Each child is wrapped in an item element (style it with itemClassName; in a grid the items are
 * the cells). Content is in the page from the start: only its look waits for the reveal.
 */
export function RevealGroup({
  children,
  preset = "slide",
  stagger = 80,
  duration = 600,
  delay = 0,
  once = true,
  amount = 0.15,
  rootMargin = "0px 0px -8% 0px",
  as: Tag = "div",
  itemAs: Item = "div",
  className,
  itemClassName,
}: RevealGroupProps) {
  const root = useRef<HTMLElement | null>(null);
  const [seen, setShown] = useState(false);
  // Without IntersectionObserver everything shows at once.
  const observed = useSyncExternalStore(never, canObserve, () => true);
  const shown = seen || !observed;

  useEffect(() => {
    const el = root.current;
    // Asked again here: the render that takes over the server's HTML still answers yes.
    if (!el || !canObserve()) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setShown(true);
          if (once) io.disconnect();
        } else if (!once && entry && entry.boundingClientRect.top > (entry.rootBounds?.height ?? window.innerHeight) / 2) {
          // Hide again only when it has gone out below (scrolled back up past), so scrolling on never blanks a group
          // above; it then replays on the way down.
          setShown(false);
        }
      },
      { threshold: Math.min(1, Math.max(0, amount)), rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once, amount, rootMargin]);

  return (
    <>
      <style href="su-reveal-group" precedence="default">
        {STYLE}
      </style>
      <noscript>
        <style>{NOSCRIPT}</style>
      </noscript>
      <Tag
        ref={(node: HTMLElement | null) => {
          root.current = node;
        }}
        data-su-reveal={preset}
        data-shown={shown}
        className={className}
        style={{ "--su-reveal-ms": `${duration}ms`, "--su-reveal-stagger": `${stagger}ms`, "--su-reveal-delay": `${delay}ms` } as CSSProperties}
      >
        {Children.toArray(children).map((child, i) => (
          <Item key={isValidElement(child) && child.key != null ? child.key : i} data-su-reveal-item="" className={itemClassName} style={{ "--i": i } as CSSProperties}>
            {child}
          </Item>
        ))}
      </Tag>
    </>
  );
}

export default RevealGroup;
