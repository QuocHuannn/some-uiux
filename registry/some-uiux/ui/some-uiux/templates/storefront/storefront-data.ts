/**
 * The demo store of the Storefront template: a fictional shop of everyday goods, in US dollars. Replace PRODUCTS and
 * ORDERS with your catalogue and the signed-in customer's orders; the helpers below work on any data of that shape.
 */
import type { ProductKind } from "./storefront-art";

export type Category = "Kitchen" | "Bags" | "Apparel" | "Home" | "Stationery";
export const CATEGORIES: Category[] = ["Kitchen", "Bags", "Apparel", "Home", "Stationery"];

/** A colour family groups product colours for the filter: "Sage" and "Olive" are both Green. */
export type ColorFamily = "Neutral" | "Green" | "Blue" | "Warm" | "Dark";
export const FAMILIES: { id: ColorFamily; hex: string }[] = [
  { id: "Neutral", hex: "#e4dccd" },
  { id: "Green", hex: "#8fa58a" },
  { id: "Blue", hex: "#6f88a8" },
  { id: "Warm", hex: "#c47a52" },
  { id: "Dark", hex: "#3a3836" },
];

export interface ProductColor {
  name: string;
  hex: string;
  family: ColorFamily;
}

export interface Product {
  id: string;
  name: string;
  category: Category;
  /** Price in dollars. */
  price: number;
  /** The price before a sale. Shows struck through with the saving. */
  compareAt?: number;
  kind: ProductKind;
  colors: ProductColor[];
  /** The second option, e.g. sizes or capacities. Omit for one-size products. */
  sizes?: string[];
  /** Name of the second option. Default "Size". */
  sizeLabel?: string;
  /** Sold-out variants as "Colour|Size" ("Colour|*" for every size of a colour). */
  soldOut?: string[];
  rating: number;
  reviews: number;
  /** A tag on the card: "New", "Bestseller". */
  badge?: string;
  summary: string;
  details: string[];
  care: string;
  /** Lower comes first under Featured. */
  rank: number;
  /** Days since it was added, for Newest. */
  addedDaysAgo: number;
}

const C = {
  chalk: { name: "Chalk", hex: "#ebe5d8", family: "Neutral" },
  oat: { name: "Oat", hex: "#d9c9a8", family: "Neutral" },
  natural: { name: "Natural", hex: "#e2d6bd", family: "Neutral" },
  sand: { name: "Sand", hex: "#cbb48e", family: "Neutral" },
  stone: { name: "Stone", hex: "#b8b0a2", family: "Neutral" },
  white: { name: "White", hex: "#f2efe9", family: "Neutral" },
  sage: { name: "Sage", hex: "#9fb59a", family: "Green" },
  olive: { name: "Olive", hex: "#7a7d4a", family: "Green" },
  forest: { name: "Forest", hex: "#3f5e48", family: "Green" },
  sky: { name: "Sky", hex: "#9ab8d4", family: "Blue" },
  navy: { name: "Navy", hex: "#2e3f5c", family: "Blue" },
  slate: { name: "Slate", hex: "#5f7186", family: "Blue" },
  clay: { name: "Clay", hex: "#c98b67", family: "Warm" },
  rust: { name: "Rust", hex: "#a8532f", family: "Warm" },
  terracotta: { name: "Terracotta", hex: "#c06a45", family: "Warm" },
  mustard: { name: "Mustard", hex: "#c99a3a", family: "Warm" },
  ink: { name: "Ink", hex: "#2b2d33", family: "Dark" },
  charcoal: { name: "Charcoal", hex: "#45444a", family: "Dark" },
  black: { name: "Black", hex: "#262422", family: "Dark" },
  smoke: { name: "Smoke", hex: "#7f8b90", family: "Dark" },
  clear: { name: "Clear", hex: "#cfe0e6", family: "Neutral" },
} satisfies Record<string, ProductColor>;

