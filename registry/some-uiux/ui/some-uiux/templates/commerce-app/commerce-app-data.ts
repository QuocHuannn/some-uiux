/**
 * The data behind the Commerce App: a made-up shop, Lumvale, that prints lamps on a small print farm in Ghent and
 * sells them through its web store, a weekend market and a few interior shops. Every screen derives from the two
 * arrays exported here, ORDERS and PRODUCTS; customers are a third list the orders point to. Money is in cents (USD).
 *
 * The orders are generated from a fixed seed so the numbers stay the same on the server and in the browser, then a
 * few are written out by hand (the cracked sconce, the parcel sent back from Turin). Replace all of it with yours.
 */
import type { EventKind } from "@/components/ui/some-uiux/blocks/crm/record-timeline-utils";

/* ── Types ── */

export type Screen = "overview" | "orders" | "order" | "products" | "product" | "shipping" | "customers" | "customer";

export interface CommerceRoute {
  screen: Screen;
  /** The order number, product id or customer id on a record screen. */
  id?: string;
}

export type Collection = "Table" | "Pendant" | "Wall" | "Floor" | "Parts";
export type ProductStatus = "active" | "draft" | "archived";

export interface Colourway {
  name: string;
  /** The swatch shown when there is no photo. */
  hex: string;
}

export interface SizeOption {
  name: string;
  /** Price in cents. */
  price: number;
}

export interface Product {
  /** Also the slug in #/products/<id>. */
  id: string;
  name: string;
  collection: Collection;
  status: ProductStatus;
  material: string;
  colours: Colourway[];
  sizes: SizeOption[];
  fittings: string[];
  /** The key of its photo in `images`. Without a photo the first colourway shows as a swatch. */
  image?: string;
  description: string;
  tags: string[];
  /** Days on the farm per print, for "Prints to order". */
  printDays: number;
  /** What the product page lists: height, shade, cable... The agent proposes the ones that are missing. */
  facts: Record<string, string>;
  /** A variant at or below this many is low. */
  lowAt: number;
}

export interface Variant {
  sku: string;
  colour: string;
  size: string;
  fitting: string;
  price: number;
  /** 0 means it prints to order. */
  stock: number;
}

export type Channel = "Web store" | "Market" | "Wholesale";
export type Carrier = "Parcelway" | "Kestrel Express" | "Lowland Post";
/** Where the parcel is. "queued" waits for a printer. */
export type Stage = "queued" | "printing" | "packed" | "shipped" | "delivered" | "returned";
export type Payment = "paid" | "pending" | "partial" | "refunded";

export interface OrderLine {
  product: string;
  colour: string;
  size: string;
  fitting: string;
  qty: number;
  /** Price of one, in cents. */
  unit: number;
}

/** Something that happened to an order beyond its stages: a note, an email, a refund, a rebooking. */
export interface OrderEvent {
  id: string;
  kind: EventKind;
  /** ISO date and time. */
  at: string;
  title: string;
  body?: string;
  author?: string;
  detail?: string;
}

export interface Order {
  /** "LV-20482". Also the id in #/orders/<no>. */
  no: string;
  customer: string;
  /** ISO date and time. */
  placedAt: string;
  channel: Channel;
  lines: OrderLine[];
  /** Shipping in cents. */
  shipping: number;
  stage: Stage;
  payment: Payment;
  /** Refunded so far, in cents. */
  refunded: number;
  carrier: Carrier;
  tracking?: string;
  /** A shipping label is bought. */
  label: boolean;
  /** The last four digits of the card it was paid with. */
  card: string;
  archived?: boolean;
  /** The courier marked it as damaged on delivery. */
  damaged?: boolean;
  /** Notes, emails, refunds and rebookings, added as they happen. */
  log: OrderEvent[];
}

export interface Customer {
  /** Also the id in #/customers/<id>. */
  id: string;
  name: string;
  email: string;
  city: string;
  country: string;
  /** ISO date of the first order or sign-up. */
  since: string;
  wholesale?: boolean;
  tags: string[];
  avatar?: string;
}

/* ── The clock: the demo is fixed at Tuesday, December 1, 2026, 08:40 UTC. ── */

export const NOW = Date.UTC(2026, 11, 1, 8, 40);
export const TODAY = "2026-12-01";
export const DAY = 86_400_000;
export const HOUR = 3_600_000;

