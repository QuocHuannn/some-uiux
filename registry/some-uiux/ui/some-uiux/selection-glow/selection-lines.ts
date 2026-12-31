/** @registry part-of="selection-glow" */

/** Reads the browser's own text selection as a short list of line boxes. */

export interface SelectedLine {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TrackedLine extends SelectedLine {
  /** Animation time (s) when this line was first selected, so each one lights up on its own. */
  born: number;
  seed: number;
}

/** Enough for a tall screen full of small text. */
export const MAX_LINES = 80;

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** The part of the screen `el` can show in: every scroll or clip box between it and `root` cuts it down. */
function clipOf(el: Element | null, root: Element, page: Box, cache: Map<Element, Box>): Box {
  if (!el || el === root) return page;
  const known = cache.get(el);
  if (known) return known;
  let box = clipOf(el.parentElement, root, page, cache);
  const cs = getComputedStyle(el);
  if (cs.overflowX !== "visible" || cs.overflowY !== "visible") {
    const r = el.getBoundingClientRect();
    box = { left: Math.max(box.left, r.left), top: Math.max(box.top, r.top), right: Math.min(box.right, r.right), bottom: Math.min(box.bottom, r.bottom) };
  }
  cache.set(el, box);
  return box;
}

// Adapted from alixsep/hyperselect (MIT, Copyright (c) 2026 HyperSelect contributors) packages/hyperselect/src/selection.ts and lines.ts at f807e04.

/**
 * The selected lines inside `root` that are near the screen, in screen px, top to bottom. Text is walked node by node,
 * because a range also reports the boxes of whole paragraphs. Pieces of one line (a link, a bold word) are joined.
 */
export function readSelection(root: HTMLElement): SelectedLine[] {
  const selection = root.ownerDocument.getSelection();
  if (!selection || selection.isCollapsed) return [];
  return linesOf(root, Array.from({ length: selection.rangeCount }, (_, i) => selection.getRangeAt(i)));
}

/** The lines of one element inside `root`. */
export function readElement(root: HTMLElement, el: Element): SelectedLine[] {
  const range = root.ownerDocument.createRange();
  range.selectNodeContents(el);
  return linesOf(root, [range]);
}

function linesOf(root: HTMLElement, ranges: readonly Range[]): SelectedLine[] {
  const page: Box = { left: -40, top: -160, right: innerWidth + 40, bottom: innerHeight + 160 };
  const clips = new Map<Element, Box>();
  const lines: SelectedLine[] = [];
  const probe = root.ownerDocument.createRange();
  for (const range of ranges) {
    if (!range.intersectsNode(root)) continue;
    const top = range.commonAncestorContainer;
    const scope = root.contains(top) ? top : root;
    const walk = root.ownerDocument.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    for (let node = (scope.nodeType === Node.TEXT_NODE ? scope : walk.nextNode()) as Text | null; node; node = walk.nextNode() as Text | null) {
      const parent = node.parentElement;
      if (!parent || !range.intersectsNode(node)) continue;
      const from = node === range.startContainer ? range.startOffset : 0;
      const to = node === range.endContainer ? range.endOffset : node.data.length;
      if (to <= from || !node.data.slice(from, to).trim()) continue;
      const box = parent.getBoundingClientRect();
      if (box.bottom < page.top || box.top > page.bottom || getComputedStyle(parent).userSelect === "none") continue;
      const clip = clipOf(parent, root, page, clips);
      probe.setStart(node, from);
      probe.setEnd(node, to);
      for (const r of probe.getClientRects()) {
        const left = Math.max(r.left, clip.left);
        const right = Math.min(r.right, clip.right);
        const y = Math.max(r.top, clip.top);
        const bottom = Math.min(r.bottom, clip.bottom);
        if (right - left < 1 || bottom - y < 2) continue;
        const mid = (y + bottom) / 2;
        const same = lines.find((l) => mid > l.y && mid < l.y + l.h && left < l.x + l.w + 24 && right > l.x - 24);
        if (same) {
          const end = Math.max(same.x + same.w, right);
          const low = Math.max(same.y + same.h, bottom);
          same.x = Math.min(same.x, left);
          same.y = Math.min(same.y, y);
          same.w = end - same.x;
          same.h = low - same.y;
        } else lines.push({ x: left, y, w: right - left, h: bottom - y });
      }
    }
  }
  const off = (l: SelectedLine) => Math.abs(l.y + l.h / 2 - innerHeight / 2);
  const shown = lines.length > MAX_LINES ? lines.sort((a, b) => off(a) - off(b)).slice(0, MAX_LINES) : lines;
  return shown.sort((a, b) => a.y - b.y || a.x - b.x);
}

/** Matches new lines to the ones already lit, so a line that only grows wider keeps its age. */
export function trackLines(prev: readonly TrackedLine[], next: readonly SelectedLine[], now: number): TrackedLine[] {
  const free = new Set(prev);
  return next.map((l) => {
    let best: TrackedLine | undefined;
    let gap = l.h * 0.6;
    for (const p of free) {
      const d = Math.abs(p.y + p.h / 2 - (l.y + l.h / 2));
      if (d < gap && l.x < p.x + p.w + 24 && l.x + l.w > p.x - 24) {
        gap = d;
        best = p;
      }
    }
    if (best) free.delete(best);
    return { ...l, born: best?.born ?? now, seed: best?.seed ?? ((l.y * 0.137 + l.x * 0.071 + now * 3.1) % 7) + 1 };
  });
}
