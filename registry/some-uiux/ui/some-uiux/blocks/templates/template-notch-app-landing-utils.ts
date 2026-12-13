/** Data and helpers for the Notch App Landing template. */

export interface Order {
  id: string;
  name: string;
  amount: string;
  status: "Refund" | "Shipped" | "Delivered";
}

export const ORDERS: Order[] = [
  { id: "#4821", name: "Wool scarf, grey", amount: "EUR 39.00", status: "Refund" },
  { id: "#4817", name: "Desk lamp", amount: "EUR 64.50", status: "Shipped" },
  { id: "#4815", name: "Ceramic mug, set of 2", amount: "EUR 24.00", status: "Refund" },
  { id: "#4809", name: "Notebook set", amount: "EUR 18.00", status: "Delivered" },
  { id: "#4806", name: "Wool socks", amount: "EUR 12.50", status: "Delivered" },
  { id: "#4802", name: "Linen shirt", amount: "EUR 52.00", status: "Delivered" },
  { id: "#4798", name: "Travel kettle", amount: "EUR 41.00", status: "Shipped" },
  { id: "#4791", name: "Desk organiser", amount: "EUR 29.90", status: "Delivered" },
  { id: "#4786", name: "Reading light", amount: "EUR 33.00", status: "Delivered" },
  { id: "#4780", name: "Canvas tote", amount: "EUR 16.00", status: "Delivered" },
];

/** The daily token caps the cap scene offers. */
export const CAPS = [25000, 50000, 100000];
export const USED = 39000;

export interface CapState {
  capLabel: string;
  left: string;
  /** Share of the cap still free, 0 to 1. */
  leftShare: number;
  /** Share of the cap used (over 1 is clamped to 1). */
  usedShare: number;
  over: boolean;
  note: string;
}

const k = (n: number) => `${(n / 1000).toFixed(1)}k`;

/** What the notch shows for `used` tokens against a daily `cap`. */
export function capState(cap: number, used: number = USED): CapState {
  const over = used >= cap;
  const left = Math.max(0, cap - used);
  const share = used / cap;
  return {
    capLabel: k(cap),
    left: k(left),
    leftShare: left / cap,
    usedShare: Math.min(1, share),
    over,
    note: over ? `The notch paused the agent at ${k(cap)} and asked you.` : share >= 0.75 ? "The notch peeked once at 75% and stays quiet." : "Plenty of room. The notch stays quiet.",
  };
}