export const SHOP = { name: "Lumvale", domain: "lumvale.example", farm: "Ghent", farmAt: [51.05, 3.72] as [number, number], pickup: "16:00" };

/* ── Products ── */

export const PRODUCTS: Product[] = [
  {
    id: "ripple",
    name: "Ripple table lamp",
    collection: "Table",
    status: "active",
    material: "PLA",
    colours: [
      { name: "Ivory", hex: "#efe8da" },
      { name: "Sand", hex: "#d9c3a0" },
      { name: "Sage", hex: "#a9b89a" },
    ],
    sizes: [
      { name: "Small", price: 7100 },
      { name: "Medium", price: 8900 },
      { name: "Large", price: 11000 },
    ],
    fittings: ["E27", "USB-C"],
    image: "ripple",
    description: "A spiral shade printed in one continuous line, so the light falls in soft bands across the table.",
    tags: ["Bestseller", "Gift wrap"],
    printDays: 2,
    facts: { Height: "24, 32 or 40 cm", Shade: "One continuous spiral line", Cable: "1.8 m fabric, inline switch" },
    lowAt: 3,
  },
  {
    id: "dune",
    name: "Dune pendant",
    collection: "Pendant",
    status: "active",
    material: "PETG",
    colours: [
      { name: "Sand", hex: "#d9c3a0" },
      { name: "Clay", hex: "#c48a6a" },
      { name: "Bone", hex: "#e9e2d3" },
    ],
    sizes: [
      { name: "Medium", price: 12400 },
      { name: "Large", price: 16500 },
    ],
    fittings: ["E27"],
    image: "dune",
    description: "A wide, shallow shade with ridges like wind on sand. It throws its light down and glows at the rim.",
    tags: ["Dining"],
    printDays: 3,
    facts: { Diameter: "42 or 56 cm", Cord: "2 m textile, ceiling cup included", Bulb: "E27 LED, up to 8 W" },
    lowAt: 2,
  },
  {
    id: "moth",
    name: "Moth wall sconce",
    collection: "Wall",
    status: "active",
    material: "PETG",
    colours: [
      { name: "Glacier", hex: "#dde7e4" },
      { name: "Sage", hex: "#a9b89a" },
      { name: "Bone", hex: "#e9e2d3" },
    ],
    sizes: [{ name: "Medium", price: 14900 }],
    fittings: ["E27", "E14"],
    image: "moth",
    description: "Two folded wings on a small wall plate. The light leaks through the print lines like veins in a leaf.",
    tags: ["Bedroom"],
    printDays: 2,
    facts: { Width: "38 cm", Depth: "11 cm", Mount: "Hardwired or plug-in kit" },
    lowAt: 2,
  },
  {
    id: "coral",
    name: "Coral floor lamp",
    collection: "Floor",
    status: "active",
    material: "PLA",
    colours: [
      { name: "Terracotta", hex: "#c96a45" },
      { name: "Bone", hex: "#e9e2d3" },
    ],
    sizes: [{ name: "Tall", price: 35000 }],
    fittings: ["E27"],
    image: "coral",
    description: "An open lattice shade on a slim black stand, printed in one piece without supports.",
    tags: ["Living room"],
    printDays: 4,
    facts: { Height: "148 cm", Base: "Powder-coated steel, 26 cm", Switch: "Foot switch" },
    lowAt: 1,
  },
  {
    id: "pebble",
    name: "Pebble desk lamp",
    collection: "Table",
    status: "active",
    material: "PLA",
    colours: [
      { name: "Moss", hex: "#7c8a5a" },
      { name: "Bone", hex: "#e9e2d3" },
      { name: "Clay", hex: "#c48a6a" },
    ],
    sizes: [{ name: "Small", price: 5400 }],
    fittings: ["USB-C"],
    image: "pebble",
    description: "A heavy, rounded base and a small dome. Charges over USB-C and dims with a tap on the shade.",
    tags: ["Desk", "Gift wrap"],
    printDays: 1,
    facts: { Height: "21 cm", Battery: "2,000 mAh, about 9 hours", Dimming: "Three steps, tap the shade" },
    lowAt: 4,
  },
  {
    id: "fold",
    name: "Fold pendant",
    collection: "Pendant",
    status: "active",
    material: "PLA",
    colours: [
      { name: "White", hex: "#f2f1ee" },
      { name: "Ivory", hex: "#efe8da" },
      { name: "Graphite", hex: "#4a4b4f" },
    ],
    sizes: [
      { name: "Medium", price: 10900 },
      { name: "Large", price: 14200 },
    ],
    fittings: ["E27"],
    image: "fold",
    description: "Faceted like folded paper, but printed, so it keeps its shape for years and wipes clean.",
    tags: ["Bestseller"],
    printDays: 2,
    facts: { Diameter: "30 or 40 cm", Cord: "2 m textile", Bulb: "E27 LED, up to 8 W" },
    lowAt: 2,
  },
  {
    id: "lattice",
    name: "Lattice table lamp",
    collection: "Table",
    status: "active",
    material: "Wood PLA",
    colours: [
      { name: "Oak", hex: "#c8a06a" },
      { name: "Walnut", hex: "#7a5236" },
    ],
    sizes: [
      { name: "Small", price: 9900 },
      { name: "Medium", price: 12900 },
    ],
    fittings: ["E27", "USB-C"],
    image: "lattice",
    description: "A honeycomb cylinder printed in wood-filled PLA, sanded by hand so it feels like turned oak.",
    tags: ["Living room"],
    printDays: 3,
    facts: { Height: "22 or 30 cm", Finish: "Hand sanded, oiled", Cable: "1.8 m fabric, inline switch" },
    lowAt: 2,
  },
  {
    id: "halo",
    name: "Halo wall lamp",
    collection: "Wall",
    status: "draft",
    material: "PLA",
    colours: [{ name: "Graphite", hex: "#4a4b4f" }],
    sizes: [
      { name: "Medium", price: 11900 },
      { name: "Large", price: 15500 },
    ],
    fittings: ["LED ring"],
    image: "halo",
    description: "",
    tags: ["New"],
    printDays: 2,
    facts: { Diameter: "35 or 50 cm" },
    lowAt: 1,
  },
  {
    id: "tide",
    name: "Tide pendant",
    collection: "Pendant",
    status: "draft",
    material: "PETG",
    colours: [{ name: "Harbour", hex: "#8fa3b3" }],
    sizes: [{ name: "Medium", price: 16100 }],
    fittings: ["E27"],
    image: "tide",
    description: "",
    tags: ["New"],
    printDays: 3,
    facts: { Diameter: "34 cm" },
    lowAt: 1,
  },
  {
    id: "cap",
    name: "Cap bedside lamp",
    collection: "Table",
    status: "active",
    material: "PLA",
    colours: [{ name: "Bone", hex: "#e9e2d3" }],
    sizes: [{ name: "Small", price: 6200 }],
    fittings: ["USB-C"],
    image: "cap",
    description: "A mushroom of a lamp for the bedside, warm at its lowest step and bright enough to read by at its top.",
    tags: ["Bedroom"],
    printDays: 1,
    facts: { Height: "19 cm", Battery: "1,600 mAh, about 7 hours" },
    lowAt: 3,
  },
  {
    id: "spare-shade",
    name: "Ripple spare shade",
    collection: "Parts",
    status: "active",
    material: "PLA",
    colours: [
      { name: "Ivory", hex: "#efe8da" },
      { name: "Sand", hex: "#d9c3a0" },
    ],
    sizes: [
      { name: "Small", price: 3100 },
      { name: "Medium", price: 4500 },
    ],
    fittings: ["Shade only"],
    image: "spare-shade",
    description: "A spare or second shade for a Ripple lamp. Twists onto the base, no tools.",
    tags: ["Parts"],
    printDays: 1,
    facts: { Fits: "Ripple table lamp, same size" },
    lowAt: 3,
  },
  {
    id: "globe-bulb",
    name: "Filament globe bulb",
    collection: "Parts",
    status: "active",
    material: "Glass",
    colours: [{ name: "Amber", hex: "#d9a24b" }],
    sizes: [{ name: "One size", price: 1200 }],
    fittings: ["E27"],
    image: "globe-bulb",
    description: "A warm 4 W LED filament in a clear globe, the bulb we photograph every lamp with.",
    tags: ["Parts"],
    printDays: 0,
    facts: { Power: "4 W LED, 2200 K", Life: "15,000 hours" },
    lowAt: 10,
  },
];

