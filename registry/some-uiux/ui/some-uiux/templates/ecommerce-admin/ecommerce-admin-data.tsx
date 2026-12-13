/**
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan)
 * src/app/(main)/dashboard/ecommerce/_components/recent-orders-table/data.json and
 * src/app/(main)/dashboard/products/_components/data.ts @5758ace.
 *
 * The demo store of the E-commerce Admin: a fictional shop of home goods, priced in US dollars. Products and
 * customers are plain arrays; six months of orders are generated from a fixed seed, so the server and the browser
 * build the same list and every chart, KPI and table reads from the same orders. Replace all of it with yours.
 */

/** The moment the demo lives in. Dates are UTC and never read the clock, so nothing differs between server and client. */
export const NOW = Date.UTC(2026, 11, 4, 15, 30);
export const DAY = 86_400_000;
/** Days of order history. Twice the longest period, so the 90-day view has a previous period to compare with. */
export const HISTORY = 180;
/** The first day of the history, 00:00 UTC. */
export const FIRST_DAY = Date.UTC(2026, 11, 4) - (HISTORY - 1) * DAY;
/** At or under this many units a product is low on stock. */
export const LOW_STOCK = 10;
/** Orders at or above this subtotal ship free; below it shipping costs SHIPPING_FEE. */
export const FREE_SHIPPING = 75;
export const SHIPPING_FEE = 6;

export const CATEGORIES = ["Kitchen", "Bags", "Home", "Stationery", "Apparel"] as const;
export type Category = (typeof CATEGORIES)[number];
export type ProductStatus = "Active" | "Draft" | "Archived";
/** The drawing on a product's thumbnail. */
export type ProductKind = "mug" | "tote" | "pourover" | "backpack" | "candle" | "throw" | "notebook" | "pen" | "tee" | "beanie" | "carafe" | "board" | "scarf" | "mat" | "planter" | "apron";

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: Category;
  price: number;
  stock: number;
  status: ProductStatus;
  kind: ProductKind;
  /** Which chart colour (1 to 5) tints the thumbnail. */
  tint: 1 | 2 | 3 | 4 | 5;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  street: string;
  /** City, region and postcode as one address line. */
  cityLine: string;
  city: string;
  country: string;
}

export type Payment = "Paid" | "Pending" | "Refunded";
export type Fulfillment = "Unfulfilled" | "Fulfilled";

export interface LineItem {
  productId: string;
  qty: number;
  /** Unit price when the order was placed. */
  price: number;
}

export interface OrderEvent {
  at: number;
  text: string;
}

export interface Order {
  id: string;
  number: number;
  customerId: string;
  placed: number;
  items: LineItem[];
  shipping: number;
  payment: Payment;
  fulfillment: Fulfillment;
  /** Oldest first. */
  timeline: OrderEvent[];
}

/** Picks a tint for a category, so new products match their neighbours. */
export const CATEGORY_TINT: Record<Category, Product["tint"]> = { Kitchen: 4, Bags: 3, Home: 5, Stationery: 1, Apparel: 2 };
export const CATEGORY_KIND: Record<Category, ProductKind> = { Kitchen: "mug", Bags: "tote", Home: "candle", Stationery: "notebook", Apparel: "tee" };
export const CATEGORY_CODE: Record<Category, string> = { Kitchen: "KIT", Bags: "BAG", Home: "HOM", Stationery: "STA", Apparel: "APP" };

