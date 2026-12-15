import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "billing-toggle",
  title: "Billing Toggle",
  description: "A monthly and yearly switch for a pricing page. One thumb glides between the periods, the savings badge tints and can rewrite itself once its period is chosen, and BillingPrice rolls only the digits that change while the old price folds in beside it.",
  section: "Components",
  category: "Forms",
  usedFor: ["The period switch on a pricing page or an upgrade dialog", "Prices that change with the period in a plan list", "Choosing a billing cycle at checkout", "Prepaid credits billed monthly, quarterly or yearly"],
  examples: [
    { title: "Billing Toggle", controls: ["Badge", "Rewrites Static", "Size", "Medium Small"], registry: ["billing-toggle"] },
    { title: "Three periods in a form", controls: ["State", "Default Disabled"], registry: ["billing-toggle"] },
  ],
  registry: ["billing-toggle"],
  props: [
    {
      title: "BillingToggle",
      rows: [
        { name: "value / defaultValue / onValueChange", type: "string", default: "the first option", description: "Controlled or not." },
        { name: "options", type: "BillingToggleOption[]", default: "Monthly, Yearly (Save 20%)", description: "{ value, label, badge?, activeBadge? }. badge is the quiet note; activeBadge is what it says once that period is chosen. Any number of periods." },
        { name: "label", type: "string", default: '"Billing period"', description: "Accessible name of the radio group." },
        { name: "size", type: '"sm" | "md"', default: '"md"', description: "32 or 40px tall, 36 or 48 on touch screens." },
        { name: "name", type: "string", description: "Submits the chosen period with a form through a hidden input." },
        { name: "disabled", type: "boolean", default: "false", description: "Shows the period but takes no input." },
      ],
    },
    {
      title: "BillingPrice",
      rows: [
        { name: "amount", type: "number", description: "The price. Changing it rolls only the digits that differ, one place after another from the right." },
        { name: "currency", type: "string", default: '"$"', description: "Symbol before the amount, set smaller and raised." },
        { name: "period", type: "string", description: "Text after the price, such as \"/ mo\"; rises into place when it changes." },
        { name: "was", type: "number", description: "The previous price, struck through beside the amount while it is higher. Its width eases in and out." },
        { name: "decimals / locale", type: 'number / string', default: '0 / "en-US"', description: "Fraction digits and grouping marks, fixed so the server and the browser print the same text." },
        { name: "size", type: '"md" | "lg"', default: '"md"', description: "26 or 34px amount." },
      ],
    },
  ],
  handles: [
    "The thumb rides the glide spring to the chosen period and retargets mid-flight, so ten fast clicks end exactly on the last choice with no snap.",
    "Every text a badge can show is laid out in the same cell, so rewriting \"Save 20%\" to \"Saving 20%\" never changes the option's width or moves the thumb.",
    "Prices roll like an odometer: only changed digits turn, up for a higher price and down for a lower one; a lost leading digit rolls out and its width closes.",
    "The struck-through old price eases its width in and out instead of pushing the period sideways.",
    "Before the thumb is measured the chosen option draws its own background, so the server render already shows the choice.",
    "Too narrow for every period and badge, the labels truncate before the switch ever overflows its row; badges keep their full text.",
  ],
  states: [
    { state: "First render", moves: "Nothing; the chosen option is drawn without a glide", timing: "none" },
    { state: "Change period", moves: "The thumb glides and stretches a little along its travel; labels change colour", timing: "glide spring (410ms); 120ms colour" },
    { state: "Badge", moves: "Tints green when its period is chosen; a new text rises 4px into place", timing: "180ms, ease out" },
    { state: "Price", moves: "Changed digits roll from the right with a 40ms carry; the old price folds open or closed", timing: "420ms, ease out; glide" },
    { state: "Press", moves: "An unchosen option dips to 97%", timing: "120ms" },
    { state: "Reduced motion", moves: "The thumb, digits and old price change at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "pricing-card", title: "Pricing Card", note: "Feed the chosen period into each card's price." },
    { slug: "segmented-control", title: "Segmented Control", note: "For options without badges that should share one width." },
    { slug: "number-ticker", title: "Number Ticker", note: "For a large animated figure outside a price." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "BillingToggle is a radio group with one tab stop: arrow keys move and select (mirrored in right-to-left layouts), Home and End jump to the ends. The badge text is part of each radio's name, so \"Yearly, Saving 20%\" is read on focus. BillingPrice gives screen readers the plain formatted amount; the rolling digits are hidden from them, and the old price is read as \"Was $10\".",
      ],
    },
  ],
  whenToUse: ["A period switch next to prices that change with it, where the saving is the reason to switch."],
  whenNotToUse: ["Options that are not billing periods: use [Segmented Control](/docs/segmented-control).", "More than four periods: use [Choice Cards](/docs/choice-cards) with a price per card."],
};

export default meta;