const PRODUCT_CODE: Record<string, string> = { ripple: "RIP", dune: "DUN", moth: "MOT", coral: "COR", pebble: "PEB", fold: "FLD", lattice: "LAT", halo: "HAL", tide: "TID", cap: "CAP", "spare-shade": "RSS", "globe-bulb": "GLB" };

/** A small stable hash, so stock and generated numbers are the same everywhere. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function skuOf(productId: string, colour: string, size: string, fitting: string): string {
  const f = fitting.replace(/[^A-Z0-9]/gi, "").slice(0, 4).toUpperCase();
  return `${PRODUCT_CODE[productId] ?? productId.slice(0, 3).toUpperCase()}-${colour.slice(0, 2).toUpperCase()}-${size[0]}-${f}`;
}

/** Every colour x size x fitting of a product, with its price and the stock on the shelf (0 prints to order). */
export function variantsOf(p: Product): Variant[] {
  const out: Variant[] = [];
  for (const c of p.colours)
    for (const s of p.sizes)
      for (const f of p.fittings) {
        const h = hash(`${p.id}|${c.name}|${s.name}|${f}`);
        const stock = p.status === "draft" ? 0 : h % 7 === 0 ? 0 : h % 5 === 0 ? 1 + (h % 2) : 3 + (h % 23);
        out.push({ sku: skuOf(p.id, c.name, s.name, f), colour: c.name, size: s.name, fitting: f, price: s.price, stock });
      }
  return out;
}

