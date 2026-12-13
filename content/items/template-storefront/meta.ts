import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-storefront",
  title: "Storefront",
  description: "The customer side of a shop in one component: a collection grid with filters, search and sort, a product page with a gallery and a colour and size picker that knows what is sold out, a cart drawer with quantities, a discount code and the totals, and the order history with an order page. Checkout places an order that lands at the top of the history.",
  section: "Templates",
  category: "Commerce apps",
  usedFor: [
    "Online shop front",
    "Product catalogue with filters",
    "Product page with variants",
    "Cart and checkout entry",
    "Customer order history"
  ],
  examples: [
    {
      title: "Storefront",
      controls: [],
      registry: [
        "template-storefront"
      ],
    }
  ],
  registry: [
    "template-storefront"
  ],
  props: [
    {
      rows: [
        {
          name: "onCheckout",
          type: "(order: Order) => Promise<void>",
          default: "a short stand-in delay",
          description: "Places the order. It gets the order as the history will show it; resolve to keep it, reject with an Error to keep the cart open with the message."
        },
        {
          name: "defaultView",
          type: "StorefrontView",
          default: "{ name: \"collection\" }",
          description: "The page it opens on: the collection, a product ({ name: \"product\", id, color? }), the orders or one order."
        },
        {
          name: "defaultCart",
          type: "CartLine[]",
          default: "[]",
          description: "Lines already in the cart when it opens."
        },
        {
          name: "layout",
          type: "\"page\" | \"fill\"",
          default: "\"page\"",
          description: "page: the window scrolls and the header sticks. fill: the store fills its parent and scrolls inside it."
        },
        {
          name: "embedded",
          type: "boolean",
          default: "false",
          description: "For a store shown inside another page: no second main landmark."
        },
        {
          name: "labelPrefix",
          type: "string",
          description: "Prefixes the landmark names so several previews on one page stay unique."
        },
        {
          name: "Data",
          type: "storefront-data.ts",
          description: "PRODUCTS (colours, sizes, sold-out variants, rating, details) and ORDERS, a fictional shop in US dollars. FREE_SHIPPING, SHIPPING and DISCOUNTS set the cart rules. Replace them with yours."
        },
        {
          name: "Pictures",
          type: "storefront-art.tsx",
          description: "Each product is drawn in SVG in its colour, in three views, on a backdrop tinted to the theme. Swap ProductArt for your photography."
        }
      ]
    }
  ],
  handles: [
    "Lays out a shop: an announcement bar, a header with the categories, Orders and a cart count, the page, and a footer. Below 1024px the categories move into a menu sheet.",
    "Filters the collection by category, colour family, price band and stock, each option with the count it would leave, plus a search over names and colours. Every active filter is a chip to remove, and Clear all resets them; below 1024px the filters open in a sheet that ends with Show n products.",
    "Sorts by featured, newest, price either way or rating. With a colour family on, each card shows a matching colour and the product opens in it.",
    "Opens a product page with a gallery (thumbnails, arrows, arrow keys), price with the saving on sale, rating, colour swatches and size pills as radio groups, quantity and Add to cart. A sold-out colour or size is crossed out, still selectable, and turns Add into Sold out with a line saying what to pick instead.",
    "Keeps a cart drawer with each line's quantity, a remove that leaves Undo in its place, the progress to free shipping, a discount code, subtotal, discount, shipping and total, and Check out.",
    "Lists the orders with status, items, total, Buy again and View; an order page shows the delivery steps, tracking, the lines, the payment and the address.",
    "Fetches nothing: products and orders come from the data file, and checkout is the one function you replace."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing moves; the grid paints as it is",
      timing: "none"
    },
    {
      state: "Hover a card",
      moves: "The picture zooms in a little",
      timing: "280ms, ease out"
    },
    {
      state: "Change image or colour",
      moves: "The new picture fades in",
      timing: "200ms, ease out"
    },
    {
      state: "Open the cart, the filters or the menu",
      moves: "The sheet slides in from its edge over a fading backdrop",
      timing: "280ms, ease out"
    },
    {
      state: "Change a quantity",
      moves: "The free-shipping bar grows or shrinks to the new total",
      timing: "280ms, ease out"
    },
    {
      state: "Check out",
      moves: "The button shows Placing order, then the drawer closes on the orders page with the new order outlined",
      timing: "stand-in 900ms"
    },
    {
      state: "Reduced motion",
      moves: "Sheets fade instead of sliding; nothing zooms or grows",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "template-ecommerce-admin",
      title: "E-commerce Admin",
      note: "The store's back office: orders, products and customers."
    },
    {
      slug: "agent-shopping-panel",
      title: "Agent Shopping Panel",
      note: "An agent that finds products and fills the same cart."
    },
    {
      slug: "sheet",
      title: "Sheet",
      note: "The cart drawer, the filter sheet and the menu."
    },
    {
      slug: "number-field",
      title: "Number Field",
      note: "Quantities on the product page and in the cart."
    },
    {
      slug: "rating",
      title: "Rating",
      note: "The stars on the product page."
    }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Colour and size pickers are radio groups: Tab enters on the chosen option and the arrow keys move and choose, Home and End jump to the ends; sold-out options say so in their names. Each card is one link named by the product. The gallery's arrows and thumbnails are buttons, and the arrow keys step through the images.",
        "The result count and the stock line are live regions. Moving to another page puts focus at its start, and every sheet traps focus, closes on Escape and returns focus to what opened it."
      ]
    }
  ],
  whenToUse: [
    "A shop front: browsing, a product page with variants, a cart and the order history.",
    "A starting point for a store whose catalogue and checkout are your own backend."
  ],
  whenNotToUse: [
    "Managing the store's orders and stock: use [E-commerce Admin](/docs/template-ecommerce-admin).",
    "An agent that shops in a chat: use [Agent Shopping Panel](/docs/agent-shopping-panel)."
  ]
};

export default meta;
