/**
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan)
 * src/app/(main)/dashboard/pos/_components/data.ts and utils.ts @fe2ab2e.
 *
 * The counter's menu, its registers, the opening order and two held tickets, plus the money maths. A fictional
 * café and bakery in US dollars; prices are in cents so totals never pick up float error. Replace it with yours.
 */

export type PosCategory = "Coffee" | "Tea" | "Bakery" | "Beans & gear";

/** One drawn picture per kind of product (see point-of-sale-art.tsx). */
export type PosArt = "cup" | "iced" | "teacup" | "pot" | "croissant" | "loaf" | "cookie" | "bun" | "muffin" | "beans" | "mug" | "bottle" | "filters";

export interface PosOption {
  label: string;
  /** Price of this option in cents. */
  price: number;
}

export interface PosProduct {
  sku: string;
  name: string;
  category: PosCategory;
  /** A short line under the name: what it is made of or how it is served. */
  note: string;
  art: PosArt;
  /** Any CSS colour; tints the drawn picture. */
  tint: string;
  /** Sizes, grinds or colours. One option adds straight away; several open a picker. */
  options: PosOption[];
  /** Units on the shelf, or null for drinks made to order. */
  stock: number | null;
}

export interface PosLine {
  sku: string;
  option: string;
  quantity: number;
}

export interface PosOrder {
  lines: PosLine[];
  /** Percent off before tax. */
  discount: number;
}

export interface PosHeldOrder extends PosOrder {
  id: number;
  /** Who it is for, shown in the held list. */
  name: string;
}

