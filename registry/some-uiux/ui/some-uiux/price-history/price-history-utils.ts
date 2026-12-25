/** @registry part-of="price-history" */
/** Pure parts of PriceHistory. A price holds from the moment it was set until the next one, so everything here works with stretches of time, not with points. No React. */

export interface PricePoint {
  /** When this price began: ms since epoch, or an ISO date. */
  at: number | string;
  /** In minor units (cents, or yen). Null: not for sale from here on. */
  price: number | null;
}
export interface PriceShop {
  id: string;
  name: string;
  /** Any order. Only changes are needed, not a point for every day. */
  points: readonly PricePoint[];
  /** The product at this shop. */
  href?: string;
}

/** A price and how long it held. */
export interface PriceSpan {
  from: number;
  to: number;
  price: number;
  shop: string;
}

export const DAY_MS = 86_400_000;
/** Reads a moment. A date and time without a zone is in UTC, like a date alone, so a server and a browser elsewhere agree on the day. */
export function timeOf(at: number | string): number {
  if (typeof at === "number") return at;
  const bare = /^(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d[\d:.]*)$/.exec(at);
  return Date.parse(bare ? `${bare[1]}T${bare[2]}Z` : at);
}

/** The stretches one shop sold it in, oldest first, up to `now`. Times it was not for sale are left out, and so are points without a readable date. */
export function spansOf(shop: PriceShop, now: number): PriceSpan[] {
  const points = shop.points.map((p) => ({ at: timeOf(p.at), price: p.price })).filter((p) => Number.isFinite(p.at) && p.at <= now).sort((a, b) => a.at - b.at);
  const out: PriceSpan[] = [];
  points.forEach((p, i) => {
    const to = points[i + 1]?.at ?? now;
    if (p.price === null || !Number.isFinite(p.price) || (to <= p.at && i + 1 < points.length)) return;
    const last = out.at(-1);
    if (last && last.to === p.at && last.price === p.price) last.to = to;
    else out.push({ from: p.at, to, price: p.price, shop: shop.id });
  });
  return out;
}

/** The part of `spans` between two moments. A price that ended just as the part begins is not in it. */
export const cutSpans = (spans: readonly PriceSpan[], from: number, to: number): PriceSpan[] => spans.filter((s) => (s.to > from || s.from >= from) && s.from <= to).map((s) => ({ ...s, from: Math.max(s.from, from), to: Math.min(s.to, to) }));

/** What was asked at a moment, or null. The later price counts at the very moment of a change. */
export function priceAt(spans: readonly PriceSpan[], t: number): number | null {
  for (let i = spans.length - 1; i >= 0; i--) if (spans[i]!.from <= t && t <= spans[i]!.to) return spans[i]!.price;
  return null;
}

/** The lowest price over all shops at every moment, with the shop that had it. */
export function bestSpans(all: readonly (readonly PriceSpan[])[]): PriceSpan[] {
  const flat = all.flat();
  const cuts = [...new Set(flat.flatMap((s) => [s.from, s.to]))].sort((a, b) => a - b);
  const out: PriceSpan[] = [];
  const add = (from: number, to: number) => {
    let best: PriceSpan | null = null;
    for (const s of flat) if (s.from <= from && s.to >= to && (from < to || s.from === s.to) && (!best || s.price < best.price)) best = s;
    if (!best) return;
    const last = out.at(-1);
    if (last && last.to === from && last.price === best.price && last.shop === best.shop) last.to = to;
    else out.push({ from, to, price: best.price, shop: best.shop });
  };
  for (let i = 0; i + 1 < cuts.length; i++) add(cuts[i]!, cuts[i + 1]!);
  // A price that was only just set has no length yet, and still is the price of today.
  const end = cuts.at(-1);
  if (end !== undefined) {
    const fresh = flat.filter((s) => s.from === end && s.to === end).sort((a, b) => a.price - b.price)[0];
    const still = out.at(-1);
    if (fresh && (!still || still.to < end || fresh.price < still.price)) out.push({ ...fresh });
  }
  return out;
}

