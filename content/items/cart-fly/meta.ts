import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "cart-fly",
  title: "Cart Fly",
  description:
    "Add buttons for a shop that show where the item went. Each press counts straight away and sends a small copy of the product's picture across the page to the cart; when it arrives the cart gives a springy bump and its badge rolls up by one. The button swaps its words for a ticked confirmation of the same size, so nothing around it moves. Any counter can be the destination: a basket, a reading list, a board of saved ideas.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "Shop lists and grids whose basket lives in a header or a footer bar",
    "Suggestion rails on a product page or at checkout",
    "Wishlists, reading lists and boards with a counter in the corner",
    "Reorder screens and menus with a quick Add per row",
  ],
  examples: [
    { title: "Cart Fly", controls: ["Button", "Outline Solid"], registry: ["cart-fly"] },
    { title: "A rail of suggestions", controls: [], registry: ["cart-fly"] },
    { title: "Saving to a reading list", controls: [], registry: ["cart-fly"] },
  ],
  registry: ["cart-fly"],
  props: [
    {
      title: "CartFly",
      rows: [
        { name: "count / defaultCount", type: "number", default: "0", description: "The total, controlled or not. It changes on the press; the badge lags behind until each copy arrives." },
        { name: "onCountChange", type: "(count) => void", description: "Receives the new total as soon as a button is pressed." },
        { name: "onAdd", type: "(event: { name, quantity, image, count }) => void", description: "One call per press, with what was added and the total after it." },
        { name: "countLabel", type: "(count) => string", default: '"no items" / "1 item" / "4 items"', description: "Turns a number into words. The target's name and the announcement both use it, so pass your own nouns (\"2 stories\")." },
        { name: "announce", type: "(name, count, countLabel) => string", default: '"Added Indigo ink. 4 items in your cart."', description: "Builds the polite message sent on each press." },
        { name: "children", type: "ReactNode", description: "Your markup: one CartFlyTarget somewhere and a CartFlyAdd per product. No wrapper element is rendered." },
      ],
    },
    {
      title: "CartFlyTarget",
      rows: [
        { name: "label", type: "ReactNode", description: "Optional visible word after the icon (\"Basket\")." },
        { name: "icon", type: "ReactNode", default: "a basket", description: "20px. The bump scales it from its bottom edge, which suits containers such as a basket or a bookmark." },
        { name: "accessibleName", type: "(countLabel) => string", default: "`Cart, ${countLabel}`", description: "The target's name, built from the number that has arrived. Keep the number in it." },
        { name: "onClick", type: "() => void", description: "With it, the target is a real button (open your basket, go to checkout). Without it, a span with role img carrying the same name." },
        { name: "buttonProps", type: "ButtonHTMLAttributes", description: "Spread onto that button, for example aria-expanded and aria-controls of your own panel." },
        { name: "ref", type: "Ref<HTMLButtonElement>", description: "The button, for returning focus to it." },
        { name: "className", type: "string", description: "On the target. Set --su-cart-fly-ring to the colour behind it so the badge's outline matches." },
      ],
    },
    {
      title: "CartFlyAdd",
      rows: [
        { name: "name", type: "string", description: "The product. It follows the button text in the accessible name (\"Add, Indigo ink\") and goes into the announcement." },
        { name: "image", type: "string", description: "URL of the picture that travels. Default: the currentSrc of the source's own picture, which the browser already has." },
        { name: "sourceRef", type: "RefObject<HTMLElement>", description: "Element the copy starts from. Default: the [data-su-cart-fly-image] of the button's [data-su-cart-fly-item]; the button itself if there is none." },
        { name: "quantity", type: "number", default: "1", description: "Added to the total per press." },
        { name: "label / doneLabel", type: "string", default: '"Add to cart" / "In your cart"', description: "Resting face and confirmed face. The button is as wide as the longer of the two at all times." },
        { name: "confirmFor", type: "number", default: "1500", description: "Milliseconds the confirmed face stays. Another press in that time adds again and starts the time over." },
        { name: "variant", type: '"solid" | "outline"', default: '"solid"', description: "The kit's primary button, or its hairline secondary one when a list has many of them." },
        { name: "size", type: '"xs" | "sm" | "md" | "lg"', default: '"md"', description: "The kit's button sizes." },
        { name: "added", type: "boolean", description: "For things that can be collected once (a saved story): keeps the confirmed face and ignores presses, while staying focusable (aria-disabled)." },
        { name: "onAdd", type: "() => void", description: "Runs on each accepted press; update your own line items here." },
        { name: "disabled", type: "boolean", description: "Native disabled, e.g. out of stock." },
        { name: "className / style", type: "string / CSSProperties", description: "On the button." },
      ],
    },
  ],
  handles: [
    "Counting and showing are separate: your total moves on the press, the badge moves on arrival, and emptying the cart while a copy is travelling never shows a negative badge",
    "The copy lives in a fixed layer over the whole page, so the target can be anywhere (pinned, in a side column, at the bottom of a phone screen) and is re-measured on every frame in case the page scrolls",
    "No copy is sent when the source or the target is out of view, the tab is in the background or reduced motion is on; the total and the badge update at once instead",
    "Bumps stack: several quick presses keep adding to the target's spring rather than restarting it",
    "The button keeps its width through the confirmation, whichever face is longer, so a row of buttons never shifts",
  ],
  states: [
    { state: "Press", moves: "The button sinks slightly and the product picture dips", timing: "button 120ms; picture 360ms" },
    { state: "Travel", moves: "A copy of the picture becomes a small rounded tile while it rises and comes down onto the target", timing: "560–880ms, longer for longer trips" },
    { state: "Arrival", moves: "Springs bump the target and its badge; the digit rolls", timing: "spring (stiffness 520, damping 16)" },
    { state: "First item", moves: "The badge scales up from half size and fades in", timing: "280ms" },
    { state: "Confirmed", moves: "Words swap for a tick and the done label; the tick draws", timing: "180ms swap, 280ms tick" },
    { state: "Reduced motion", moves: "Nothing travels or bumps; the badge appears with the new number and the faces cross-fade", timing: "0–180ms" },
  ],
  worksWith: [
    { slug: "quantity-morph", title: "Quantity Morph", note: "A − count + stepper on the row itself." },
    { slug: "order-summary", title: "Order Summary", note: "The totals the cart opens onto." },
    { slug: "template-product-catalog", title: "Product Catalog", note: "A full shop screen around these buttons." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Add buttons are ordinary buttons in page order; Enter and Space press them. The target joins the Tab order only when it has onClick.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "Screen readers hear the press right away through one polite region (\"Added Indigo ink. 4 items in your cart.\"), while the target's own name follows the badge, so the two never disagree on screen.",
        "Button names read \"label, product\" and do not change when the face changes, since both faces are aria-hidden. The confirmation uses a word and a tick, not just colour or movement. The travelling copy, the icon and the badge digits are aria-hidden.",
      ],
    },
  ],
  whenToUse: [
    "The thing being added ends up in a counter away from the button, and showing the trip once helps people see the link.",
    "Collections that are not carts at all, such as a reading list or a board of saved ideas.",
  ],
  whenNotToUse: [
    "Totals that change without a press, such as an import or a synced list: set the count directly.",
    "An add button inside a dialog that closes on press: the picture the copy starts from is about to go.",
    "Choosing how many on the spot: [Quantity Morph](/docs/quantity-morph) turns the button into a stepper.",
  ],
};

export default meta;
