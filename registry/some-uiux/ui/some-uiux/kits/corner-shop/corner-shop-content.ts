/**
 * The words, prices and pictures of the Corner Shop kit: Nettle Row, a made-up shop for lamps and teapots, in pounds.
 * The pictures under /demo are the kit's own samples: put yours in public/ and change the addresses here.
 */
import type { OrderLine, TaxLine } from "../../blocks/checkout/checkout-utils";
import type { DeliveryCourier, DeliveryOrder, DeliveryStage, DeliveryStatus } from "../../delivery-tracker/delivery-tracker";
import type { ProductGalleryColor } from "../../product-gallery/product-gallery";

export const NAME = "Nettle Row";

export const NAV = [
  { label: "Lamps", href: "#lamps" },
  { label: "Teapots", href: "#teapot" },
  { label: "Repairs", href: "#repairs" },
  { label: "Visit us", href: "#visit" },
];

export const HERO = { src: "/demo/workspace/kitchen-table.webp", alt: "A wooden kitchen table by a window with herbs on the sill and a stoneware bowl of pears and apples" };

/** Two things from the shelf beside it. */
export const HERO_LAMPS = [
  { src: "/demo/commerce-app/moth.webp", alt: "A wall lamp with four pale green wings" },
  { src: "/demo/commerce-app/halo.webp", alt: "A dark ring that lights the wall behind it" },
];

export interface Product {
  id: string;
  name: string;
  note: string;
  /** In pence. */
  price: number;
  image: string;
  /** How many are left, when it is few. */
  left?: number;
}

const lamp = (file: string) => `/demo/commerce-app/${file}.webp`;

export const PRODUCTS: Product[] = [
  { id: "mushroom", name: "Mushroom lamp", note: "Milk glass, dims by touch", price: 6800, image: lamp("cap") },
  { id: "pebble", name: "Pebble lamp", note: "Cast stone, moss green", price: 8200, image: lamp("pebble"), left: 3 },
  { id: "twist", name: "Twist lamp", note: "Pleated porcelain", price: 7400, image: lamp("ripple") },
  { id: "coral", name: "Coral lamp", note: "Fired clay on an iron foot", price: 9600, image: lamp("coral") },
  { id: "dune", name: "Dune pendant", note: "Carved ash, 40 cm", price: 11000, image: lamp("dune") },
  { id: "fold", name: "Fold pendant", note: "Linen paper, packs flat", price: 5400, image: lamp("fold"), left: 1 },
  { id: "bulb", name: "Spiral bulb", note: "Dims to candlelight", price: 1400, image: lamp("globe-bulb") },
  { id: "comb", name: "Honeycomb lamp", note: "Cherry wood, cut by hand", price: 12800, image: lamp("lattice") },
];

/* ── The teapot ── */

const VIEWS = [
  { frame: "00", from: "from the side" },
  { frame: "05", from: "turned towards you" },
  { frame: "10", from: "from the handle" },
  { frame: "20", from: "from the other side" },
];
const glaze = (value: string, label: string, swatch: string): ProductGalleryColor => ({
  value,
  label,
  swatch,
  images: VIEWS.map((v) => ({ src: `/demo/turntable/${value}-${v.frame}.webp`, alt: `Teapot in ${label.toLowerCase()} glaze, ${v.from}` })),
});
export const TEAPOT = {
  id: "teapot",
  name: "The Tuesday teapot",
  price: 4800,
  text: "Thrown on the wheel by Marta Quill in the yard behind the shop, thirty a month. It holds four cups and pours to the last drop without a drip.",
  glazes: [glaze("celadon", "Celadon", "#b9cfc2"), glaze("chalk", "Chalk", "#ece7de"), glaze("iron", "Iron", "#4a4341")],
  facts: [
    { label: "Holds", value: "0.9 litres" },
    { label: "Care", value: "Dishwasher, top rack" },
    { label: "Delivery", value: "Thursday, by bike" },
  ],
};

