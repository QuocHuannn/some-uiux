/** @registry part-of="message-timing" */
/** Pure helpers for Message Timing. No React. */

/** "640 ms", "2.41 s", "1 min 12 s". */
export function formatMs(ms: number | undefined): string {
  if (ms === undefined || !Number.isFinite(ms)) return "–";
  // Round first, then pick the unit, so 999.6 ms never reads "1000 ms", 9,996 ms never "10.00 s" and 119.6 s never "1 min 60 s".
  if (Math.round(ms) < 1000) return `${Math.round(ms)} ms`;
  const centi = Math.round(ms / 10) / 100;
  if (centi < 10) return `${centi.toFixed(2)} s`;
  const deci = Math.round(ms / 100) / 10;
  if (deci < 60) return `${deci.toFixed(1)} s`;
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const r = total % 60;
  return r ? `${m} min ${r} s` : `${m} min`;
}

/** Output tokens per second over the generation time (total minus time to first token). */
export function tokensPerSecond(tokens: number | undefined, total: number | undefined, firstToken: number | undefined): number | undefined {
  if (!tokens || !total) return undefined;
  const gen = total - (firstToken ?? 0);
  return gen > 0 ? tokens / (gen / 1000) : undefined;
}

/** Share of the total spent waiting for the first token, 0..1. */
export const waitShare = (total: number | undefined, firstToken: number | undefined) => (total && firstToken ? Math.min(1, Math.max(0, firstToken / total)) : 0);

/** Spoken summary for the trigger. */
export function timingSummary(total: number | undefined, tps: number | undefined, streaming: boolean): string {
  if (streaming) return `Generating, ${formatMs(total)} so far`;
  return `Took ${formatMs(total)}${tps ? `, ${Math.round(tps)} tokens per second` : ""}. Show timing details`;
}