export const PRODUCTS: Product[] = [
  { id: "p01", name: "Stoneware mug", sku: "KIT-101", category: "Kitchen", price: 24, stock: 64, status: "Active", kind: "mug", tint: 4 },
  { id: "p02", name: "Linen tote", sku: "BAG-102", category: "Bags", price: 38, stock: 8, status: "Active", kind: "tote", tint: 3 },
  { id: "p03", name: "Ceramic pour-over", sku: "KIT-103", category: "Kitchen", price: 46, stock: 22, status: "Active", kind: "pourover", tint: 4 },
  { id: "p04", name: "Waxed canvas backpack", sku: "BAG-104", category: "Bags", price: 128, stock: 0, status: "Active", kind: "backpack", tint: 3 },
  { id: "p05", name: "Beeswax candle set", sku: "HOM-105", category: "Home", price: 32, stock: 41, status: "Active", kind: "candle", tint: 5 },
  { id: "p06", name: "Wool throw blanket", sku: "HOM-106", category: "Home", price: 96, stock: 6, status: "Active", kind: "throw", tint: 5 },
  { id: "p07", name: "Dot grid notebook", sku: "STA-107", category: "Stationery", price: 16, stock: 150, status: "Active", kind: "notebook", tint: 1 },
  { id: "p08", name: "Brass pen", sku: "STA-108", category: "Stationery", price: 54, stock: 3, status: "Active", kind: "pen", tint: 1 },
  { id: "p09", name: "Organic cotton tee", sku: "APP-109", category: "Apparel", price: 29, stock: 88, status: "Active", kind: "tee", tint: 2 },
  { id: "p10", name: "Merino beanie", sku: "APP-110", category: "Apparel", price: 34, stock: 9, status: "Active", kind: "beanie", tint: 2 },
  { id: "p11", name: "Glass carafe", sku: "KIT-111", category: "Kitchen", price: 42, stock: 27, status: "Active", kind: "carafe", tint: 4 },
  { id: "p12", name: "Walnut serving board", sku: "KIT-112", category: "Kitchen", price: 58, stock: 15, status: "Active", kind: "board", tint: 4 },
  { id: "p13", name: "Recycled wool scarf", sku: "APP-113", category: "Apparel", price: 62, stock: 40, status: "Draft", kind: "scarf", tint: 2 },
  { id: "p14", name: "Cork desk mat", sku: "STA-114", category: "Stationery", price: 44, stock: 0, status: "Active", kind: "mat", tint: 1 },
  { id: "p15", name: "Terracotta planter", sku: "HOM-115", category: "Home", price: 36, stock: 19, status: "Active", kind: "planter", tint: 5 },
  { id: "p16", name: "Canvas apron", sku: "KIT-116", category: "Kitchen", price: 40, stock: 11, status: "Archived", kind: "apron", tint: 4 },
];

/** How often each product lands in a basket (same order as PRODUCTS). Drafts never sell. */
const POPULARITY = [9, 6, 5, 3, 6, 3, 8, 2, 7, 4, 4, 3, 0, 2, 4, 2];

const FIRST = ["Ines", "Tomas", "Priya", "Lena", "Mateo", "Hana", "Daniel", "Clara", "Yusuf", "Sofia", "Owen", "Amara", "Felix", "Maya", "Ravi", "Elena", "Noah", "Leila", "Kenji", "Ana", "Marco", "Zara", "Erik", "Mina"];
const LAST = ["Moreau", "Okafor", "Raman", "Fischer", "Rossi", "Sato", "Abara", "Jensen", "Demir", "Lindgren", "Price", "Nwosu", "Bauer", "Castillo", "Menon", "Petrova", "Kowalski", "Ito", "Silva", "Novak", "Brennan", "Larsen", "Mensah", "Vidal"];
const STREETS = ["Alder Street", "Harbour Road", "Mill Lane", "Cedar Avenue", "Station Road", "Orchard Way", "Bridge Street", "Linden Row", "Quarry Hill", "Elm Court"];
const PLACES: { city: string; line: (n: number) => string; country: string }[] = [
  { city: "Portland", line: (n) => `Portland, OR 972${String(n % 90 + 10)}`, country: "United States" },
  { city: "Austin", line: (n) => `Austin, TX 787${String(n % 90 + 10)}`, country: "United States" },
  { city: "Chicago", line: (n) => `Chicago, IL 606${String(n % 90 + 10)}`, country: "United States" },
  { city: "Toronto", line: () => "Toronto, ON M5V 2T6", country: "Canada" },
  { city: "Leeds", line: () => "Leeds LS1 4AP", country: "United Kingdom" },
  { city: "Cardiff", line: () => "Cardiff CF10 1EP", country: "United Kingdom" },
  { city: "Lyon", line: () => "69002 Lyon", country: "France" },
  { city: "Hamburg", line: () => "20095 Hamburg", country: "Germany" },
  { city: "Copenhagen", line: () => "1050 Copenhagen", country: "Denmark" },
  { city: "Osaka", line: () => "Osaka 530-0001", country: "Japan" },
  { city: "Melbourne", line: () => "Melbourne VIC 3000", country: "Australia" },
  { city: "Dublin", line: () => "Dublin D02 X285", country: "Ireland" },
];

/** A small seeded generator (mulberry32): the same numbers on every run. */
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

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Every possible customer, in a seeded order; the orders below take them one by one as new buyers arrive. */
function customerPool(): Omit<Customer, "id">[] {
  const r = seeded(7);
  const pairs = FIRST.flatMap((_, f) => LAST.map((_, l) => [f, l] as const)).filter(([f, l]) => f !== l);
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  return pairs.map(([f, l]) => {
    const place = PLACES[Math.floor(r() * PLACES.length)];
    const n = 10 + Math.floor(r() * 380);
    return {
      name: `${FIRST[f]} ${LAST[l]}`,
      email: `${plain(FIRST[f])}.${plain(LAST[l])}@mail.example`,
      street: `${n} ${STREETS[Math.floor(r() * STREETS.length)]}`,
      cityLine: place.line(n),
      city: place.city,
      country: place.country,
    };
  });
}

