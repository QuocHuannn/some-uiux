/** @registry part-of="template-pocket-landing" */
/**
 * Pure helpers for the Lull landing (PocketLandingTemplate). No React. The sparkline a widget draws, which lock-screen
 * notes wake the phone in quiet hours, and the list of tabs closed so far.
 */

/** An SVG path through `values`, scaled into a `w` by `h` box with `pad` inside each edge. */
export function sparkPath(values: readonly number[], w: number, h: number, pad = 2): string {
  if (values.length < 2) return "";
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values
    .map((v, i) => {
      const x = pad + (i / (values.length - 1)) * (w - pad * 2);
      const y = pad + (1 - (v - min) / span) * (h - pad * 2);
      return `${i ? "L" : "M"}${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`;
    })
    .join(" ");
}

export interface LockNote {
  id: string;
  /** The tab it came from: it only shows once that tab is closed. */
  tab: string;
  title: string;
  at: string;
  text: string;
  /** Over a limit: it asks, so it lights the phone even in quiet hours. */
  asks?: boolean;
}

/** The notes the closed tabs send, newest first, minus the ones swiped away. */
export function notesFor(all: readonly LockNote[], closed: readonly string[], cleared: readonly string[]): LockNote[] {
  return all.filter((n) => closed.includes(n.tab) && !cleared.includes(n.id)).sort((a, b) => (a.at < b.at ? 1 : -1));
}

/** In quiet hours only what asks wakes you; the rest waits for the morning. Off, every note wakes you. */
export function wakeCounts(notes: readonly LockNote[], quiet: boolean): { wake: number; quiet: number } {
  const wake = quiet ? notes.filter((n) => n.asks).length : notes.length;
  return { wake, quiet: notes.length - wake };
}

/** "Agent runs", "Agent runs and Revenue", "Agent runs, Revenue and Refunds". */
export function listOf(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
