/** Types, sample data and route math for the Delivery Tracker. The sample is invented: a dinner order on an e-bike. */

export interface DeliveryStage {
  id: string;
  label: string;
}

export interface DeliveryItem {
  id: string;
  name: string;
  qty: number;
  /** A second line, such as an option or an allergy note. */
  note?: string;
}

export interface DeliveryOrder {
  /** Shown as "Order #<id>". */
  id: string;
  merchant: string;
  items: DeliveryItem[];
  /** Preformatted, so the server and the browser print the same text. */
  total: string;
  address: string;
}

export interface DeliveryCourier {
  name: string;
  /** Photo URL. Initials are used without it. */
  avatar?: string;
  /** "E-bike", "Van", "On foot". */
  vehicle: string;
}

export interface DeliveryUpdate {
  id: string;
  /** Preformatted clock time, such as "19:31". */
  at: string;
  title: string;
  note?: string;
}

/** One snapshot of the delivery, as your carrier or dispatch webhook reports it. */
export interface DeliveryStatus {
  /** Index into `stages`. The last stage means delivered. */
  stage: number;
  /** One short sentence for the big line: "Riding to you". */
  headline: string;
  detail?: string;
  /** Preformatted arrival clock time. Omit once delivered. */
  eta?: string;
  /** Minutes until arrival; rolls when it changes. */
  minutesAway?: number;
  /** Where the courier is along the drawn route, 0 (merchant) to 1 (your door). */
  route: number;
  /** Newest first. */
  updates: DeliveryUpdate[];
}

export const SAMPLE_STAGES: DeliveryStage[] = [
  { id: "accepted", label: "Accepted" },
  { id: "kitchen", label: "In the kitchen" },
  { id: "riding", label: "On the way" },
  { id: "done", label: "Delivered" },
];

export const SAMPLE_ORDER: DeliveryOrder = {
  id: "4821",
  merchant: "Little Saffron",
  items: [
    { id: "i1", name: "Lamb kofta wrap", qty: 2, note: "Extra pickled onion" },
    { id: "i2", name: "Charred corn salad", qty: 1 },
    { id: "i3", name: "Pistachio rice pudding", qty: 1, note: "No nuts on top" },
  ],
  total: "€41.60",
  address: "Flat 3, 27 Kestrel Row",
};

export const SAMPLE_COURIER: DeliveryCourier = { name: "Idris Mensah", vehicle: "E-bike" };

export const SAMPLE_QUICK_REPLIES = ["Leave it by the blue door", "Ring twice, the bell is quiet", "I'm on my way down"];

const U = {
  paid: { id: "u1", at: "19:08", title: "Order accepted", note: "Paid with the card ending 0042" },
  cooking: { id: "u2", at: "19:12", title: "Cooking started", note: "Little Saffron expects 15 minutes" },
  picked: { id: "u3", at: "19:27", title: "Picked up by Idris", note: "All four dishes sealed in one bag" },
  bridge: { id: "u4", at: "19:33", title: "Crossing Wren Bridge", note: "Traffic is light" },
  close: { id: "u5", at: "19:38", title: "Two streets away" },
  done: { id: "u6", at: "19:41", title: "Delivered", note: "Handed over at the door" },
};

/** Six snapshots of the sample order, from accepted to delivered. The examples step through them. */
export const SAMPLE_TIMELINE: DeliveryStatus[] = [
  { stage: 0, headline: "Order accepted", detail: "Little Saffron is reading your order", eta: "19:52", minutesAway: 44, route: 0, updates: [U.paid] },
  { stage: 1, headline: "Your food is cooking", detail: "Three of four dishes are ready", eta: "19:49", minutesAway: 37, route: 0, updates: [U.cooking, U.paid] },
  { stage: 2, headline: "Idris has your food", detail: "Leaving the kitchen now", eta: "19:45", minutesAway: 18, route: 0.08, updates: [U.picked, U.cooking, U.paid] },
  { stage: 2, headline: "Riding to you", detail: "Over the river, then left at the market", eta: "19:44", minutesAway: 11, route: 0.5, updates: [U.bridge, U.picked, U.cooking, U.paid] },
  { stage: 2, headline: "Almost there", detail: "Look out for a green e-bike", eta: "19:41", minutesAway: 3, route: 0.88, updates: [U.close, U.bridge, U.picked, U.cooking, U.paid] },
  { stage: 3, headline: "Delivered", detail: "Enjoy your dinner", route: 1, updates: [U.done, U.close, U.bridge, U.picked, U.cooking, U.paid] },
];

/* ── Route ── */

export type Point = readonly [number, number];

/** The sample route in map units (the map is 320 × 128): out of the kitchen, over the bridge, along the market. */
export const SAMPLE_ROUTE: Point[] = [
  [30, 98],
  [96, 98],
  [96, 42],
  [206, 42],
  [206, 78],
  [290, 78],
];

const segLen = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** The route cut at `t` (0 to 1 of its length): the points walked so far, ending at the exact spot. */
export function routeUpTo(route: Point[], t: number): Point[] {
  const first = route[0];
  if (!first) return [];
  const total = route.slice(1).reduce((sum, p, i) => sum + segLen(route[i]!, p), 0);
  let left = Math.min(1, Math.max(0, t)) * total;
  const out: Point[] = [first];
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1]!;
    const b = route[i]!;
    const len = segLen(a, b);
    if (left <= len) {
      const k = len === 0 ? 0 : left / len;
      out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
      return out;
    }
    out.push(b);
    left -= len;
  }
  return out;
}

export const pathOf = (pts: Point[]) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(" ");