export const PRODUCTS: Product[] = [
  {
    id: "stoneware-mug",
    name: "Stoneware mug",
    category: "Kitchen",
    price: 24,
    kind: "mug",
    colors: [C.chalk, C.sage, C.clay, C.ink],
    soldOut: ["Ink|*"],
    rating: 4.8,
    reviews: 214,
    badge: "Bestseller",
    summary: "A 12 oz mug thrown in small batches, with a glaze that pools a shade darker at the rim. Wide enough to warm both hands.",
    details: ["12 oz (350 ml)", "Lead-free reactive glaze", "Each glaze varies a little", "Made in Portugal"],
    care: "Dishwasher and microwave safe.",
    rank: 1,
    addedDaysAgo: 120,
  },
  {
    id: "canvas-tote",
    name: "Canvas market tote",
    category: "Bags",
    price: 38,
    kind: "tote",
    colors: [C.natural, C.olive, C.black],
    rating: 4.7,
    reviews: 98,
    summary: "Heavy 16 oz canvas with long handles that sit on the shoulder and an inside pocket for keys. Folds flat into a coat pocket.",
    details: ["40 × 38 × 12 cm", "16 oz cotton canvas", "Inside slip pocket", "Carries up to 15 kg"],
    care: "Spot clean, or wash cold and hang to dry.",
    rank: 4,
    addedDaysAgo: 200,
  },
  {
    id: "heavyweight-tee",
    name: "Heavyweight tee",
    category: "Apparel",
    price: 42,
    kind: "tee",
    colors: [C.white, C.stone, C.navy, C.rust],
    sizes: ["XS", "S", "M", "L", "XL"],
    soldOut: ["White|XS", "Navy|L", "Rust|XL"],
    rating: 4.6,
    reviews: 341,
    badge: "Bestseller",
    summary: "A boxy tee in 260 gsm cotton that keeps its shape wash after wash, with a ribbed collar that does not ripple.",
    details: ["260 gsm organic cotton", "Boxy fit, dropped shoulder", "Garment dyed", "Model is 183 cm and wears M"],
    care: "Wash cold inside out. Tumble dry low.",
    rank: 2,
    addedDaysAgo: 60,
  },
  {
    id: "rib-beanie",
    name: "Ribbed wool beanie",
    category: "Apparel",
    price: 32,
    compareAt: 40,
    kind: "beanie",
    colors: [C.oat, C.forest, C.charcoal, C.mustard],
    rating: 4.9,
    reviews: 77,
    summary: "Merino rib with a deep fold-back cuff and a pompom you can snip off. Soft enough to wear all day without itching.",
    details: ["100% merino wool", "One size, stretchy rib", "Removable pompom", "Knitted in Scotland"],
    care: "Hand wash cool, dry flat.",
    rank: 6,
    addedDaysAgo: 18,
  },
  {
    id: "daypack",
    name: "Waxed canvas daypack",
    category: "Bags",
    price: 128,
    kind: "backpack",
    colors: [C.sand, C.olive, C.black],
    soldOut: ["Sand|*"],
    rating: 4.8,
    reviews: 156,
    summary: "A 20 litre pack in waxed canvas that shrugs off rain, with a padded sleeve for a 15 inch laptop and a quick-grab front pocket.",
    details: ["20 litres", "Waxed cotton canvas, leather trim", "Padded 15\" laptop sleeve", "Lifetime repairs"],
    care: "Re-wax once a year. Do not machine wash.",
    rank: 3,
    addedDaysAgo: 90,
  },
  {
    id: "soy-candle",
    name: "Soy candle",
    category: "Home",
    price: 28,
    kind: "candle",
    colors: [
      { name: "Cedar", hex: "#c7b08c", family: "Neutral" },
      { name: "Fig", hex: "#9b7f96", family: "Warm" },
      { name: "Sea salt", hex: "#a9c2c6", family: "Blue" },
    ],
    sizeLabel: "Size",
    sizes: ["8 oz", "14 oz"],
    soldOut: ["Fig|14 oz"],
    rating: 4.5,
    reviews: 189,
    badge: "New",
    summary: "Hand-poured soy wax with a cotton wick in a reusable glass jar. Burns clean for about 50 hours (8 oz).",
    details: ["Soy wax, cotton wick", "About 50 / 85 hours", "Reusable glass jar", "Poured in small batches"],
    care: "Trim the wick to 5 mm before each burn.",
    rank: 5,
    addedDaysAgo: 6,
  },
  {
    id: "glass-carafe",
    name: "Glass carafe",
    category: "Kitchen",
    price: 58,
    kind: "carafe",
    colors: [C.clear, C.smoke],
    rating: 4.4,
    reviews: 52,
    summary: "Mouth-blown borosilicate glass with an oak stopper. Holds a litre of water on the table or by the bed.",
    details: ["1 litre", "Borosilicate glass, oak stopper", "Heat resistant to 150 °C"],
    care: "Hand wash. Wipe the stopper dry.",
    rank: 9,
    addedDaysAgo: 150,
  },
  {
    id: "linen-notebook",
    name: "Linen notebook",
    category: "Stationery",
    price: 18,
    kind: "notebook",
    colors: [C.slate, C.terracotta, C.sage, C.ink],
    sizeLabel: "Paper",
    sizes: ["Dot grid", "Lined", "Blank"],
    soldOut: ["Terracotta|Blank"],
    rating: 4.7,
    reviews: 263,
    summary: "A5, 192 pages of 100 gsm paper that takes fountain pen without bleeding, lay-flat binding and an elastic closure.",
    details: ["A5, 192 pages", "100 gsm acid-free paper", "Lay-flat sewn binding", "Linen-wrapped cover"],
    care: "Keep dry.",
    rank: 7,
    addedDaysAgo: 40,
  },
  {
    id: "field-cap",
    name: "Six-panel field cap",
    category: "Apparel",
    price: 34,
    kind: "cap",
    colors: [C.stone, C.navy, C.olive],
    rating: 4.3,
    reviews: 64,
    badge: "New",
    summary: "Washed cotton twill with a soft, unstructured crown and a brass buckle strap that fits most heads.",
    details: ["Washed cotton twill", "Unstructured six-panel crown", "Adjustable brass buckle"],
    care: "Hand wash cold, reshape and air dry.",
    rank: 10,
    addedDaysAgo: 9,
  },
  {
    id: "terracotta-planter",
    name: "Planter with saucer",
    category: "Home",
    price: 36,
    compareAt: 44,
    kind: "planter",
    colors: [C.terracotta, C.white, C.charcoal],
    sizes: ["S", "M", "L"],
    soldOut: ["White|L"],
    rating: 4.6,
    reviews: 118,
    summary: "Unglazed clay that lets roots breathe, with a drainage hole and a matching saucer. Sized for herbs to a small fiddle-leaf.",
    details: ["S 12 cm · M 16 cm · L 22 cm", "Unglazed earthenware", "Drainage hole, saucer included"],
    care: "Indoor use. Empty the saucer after watering.",
    rank: 8,
    addedDaysAgo: 75,
  },
  {
    id: "wool-throw",
    name: "Striped wool throw",
    category: "Home",
    price: 145,
    kind: "throw",
    colors: [C.oat, C.rust, C.slate],
    rating: 4.9,
    reviews: 41,
    summary: "A generous throw woven from lambswool with a fine stripe and knotted fringe. Warm without weighing you down.",
    details: ["130 × 180 cm", "100% lambswool", "Woven in Wales"],
    care: "Dry clean, or hand wash cold.",
    rank: 11,
    addedDaysAgo: 30,
  },
  {
    id: "steel-bottle",
    name: "Insulated bottle",
    category: "Kitchen",
    price: 32,
    kind: "bottle",
    colors: [C.sage, C.sky, C.black, C.chalk],
    sizeLabel: "Capacity",
    sizes: ["500 ml", "750 ml"],
    soldOut: ["Sky|750 ml"],
    rating: 4.6,
    reviews: 402,
    summary: "Double-walled steel that keeps drinks cold for 24 hours or hot for 12, with a leakproof cap and a loop to carry it.",
    details: ["500 ml / 750 ml", "Double-wall stainless steel", "Cold 24 h, hot 12 h", "Leakproof cap"],
    care: "Hand wash. Not for the freezer.",
    rank: 12,
    addedDaysAgo: 110,
  },
];

