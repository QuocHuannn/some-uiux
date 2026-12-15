"use client";
/** @registry name="text-clamp" type="ui" title="Text clamp" description="Long text cut to a set number of lines with Show more and Show less, shown only when the text really overflows. Plus MiddleTruncate, which keeps the start and the end of a file name or an ID and drops the middle." */

/**
 * Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#truncation.html @3fe7293.
 * Rewritten for the kit: overflow is measured with a ResizeObserver, the clamp opens and closes from a real button,
 * and the middle cut keeps the full text for screen readers.
 *
 * The glide (`animate`) is adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/expandable-text/expandable-text.tsx
 * via https://uiarc.dev/r/expandable-text.json (fetched 2026-12-15): the height opens and closes with WAAPI on a soft
 * ease out that grows a little with the distance, the last line dissolves through a soft edge while it moves, a click
 * mid-way turns around from the drawn height, a focused link below the clamp opens the text, and closing from far down
 * brings the start of the text back into view.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";

/* ── Pure helpers (exported for tests) ── */

const SEPARATORS = "-_/. ";

/**
 * The text with its middle replaced by "…", keeping `kept` characters in total. `keepEnd` characters at the end are
 * kept whenever there is room (a file extension, a version); the rest is split evenly, the extra one going to the start.
 * With `snap`, the end starts on a whole token: the cut moves to the nearest separator (- _ / . space) within a third
 * of the end, so "…2026-12-08.pdf" rather than "…026-12-08.pdf".
 */
export function middleText(text: string, kept: number, keepEnd = 0, snap = true): string {
  const chars = Array.from(text);
  const len = chars.length;
  if (kept >= len) return text;
  const n = Math.max(2, kept);
  let back = Math.min(n - 1, Math.max(Math.floor(n / 2), keepEnd));
  if (snap && !SEPARATORS.includes(chars[len - back - 1]!)) {
    const limit = Math.min(10, Math.floor(back / 3));
    for (let d = 1; d <= limit; d++) {
      // A longer end first (the start gives up the characters), then a shorter one that still keeps keepEnd.
      if (back + d <= n - 1 && SEPARATORS.includes(chars[len - back - d - 1]!)) {
        back += d;
        break;
      }
      if (back - d >= Math.max(1, keepEnd) && SEPARATORS.includes(chars[len - back + d - 1]!)) {
        back -= d;
        break;
      }
    }
  }
  return chars.slice(0, n - back).join("") + "…" + chars.slice(len - back).join("");
}

/** Re-runs `measure` on mount, when the element resizes and once the web fonts have loaded. */
function useMeasure(ref: RefObject<HTMLElement | null>, measure: () => void) {
  const latest = useRef(measure);
  useLayoutEffect(() => {
    latest.current = measure;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const run = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => latest.current());
    };
    const ro = new ResizeObserver(run);
    ro.observe(el);
    let alive = true;
    document.fonts?.ready.then(() => alive && run());
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [ref]);
}

/* ── TextClamp ── */

export interface TextClampProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  children: ReactNode;
  /** Lines shown while collapsed. 1 cuts a single line with an ellipsis and never breaks words. Default 3. */
  lines?: number;
  /** A Show more / Show less button under the text, shown only when the text overflows. Default true. */
  expandable?: boolean;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Called when the text starts or stops overflowing its lines (on resize, new text or a new `lines`). */
  onTruncatedChange?: (truncated: boolean) => void;
  /** Fade the last line out instead of ending on a hard "…". Default false. */
  fade?: boolean;
  /** Button labels. Defaults "Show more" and "Show less". */
  moreLabel?: ReactNode;
  lessLabel?: ReactNode;
  /** Classes on the text block (the part that is clamped), e.g. a text size. `className` goes on the outer wrapper. */
  textClassName?: string;
  /** Glide open and closed instead of jumping (multi-line clamps; instant with reduced motion). Default true. */
  animate?: boolean;
}

