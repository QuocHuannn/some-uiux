import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-commerce-app",
  title: "Commerce App",
  description:
    "A whole shop back office on the App Shell: eight live screens on one made-up shop that sells 3D-printed lamps. Overview, orders, an order page where an agent proposes a refund you approve, products, a product editor with AI copy and facts, shipping with a rebooking plan, and customers. Every write and every AI call is a function you replace.",
  section: "Templates",
  category: "Commerce apps",
  usedFor: ["Shop back office", "Order and refund handling", "Product catalogue editing", "Shipping desk", "Customer history for support"],
  examples: [{ title: "Commerce App", controls: [], registry: ["template-commerce-app"] }],
  registry: ["template-commerce-app"],
  props: [
    {
      title: "Screens",
      rows: [
        { name: "Overview", type: "#/overview", description: "What needs you (a refund, a parcel to rebook, copy to review, low stock) in an Agent Inbox, then revenue, orders, average order and returns for 7, 30 or 90 days, revenue by channel, the web store funnel and the best sellers." },
        { name: "Orders", type: "#/orders", description: "Status tabs with counts over a Data Table with filter chips, search and selection; bulk Mark packed, Print slips and Archive with Undo; the support agent drafts a status update for each order that waited longest, sent only once you approve it." },
        { name: "Order", type: "#/orders/LV-20482", description: "Progress from paid to delivered, the items with photos in an Order Summary, the history in a Record Timeline, a refund proposal with its reasons and sources waiting on Approve, the customer card and a reply drafted from the facts it used." },
        { name: "Products", type: "#/products", description: "Collection tabs, filter chips, a table or grid with stock, price and 30-day sales; bulk status changes with Undo; the catalogue agent writes descriptions for the drafts and you keep or skip each on a Swipe Deck." },
        { name: "Product", type: "#/products/ripple", description: "Edit the title, description, prices, photos, status and tags; the Writing Assistant rewrites the copy as a diff you accept, the Enrichment Panel proposes missing facts with a source and a confidence each; variants (colour x size x fitting) with stock; the SEO panel." },
        { name: "Shipping", type: "#/shipping", description: "Parcels from the print farm on a Dotted Map, the load per carrier, shipments grouped by label state with tracking in a Sheet, labels bought in bulk, and an Agent Plan to rebook a returned parcel that waits on approval." },
        { name: "Customers", type: "#/customers", description: "Segments with counts, the headline numbers, filter chips and a table of buyers with their orders and spend; ask a question and the agent sets the chips for you to edit." },
        { name: "Customer", type: "#/customers/marta", description: "The Record Header, the history of orders, refunds, emails and notes, the orders table, how likely they are to order again and why (Lead Score), and a back-in-stock note drafted for approval." },
      ],
    },
    {
      title: "Props",
      rows: [
        { name: "defaultRoute / route", type: "{ screen, id? }", default: '{ screen: "overview" }', description: "The screen to open on, or the screen shown (controlled). A route in the address hash wins on load when history is hash; ?screen= and ?record= open a screen in a frame." },
        { name: "onRouteChange", type: "(route) => void", description: "A link was followed: a sidebar row, a crumb, a table row, a search result or a citation. Turn it into your router call." },
        { name: "history", type: '"hash" | "none"', default: '"hash"', description: "hash keeps the route in location.hash so Back and Forward work. none keeps it in state, for a preview on a page." },
        { name: "orders / products", type: "Order[] / Product[]", default: "a made-up lamp shop", description: "The data every screen derives from. Variants (colour x size x fitting) and stock are worked out from each product. Money is in cents." },
        { name: "images", type: "Record<string, string>", description: "Product photos by image key. Without them a thumbnail shows the first colourway as a swatch. The demo photos are files of this site, not part of the template." },
        { name: "handlers.onRefund", type: "(order, amount, reason) => void | Promise", description: "A refund was approved; amount is in cents. Throw to show that it failed." },
        { name: "handlers.onSendEmail", type: "({ to, subject, body, order? }) => void | Promise", default: "a stand-in", description: "A reply, a status update, a rebooking note or a back-in-stock note was approved and sent." },
        { name: "handlers.onBuyLabels", type: "(orders) => Promise<Record<string, string>>", default: "a stand-in", description: "Buys labels and returns the tracking numbers by order no." },
        { name: "handlers.onSaveProduct", type: "(product) => void | Promise", description: "A product was saved." },
        { name: "handlers.onDraftCopy", type: "(product, signal) => Promise<string>", default: "a stand-in", description: "The agent writes a product description. Pass the signal to your request." },
        { name: "handlers.onAsk", type: "(question, screen, signal) => Promise<{ sentences, sources }>", default: "scripted answers", description: "Answers Ask with citations. A source whose url is a #/ route opens that screen." },
        { name: "layout", type: '"page" | "fill"', default: '"page"', description: "page: the window scrolls and the sidebar and topbar stick. fill: fills its parent and the main column scrolls." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a preview inside another page: no second main landmark, and unique landmark names." },
      ],
    },
  ],
  handles: [
    "Lays out a whole shop admin on the App Shell: Overview, Orders, Products, Shipping and Customers in the sidebar with counts that follow the data, plus a page for an order, a product and a customer.",
    "Keeps one dataset for every screen, so an order on the overview is the same row in Orders, in Shipping and in the history of its customer, and a refund changes all of them at once.",
    "Lets agents propose and wait: a refund with its reasons and sources, status updates for late orders, and a rebooking plan for a parcel that came back.",
    "Drafts product descriptions to keep or skip on a swipe deck, rewrites copy as a diff you accept, and proposes missing product facts, each with a source and a confidence.",
    "Keeps the route in the address hash, so links, Back and Forward work without a router, and opens on any screen from ?screen= and ?record= in a frame.",
    "Leaves every write and every AI call to a handler you pass (refund, send, buy labels, save, draft, ask); without one a scripted stand-in runs, so it works as installed.",
  ],
  states: [
    { state: "First render", moves: "Nothing moves; the screen paints as it is", timing: "none" },
    { state: "Open a record", moves: "The record replaces the list at once and the page starts at the top", timing: "none" },
    { state: "Agent drafts", moves: "A thinking line, then the drafts or the answer appear", timing: "120ms, ease out" },
    { state: "Approve", moves: "The approval folds to one line and the order, badges and history update", timing: "180ms, ease out" },
    { state: "Reduced motion", moves: "Everything changes at once; the stand-ins answer without a delay", timing: "0ms" },
  ],
  worksWith: [
    { slug: "app-shell", title: "App Shell", note: "The frame around every screen." },
    { slug: "data-table", title: "Data Table", note: "Orders, products, variants and customers." },
    { slug: "approval-prompt", title: "Approval Prompt", note: "The refund and the status updates." },
    { slug: "order-summary", title: "Order Summary", note: "The items of an order, with photos." },
    { slug: "record-timeline", title: "Record Timeline", note: "The history of an order and of a customer." },
    { slug: "agent-inbox", title: "Agent Inbox", note: "What needs you on the overview." },
    { slug: "enrichment-panel", title: "Enrichment Panel", note: "Product facts the agent proposes." },
    { slug: "writing-assistant", title: "Writing Assistant", note: "The description rewrite." },
    { slug: "swipe-deck", title: "Swipe Deck", note: "Drafted descriptions to keep or skip." },
    { slug: "dotted-map", title: "Dotted Map", note: "Parcels leaving the print farm." },
  ],
  notes: [],
  whenToUse: [
    "The back office of a shop: orders, products, shipping and customers on one dataset, with agents that propose refunds, copy and rebookings and wait for approval.",
    "A starting point for a store admin where every write and every AI call is your own endpoint.",
  ],
  whenNotToUse: ["Just the pay step of a checkout: use [Checkout](/docs/checkout).", "A sales CRM with deals: use [CRM](/docs/template-crm)."],
};

export default meta;
