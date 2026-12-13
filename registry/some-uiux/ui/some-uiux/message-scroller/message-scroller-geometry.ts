/** @registry part-of="message-scroller" */
/**
 * Measurements for the message scroller. No React.
 * Adapted from shadcn-ui/ui (MIT, © 2023 shadcn) packages/react/src/message-scroller/geometry.ts @c666d3c.
 */

export interface Scrollable {
  /** There is content above the viewport. */
  start: boolean;
  /** There is content below the viewport. */
  end: boolean;
}

export type ScrollAlign = "start" | "center" | "end" | "nearest";

const px = (v: string | undefined) => {
  const n = Number.parseFloat(v ?? "");
  return Number.isFinite(n) ? n : 0;
};

export function blockPadding(el: HTMLElement | null | undefined) {
  if (!el) return { start: 0, end: 0 };
  const s = getComputedStyle(el);
  return { start: px(s.paddingBlockStart || s.paddingTop), end: px(s.paddingBlockEnd || s.paddingBottom) };
}

export function flexGap(el: HTMLElement | null) {
  if (!el) return 0;
  const s = getComputedStyle(el);
  return px(s.rowGap === "normal" ? s.gap : s.rowGap);
}

/** The message rows: every child of the content except the tail spacer. */
export function itemsOf(content: HTMLElement, spacer: HTMLElement | null): HTMLElement[] {
  return Array.from(content.children).filter((c): c is HTMLElement => c instanceof HTMLElement && c !== spacer);
}

/** Top of `el` in the viewport's scroll coordinates. */
export function topIn(el: HTMLElement, viewport: HTMLElement) {
  return el.getBoundingClientRect().top - viewport.getBoundingClientRect().top + viewport.scrollTop;
}

/** Top of `el` relative to the visible top of the viewport. */
export function viewportTop(el: HTMLElement, viewport: HTMLElement) {
  return el.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
}

export const maxScrollTop = (viewport: HTMLElement) => Math.max(0, viewport.scrollHeight - viewport.clientHeight);

/** Where the real content ends (the last row plus the content's bottom padding), ignoring the tail spacer. */
export function contentBottom(content: HTMLElement, spacer: HTMLElement | null, viewport: HTMLElement) {
  const pad = blockPadding(content);
  const vTop = viewport.getBoundingClientRect().top;
  let bottom = pad.start + pad.end;
  for (const item of itemsOf(content, spacer)) {
    bottom = Math.max(bottom, item.getBoundingClientRect().bottom - vTop + viewport.scrollTop + pad.end);
  }
  return bottom;
}

export function scrollableOf(content: HTMLElement | null, spacer: HTMLElement | null, viewport: HTMLElement | null, threshold: number): Scrollable {
  if (!content || !viewport) return { start: false, end: false };
  return {
    start: viewport.scrollTop > threshold,
    end: contentBottom(content, spacer, viewport) - viewport.scrollTop - viewport.clientHeight > threshold,
  };
}

/** The scrollTop that shows `el` with the given alignment, inside the content's padding and `margin`. */
export function scrollTopFor(el: HTMLElement, viewport: HTMLElement, content: HTMLElement | null, align: ScrollAlign, margin: number) {
  const top = topIn(el, viewport);
  const height = el.getBoundingClientRect().height;
  const pad = blockPadding(content);
  if (align === "center") return top - pad.start - (Math.max(0, viewport.clientHeight - pad.start - pad.end) - height) / 2 - margin;
  if (align === "end") return top - viewport.clientHeight + height + pad.end + margin;
  if (align === "nearest") {
    const vTop = viewport.scrollTop + pad.start;
    const vBottom = viewport.scrollTop + viewport.clientHeight - pad.end;
    if (top >= vTop && top + height <= vBottom) return viewport.scrollTop;
    if (top < vTop) return top - pad.start - margin;
    return top + height - viewport.clientHeight + pad.end + margin;
  }
  return top - pad.start - margin;
}

export function firstVisible(content: HTMLElement, spacer: HTMLElement | null, viewport: HTMLElement) {
  const v = viewport.getBoundingClientRect();
  for (const item of itemsOf(content, spacer)) {
    // Rows without a messageId (a Load earlier button, a day pill) stay put and make poor anchors.
    if (!item.dataset.messageId) continue;
    const r = item.getBoundingClientRect();
    if (r.bottom > v.top && r.top < v.bottom) return item;
  }
  return null;
}

const isAnchor = (el: HTMLElement | undefined) => el?.dataset.scrollAnchor === "true";

/** The first anchor among the rows added after `from`, and whether there is more than one. */
export function newAnchors(items: HTMLElement[], from: number) {
  let first: HTMLElement | null = null;
  let count = 0;
  for (let i = from; i < items.length; i++) {
    if (!isAnchor(items[i])) continue;
    first ??= items[i];
    count++;
  }
  return { first, many: count > 1 };
}

export function lastAnchor(items: HTMLElement[]) {
  for (let i = items.length - 1; i >= 0; i--) if (isAnchor(items[i])) return items[i];
  return null;
}