export interface StockSummary {
  total: number;
  low: number;
  toOrder: number;
  variants: number;
}

export function stockOf(p: Product): StockSummary {
  const v = variantsOf(p);
  return { total: v.reduce((s, x) => s + x.stock, 0), low: v.filter((x) => x.stock > 0 && x.stock <= p.lowAt).length, toOrder: v.filter((x) => x.stock === 0).length, variants: v.length };
}

export const priceRange = (p: Product): [number, number] => [Math.min(...p.sizes.map((s) => s.price)), Math.max(...p.sizes.map((s) => s.price))];

/* ── Customers ── */

export const CITIES: Record<string, { country: string; at: [number, number] }> = {
  Gdańsk: { country: "Poland", at: [54.35, 18.65] },
  Warsaw: { country: "Poland", at: [52.23, 21.01] },
  Turin: { country: "Italy", at: [45.07, 7.69] },
  Milan: { country: "Italy", at: [45.46, 9.19] },
  Portland: { country: "United States", at: [45.52, -122.68] },
  Austin: { country: "United States", at: [30.27, -97.74] },
  London: { country: "United Kingdom", at: [51.51, -0.13] },
  Edinburgh: { country: "United Kingdom", at: [55.95, -3.19] },
  Malmö: { country: "Sweden", at: [55.6, 13.0] },
  Dublin: { country: "Ireland", at: [53.35, -6.26] },
  Cork: { country: "Ireland", at: [51.9, -8.47] },
  Utrecht: { country: "Netherlands", at: [52.09, 5.12] },
  Amsterdam: { country: "Netherlands", at: [52.37, 4.9] },
  Copenhagen: { country: "Denmark", at: [55.68, 12.57] },
  Vienna: { country: "Austria", at: [48.21, 16.37] },
  Antwerp: { country: "Belgium", at: [51.22, 4.4] },
  Lyon: { country: "France", at: [45.76, 4.84] },
  Lille: { country: "France", at: [50.63, 3.06] },
  Valencia: { country: "Spain", at: [39.47, -0.38] },
  Barcelona: { country: "Spain", at: [41.39, 2.17] },
  Helsinki: { country: "Finland", at: [60.17, 24.94] },
  Oslo: { country: "Norway", at: [59.91, 10.75] },
  Berlin: { country: "Germany", at: [52.52, 13.4] },
  Munich: { country: "Germany", at: [48.14, 11.58] },
  Ljubljana: { country: "Slovenia", at: [46.06, 14.51] },
};

const person = (id: string, name: string, city: string, since: string, extra: Partial<Customer> = {}): Customer => ({
  id,
  name,
  email: `${name.toLowerCase().replace(/[^a-z ]/g, "").split(" ").join(".")}@mail.example`,
  city,
  country: CITIES[city].country,
  since,
  tags: [],
  ...extra,
});

