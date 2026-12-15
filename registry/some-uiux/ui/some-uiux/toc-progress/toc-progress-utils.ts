/** Pure parts of TOC Progress: the reading position and the bent line through the rows. No React, no DOM. */

export interface ReadMetrics {
  /** How far the scroller is scrolled, in px. */
  scrollTop: number;
  /** scrollHeight − clientHeight. 0 or less: nothing scrolls. */
  maxScroll: number;
  /** Height of the visible area, in px. */
  viewport: number;
  /** Distance from the visible top at which a heading counts as reached, in px. */
  offset: number;
}

/**
 * Fractional heading index for the current scroll: 2.5 means the threshold line sits midway between headings 2 and 3
 * (zero-based). `tops` are heading tops in px measured from the visible top, in order. Clamped to 0…n−1.
 *
 * Over the final stretch of scrolling the threshold drifts from `offset` toward the last heading, so trailing sections
 * too short to scroll up still light in order and the very bottom always lands on the last entry.
 */
export function readingPosition(tops: number[], m: ReadMetrics): number {
  const n = tops.length;
  if (n < 2) return 0;
  let line = m.offset;
  if (m.maxScroll > 1) {
    const remaining = Math.max(0, m.maxScroll - m.scrollTop);
    const lastAtEnd = tops[n - 1]! - remaining;
    if (lastAtEnd > line) {
      const stretch = Math.max(1, Math.min(m.maxScroll, m.viewport - line));
      const t = 1 - Math.min(1, remaining / stretch);
      line += (lastAtEnd + 1 - line) * t;
    }
  }
  if (tops[0]! > line) return 0;
  for (let i = n - 1; i >= 0; i--) {
    if (tops[i]! > line) continue;
    if (i === n - 1) return i;
    const span = tops[i + 1]! - tops[i]!;
    return i + (span > 0 ? Math.min(1, Math.max(0, (line - tops[i]!) / span)) : 1);
  }
  return 0;
}

/**
 * Share of the article read, 0 to 1. Reading starts at scroll position `start` (the article's top at the reading line)
 * and ends at `end` (its bottom at the bottom of the viewport), or where the scroller ends if that comes first. An
 * article the scroller never has to move for counts as read.
 */
export function readShare(scrollTop: number, maxScroll: number, start = 0, end = maxScroll): number {
  const from = Math.max(0, start);
  const to = Math.min(end, maxScroll);
  if (to - from <= 1) return scrollTop >= to - 1 ? 1 : 0;
  return Math.min(1, Math.max(0, (scrollTop - from) / (to - from)));
}

export interface Row {
  /** Top and height of the row in px, relative to the line's box. */
  top: number;
  height: number;
  /** The lane (0, 1, 2) the line runs in beside this row. */
  lane: number;
}

export interface LinePath {
  /** SVG path data. */
  d: string;
  /** Sampled points along the line with their running length. */
  points: { x: number; y: number; len: number }[];
  /** Length along the line at each row's middle: where the marker rests for that heading. */
  anchors: number[];
  total: number;
}

/**
 * One line down the rows, in each row's lane, with a smooth S across the boundary where the lane changes. Sampled
 * into points so the fill can be cut, and the marker placed, at any length.
 */
export function buildLine(rows: Row[], laneX: (lane: number) => number, bend = 12): LinePath {
  const pts: { x: number; y: number; len: number }[] = [];
  const anchors: number[] = [];
  const push = (x: number, y: number) => {
    const last = pts[pts.length - 1];
    if (last && last.x === x && last.y === y) return;
    pts.push({ x, y, len: last ? last.len + Math.hypot(x - last.x, y - last.y) : 0 });
  };
  rows.forEach((r, i) => {
    const x = laneX(r.lane);
    const mid = r.top + r.height / 2;
    const b = Math.min(bend / 2, r.height / 3);
    const prev = rows[i - 1];
    const next = rows[i + 1];
    const start = i === 0 ? mid : prev && prev.lane !== r.lane ? r.top + b : r.top;
    const end = !next ? r.top + r.height - 2 : next.lane !== r.lane ? r.top + r.height - b : r.top + r.height;
    push(x, start);
    const before = pts[pts.length - 1]!;
    anchors.push(before.len + Math.max(0, mid - start));
    push(x, Math.max(start, end));
    if (next && next.lane !== r.lane) {
      const nx = laneX(next.lane);
      const y0 = Math.max(start, end);
      const y1 = next.top + Math.min(bend / 2, next.height / 3);
      const ym = (y0 + y1) / 2;
      // Cubic Bézier with vertical handles: (x, y0) → (x, ym) → (nx, ym) → (nx, y1).
      for (let k = 1; k <= 12; k++) {
        const t = k / 12;
        const u = 1 - t;
        const bx = u * u * u * x + 3 * u * u * t * x + 3 * u * t * t * nx + t * t * t * nx;
        const by = u * u * u * y0 + 3 * u * u * t * ym + 3 * u * t * t * ym + t * t * t * y1;
        push(bx, by);
      }
    }
  });
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join("");
  return { d, points: pts, anchors, total: pts.length ? pts[pts.length - 1]!.len : 0 };
}

/** The point at `len` along the sampled line. */
export function pointAt(points: LinePath["points"], len: number): { x: number; y: number } {
  if (!points.length) return { x: 0, y: 0 };
  if (len <= 0) return points[0]!;
  let lo = 0;
  let hi = points.length - 1;
  if (len >= points[hi]!.len) return points[hi]!;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (points[m]!.len <= len) lo = m;
    else hi = m;
  }
  const a = points[lo]!;
  const b = points[hi]!;
  const t = b.len > a.len ? (len - a.len) / (b.len - a.len) : 0;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** Length along the line for a reading position: between two anchors, in proportion. */
export function lengthAt(anchors: number[], position: number): number {
  if (!anchors.length) return 0;
  const i = Math.max(0, Math.min(anchors.length - 1, Math.floor(position)));
  const f = Math.max(0, Math.min(1, position - i));
  const a = anchors[i]!;
  const b = anchors[i + 1] ?? a;
  return a + (b - a) * f;
}

/** Words in a text at 230 a minute, at least one minute. */
export const estimateMinutes = (text: string) => Math.max(1, text.split(/\s+/).filter(Boolean).length / 230);
