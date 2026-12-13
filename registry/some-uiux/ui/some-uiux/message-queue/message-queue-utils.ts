/** @registry part-of="message-queue" */
/** Pure helpers for Message Queue. No React. */

/** A copy of `list` with the item at `from` moved to `to` (both clamped). */
export function move<T>(list: T[], from: number, to: number): T[] {
  const next = list.slice();
  const t = Math.max(0, Math.min(list.length - 1, to));
  const [item] = next.splice(from, 1);
  if (item === undefined) return list;
  next.splice(t, 0, item);
  return next;
}

/** Where a dragged row belongs: how many of the other rows' midpoints lie above its centre. */
export function dropIndex(center: number, otherMidpoints: number[]): number {
  return otherMidpoints.filter((m) => m < center).length;
}

/** "2 queued" and the line under it. */
export function queueSummary(count: number, paused: boolean): { title: string; detail: string } {
  return {
    title: `${count} queued`,
    detail: paused ? "Paused: nothing sends until you resume" : count === 1 ? "Sends when the current reply finishes" : "Sent one by one as each reply finishes",
  };
}