export const PRODUCT_BY_ID = new Map(PRODUCTS.map((p) => [p.id, p]));

/* ── Variants ── */

/** Whether a colour and size can be bought. */
export function inStock(p: Product, color: string, size?: string) {
  const sold = p.soldOut ?? [];
  if (sold.includes(`${color}|*`)) return false;
  return !(size && sold.includes(`${color}|${size}`));
}
/** Whether any size of a colour can be bought. */
export function colorInStock(p: Product, color: string) {
  return p.sizes ? p.sizes.some((s) => inStock(p, color, s)) : inStock(p, color);
}
export const productInStock = (p: Product) => p.colors.some((c) => colorInStock(p, c.name));
/** The variant a product page opens on: the first colour and size in stock. */
export function firstVariant(p: Product): { color: string; size?: string } {
  const color = p.colors.find((c) => colorInStock(p, c.name))?.name ?? p.colors[0].name;
  const size = p.sizes ? (p.sizes.find((s) => inStock(p, color, s)) ?? p.sizes[0]) : undefined;
  return { color, size };
}
export const colorOf = (p: Product, name: string) => p.colors.find((c) => c.name === name) ?? p.colors[0];

/* ── Cart and orders ── */

export interface CartLine {
  /** product|colour|size */
  key: string;
  productId: string;
  color: string;
  size?: string;
  qty: number;
}
export const lineKey = (productId: string, color: string, size?: string) => `${productId}|${color}|${size ?? ""}`;
export const MAX_QTY = 10;
export const FREE_SHIPPING = 75;
export const SHIPPING = 6;
/** Codes the demo accepts, with the share they take off the subtotal. */
export const DISCOUNTS: Record<string, number> = { WELCOME10: 0.1 };

