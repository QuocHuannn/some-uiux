import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "quantity-morph",
  title: "Quantity Morph",
  description:
    "A pill that reads Add until the first tap, then opens into a − count + stepper while the + stays exactly where it was. The pill widens toward the leading edge on a spring, the count rolls like an odometer, − is drawn as a bin at the lowest count and collapses the pill below it, and a tap past a limit is declined with a small lean and a note that says why.",
  section: "Components",
  category: "Forms",
  usedFor: ["Product rows in a shop or a menu, where most things are added once", "Cart and checkout lines whose quantity is adjusted in place", "Pack sizes that step by two or by a dozen", "Stock or per-order limits that need a reason, not a dead button"],
  examples: [
    { title: "Quantity Morph", controls: ["Size", "Small Medium", "State", "Default Disabled"], registry: ["quantity-morph"] },
    { title: "Checkout review and pack sizes", controls: ["Removable", "Off On"], registry: ["quantity-morph"] },
    { title: "Saving, failures and wide counts", controls: ["Server", "Saves Fails"], registry: ["quantity-morph"] },
  ],
  registry: ["quantity-morph"],
  props: [
    {
      rows: [
        { name: "name", type: "string", description: "The product. It names the group and every button (\"Add Dune pendant\", \"Remove Dune pendant\") and goes into announcements. Required." },
        { name: "value / defaultValue", type: "number", default: "0", description: "The quantity. 0 shows the Add button; anything above shows the stepper." },
        { name: "onValueChange", type: "(value) => void", description: "Every new quantity, 0 included when the item is removed." },
        { name: "min", type: "number", default: "1", description: "Lowest count once added. The first tap lands on it; going lower takes the item out." },
        { name: "max", type: "number", default: "10", description: "The largest quantity. The value slot keeps room for its digits, so the pill holds its width while counting." },
        { name: "step", type: "number", default: "1", description: "How much one press adds or takes away. Page Up and Page Down move five steps." },
        { name: "removable", type: "boolean", default: "true", description: "Set false when taking items out belongs elsewhere (a checkout review): the count then stops at min and lower taps are declined." },
        { name: "addLabel", type: "string", default: '"Add"', description: "Text on the collapsed button." },
        { name: "limitMessage", type: '(reason: "min" | "max", limit) => string', default: '"Limit {max} per order" / "Minimum {min}"', description: "The note over the pill when a press is refused. It is announced as well. Word it around the reason, such as \"Only 3 left this week\"." },
        { name: "onRefuse", type: '(reason: "min" | "max") => void', description: "Called on every refused press, for example to log a stock limit." },
        { name: "size", type: '"sm" | "md"', default: '"md"', description: "32 or 36px high; 36 or 44px on touch screens, so both targets stay comfortable." },
        { name: "disabled", type: "boolean", description: "Ignores presses and keys, for example while the cart saves. The controls stay focusable so focus is never dropped." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root." },
      ],
    },
  ],
  handles: [
    "The plus is one element in both states, pinned to the trailing edge: a tap on Add and the next tap on plus land in the same spot",
    "Width is measured from the two real faces and springs between them; it returns to auto at rest, so it is right before hydration and after a font swap",
    "A pill caught mid-flight (Add, then remove at once) keeps its width and speed and turns around",
    "Presses past max or below min (with removable off) lean the digits toward the wall, show a note for 1.8s and announce it; repeated presses restart the note",
    "+ at the ceiling still answers a tap (aria-disabled, not disabled), so the reader learns why nothing was added",
    "Steps that do not divide the range: the last press lands on the limit, the next one is refused",
    "A two-digit maximum reserves two digits; 9 to 10 rolls a new tens place in",
    "Controlled updates (a saving cart, a reset, a failed save rolling back) never move focus",
    "Disabled keeps focus where it was: the buttons use aria-disabled instead of disabled",
  ],
  states: [
    { state: "Add", moves: "A pill with the label and the plus; the whole pill lights on hover", timing: "—" },
    { state: "Opening", moves: "Width springs open toward the leading edge and overshoots a touch; the Add label drifts left and softens away, − travels out from behind + while growing, the count lifts into place", timing: "spring (stiffness 420, damping 27), faces 180ms" },
    { state: "Counting", moves: "Only the digits that change roll, up for more and down for less; presses land on a soft disc inside the cell", timing: "420ms odometer" },
    { state: "At the minimum", moves: "Minus turns and crossfades into a trash icon tinted with the destructive colour", timing: "180ms" },
    { state: "Closing", moves: "The stepper tucks back into Add on a near-critical spring; the faces reverse", timing: "glide spring" },
    { state: "Refused", moves: "The digits lean toward the wall and settle; a note floats in over the trailing edge", timing: "stiff spring, about 250ms; note 1.8s" },
    { state: "Reduced motion", moves: "No springs: width jumps, labels and glyphs fade, the count swaps without rolling, a declined tap only shows its note", timing: "0ms" },
  ],
  worksWith: [
    { slug: "number-field", title: "Number Field", note: "Typed quantities, decimals or counts above 99." },
    { slug: "order-summary", title: "Order Summary", note: "The totals under a list of these rows." },
    { slug: "number-ticker", title: "Number Ticker", note: "A rolling total that follows the cart." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Collapsed there is a single Tab stop, the Add button; Enter or Space puts the lowest count in the cart and sends focus to the count.",
        "Open, the quantity is the only Tab stop (minus and plus are skipped, as in a native number field). Arrow Up or Right adds a step, Arrow Down or Left takes one away and at the minimum removes the item and returns focus to Add. Page Up and Page Down move five steps, Home and End jump to the minimum and the maximum, Delete or Backspace removes the item.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "A group labelled with the product wraps everything. The count is a spinbutton exposing now, min and max, plus a hidden sentence about its range. The − button's label changes from Decrease to Remove (with the product) at the lowest count, so the bin glyph is never the only signal, and it turns red as well.",
        "Additions, removals, new quantities and refusals go to a polite live region. The floating note is hidden from screen readers because its text is announced instead. Focus follows the control between Add and the quantity only when focus was already inside it.",
      ],
    },
  ],
  whenToUse: ["Rows where most things are added once and some adjusted: menus, shops, quick-add lists.", "Bag or basket rows where dropping a count to nothing should take the row out without a separate delete button."],
  whenNotToUse: [
    "A typed value, decimals or counts above 99: use [Number Field](/docs/number-field).",
    "Quantities that are not things in a cart, such as seats or a setting: use [Number Field](/docs/number-field) or [Slider](/docs/slider).",
  ],
};

export default meta;
