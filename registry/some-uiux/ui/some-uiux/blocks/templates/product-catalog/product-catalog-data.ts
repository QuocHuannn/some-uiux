/** @registry part-of="template-product-catalog" */
/**
 * Sample data for the Product Catalog template: a small stationery shop. Every name, price and figure is invented, and
 * the product pictures are drawn (product-catalog-art.tsx). Replace it with your own catalog.
 */

export type ProductStatus = "active" | "draft" | "archived";
export type ProductArt = "notebook" | "pen" | "ink" | "tape" | "pad" | "pencils" | "roll" | "cards";

export interface CatalogVariant {
  id: string;
  name: string;
  price: number;
  /** What one unit costs you. */
  cost: number;
  sku: string;
  /** Units per location id. */
  stock: Record<string, number>;
}

export interface CatalogProduct {
  id: string;
  name: string;
  art: ProductArt;
  /** Main colour of the drawn picture, #rrggbb. */
  tint: string;
  collection: string;
  status: ProductStatus;
  description: string;
  tags: string[];
  variants: CatalogVariant[];
  /** Channel ids it is listed on. */
  channels: string[];
  /** Units sold per day, oldest first (14 days). */
  daily: number[];
  /** At or under this many units in total it counts as low. */
  lowAt: number;
}

export interface CatalogPlace {
  id: string;
  name: string;
}

export const SAMPLE_SHOP = "Paperwell";
export const SAMPLE_LOCATIONS: CatalogPlace[] = [
  { id: "shelf", name: "Shop floor" },
  { id: "store", name: "Stockroom" },
];
export const SAMPLE_CHANNELS: CatalogPlace[] = [
  { id: "web", name: "Web shop" },
  { id: "market", name: "Saturday market" },
  { id: "trade", name: "Trade orders" },
];
export const SAMPLE_COLLECTIONS: CatalogPlace[] = [
  { id: "paper", name: "Paper goods" },
  { id: "writing", name: "Writing" },
  { id: "desk", name: "Desk" },
];

const v = (id: string, name: string, price: number, cost: number, sku: string, shelf: number, store: number): CatalogVariant => ({ id, name, price, cost, sku, stock: { shelf, store } });