export const CUSTOMERS: Customer[] = [
  person("marta", "Marta Kowal", "Gdańsk", "2025-03-14", { tags: ["Pendants", "Gift wrap"], avatar: "/demo/avatars/lena-fischer.svg" }),
  person("luca", "Luca Ferri", "Turin", "2026-02-02", { tags: ["Table lamps"] }),
  person("ben", "Ben Hollis", "Portland", "2025-06-20", { tags: ["Table lamps"] }),
  person("priya", "Priya Raman", "London", "2025-09-11", { tags: ["Gift wrap"] }),
  person("clara", "Clara Visser", "Edinburgh", "2025-11-30", { tags: ["Pendants"] }),
  person("jonas", "Jonas Eklund", "Malmö", "2025-01-08", { tags: ["Desk"], avatar: "/demo/avatars/jonas-berg.svg" }),
  person("dev", "Dev Kapoor", "Austin", "2025-05-17", { tags: [] }),
  person("tess", "Tess Berg", "Dublin", "2026-04-22", { tags: ["Bedroom"] }),
  person("iris", "Iris Soto", "Barcelona", "2026-07-03", { tags: [] }),
  person("elin", "Elin Voss", "Utrecht", "2026-08-19", { tags: ["Pendants"] }),
  person("greta", "Greta Lind", "Copenhagen", "2025-10-05", { tags: ["Living room"] }),
  person("anja", "Anja Hart", "Vienna", "2026-01-12", { tags: [] }),
  person("noah", "Noah Laine", "Lyon", "2026-09-02", { tags: [] }),
  person("hugo", "Hugo Moreau", "Lille", "2025-12-09", { tags: ["Market"] }),
  person("maya", "Maya Ortiz", "Valencia", "2026-03-28", { tags: [] }),
  person("sofia", "Sofia Lindgren", "Helsinki", "2025-08-14", { tags: ["Bedroom"], avatar: "/demo/avatars/aiko-tanaka.svg" }),
  person("wren", "Wren Lund", "Oslo", "2026-06-07", { tags: [] }),
  person("oskar", "Oskar Wolf", "Berlin", "2025-04-02", { tags: ["Desk"] }),
  person("ada", "Ada Nowak", "Warsaw", "2026-10-12", { tags: [] }),
  person("finn", "Finn Byrne", "Cork", "2026-05-30", { tags: [] }),
  person("kai", "Kai Jansen", "Amsterdam", "2025-07-25", { tags: ["Market"] }),
  person("mila", "Mila Novak", "Ljubljana", "2026-11-03", { tags: [] }),
  person("leo", "Leo Brandt", "Munich", "2026-02-18", { tags: [], avatar: "/demo/avatars/ivo-brandt.svg" }),
  person("lena", "Lena Brouwer", "Antwerp", "2024-11-20", { wholesale: true, tags: ["Wholesale", "Net 30"], email: "lena@brouwer-interiors.example" }),
  person("sam", "Sam Okafor", "Milan", "2025-02-10", { wholesale: true, tags: ["Wholesale"], email: "sam@lowfield-studio.example" }),
];

/* ── Orders: generated from a seed, then a few written by hand ── */

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const iso = (t: number) => new Date(t).toISOString().replace(/\.\d{3}Z$/, "Z");
const SELLING = PRODUCTS.filter((p) => p.status === "active");
const RETAIL = CUSTOMERS.filter((c) => !c.wholesale);
/** Customers who come back more often get picked more. */
const WEIGHT: Record<string, number> = { marta: 0, luca: 0, ben: 4, priya: 4, clara: 3, jonas: 5, dev: 3, tess: 2, kai: 3, oskar: 3, sofia: 3, greta: 2, hugo: 2 };
const FIRST_NO = 20349;
const COUNT = 150;

function shippingFor(country: string, subtotal: number): number {
  if (subtotal >= 25000) return 0;
  return country === "United States" ? 2900 : country === "Belgium" || country === "Netherlands" ? 690 : 1490;
}

function trackingFor(no: string, carrier: Carrier): string {
  const prefix = carrier === "Parcelway" ? "PW" : carrier === "Kestrel Express" ? "KX" : "LP";
  return `${prefix}${(hash(no + carrier) % 900000000) + 100000000}`;
}