/** Soft ease out: answers at once, spends most of its time settling, never overshoots. */
const GLIDE_EASE = "cubic-bezier(0.32, 0.5, 0.2, 1)";
const SOFT_EDGE = "linear-gradient(to bottom, #000 calc(100% - 1.25lh), transparent)";

/**
 * Long text cut to `lines` lines. It measures whether the text really overflows (on resize too) and only then offers
 * Show more; a short text renders as plain text. Collapsed, the whole text stays in the DOM, so screen readers,
 * find-in-page and copy get all of it.
 */
export function TextClamp({
  children,
  lines = 3,
  expandable = true,
  expanded: expandedProp,
  defaultExpanded = false,
  onExpandedChange,
  onTruncatedChange,
  fade = false,
  moreLabel = "Show more",
  lessLabel = "Show less",
  textClassName,
  animate = true,
  className,
  title,
  onFocusCapture,
  ...rest
}: TextClampProps) {
  const [own, setOwn] = useState(defaultExpanded);
  const open = expandable && (expandedProp ?? own);
  // What the reader asked for. It leads `open` while a close glides: the text stays unclamped until the glide lands.
  const [closing, setClosing] = useState(false);
  const intent = open && !closing;
  const glide = useRef<{ anim: Animation; from: number } | null>(null);
  const held = useRef<Animation | null>(null);
  const [truncated, setTruncated] = useState(false);
  const textRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const collapsing = useRef(false);
  const id = useId();
  const single = lines <= 1;

  const onTruncatedRef = useRef(onTruncatedChange);
  useLayoutEffect(() => {
    onTruncatedRef.current = onTruncatedChange;
  });
  const wasCut = useRef(false);
  const measure = useCallback(() => {
    const el = textRef.current;
    // While open there is no clamp to measure against: keep the last answer, so Show less stays.
    if (!el || el.dataset.open === "true") return;
    const next = single ? el.scrollWidth > el.clientWidth : el.scrollHeight > el.clientHeight + 1;
    setTruncated(next);
    if (next !== wasCut.current) {
      wasCut.current = next;
      onTruncatedRef.current?.(next);
    }
  }, [single]);
  useMeasure(textRef, measure);
  // A new line count or open state: measure before paint so the button never flickers in or out.
  useLayoutEffect(measure, [measure, lines, open]);
  // New text inside a box that keeps its clamped size does not resize it: watch the content instead of re-measuring on
  // every parent render. The observer fires before the next paint.
  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    const mo = new MutationObserver(measure);
    mo.observe(el, { childList: true, subtree: true, characterData: true });
    return () => mo.disconnect();
  }, [measure]);

  useEffect(() => {
    if (open || !collapsing.current) return;
    collapsing.current = false;
    // Collapsing a long text pulls the button up; if that leaves it above the viewport, bring it back.
    const b = buttonRef.current;
    if (b && b.getBoundingClientRect().top < 0) b.scrollIntoView({ block: "nearest" });
  }, [open]);

  const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const canGlide = () => animate && !single && !reduced() && typeof textRef.current?.animate === "function";
  // Where the box is drawn right now (mid-glide too), and stop any glide in flight there.
  const drawnHeight = (el: HTMLElement) => {
    const h = el.getBoundingClientRect().height;
    glide.current?.anim.cancel();
    glide.current = null;
    held.current?.cancel();
    held.current = null;
    return h;
  };
  const clampHeight = (el: HTMLElement) => {
    const cs = getComputedStyle(el);
    const lh = cs.lineHeight === "normal" ? parseFloat(cs.fontSize) * 1.2 : parseFloat(cs.lineHeight);
    return lh * lines;
  };
  const run = (el: HTMLElement, from: number, to: number, opening: boolean, done?: () => void) => {
    const distance = Math.abs(to - from);
    const ms = opening ? Math.min(600, 500 + distance * 0.25) : Math.min(450, 400 + distance * 0.15);
    const anim = el.animate(
      [
        { height: `${from}px`, overflow: "hidden", maskImage: SOFT_EDGE, WebkitMaskImage: SOFT_EDGE },
        { height: `${to}px`, overflow: "hidden", maskImage: SOFT_EDGE, WebkitMaskImage: SOFT_EDGE },
      ],
      // A finished close holds the clamped height until React has clamped the text, so no frame shows it whole.
      { duration: ms, easing: GLIDE_EASE, fill: opening ? "none" : "forwards" },
    );
    glide.current = { anim, from };
    anim.finished.then(
      () => {
        if (glide.current?.anim === anim) glide.current = null;
        if (!opening) {
          held.current = anim;
          // A controlled parent that keeps it open: let go of the hold anyway.
          setTimeout(() => {
            if (held.current !== anim) return;
            anim.cancel();
            held.current = null;
          }, 120);
        }
        done?.();
      },
      () => {},
    );
  };
  const opening = useRef<number | null>(null);

  const commit = (next: boolean) => {
    if (expandedProp === undefined) setOwn(next);
    onExpandedChange?.(next);
  };
  const toggle = () => {
    const next = !intent;
    const el = textRef.current;
    if (!next) collapsing.current = true;
    if (!el || !canGlide()) {
      glide.current?.anim.cancel();
      glide.current = null;
      held.current?.cancel();
      held.current = null;
      setClosing(false);
      commit(next);
      return;
    }
    const from = drawnHeight(el);
    if (next) {
      // Reversing a close that has not landed: the text is still unclamped, so glide back up from where it is.
      if (closing) {
        setClosing(false);
        run(el, from, el.scrollHeight, true);
        return;
      }
      opening.current = from;
      commit(true);
      return;
    }
    // Closing from far down the page brings the start of the text back into view with the collapse.
    if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start", behavior: "smooth" });
    setClosing(true);
    run(el, from, clampHeight(el), false, () => {
      setClosing(false);
      commit(false);
    });
  };
  // Opening: the clamp is gone once React commits; glide from the clamped height to the full one before paint.
  // Closed: the text is clamped now, so the held height can go before paint.
  useLayoutEffect(() => {
    if (!open) {
      held.current?.cancel();
      held.current = null;
    }
    const el = textRef.current;
    const from = opening.current;
    opening.current = null;
    if (!open || from === null || !el) return;
    run(el, from, el.scrollHeight, true);
  }, [open]);
  useEffect(
    () => () => {
      glide.current?.anim.cancel();
      held.current?.cancel();
    },
    [],
  );

  // With a fade there is no "…": the box is cut at `lines` line heights and the mask ends it. Without, line-clamp.
  const clampStyle: CSSProperties | undefined = open || single ? undefined : fade ? { maxHeight: `${lines}lh` } : { WebkitLineClamp: lines };
  const faded = fade && truncated && !open;
  const collapsed = single
    ? fade
      ? cn("overflow-hidden whitespace-nowrap", faded && "[mask-image:linear-gradient(to_right,#000_calc(100%-3rem),transparent)]")
      : "truncate"
    : fade
      ? cn("overflow-hidden break-words", faded && "[mask-image:linear-gradient(to_bottom,#000_calc(100%-1lh),transparent)]")
      : "overflow-hidden break-words [display:-webkit-box] [-webkit-box-orient:vertical]";
  // A plain string gets a native tooltip while it is cut and cannot be opened.
  const hint = title ?? (truncated && !expandable && typeof children === "string" ? children : undefined);

  return (
    <div
      data-slot="text-clamp"
      data-truncated={truncated || undefined}
      className={cn("min-w-0", className)}
      title={hint}
      // A link or button below the clamp that takes keyboard focus opens the text, so focus is never hidden.
      onFocusCapture={(e) => {
        onFocusCapture?.(e);
        const el = textRef.current;
        if (!el || intent || !expandable || !truncated || !el.contains(e.target) || e.target === el) return;
        // The browser may already have scrolled the clipped box to show the focused link; undo that and open instead.
        const hidden = el.scrollTop > 0 || e.target.getBoundingClientRect().bottom > el.getBoundingClientRect().bottom + 1;
        if (!hidden) return;
        el.scrollTop = 0;
        toggle();
      }}
      {...rest}
    >
      <div
        id={id}
        ref={textRef}
        data-open={open}
        className={cn(open ? "break-words" : collapsed, textClassName)}
        style={clampStyle}
      >
        {children}
      </div>
      {expandable && (truncated || open) && (
        <Button ref={buttonRef} variant="quiet" size="sm" aria-expanded={intent} aria-controls={id} onClick={toggle} className="-mx-1 mt-1 px-1 font-medium">
          {intent ? lessLabel : moreLabel}
        </Button>
      )}
    </div>
  );
}

