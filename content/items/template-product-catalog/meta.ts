import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-product-catalog",
  title: "Product Catalog",
  description:
    "The products area of a small shop's admin, on the App Shell. The sidebar narrows the catalog to one collection or one place it is sold; status filters carry live counts; search covers names, tags and stock codes; and products show as a picture grid or as a list you put in shop order by dragging. Select several to change their status at once (Undo is one click away). Beside the list, a panel edits the name, status, the price and shop-floor stock of each variant, and where it is sold. Any product also opens as its own page, with an overview (title, status, collection, description, tags, variants), stock by place and two weeks of sales, a panel per variant for price, cost, margin, stock and stock code, and a draft that waits for Save or Discard.",
  section: "Templates",
  category: "Commerce apps",
  usedFor: ["The catalog screens of a store admin", "Editing products quickly from a list, and fully on their own page", "A starting point for any picture-led collection with variants and stock"],
  examples: [
    { title: "Product Catalog", controls: [], registry: ["template-product-catalog"] },
    { title: "Product page", controls: [], registry: ["template-product-catalog"] },
  ],
  registry: ["template-product-catalog"],
  props: [
    {
      rows: [
        { name: "products", type: "CatalogProduct[]", default: "twelve sample products", description: "{ id, name, art, tint, collection, status, description, tags, variants, channels, daily, lowAt }. variants: { id, name, price, cost, sku, stock: { [locationId]: units } }; daily: units sold per day for 14 days; lowAt: the total at or under which stock reads as low." },
        { name: "locations / channels / collections", type: "CatalogPlace[]", default: "two places, three channels, three collections", description: "{ id, name }. The first location is the one the details panel steps; channels and collections fill the sidebar." },
        { name: "shop", type: "string", default: '"Paperwell"', description: "Name in the switcher and the breadcrumb." },
        { name: "defaultProduct / defaultLayout", type: 'string / "grid" | "list"', default: '- / "grid"', description: "Open a product's page first; start on the grid or the list." },
        { name: "today", type: "string", default: '"2026-12-17"', description: "The last day of the sales chart (ISO)." },
        { name: "onProductsChange / onSave", type: "(products) => void / (product) => void", description: "Every product after each change; the product when its page is saved." },
        { name: "layout", type: '"fill" | "page"', default: '"fill"', description: "fill: fills its parent, which needs a height. page: one viewport tall under a sticky topbar." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a screen shown inside another page: no second main landmark, and unique navigation labels." },
        { name: "ProductPicture", type: "component", description: "The drawn stand-in for a product photo ({ art, tint, label? }). Replace it with your images." },
      ],
    },
  ],
  handles: [
    "Scopes, filters, searches and sorts in one pass, with a count on every status and on every sidebar row.",
    "Lays the grid out in two, three or four columns by the width of its pane, and the arrow keys follow those columns.",
    "Puts products in shop order by dragging a row's handle in the list, or with Alt + Up / Down on the row; other sorts lock the order and say so.",
    "Writes stock as words with its own glyph (in stock, low with what is left, sold out), never by colour alone.",
    "Edits from the details panel apply at once; the product page keeps a draft per product, marks it Unsaved in the list, and saves with ⌘ or Ctrl + S.",
    "Works out each variant's margin from its price and cost, and warns in amber under 30%.",
    "Reads two weeks of sales day by day from the keyboard or the pointer, with totals and the busiest day.",
    "Totals the units on hand and the stock at cost in the sidebar, counting to new values as stock changes.",
  ],
  states: [
    { state: "Switch product, tab or variant", moves: "The panel or tab content fades in once", timing: "180ms" },
    { state: "Change stock", moves: "Sidebar totals and the margin count to their new value; sales bars grow from the bottom", timing: "~420ms" },
    { state: "Drag a row", moves: "It lifts with a shadow and the others make room as it passes their middle", timing: "none" },
    { state: "Reduced motion", moves: "No fades or counting; every final value shows at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "app-shell", title: "App shell", note: "Installed with it. Collections and channels are its sidebar groups." },
    { slug: "segmented-control", title: "Segmented control", note: "Installed with it. Status filters, layout, status and the page tabs." },
    { slug: "switch", title: "Switch", note: "Installed with it. Where a product is sold." },
    { slug: "sheet", title: "Sheet", note: "Installed with it. The details and variant panels below 1280px." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Products screen: / focuses search, and Down or Enter from there moves into the products. The grid and the list have one tab stop; the arrow keys move between products, Enter shows one beside the list, X ticks it, and Escape clears every tick. In shop order, Alt + Up / Down moves a list row.",
        "Product page: ⌘ or Ctrl + S saves, J and K step through the variants (Up and Down in the variant list do the same), Escape goes back to the products, and every stock field steps with Up and Down.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "A product's button carries everything you need to choose it: name, price, status, stock and whether it has unsaved changes. Its checkbox is a control of its own, reached with X or the select-all box in the bulk toolbar. In list view the products form a table, and the column behind the current sort carries aria-sort.",
        "The page tabs are a tab list over one tab panel. Every − / + pair sits in a group named after the variant and place, around a field you can type in. Focus the sales chart and the arrow keys speak one day at a time through a live region.",
        "Bulk changes, reorders, saves and new products are read once from a polite live region. When a bulk change hides the products you selected, focus moves to the first product left (or the empty message); Back from a product page returns focus to that product.",
      ],
    },
  ],
  whenToUse: ["A shop or marketplace admin for a catalog with variants, stock kept in a few places and several ways of selling."],
  whenNotToUse: ["A whole store back office with orders and customers: use [E-commerce Admin](/docs/template-ecommerce-admin).", "A shopper-facing product grid: use [Storefront](/docs/template-storefront)."],
};

export default meta;