function generate(): Order[] {
  const r = rng(4417);
  const pick = <T>(list: T[]) => list[Math.floor(r() * list.length)];
  const pool = RETAIL.flatMap((c) => Array.from({ length: WEIGHT[c.id] ?? 1 }, () => c.id));
  const start = NOW - 91 * DAY;
  const out: Order[] = [];
  for (let i = 0; i < COUNT; i++) {
    const no = `LV-${FIRST_NO + i}`;
    // Spread evenly with some jitter, a little denser toward today.
    const f = (i + r() * 0.8) / COUNT;
    const placed = Math.min(NOW - 2 * HOUR, start + Math.pow(f, 0.92) * 91 * DAY);
    const wholesale = r() < 0.07;
    const customer = wholesale ? pick(["lena", "sam"]) : pick(pool);
    const c = CUSTOMERS.find((x) => x.id === customer)!;
    const channel: Channel = wholesale ? "Wholesale" : r() < 0.16 ? "Market" : "Web store";
    const lines: OrderLine[] = [];
    const n = wholesale ? 2 + Math.floor(r() * 2) : r() < 0.7 ? 1 : 2;
    for (let k = 0; k < n; k++) {
      const p = pick(SELLING);
      if (lines.some((l) => l.product === p.id)) continue;
      const colour = pick(p.colours).name;
      const size = pick(p.sizes);
      lines.push({ product: p.id, colour, size: size.name, fitting: pick(p.fittings), qty: wholesale ? 4 + Math.floor(r() * 6) : r() < 0.85 ? 1 : 2, unit: wholesale ? Math.round(size.price * 0.6) : size.price });
    }
    const subtotal = lines.reduce((s, l) => s + l.qty * l.unit, 0);
    const age = (NOW - placed) / DAY;
    let stage: Stage = age < 0.6 ? "queued" : age < 2.6 ? (r() < 0.5 ? "printing" : "packed") : age < 3.3 ? (r() < 0.4 ? "printing" : "packed") : age < 7.5 ? "shipped" : "delivered";
    if (age > 3.3 && age < 5 && r() < 0.25) stage = "packed";
    let payment: Payment = wholesale && age < 30 ? "pending" : age < 0.4 && r() < 0.5 ? "pending" : "paid";
    let refunded = 0;
    if (stage === "delivered" && r() < 0.05) {
      stage = "returned";
      payment = "refunded";
      refunded = subtotal;
    }
    const carrier: Carrier = c.country === "United States" ? "Kestrel Express" : r() < 0.78 ? "Parcelway" : "Lowland Post";
    const shipped = stage === "shipped" || stage === "delivered" || stage === "returned";
    out.push({
      no,
      customer,
      placedAt: iso(placed),
      channel,
      lines,
      shipping: channel === "Market" ? 0 : shippingFor(c.country, subtotal),
      stage,
      payment,
      refunded,
      carrier,
      tracking: shipped ? trackingFor(no, carrier) : undefined,
      label: shipped || (stage === "packed" && r() < 0.35),
      card: String(1000 + (hash(no) % 9000)),
      log: [],
    });
  }
  return out;
}

const line = (product: string, colour: string, size: string, fitting: string, qty: number): OrderLine => ({
  product,
  colour,
  size,
  fitting,
  qty,
  unit: PRODUCTS.find((p) => p.id === product)!.sizes.find((s) => s.name === size)!.price,
});

