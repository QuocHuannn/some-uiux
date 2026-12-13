import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  "slug": "agent-shopping-panel",
  "title": "Agent Shopping Panel",
  "description": "A side panel where a shopping agent searches the catalogue and answers with product cards you add to the cart. Products with colours or sizes open an inline picker that knows what is sold out, the cart shows up editable in the conversation, and checkout ends in an order to confirm. Every turn and every write is a callback.",
  "section": "Blocks",
  "category": "Chat",
  "usedFor": [
    "Shopping assistant in a store",
    "Agentic commerce",
    "Product search in chat",
    "Add to cart from a chat",
    "Order confirmation by an agent"
  ],
  "examples": [
    {
      "title": "Agent Shopping Panel",
      "controls": [],
      "registry": [
        "agent-shopping-panel"
      ],
    }
  ],
  "registry": [
    "agent-shopping-panel"
  ],
  "props": [
    {
      "rows": [
        {
          "name": "messages",
          "type": "ShoppingMessage[]",
          "description": "The conversation. An assistant message can carry steps (ThinkingState), text, products, cart: true, a checkout or an error."
        },
        {
          "name": "busy / onStop",
          "type": "boolean / () => void",
          "default": "false",
          "description": "A turn is running: Send becomes Stop."
        },
        {
          "name": "onSend",
          "type": "(text) => void",
          "description": "From the composer and the suggestion chips."
        },
        {
          "name": "cart",
          "type": "ShoppingCartLine[]",
          "description": "The live cart, shown in the header count and in cart and checkout answers."
        },
        {
          "name": "onAddToCart",
          "type": "(product, selection) => void | Promise",
          "description": "Adds a product with its chosen options. A promise keeps that button busy; a rejection shows its message."
        },
        {
          "name": "onQuantityChange / onRemove",
          "type": "(lineId, quantity) => void / (lineId) => void",
          "description": "Edits from the cart card."
        },
        {
          "name": "onPlaceOrder",
          "type": "() => void | Promise",
          "description": "Places the order of a checkout answer (Order Card). Also adds Check out to the cart card."
        },
        {
          "name": "onRetry",
          "type": "() => void",
          "description": "Try again under the error of the latest answer."
        },
        {
          "name": "onOpenProduct",
          "type": "(product) => void",
          "description": "Makes product names links into your store."
        },
        {
          "name": "onClear / onClose",
          "type": "() => void",
          "description": "Show Start over and close buttons in the header."
        },
        {
          "name": "suggestions / greeting / placeholder",
          "type": "string[] / ReactNode / string",
          "description": "The empty state and the composer hint."
        },
        {
          "name": "maxQuantity",
          "type": "number",
          "default": "10",
          "description": "The most of one line the cart card's + allows."
        },
        {
          "name": "currency / locale",
          "type": "string",
          "default": "\"USD\"",
          "description": "Money format."
        },
        {
          "name": "title / subtitle",
          "type": "string",
          "default": "\"Shopping assistant\"",
          "description": "The header."
        }
      ]
    }
  ],
  "handles": [
    "Renders a conversation with an agent that shops: its search steps, its reply and a row of product cards that swipe, step with arrows or the arrow keys.",
    "Adds a product at once, or opens an inline picker of colour swatches and size pills (radio groups, sold-out values crossed out) for products with options; Add confirms with the variant and the header count follows.",
    "Shows the live cart in the latest answer with quantity steppers, remove and Check out, and a checkout answer as an Order Card that leaves a receipt with the ordered lines.",
    "Keeps the conversation pinned to the bottom while answers grow, unless the person scrolled up; announces adds, the count and the conversation in live regions.",
    "Shows an error with Try again, a stopped turn, and an empty state with suggestions."
  ],
  "states": [
    {
      "state": "Agent working",
      "moves": "The steps tick by in the thinking line; Send turns into Stop",
      "timing": "live"
    },
    {
      "state": "Results",
      "moves": "The cards appear with the answer",
      "timing": "none"
    },
    {
      "state": "Open options",
      "moves": "The picker fades in under the row",
      "timing": "200ms, ease out"
    },
    {
      "state": "Add",
      "moves": "The button is busy, then reads Added for 1.8s",
      "timing": "350ms stand-in"
    },
    {
      "state": "Reduced motion",
      "moves": "The row jumps instead of scrolling smoothly; nothing fades",
      "timing": "0ms"
    }
  ],
  "worksWith": [
    {
      "slug": "template-storefront",
      "title": "Storefront",
      "note": "The store whose cart the agent fills; the demo uses its products and drawings."
    },
    {
      "slug": "chat-composer",
      "title": "Chat Composer",
      "note": "The message box."
    },
    {
      "slug": "thinking-state",
      "title": "Thinking State",
      "note": "The agent's steps."
    },
    {
      "slug": "order-card",
      "title": "Order Card",
      "note": "The order to confirm."
    }
  ],
  "notes": [
    {
      "title": "Accessibility",
      "paragraphs": [
        "The conversation is a log. Product cards are articles named by the product; their buttons say which product they add. The result row takes a Tab stop for the arrow keys, and its arrows stay focusable at the ends.",
        "Option values are radio groups with arrow keys, sold-out values say so. Adds and the cart count are announced politely; errors are alerts."
      ]
    }
  ],
  "whenToUse": [
    "An assistant in a store that finds products and fills the cart.",
    "A chat that should end in an order the person confirms."
  ],
  "whenNotToUse": [
    "A whole store: use [Storefront](/docs/template-storefront).",
    "One pick from agent results: use [Item Carousel](/docs/item-carousel)."
  ]
};

export default meta;