export const TAX_RATE = 0.08;
export const DISCOUNTS = [0, 5, 10, 15, 20] as const;
export const REGISTERS = ["Front counter", "Pickup window", "Patio cart"] as const;
export const PAYMENT_METHODS = ["Card", "Cash", "Split"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

const cups = (small: number, large: number): PosOption[] => [
  { label: "8 oz", price: small },
  { label: "12 oz", price: large },
];
const one = (price: number, label = "Single"): PosOption[] => [{ label, price }];

export const PRODUCTS: PosProduct[] = [
  { sku: "2101", name: "Flat white", category: "Coffee", note: "Double ristretto, whole milk", art: "cup", tint: "#b07a4f", options: cups(450, 520), stock: null },
  { sku: "2102", name: "Oat cortado", category: "Coffee", note: "Equal parts espresso and oat", art: "cup", tint: "#c9a27a", options: [{ label: "6 oz", price: 430 }], stock: null },
  { sku: "2103", name: "Long black", category: "Coffee", note: "House blend over hot water", art: "cup", tint: "#5b3a29", options: cups(380, 440), stock: null },
  { sku: "2104", name: "Iced filter", category: "Coffee", note: "Brewed hot, poured over ice", art: "iced", tint: "#7a4a2e", options: [{ label: "16 oz", price: 560 }], stock: null },
  { sku: "2105", name: "Spiced mocha", category: "Coffee", note: "Dark chocolate, cinnamon", art: "cup", tint: "#6d3f2f", options: cups(520, 590), stock: null },
  { sku: "2201", name: "Hojicha latte", category: "Tea", note: "Roasted green tea, steamed milk", art: "teacup", tint: "#a8794f", options: cups(480, 550), stock: null },
  { sku: "2202", name: "Jasmine pot", category: "Tea", note: "Serves two, refilled once", art: "pot", tint: "#8fae7e", options: one(600, "Pot for two"), stock: null },
  { sku: "2203", name: "Iced yuzu tea", category: "Tea", note: "Black tea, yuzu syrup", art: "iced", tint: "#e0a93a", options: [{ label: "16 oz", price: 510 }], stock: null },
  { sku: "3101", name: "Butter croissant", category: "Bakery", note: "Laminated overnight", art: "croissant", tint: "#d99a4e", options: one(395), stock: 9 },
  { sku: "3102", name: "Cardamom bun", category: "Bakery", note: "Knotted, pearl sugar", art: "bun", tint: "#c98a52", options: one(450), stock: 6 },
  { sku: "3103", name: "Rye sourdough", category: "Bakery", note: "Whole loaf, 900 g", art: "loaf", tint: "#8a5a3b", options: [{ label: "Whole", price: 900 }, { label: "Half", price: 500 }], stock: 4 },
  { sku: "3104", name: "Brown butter cookie", category: "Bakery", note: "Sea salt, dark chocolate", art: "cookie", tint: "#b9824c", options: one(325), stock: 14 },
  { sku: "3105", name: "Blueberry muffin", category: "Bakery", note: "Lemon crumb top", art: "muffin", tint: "#5c5fa8", options: one(375), stock: 0 },
  { sku: "4101", name: "House blend", category: "Beans & gear", note: "250 g, chocolate and stone fruit", art: "beans", tint: "#3f6f5a", options: [{ label: "Whole bean", price: 1650 }, { label: "Filter grind", price: 1650 }, { label: "Espresso grind", price: 1650 }], stock: 11 },
  { sku: "4102", name: "Highland single origin", category: "Beans & gear", note: "250 g, washed, citrus", art: "beans", tint: "#a34d3c", options: [{ label: "Whole bean", price: 1900 }, { label: "Filter grind", price: 1900 }], stock: 3 },
  { sku: "4103", name: "Stoneware mug", category: "Beans & gear", note: "Glazed, 10 oz", art: "mug", tint: "#6b7f99", options: [{ label: "Slate", price: 2400 }, { label: "Sand", price: 2400 }], stock: 5 },
  { sku: "4104", name: "Cold brew bottle", category: "Beans & gear", note: "1 litre, keeps a week", art: "bottle", tint: "#4a3527", options: one(1400), stock: 7 },
  { sku: "4105", name: "Paper filters", category: "Beans & gear", note: "Cone, pack of 100", art: "filters", tint: "#d8cbb4", options: one(700, "Pack"), stock: 20 },
];

export const PRODUCT_BY_SKU = new Map(PRODUCTS.map((p) => [p.sku, p]));
export const CATEGORIES: PosCategory[] = ["Coffee", "Tea", "Bakery", "Beans & gear"];

export const INITIAL_ORDER: PosOrder = {
  lines: [
    { sku: "2101", option: "12 oz", quantity: 2 },
    { sku: "3101", option: "Single", quantity: 1 },
  ],
  discount: 0,
};

export const INITIAL_HELD: PosHeldOrder[] = [
  { id: 41, name: "Table 3", lines: [{ sku: "2202", option: "Pot for two", quantity: 1 }, { sku: "3102", option: "Single", quantity: 2 }], discount: 0 },
  { id: 42, name: "Pickup, Ines", lines: [{ sku: "4101", option: "Filter grind", quantity: 1 }, { sku: "2104", option: "16 oz", quantity: 1 }], discount: 10 },
];

/* ── Money ── */

const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const money = (cents: number) => USD.format(cents / 100);

export function priceOf(line: PosLine) {
  return PRODUCT_BY_SKU.get(line.sku)?.options.find((o) => o.label === line.option)?.price ?? 0;
}

export function totalsOf({ lines, discount }: PosOrder) {
  const subtotal = lines.reduce((sum, line) => sum + line.quantity * priceOf(line), 0);
  const savings = Math.round((subtotal * discount) / 100);
  const tax = Math.round((subtotal - savings) * TAX_RATE);
  return { subtotal, savings, tax, total: subtotal - savings + tax, units: lines.reduce((sum, line) => sum + line.quantity, 0) };
}

/** Units per SKU across orders, added to `base`. */
export function unitsBySku(orders: PosOrder[], base: Record<string, number> = {}) {
  const counts = { ...base };
  for (const { lines } of orders) for (const { sku, quantity } of lines) counts[sku] = (counts[sku] ?? 0) + quantity;
  return counts;
}

/** What a held order holds, in a few words: "Jasmine pot, Cardamom bun ×2". */
export function summaryOf(order: PosOrder) {
  return order.lines.map((l) => `${PRODUCT_BY_SKU.get(l.sku)?.name ?? l.sku}${l.quantity > 1 ? ` ×${l.quantity}` : ""}`).join(", ");
}

/** Cash in the drawer: the exact total, then the next round notes above it. */
export function tenderOptions(total: number) {
  const out = [total];
  for (const step of [500, 1000, 2000, 5000, 10000]) {
    const up = Math.ceil(total / step) * step;
    if (up > total && !out.includes(up)) out.push(up);
    if (out.length === 4) break;
  }
  return out;
}