export const subtotalOf = (o: Pick<Order, "items">) => o.items.reduce((s, i) => s + i.qty * i.price, 0);
export const totalOf = (o: Pick<Order, "items" | "shipping">) => subtotalOf(o) + o.shipping;
export const unitsOf = (o: Pick<Order, "items">) => o.items.reduce((s, i) => s + i.qty, 0);
export const trackingOf = (n: number) => `HD${((n * 7919) % 900_000) + 100_000}`;

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

function pick<T>(r: () => number, list: readonly T[], weights: readonly number[]): T {
  const sum = weights.reduce((a, b) => a + b, 0);
  let x = r() * sum;
  for (let i = 0; i < list.length; i++) {
    x -= weights[i];
    if (x < 0) return list[i];
  }
  return list[list.length - 1];
}

/**
 * Six months of orders, oldest first, the customers who placed them (in order of their first purchase, plus three
 * who signed up and never bought), and the store visits per day (for the conversion rate).
 */
function makeStore(): { orders: Order[]; customers: Customer[]; sessions: number[] } {
  const r = seeded(42);
  const pool = customerPool();
  const customers: Customer[] = [];
  const orders: Order[] = [];
  const sessions: number[] = [];
  let number = 1001;
  const newCustomer = () => {
    const c = { id: `c${String(customers.length + 1).padStart(3, "0")}`, ...pool[customers.length] };
    customers.push(c);
    return c;
  };
  for (let d = 0; d < HISTORY; d++) {
    const start = FIRST_DAY + d * DAY;
    const dow = new Date(start).getUTCDay();
    const isToday = d === HISTORY - 1;
    const count = isToday ? 6 : Math.floor(2 + (d / HISTORY) * 2 + (dow === 0 || dow === 6 ? 1.2 : 0) + r() * 2.5);
    const times = Array.from({ length: count }, () => {
      const hour = isToday ? 7 + r() * 8.4 : 7 + r() * 16;
      return start + Math.floor(hour * 60) * 60_000;
    }).sort((a, b) => a - b);
    sessions.push(Math.round(count / (0.022 + r() * 0.012)));
    for (const placed of times) {
      const age = (NOW - placed) / DAY;
      // Four in ten orders come back from an earlier buyer, the earliest buyers most often; the rest are new.
      const returning = customers.length > 20 && (r() < 0.4 || customers.length >= pool.length - 3);
      const customer = returning ? pick(r, customers, customers.map((_, i) => 1 / Math.pow(i + 1, 0.6))) : newCustomer();
      const lines = 1 + Math.floor(r() * r() * 3);
      const items: LineItem[] = [];
      while (items.length < lines) {
        const p = pick(r, PRODUCTS, POPULARITY.map((w, i) => (PRODUCTS[i].status === "Archived" && age < 40 ? 0 : w)));
        if (!items.some((i) => i.productId === p.id)) items.push({ productId: p.id, qty: r() < 0.82 ? 1 : 2, price: p.price });
      }
      const sub = subtotalOf({ items });
      const shipping = sub >= FREE_SHIPPING ? 0 : SHIPPING_FEE;
      const total = sub + shipping;
      const refunded = age > 3 && r() < 0.035;
      const payment: Payment = refunded ? "Refunded" : age < 2.5 && r() < 0.3 ? "Pending" : "Paid";
      const fulfilled = payment !== "Pending" && (age >= 3 || (age >= 0.6 && r() < 0.5));
      const timeline: OrderEvent[] = [{ at: placed, text: "Order placed on the online store" }];
      timeline.push(payment === "Pending" ? { at: placed + 60_000, text: "Payment pending: bank transfer" } : { at: placed + 120_000, text: `Payment of ${money(total)} captured` });
      if (fulfilled) timeline.push({ at: Math.min(NOW - 600_000, placed + Math.floor((4 + r() * 26) * 3_600_000)), text: `Fulfilled · tracking ${trackingOf(number)}` });
      if (refunded) timeline.push({ at: Math.min(NOW - 600_000, placed + Math.floor((1 + r() * 2) * DAY)), text: `Refunded ${money(total)} · customer request` });
      orders.push({ id: `o${number}`, number, customerId: customer.id, placed, items, shipping, payment, fulfillment: fulfilled ? "Fulfilled" : "Unfulfilled", timeline });
      number++;
    }
  }
  for (let i = 0; i < 3; i++) newCustomer();
  return { orders, customers, sessions };
}

const store = makeStore();
/** Every order, newest first. */
export const ORDERS: Order[] = store.orders.slice().reverse();
/** Everyone with an account, in order of their first purchase; the last three have not bought yet. */
export const CUSTOMERS: Customer[] = store.customers;
/** Store visits per day, oldest first (index 0 is FIRST_DAY). Fixed: they do not change with refunds. */
export const SESSIONS: number[] = store.sessions;