export function cartTotals(lines: CartLine[], code: string | null) {
  const subtotal = lines.reduce((s, l) => s + (PRODUCT_BY_ID.get(l.productId)?.price ?? 0) * l.qty, 0);
  const discount = code ? Math.round(subtotal * (DISCOUNTS[code] ?? 0) * 100) / 100 : 0;
  const shipping = subtotal === 0 || subtotal - discount >= FREE_SHIPPING ? 0 : SHIPPING;
  return { subtotal, discount, shipping, total: subtotal - discount + shipping, count: lines.reduce((n, l) => n + l.qty, 0) };
}

export type OrderStatus = "Processing" | "Shipped" | "Delivered" | "Cancelled";
export interface OrderLine {
  productId: string;
  color: string;
  size?: string;
  qty: number;
  /** The unit price paid. */
  price: number;
}
export interface Order {
  id: string;
  number: number;
  /** ISO date. */
  placedAt: string;
  status: OrderStatus;
  lines: OrderLine[];
  discount: number;
  shipping: number;
  /** For shipped and delivered orders. */
  tracking?: string;
  /** ISO dates of each step reached. */
  steps: Partial<Record<"placed" | "packed" | "shipped" | "delivered", string>>;
  address: string[];
}

export const orderSubtotal = (o: Order) => o.lines.reduce((s, l) => s + l.price * l.qty, 0);
export const orderTotal = (o: Order) => orderSubtotal(o) - o.discount + o.shipping;
export const orderCount = (o: Order) => o.lines.reduce((n, l) => n + l.qty, 0);

export const CUSTOMER = { name: "Noor Haddad", email: "noor@example.com" };
const ADDRESS = ["Noor Haddad", "48 Alder Street, Apt 3", "Portland, OR 97214", "United States"];

/** "Today" in the demo, so the order dates stay put. */
export const TODAY = "2026-12-04";

export const ORDERS: Order[] = [
  {
    id: "o-1041",
    number: 1041,
    placedAt: "2026-12-02",
    status: "Processing",
    lines: [
      { productId: "soy-candle", color: "Cedar", size: "8 oz", qty: 2, price: 28 },
      { productId: "linen-notebook", color: "Slate", size: "Dot grid", qty: 1, price: 18 },
    ],
    discount: 0,
    shipping: 0,
    steps: { placed: "2026-12-02", packed: "2026-12-03" },
    address: ADDRESS,
  },
  {
    id: "o-1033",
    number: 1033,
    placedAt: "2026-11-24",
    status: "Shipped",
    lines: [{ productId: "daypack", color: "Olive", qty: 1, price: 128 }],
    discount: 12.8,
    shipping: 0,
    tracking: "1Z 84F 2E0 39 1128 4471",
    steps: { placed: "2026-11-24", packed: "2026-11-25", shipped: "2026-11-27" },
    address: ADDRESS,
  },
  {
    id: "o-1019",
    number: 1019,
    placedAt: "2026-10-30",
    status: "Delivered",
    lines: [
      { productId: "stoneware-mug", color: "Sage", qty: 2, price: 24 },
      { productId: "glass-carafe", color: "Clear", qty: 1, price: 58 },
    ],
    discount: 0,
    shipping: 0,
    tracking: "1Z 84F 2E0 39 0942 1180",
    steps: { placed: "2026-10-30", packed: "2026-10-31", shipped: "2026-11-01", delivered: "2026-11-04" },
    address: ADDRESS,
  },
  {
    id: "o-1007",
    number: 1007,
    placedAt: "2026-09-12",
    status: "Cancelled",
    lines: [{ productId: "heavyweight-tee", color: "Navy", size: "L", qty: 1, price: 42 }],
    discount: 0,
    shipping: 6,
    steps: { placed: "2026-09-12" },
    address: ADDRESS,
  },
  {
    id: "o-0988",
    number: 988,
    placedAt: "2026-08-03",
    status: "Delivered",
    lines: [
      { productId: "rib-beanie", color: "Forest", qty: 1, price: 40 },
      { productId: "canvas-tote", color: "Natural", qty: 1, price: 38 },
      { productId: "steel-bottle", color: "Sage", size: "750 ml", qty: 1, price: 32 },
    ],
    discount: 0,
    shipping: 0,
    tracking: "1Z 84F 2E0 39 0711 0062",
    steps: { placed: "2026-08-03", packed: "2026-08-04", shipped: "2026-08-04", delivered: "2026-08-07" },
    address: ADDRESS,
  },
];

/* ── Formatting ── */

const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const USD0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
/** "$24" for whole dollars, "$12.80" otherwise. */
export const usd = (n: number) => (Number.isInteger(n) ? USD0 : USD).format(n);
export const usd2 = (n: number) => USD.format(n);
const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const DAY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
export const longDate = (iso: string) => DATE.format(new Date(`${iso}T00:00:00Z`));
export const shortDate = (iso: string) => DAY.format(new Date(`${iso}T00:00:00Z`));
export const variantLabel = (color: string, size?: string) => (size ? `${color} · ${size}` : color);
