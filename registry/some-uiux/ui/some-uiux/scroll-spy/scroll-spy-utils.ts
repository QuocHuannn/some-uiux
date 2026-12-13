/** Pure parts of Scroll Spy: which section is active and where a click scrolls to. No React, no DOM. */

export interface SpyMetrics {
  /** How far the scroller is scrolled, in px. */
  scrollTop: number;
  /** The largest scrollTop it can reach (scrollHeight − clientHeight). 0 or less: nothing scrolls. */
  maxScroll: number;
  /** Height of the visible area, in px. */
  viewport: number;
  /** Height covered by a sticky header at the top of the visible area, in px. */
  offset: number;
}

/**
 * The reading line, in px below the visible top: a section is active once its top has passed it. A quarter of the
 * area under the header (at least 8px, at most 120px), so a heading counts as read once it is near the top rather
 * than only when it touches the header.
 */
export function activationLine({ viewport, offset }: Pick<SpyMetrics, "viewport" | "offset">): number {
  return offset + Math.min(120, Math.max(8, (viewport - offset) * 0.25));
}

/**
 * Index of the active section. `tops` are the sections' top edges in px below the visible top of the scroller, in
 * document order. The active one is the last whose top has passed the reading line; above the first section, the first.
 *
 * Near the end, sections that are too short to ever reach the line would be skipped, so over the last stretch of
 * scrolling the line slides down to meet the last section: every section takes its turn, in order, and the end of the
 * scroll always activates the last one.
 */
export function pickActive(tops: number[], m: SpyMetrics): number {
  const n = tops.length;
  if (n === 0) return -1;
  const base = activationLine(m);
  let line = base;
  if (m.maxScroll > 1) {
    const remaining = Math.max(0, m.maxScroll - m.scrollTop);
    // Where the last section's top will sit once the scroller reaches its end.
    const lastAtEnd = tops[n - 1]! - remaining;
    if (lastAtEnd > base) {
      const stretch = Math.max(1, Math.min(m.maxScroll, m.viewport - base));
      const t = 1 - Math.min(1, remaining / stretch);
      line = base + (lastAtEnd + 1 - base) * t;
    }
  }
  for (let i = n - 1; i >= 0; i--) if (tops[i]! <= line) return i;
  return 0;
}

/** scrollTop that puts a section whose top is `sectionTop` px into the content just under the sticky header. */
export function scrollTarget(sectionTop: number, offset: number, maxScroll: number): number {
  return Math.round(Math.min(Math.max(0, maxScroll), Math.max(0, sectionTop - offset)));
}

/** Which ends of a scrolling nav hide links, along its scroll axis (1px tolerance for subpixel sizes). */
export function fadeEdges(scroll: number, client: number, scrollSize: number): { start: boolean; end: boolean } {
  return { start: scroll > 1, end: scroll + client < scrollSize - 1 };
}

/** CSS mask that fades the clipped ends of the nav, from its start towards `to`: "right" (left to right), "left" (right to left) or "bottom". */
export function fadeMask({ start, end }: { start: boolean; end: boolean }, to: "right" | "left" | "bottom" = "right", size = 24): string | undefined {
  if (!start && !end) return undefined;
  return `linear-gradient(to ${to}, ${start ? `transparent, #000 ${size}px` : "#000"}, ${end ? `#000 calc(100% - ${size}px), transparent` : "#000"})`;
}

/**
 * How far to scroll a nav (scrollBy) so a link spanning [start, end) is in view with `pad` px around it, given the nav's
 * visible span [viewStart, viewEnd), all in screen px on one axis. 0 when it already is. Works the same right to left.
 */
export function revealDelta(start: number, end: number, viewStart: number, viewEnd: number, pad = 24): number {
  const room = viewEnd - viewStart;
  if (end - start + 2 * pad > room) return start - pad - viewStart;
  if (start - pad < viewStart) return start - pad - viewStart;
  if (end + pad > viewEnd) return end + pad - viewEnd;
  return 0;
}