/* ── MiddleTruncate ── */

export interface MiddleTruncateProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** The full text: a file name, a path, an ID, a URL. */
  children: string;
  /** Characters always kept at the end while there is room, e.g. 20 for "2026-12-08-final.pdf". Default: half of what fits. */
  keepEnd?: number;
  /** Start the kept end on a whole token, at a - _ / . or space near the cut. Default true. */
  snap?: boolean;
  /** Called when the cut starts or stops. */
  onTruncatedChange?: (truncated: boolean) => void;
}

/**
 * One line that keeps the start and the end of a string and drops the middle ("quarterly-ev…-final-v3.pdf"), so
 * names that share a prefix stay apart. It finds the longest cut that fits by measuring, on every resize. Before it
 * measures (server render), the line ends in a plain "…". Screen readers always get the whole string.
 */
export function MiddleTruncate({ children: text, keepEnd = 0, snap = true, onTruncatedChange, className, title, ...rest }: MiddleTruncateProps) {
  const [shown, setShown] = useState(text);
  const boxRef = useRef<HTMLSpanElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const onTruncatedRef = useRef(onTruncatedChange);
  useLayoutEffect(() => {
    onTruncatedRef.current = onTruncatedChange;
  });
  const wasCut = useRef(false);

  const measure = useCallback(() => {
    const box = boxRef.current;
    const probe = probeRef.current;
    if (!box || !probe) return;
    // Both widths in screen px (a zoomed or scaled ancestor scales both alike), padding and borders taken off.
    const rect = box.getBoundingClientRect();
    const cs = getComputedStyle(box);
    const scale = box.offsetWidth ? rect.width / box.offsetWidth : 1;
    const inset = ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"].reduce((sum, k) => sum + (parseFloat(cs[k as "paddingLeft"]) || 0), 0);
    const room = rect.width - inset * scale;
    const fits = (s: string) => {
      probe.textContent = s;
      return probe.getBoundingClientRect().width <= room;
    };
    let next = text;
    if (room > 0 && !fits(text)) {
      // Binary search for the most characters that still fit.
      let lo = 2;
      let hi = Array.from(text).length - 1;
      let best = 2;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (fits(middleText(text, mid, keepEnd, snap))) {
          best = mid;
          lo = mid + 1;
        } else hi = mid - 1;
      }
      next = middleText(text, best, keepEnd, snap);
    }
    probe.textContent = "";
    setShown(next);
    const cut = next !== text;
    if (cut !== wasCut.current) {
      wasCut.current = cut;
      onTruncatedRef.current?.(cut);
    }
  }, [text, keepEnd, snap]);
  useMeasure(boxRef, measure);
  useLayoutEffect(measure, [measure]);

  const cut = shown !== text;
  return (
    <span
      ref={boxRef}
      data-slot="middle-truncate"
      data-truncated={cut || undefined}
      title={title ?? (cut ? text : undefined)}
      className={cn("relative block min-w-0 overflow-hidden text-ellipsis whitespace-pre", className)}
      {...rest}
    >
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{text}</span>
      {/* Measuring line: same font, never seen, never read. */}
      <span ref={probeRef} aria-hidden="true" className="pointer-events-none invisible absolute top-0 left-0 w-max whitespace-pre" />
    </span>
  );
}

export default TextClamp;