export const SAMPLE_PRODUCTS: CatalogProduct[] = [
  {
    id: "p-dot",
    name: "Dot-grid notebook, A5",
    art: "notebook",
    tint: "#5f7d6a",
    collection: "paper",
    status: "active",
    description: "Lay-flat stitched binding, 192 pages of 100 gsm paper that takes fountain pen ink without bleeding. Cloth cover in three colours.",
    tags: ["bestseller", "fountain-pen friendly"],
    variants: [v("dot-sage", "Sage cloth", 18, 6.2, "PW-NB-A5-SG", 14, 30), v("dot-clay", "Clay cloth", 18, 6.2, "PW-NB-A5-CL", 3, 6), v("dot-night", "Night cloth", 18, 6.2, "PW-NB-A5-NT", 9, 12)],
    channels: ["web", "market", "trade"],
    daily: [6, 4, 7, 9, 5, 12, 14, 6, 5, 8, 7, 11, 15, 9],
    lowAt: 15,
  },
  {
    id: "p-pocket",
    name: "Pocket notebooks, set of 3",
    art: "notebook",
    tint: "#c0703f",
    collection: "paper",
    status: "active",
    description: "Three A6 notebooks with kraft covers: lined, squared and plain.",
    tags: ["gift"],
    variants: [v("pk-1", "Kraft", 12, 3.9, "PW-NB-A6-3", 22, 40)],
    channels: ["web", "market"],
    daily: [3, 2, 4, 3, 6, 9, 8, 2, 3, 4, 2, 7, 10, 6],
    lowAt: 10,
  },
  {
    id: "p-brass",
    name: "Brass fountain pen",
    art: "pen",
    tint: "#b08d3c",
    collection: "writing",
    status: "active",
    description: "Turned from solid brass that darkens with use. Takes standard international cartridges and a converter, both included.",
    tags: ["gift", "heirloom"],
    variants: [v("br-f", "Fine nib", 64, 27, "PW-FP-BR-F", 4, 6), v("br-m", "Medium nib", 64, 27, "PW-FP-BR-M", 2, 1)],
    channels: ["web", "trade"],
    daily: [1, 0, 2, 1, 1, 3, 2, 0, 1, 1, 2, 1, 4, 2],
    lowAt: 6,
  },
  {
    id: "p-gall",
    name: "Iron gall ink, 50 ml",
    art: "ink",
    tint: "#2f4a78",
    collection: "writing",
    status: "active",
    description: "Goes on blue and dries to a deep grey-black that will not wash out. For steel nibs; rinse the pen every few weeks.",
    tags: ["archival"],
    variants: [v("ig-bb", "Blue-black", 16, 5.5, "PW-INK-IG-BB", 8, 18), v("ig-sp", "Sepia", 16, 5.5, "PW-INK-IG-SP", 5, 0)],
    channels: ["web", "market", "trade"],
    daily: [2, 3, 2, 1, 4, 5, 3, 2, 2, 3, 1, 4, 6, 3],
    lowAt: 8,
  },
  {
    id: "p-harbour",
    name: "Bottled ink, Harbour green",
    art: "ink",
    tint: "#2e7b74",
    collection: "writing",
    status: "active",
    description: "A shading teal-green, mixed for us in small batches.",
    tags: ["limited"],
    variants: [v("hb-1", "30 ml", 14, 4.8, "PW-INK-HG-30", 0, 0)],
    channels: ["web"],
    daily: [4, 3, 5, 2, 3, 1, 2, 0, 0, 0, 0, 0, 0, 0],
    lowAt: 5,
  },
  {
    id: "p-washi",
    name: "Washi tape, set of 4",
    art: "tape",
    tint: "#d07a8c",
    collection: "desk",
    status: "active",
    description: "Four rolls in muted prints, 15 mm wide and 10 m long. Tears by hand and lifts off paper cleanly.",
    tags: ["gift"],
    variants: [v("wt-1", "Muted prints", 8, 2.1, "PW-WT-4", 31, 60)],
    channels: ["web", "market"],
    daily: [5, 4, 6, 8, 6, 11, 13, 4, 5, 6, 5, 9, 12, 7],
    lowAt: 20,
  },
  {
    id: "p-pad",
    name: "Linen desk pad",
    art: "pad",
    tint: "#8a8f99",
    collection: "desk",
    status: "active",
    description: "A heavy linen mat with a cork back, 60 × 35 cm, that keeps the desk quiet under a keyboard and a notebook.",
    tags: [],
    variants: [v("dp-st", "Stone", 36, 14, "PW-DP-ST", 3, 5), v("dp-ch", "Charcoal", 36, 14, "PW-DP-CH", 6, 4)],
    channels: ["web"],
    daily: [1, 1, 0, 2, 1, 2, 3, 1, 0, 1, 1, 2, 2, 1],
    lowAt: 6,
  },
  {
    id: "p-pencil",
    name: "Graphite pencils, box of 12",
    art: "pencils",
    tint: "#3f3f46",
    collection: "writing",
    status: "active",
    description: "Cedar pencils from HB to 6B, two of each, in a slide-open tin.",
    tags: ["school"],
    variants: [v("gp-12", "HB to 6B", 11, 3.6, "PW-PC-12", 12, 25)],
    channels: ["web", "market", "trade"],
    daily: [2, 2, 3, 2, 4, 6, 5, 2, 2, 3, 3, 5, 7, 4],
    lowAt: 10,
  },
  {
    id: "p-cards",
    name: "Letterpress cards, pack of 6",
    art: "cards",
    tint: "#9a4b5c",
    collection: "paper",
    status: "active",
    description: "Six folded cards pressed by hand on cotton board, with envelopes.",
    tags: ["gift"],
    variants: [v("lc-6", "Mixed", 15, 5.4, "PW-CD-6", 7, 9)],
    channels: ["web", "market"],
    daily: [1, 2, 1, 3, 2, 4, 6, 1, 2, 2, 1, 3, 5, 3],
    lowAt: 8,
  },
  {
    id: "p-planner",
    name: "Week planner, 2027",
    art: "notebook",
    tint: "#4b5d8a",
    collection: "paper",
    status: "draft",
    description: "A week on two pages with a ribbon and a fold-out year at the back.",
    tags: ["seasonal"],
    variants: [v("wp-27", "Indigo", 20, 7.1, "PW-PL-27", 0, 48)],
    channels: [],
    daily: Array(14).fill(0),
    lowAt: 10,
  },
  {
    id: "p-sketch",
    name: "Sketchbook, 160 gsm",
    art: "notebook",
    tint: "#a39566",
    collection: "paper",
    status: "draft",
    description: "",
    tags: [],
    variants: [v("sb-a4", "A4", 24, 8.3, "PW-SB-A4", 0, 0), v("sb-a5", "A5", 19, 6.4, "PW-SB-A5", 0, 0)],
    channels: [],
    daily: Array(14).fill(0),
    lowAt: 6,
  },
  {
    id: "p-roll",
    name: "Waxed canvas pen roll",
    art: "roll",
    tint: "#6b5a43",
    collection: "writing",
    status: "archived",
    description: "Holds eight pens. Replaced by the leather roll next spring.",
    tags: [],
    variants: [v("pr-8", "Tobacco", 28, 11, "PW-PR-8", 2, 0)],
    channels: [],
    daily: [0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
    lowAt: 2,
  },
];

const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
export const formatPrice = (n: number) => gbp.format(n);
export const stockOf = (p: Pick<CatalogProduct, "variants">) => p.variants.reduce((s, x) => s + Object.values(x.stock).reduce((a, b) => a + b, 0), 0);
export const variantStock = (x: CatalogVariant) => Object.values(x.stock).reduce((a, b) => a + b, 0);
export type StockLevel = "out" | "low" | "ok";
export const levelOf = (p: CatalogProduct): StockLevel => {
  const n = stockOf(p);
  return n === 0 ? "out" : n <= p.lowAt ? "low" : "ok";
};
/** "£18.00" or "£19.00 to £24.00". */
export function priceRange(p: Pick<CatalogProduct, "variants">): string {
  const prices = p.variants.map((x) => x.price);
  if (!prices.length) return "No price";
  const lo = Math.min(...prices);
  const hi = Math.max(...prices);
  return lo === hi ? formatPrice(lo) : `${formatPrice(lo)} to ${formatPrice(hi)}`;
}