export type PriceVerdict = "none" | "unsold" | "single" | "steady" | "lowest" | "low" | "usual" | "high" | "highest";
export interface PriceJudgement {
  verdict: PriceVerdict;
  /** Today's price and shop, null when nobody sells it. */
  now: PriceSpan | null;
  low: PriceSpan | null;
  high: PriceSpan | null;
  /** Half of the time it cost this or less. */
  usual: number | null;
  /** Share of the time (0 to 1) it cost less, and more, than now. */
  less: number;
  more: number;
}

/** Puts today's price in its place among `spans`, by how long each price held: a one-day sale does not make a price usual. */
export function judgePrice(spans: readonly PriceSpan[], now: number): PriceJudgement {
  const none: PriceJudgement = { verdict: "none", now: null, low: null, high: null, usual: null, less: 0, more: 0 };
  if (!spans.length) return none;
  // The last time it was that low or high: the one people remember.
  const low = spans.reduce((a, s) => (s.price <= a.price ? s : a));
  const high = spans.reduce((a, s) => (s.price >= a.price ? s : a));
  const long = (s: PriceSpan) => Math.max(1, s.to - s.from);
  const total = spans.reduce((n, s) => n + long(s), 0);
  let half = total / 2;
  const usual = [...spans].sort((a, b) => a.price - b.price).find((s) => (half -= long(s)) <= 0)?.price ?? null;
  const last = spans.at(-1)!;
  const at = last.to >= now ? last : null;
  const base = { now: at, low, high, usual };
  if (!at) return { ...none, ...base, verdict: "unsold" };
  const share = (test: (s: PriceSpan) => boolean) => spans.reduce((n, s) => n + (test(s) ? long(s) : 0), 0) / total;
  const less = share((s) => s.price < at.price);
  const more = share((s) => s.price > at.price);
  const verdict: PriceVerdict = spans.length === 1 ? "single" : low.price === high.price ? "steady" : at.price === low.price ? "lowest" : at.price === high.price && less > 0.5 ? "highest" : more >= 0.65 ? "low" : less >= 0.65 ? "high" : "usual";
  return { ...base, verdict, less, more };
}

/** The spans as a step line. Prices that follow each other are joined upright, a time without a price stays a gap. */
export function stepPath(spans: readonly PriceSpan[], x: (t: number) => number, y: (price: number) => number): string {
  const n = (v: number) => Number(v.toFixed(2));
  let d = "";
  spans.forEach((s, i) => {
    const before = spans[i - 1];
    d += before && before.to === s.from ? `V${n(y(s.price))}` : `M${n(x(s.from))} ${n(y(s.price))}`;
    d += `H${n(Math.max(x(s.to), x(s.from) + 0.01))}`;
  });
  return d;
}

/** A round step for a target price, about a two-hundredth of it: 1.00 for something of 200.00, 200 for 50,000 yen. */
export function priceStep(price: number): number {
  const raw = Math.max(1, price / 200);
  const pow = 10 ** Math.floor(Math.log10(raw));
  const f = raw / pow;
  return Math.max(1, Math.round((f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * pow));
}

/** Dates for the axis: whole days, weeks or first days of a month, at most `count` of them. In UTC. */
export function dateTicks(from: number, to: number, count: number): { at: number; unit: "day" | "month" | "year" }[] {
  const days = (to - from) / DAY_MS;
  if (!(days > 0) || count < 1) return [];
  const step = [1, 2, 7, 14].find((s) => days / s <= count);
  if (step && days < 75) {
    const out = [];
    for (let t = Math.ceil(from / (step * DAY_MS)) * step * DAY_MS; t <= to; t += step * DAY_MS) out.push({ at: t, unit: "day" as const });
    return out;
  }
  const months = [1, 2, 3, 6, 12, 24, 60].find((s) => days / 30.44 / s <= count) ?? 120;
  const first = new Date(from);
  const out: { at: number; unit: "month" | "year" }[] = [];
  for (let m = Math.ceil((first.getUTCFullYear() * 12 + first.getUTCMonth() + (from > Date.UTC(first.getUTCFullYear(), first.getUTCMonth()) ? 1 : 0)) / months) * months; ; m += months) {
    const at = Date.UTC(Math.floor(m / 12), m % 12);
    if (at > to) return out;
    out.push({ at, unit: m % 12 === 0 ? "year" : "month" });
  }
}
