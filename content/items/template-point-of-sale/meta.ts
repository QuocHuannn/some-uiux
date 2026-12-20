import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-point-of-sale",
  title: "Point of Sale",
  description:
    "A register for a café counter: find a product by name or scan its SKU, pick a size or grind, and watch the order build beside the catalog with a stepper per line, a member discount, tax and the total. Take card, cash with the change worked out, or a bill split between people. Hold an order while you serve the next person and resume it later; stock counts what is sold, in the order and on hold.",
  section: "Templates",
  category: "Commerce apps",
  usedFor: ["A counter or kiosk register for a café, bakery or small shop", "Taking orders on a tablet behind the counter", "A starting point for any checkout that sells from a catalog in person"],
  examples: [
    {
      title: "Point of Sale",
      controls: [],
      registry: ["template-point-of-sale"],
    },
  ],
  registry: ["template-point-of-sale"],
  props: [
    {
      rows: [
        { name: "layout", type: "\"page\" | \"fill\"", default: "\"page\"", description: "page: the window scrolls and the order column sticks. fill: fills its parent; the catalog and the order scroll on their own." },
        { name: "defaultView", type: "\"grid\" | \"list\"", default: "\"grid\"", description: "The catalog layout it opens with." },
        { name: "storeName", type: "string", default: "\"Larkspur Café\"", description: "Shop name above the title." },
        { name: "onCharge", type: "(sale: PosSale) => void", description: "Called after Charge with the register, the order, the total in cents and the payment: method, cash handed over, or the number of shares. Wire your payment terminal or receipt printer here." },
        { name: "Data", type: "point-of-sale-data.ts", description: "PRODUCTS (SKU, category, options with prices in cents, shelf stock or null for made to order), REGISTERS, DISCOUNTS, TAX_RATE, the opening order and held tickets. A fictional café in US dollars; replace it with yours." },
      ],
    },
  ],
  handles: [
    "Searches name, SKU, description and category as you type, with counts per category that follow the search. Pressing Enter on an exact SKU adds that product, the way a barcode scanner types the code and Enter; an unknown or sold-out SKU says so under the field.",
    "Shows the catalog as a picture grid (two to four columns by width) or a compact list with SKU and stock. Shelf stock reads in words and tone: in stock, a few left, sold out (Add turns into a disabled Sold out). Drinks made to order have no count.",
    "Adds products with one option straight away and opens a picker for sizes, grinds or colours, each with its price. The line it lands on scrolls into view and lifts briefly, and screen readers hear what was added and the new total.",
    "Keeps stock honest across orders: what is left is the shelf minus what was sold, what is in this order and what held orders keep aside, so the plus button stops at the last unit.",
    "Lists the order with a picture, option and unit price, a stepper and a line total per line, a member discount from a dialog, subtotal, discount, tax and a rolling total.",
    "Takes payment by card, by cash with quick amounts (exact, then the next round notes) and the change to hand back, or split two to four ways with shares that add up to the cent. Charge clears the order, counts the sale against stock, toasts the result and calls onCharge.",
    "Holds the open order and starts a fresh one; Held orders lists each ticket with what it holds and its total, and resuming one holds the order you had open. Clear can be undone from the toast.",
    "Moves the order into a bottom sheet behind a View order bar (items and total) when the template is narrower than about 900px, judged by its own width, not the window.",
  ],
  states: [
    { state: "Product added", moves: "The order line scrolls into view and lifts 4px with a brief tint; the total rolls to the new amount", timing: "about 420 ms" },
    { state: "Empty order", moves: "A quiet empty state in the list; Charge and Clear are disabled, Hold too", timing: "none" },
    { state: "Sold out", moves: "The picture greys out and Add becomes a disabled Sold out; the plus button on its order line is disabled", timing: "none" },
    { state: "Search with no match", moves: "An empty state names the search and offers to clear search and filters", timing: "none" },
    { state: "Reduced motion", moves: "No lift on added lines; the total and dialogs change at once", timing: "none" },
  ],
  worksWith: [
    { slug: "segmented-control", title: "Segmented control", note: "Grid or list, the payment method and the number of shares." },
    { slug: "menu", title: "Menu", note: "Held orders, each with its contents and total." },
    { slug: "sheet", title: "Sheet", note: "The order as a bottom sheet on narrow screens." },
    { slug: "animated-number", title: "Animated number", note: "The rolling total." },
  ],
  notes: [
    {
      title: "Focus that never gets lost",
      paragraphs: [
        "Controls that disappear or turn disabled under the focus hand it on: a stepper button to its partner on the same line, a removed line's button to the next line's (or the Current order heading when it was the last), Clear and Charge to that heading, the last unit's Add to search, Hold to Held orders, and resuming the last held ticket to search.",
      ],
    },
    {
      title: "Money in cents",
      paragraphs: ["Prices, totals and shares are whole cents, so the discount, tax and a split bill never drift by a fraction. Tax is taken after the discount."],
    },
  ],
  whenToUse: ["Selling in person from a catalog: a café, bakery, market stall or shop counter, on a tablet or a laptop."],
  whenNotToUse: [
    "Managing the catalog itself (variants, prices, stock by place): use [Product Catalog](/docs/template-product-catalog).",
    "A shop's back office with orders and customers: use [E-commerce Admin](/docs/template-ecommerce-admin).",
  ],
};

export default meta;
