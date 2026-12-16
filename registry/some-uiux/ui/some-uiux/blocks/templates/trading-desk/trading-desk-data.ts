/** @registry part-of="template-trading-desk" */
/**
 * Sample data and the deterministic price model for the Trading Desk template. Every ticker and company is invented;
 * candles come from a seeded random walk per ticker and range, so the server and the browser draw the same chart.
 * Replace the symbols with your quotes and the generator with your candle feed.
 */

export type RangeId = "1D" | "1W" | "1M" | "6M" | "1Y";
export type OrderSide = "buy" | "sell";
export type OrderType = "market" | "limit";
export type OrderStatus = "working" | "filled" | "canceled";

export interface DeskSymbol {
  ticker: string;
  name: string;
  sector: string;
  /** Last price at the start of the demo. */
  price: number;
  previousClose: number;
  /** Typical daily move as a fraction, e.g. 0.018. */
  volatility: number;
}

export interface Candle {
  /** Index label, already formatted for the axis ("Jun 3", "10:30"). */
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Position {
  ticker: string;
  shares: number;
  /** Average price paid per share. */
  cost: number;
}

export interface DeskOrder {
  id: string;
  side: OrderSide;
  type: OrderType;
  ticker: string;
  shares: number;
  /** Fill price for filled orders, limit price for working ones. */
  price: number;
  status: OrderStatus;
  /** "10:42", "Dec 15". */
  at: string;
}

export interface DeskEvent {
  id: string;
  text: string;
  amount?: number;
  at: string;
}

export const SAMPLE_SYMBOLS: DeskSymbol[] = [
  { ticker: "HLX", name: "Helix Grid", sector: "Utilities", price: 84.12, previousClose: 82.9, volatility: 0.016 },
  { ticker: "ORBT", name: "Orbit Freight", sector: "Logistics", price: 41.37, previousClose: 42.05, volatility: 0.021 },
  { ticker: "QNTA", name: "Quanta Labs", sector: "Software", price: 228.5, previousClose: 221.8, volatility: 0.028 },
  { ticker: "MRSH", name: "Marsh & Reed", sector: "Retail", price: 19.84, previousClose: 19.9, volatility: 0.019 },
  { ticker: "VELA", name: "Vela Bio", sector: "Health", price: 63.05, previousClose: 60.71, volatility: 0.034 },
  { ticker: "TRNA", name: "Terranova Foods", sector: "Staples", price: 52.6, previousClose: 53.11, volatility: 0.011 },
  { ticker: "KSTL", name: "Keystone Steel", sector: "Materials", price: 33.27, previousClose: 32.98, volatility: 0.024 },
];

export const SAMPLE_WATCHLIST = ["QNTA", "HLX", "VELA", "ORBT", "KSTL", "TRNA", "MRSH"];

export const SAMPLE_POSITIONS: Position[] = [
  { ticker: "HLX", shares: 40, cost: 71.4 },
  { ticker: "QNTA", shares: 12, cost: 240.1 },
  { ticker: "TRNA", shares: 65, cost: 49.85 },
  { ticker: "KSTL", shares: 120, cost: 30.02 },
];

export const SAMPLE_CASH = 18_420.5;

export const SAMPLE_ORDERS: DeskOrder[] = [
  { id: "o1", side: "buy", type: "limit", ticker: "VELA", shares: 30, price: 58.5, status: "working", at: "09:41" },
  { id: "o2", side: "sell", type: "limit", ticker: "KSTL", shares: 50, price: 36, status: "working", at: "09:12" },
  { id: "o6", side: "buy", type: "limit", ticker: "MRSH", shares: 100, price: 18.5, status: "working", at: "Dec 16" },
  { id: "o3", side: "buy", type: "market", ticker: "HLX", shares: 10, price: 81.75, status: "filled", at: "Dec 15" },
  { id: "o4", side: "sell", type: "limit", ticker: "MRSH", shares: 200, price: 22, status: "canceled", at: "Dec 12" },
  { id: "o5", side: "buy", type: "market", ticker: "TRNA", shares: 25, price: 51.2, status: "filled", at: "Dec 9" },
];

export const SAMPLE_EVENTS: DeskEvent[] = [
  { id: "e1", text: "Dividend from Terranova Foods", amount: 42.25, at: "Dec 16" },
  { id: "e2", text: "Bought 10 HLX at $81.75", amount: -817.5, at: "Dec 15" },
  { id: "e3", text: "Canceled sell of 200 MRSH", at: "Dec 12" },
  { id: "e4", text: "Bought 25 TRNA at $51.20", amount: -1280, at: "Dec 9" },
  { id: "e5", text: "Deposit", amount: 5000, at: "Dec 1" },
];

export const RANGES: { id: RangeId; label: string; count: number; step: "5m" | "30m" | "day" | "week" }[] = [
  { id: "1D", label: "1D", count: 78, step: "5m" },
  { id: "1W", label: "1W", count: 65, step: "30m" },
  { id: "1M", label: "1M", count: 22, step: "day" },
  { id: "6M", label: "6M", count: 126, step: "day" },
  { id: "1Y", label: "1Y", count: 52, step: "week" },
];

/** Mulberry32: a tiny seeded generator, so candles are the same on every render. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
const round = (n: number) => Math.round(n * 100) / 100;

const DAY = 86400000;
const END = Date.parse("2026-12-17T00:00:00Z");
const dayFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const timeFmt = new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" });

/**
 * Candles for a symbol and range, ending at the symbol's start price. Walks backwards from the last close so the
 * chart always lands on the quoted price.
 */
export function buildCandles(sym: DeskSymbol, range: RangeId): Candle[] {
  const r = RANGES.find((x) => x.id === range)!;
  const rand = seeded(hash(`${sym.ticker}:${range}`));
  const scale = r.step === "5m" ? 0.18 : r.step === "30m" ? 0.32 : r.step === "week" ? 2.1 : 1;
  const vol = sym.volatility * scale;
  const closes: number[] = new Array(r.count);
  closes[r.count - 1] = sym.price;
  for (let i = r.count - 2; i >= 0; i--) {
    const drift = (rand() - 0.5) * 2 * vol + Math.sin(i / 9) * vol * 0.35;
    closes[i] = Math.max(1, closes[i + 1]! / (1 + drift));
  }
  return closes.map((close, i) => {
    const open = i === 0 ? close * (1 + (rand() - 0.5) * vol) : closes[i - 1]!;
    const hi = Math.max(open, close) * (1 + rand() * vol * 0.6);
    const lo = Math.min(open, close) * (1 - rand() * vol * 0.6);
    const back = r.count - 1 - i;
    const label =
      r.step === "5m" ? timeFmt.format(new Date(END + (9.5 * 60 + i * 5) * 60000)) : r.step === "30m" ? `${dayFmt.format(new Date(END - Math.floor(back / 13) * DAY))} ${timeFmt.format(new Date(END + (9.5 * 60 + (i % 13) * 30) * 60000))}` : dayFmt.format(new Date(END - back * (r.step === "week" ? 7 : 1) * DAY));
    return { label, open: round(open), high: round(hi), low: round(lo), close: round(close), volume: Math.round((0.5 + rand()) * 1_000_000 * (r.step === "5m" ? 0.05 : r.step === "30m" ? 0.2 : r.step === "week" ? 4 : 1)) };
  });
}

/** Simple moving average of closes; null until there are enough candles. */
export function movingAverage(candles: Candle[], n: number): (number | null)[] {
  let s = 0;
  return candles.map((c, i) => {
    s += c.close;
    if (i >= n) s -= candles[i - n]!.close;
    return i >= n - 1 ? round(s / n) : null;
  });
}

/** The next simulated tick for a price: a small seeded step. */
export function nextTick(sym: DeskSymbol, price: number, n: number): number {
  const rand = seeded(hash(`${sym.ticker}:tick:${n}`));
  return Math.max(1, round(price * (1 + (rand() - 0.5) * sym.volatility * 0.12)));
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const formatUsd = (n: number) => usd.format(n);
export const formatPct = (n: number) => `${n >= 0 ? "+" : "−"}${Math.abs(n * 100).toFixed(2)}%`;
export const signed = (n: number) => `${n >= 0 ? "+" : "−"}${usd.format(Math.abs(n))}`;