/** The orders written by hand: Marta's five, and Luca's parcel that came back. */
const HAND: Record<string, Partial<Order>> = {
  "LV-20482": {
    customer: "marta",
    placedAt: "2026-11-26T18:03:00Z",
    channel: "Web store",
    lines: [line("moth", "Glacier", "Medium", "E27", 2), line("globe-bulb", "Amber", "One size", "E27", 2), line("pebble", "Moss", "Small", "USB-C", 1)],
    shipping: 1490,
    stage: "delivered",
    payment: "paid",
    refunded: 0,
    carrier: "Parcelway",
    tracking: "PW482091377",
    label: true,
    card: "4417",
    damaged: true,
    log: [
      {
        id: "e-20482-mail",
        kind: "email",
        at: "2026-11-29T07:12:00Z",
        title: "One of the Moth sconces arrived cracked",
        body: "Hi, the parcel came yesterday with a dented corner. One sconce has a cracked wing, the other one and the bulbs are fine. Photo attached. Could you send a new one or refund it? Marta",
        author: "Marta Kowal",
        detail: "Received",
      },
    ],
  },
  "LV-20436": { customer: "marta", placedAt: "2026-11-07T10:21:00Z", channel: "Web store", lines: [line("spare-shade", "Sand", "Small", "Shade only", 1)], shipping: 0, stage: "delivered", payment: "paid", refunded: 0, carrier: "Parcelway", card: "4417" },
  "LV-20405": { customer: "marta", placedAt: "2026-10-18T16:40:00Z", channel: "Web store", lines: [line("ripple", "Ivory", "Small", "E27", 1), line("globe-bulb", "Amber", "One size", "E27", 1)], shipping: 1490, stage: "delivered", payment: "paid", refunded: 0, carrier: "Parcelway", card: "4417" },
  "LV-20396": { customer: "marta", placedAt: "2026-10-09T09:05:00Z", channel: "Web store", lines: [line("dune", "Sand", "Medium", "E27", 1)], shipping: 1490, stage: "delivered", payment: "paid", refunded: 0, carrier: "Parcelway", card: "4417" },
  "LV-20352": { customer: "marta", placedAt: "2026-09-03T12:30:00Z", channel: "Web store", lines: [line("cap", "Bone", "Small", "USB-C", 1)], shipping: 1490, stage: "delivered", payment: "paid", refunded: 0, carrier: "Lowland Post", card: "4417" },
  "LV-20469": {
    customer: "luca",
    placedAt: "2026-11-21T13:48:00Z",
    channel: "Web store",
    lines: [line("ripple", "Sand", "Medium", "E27", 1)],
    shipping: 1490,
    stage: "returned",
    payment: "paid",
    refunded: 0,
    carrier: "Parcelway",
    tracking: "PW469552810",
    label: true,
    card: "8812",
    log: [
      {
        id: "e-20469-back",
        kind: "shipment",
        at: "2026-11-30T15:20:00Z",
        title: "Parcel on its way back to the farm",
        body: "Parcelway could not deliver in Turin: postcode 10121 does not match Via Nizza 48. Returned to sender.",
        author: "Parcelway",
        detail: "Returned",
      },
    ],
  },
};

/** A generated order keeps its number and date but takes on the hand-written fields. */
export const ORDERS: Order[] = generate().map((o) => {
  const hand = HAND[o.no];
  if (!hand) return o.customer === "marta" || o.customer === "luca" ? { ...o, customer: "jonas" } : o;
  const merged = { ...o, ...hand } as Order;
  return { ...merged, tracking: hand.tracking ?? (["shipped", "delivered", "returned"].includes(merged.stage) ? trackingFor(o.no, merged.carrier) : undefined), label: hand.label ?? ["shipped", "delivered", "returned"].includes(merged.stage) };
});

/* ── Derived numbers ── */

export const subtotalOf = (o: Order) => o.lines.reduce((s, l) => s + l.qty * l.unit, 0);
export const totalOf = (o: Order) => subtotalOf(o) + o.shipping;
/** What the shop keeps: the total less what was refunded. */
export const netOf = (o: Order) => totalOf(o) - o.refunded;
export const unitsOf = (o: Order) => o.lines.reduce((s, l) => s + l.qty, 0);
export const placedAt = (o: Order) => Date.parse(o.placedAt);

/** Paid and still on the farm. */
export const toShip = (o: Order) => !o.archived && o.payment !== "pending" && o.payment !== "refunded" && (o.stage === "queued" || o.stage === "printing" || o.stage === "packed");
/** Paid, on the farm and waiting two days or more. */
export const isLate = (o: Order) => toShip(o) && NOW - placedAt(o) >= 2 * DAY;

export interface CustomerStats {
  orders: number;
  spend: number;
  last: number;
  first: number;
}

export function customerStats(orders: Order[]): Map<string, CustomerStats> {
  const m = new Map<string, CustomerStats>();
  for (const o of orders) {
    const t = placedAt(o);
    const s = m.get(o.customer) ?? { orders: 0, spend: 0, last: 0, first: Infinity };
    s.orders += 1;
    s.spend += netOf(o);
    s.last = Math.max(s.last, t);
    s.first = Math.min(s.first, t);
    m.set(o.customer, s);
  }
  return m;
}

export type Segment = "Repeat" | "New" | "At risk" | "Wholesale";

export function segmentOf(c: Customer, s: CustomerStats | undefined): Segment {
  if (c.wholesale) return "Wholesale";
  if (!s || s.orders < 2) return "New";
  return NOW - s.last > 60 * DAY ? "At risk" : "Repeat";
}

/** The products' id to name, for tables and search. */
export const productName = (products: Product[], id: string) => products.find((p) => p.id === id)?.name ?? id;
