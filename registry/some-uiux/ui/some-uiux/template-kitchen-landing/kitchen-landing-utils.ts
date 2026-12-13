/** @registry part-of="template-kitchen-landing" */
/**
 * Pure helpers for the Simmer landing (KitchenLandingTemplate). No React. Tonight's dinner from what was tapped in the
 * fridge, the order for what is missing, the clock a plan finishes at and a timer as mm:ss.
 */

export interface Recipe {
  id: string;
  name: string;
  /** Short name for the closing line. */
  short: string;
  /** Ingredient ids that must have been tapped for this dinner. */
  needs: string[];
  minutes: number;
  /** What goes in, from the fridge and the cupboard. */
  uses: string[];
  /** What is missing, with its price in euros. */
  buy: { name: string; price: number }[];
  note: string;
  prep: string[];
  /** Cook steps with a timer in seconds (null: by eye). */
  cook: { text: string; secs: number | null }[];
}

/**
 * Tonight's dinner: of the recipes whose needs were all tapped, the one that uses the most of them (the first such in
 * the list on a tie). The last recipe should need nothing, so there is always a dinner.
 */
export function planFor(have: readonly string[], recipes: readonly Recipe[]): Recipe {
  let best = recipes[recipes.length - 1];
  for (const r of recipes) if (r.needs.every((n) => have.includes(n)) && r.needs.length > best.needs.length) best = r;
  return best;
}

/** "18:40" plus `min` minutes, on a 24-hour clock. */
export function clockAfter(start: string, min: number): string {
  const [h, m] = start.split(":").map(Number);
  const t = (h * 60 + m + min) % (24 * 60);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

/** Seconds as "04:00". */
export function mmss(secs: number): string {
  const s = Math.max(0, Math.round(secs));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** The order for what is missing, minus what was taken off: lines and the total in euros. */
export function orderFor(buy: readonly { name: string; price: number }[], removed: readonly string[]) {
  const lines = buy.filter((b) => !removed.includes(b.name));
  return { lines, total: Math.round(lines.reduce((s, l) => s + l.price, 0) * 100) / 100 };
}

/** Euros as "€2.40". */
export function euro(n: number): string {
  return `€${n.toFixed(2)}`;
}