/** How many people gave 1, 2, 3, 4 and 5 stars. */
export const STARS = [1, 2, 6, 31, 88];
export const REVIEWS = [
  { name: "Imogen R.", stars: 5, item: "Pebble lamp", text: "The switch had a wobble after a year. I walked in on a Saturday and walked out twenty minutes later with it mended." },
  { name: "Callum D.", stars: 5, item: "Tuesday teapot", text: "It really does not drip. I have stopped putting a cloth under it." },
  { name: "Asha V.", stars: 4, item: "Fold pendant", text: "Folding it took me two tries and a cup of tea. Worth it, the light is lovely and soft." },
];

export const SHOP = [
  { id: "visit", title: "Come by", text: "14 Nettle Row, on the corner with the blue door. Tuesday to Saturday, 10 to 6." },
  { id: "repairs", title: "We mend what we sell", text: "A new cable, a new switch, a chipped lid. Bring it in, we charge for the parts." },
  { id: "delivery", title: "Thursdays by bike", text: "Free in town from £60. Everywhere else it goes by post, packed in paper." },
];

export const FOOTER = [
  { title: "Shop", links: [{ label: "Lamps", href: "#lamps" }, { label: "Teapots", href: "#teapot" }, { label: "Gift cards", href: "#gift-cards" }] },
  { title: "Help", links: [{ label: "Repairs", href: "#repairs" }, { label: "Delivery", href: "#delivery" }, { label: "Send it back", href: "#returns" }] },
  { title: "Nettle Row", links: [{ label: "Visit us", href: "#visit" }, { label: "The makers", href: "#makers" }, { label: "Write to us", href: "#write" }] },
];

/* ── Checkout and the order after it ── */

export const ADDRESS = { name: "Imogen Reyes", street: "Flat 2, 31 Harbour Lane", when: "Thursday 24 December, by bike" };
/** What the shop knows about someone who bought here before. */
export const CUSTOMER = { email: "imogen@example.com", name: ADDRESS.name };
export const LINES: OrderLine[] = [
  { id: "pebble", name: "Pebble lamp", detail: "Moss green", amount: 8200, image: lamp("pebble") },
  { id: "teapot", name: "The Tuesday teapot", detail: "Celadon", amount: 4800, image: "/demo/turntable/celadon-00.webp" },
];
export const VAT: TaxLine = { label: "VAT", rate: 0.2, inclusive: true };
export const TOTAL = "£130";
export const PAID_AT = "2026-12-22T17:42:00Z";

export const ORDER: DeliveryOrder = {
  id: "2214",
  merchant: NAME,
  items: [
    { id: "pebble", name: "Pebble lamp", qty: 1, note: "Moss green" },
    { id: "teapot", name: "The Tuesday teapot", qty: 1, note: "Celadon" },
  ],
  total: TOTAL,
  address: ADDRESS.street,
};
export const STAGES: DeliveryStage[] = [
  { id: "paid", label: "Paid" },
  { id: "packed", label: "Packed" },
  { id: "riding", label: "On the bike" },
  { id: "done", label: "At your door" },
];
/** The bike's way, on the 320 × 128 map of the tracker. */
export const ROUTE: [number, number][] = [[30, 98], [96, 98], [96, 42], [206, 42], [206, 78], [290, 78]];
export const RIDER: DeliveryCourier = { name: "Tomas Birch", vehicle: "Cargo bike" };
export const REPLIES = ["Please ring twice", "Leave it with the neighbour", "I am on my way down"];
export const STATUS: DeliveryStatus = {
  stage: 2,
  headline: "Tomas is on his way",
  detail: "Your parcel is the third of nine",
  eta: "11:20",
  minutesAway: 14,
  route: 0.55,
  updates: [
    { id: "left", at: "10:52", title: "Left the shop" },
    { id: "packed", at: "09:30", title: "Packed in paper and straw", note: "By Marta" },
    { id: "paid", at: "Tue", title: "Paid" },
  ],
};
