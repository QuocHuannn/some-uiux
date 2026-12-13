import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "option-list",
  title: "Option List",
  description: "Options an agent puts in its reply for the person to pick from: one or several, with limits. Confirm sends the pick, a slow send shows on the button, a failed one keeps the card open with the reason, and once it goes through the card becomes a receipt of what was picked.",
  section: "Blocks",
  category: "Answer cards",
  usedFor: ["Asking where to deploy, which plan, which file", "Letting the person pick the checks or tools to run", "A clarifying question with a few known answers", "Any choice an agent needs before it carries on"],
  examples: [
    { title: "Option List", controls: ["Send", "At once, Slow, Fails", "Card", "Open, Disabled"], registry: ["option-list"] },
    { title: "Several, with limits", controls: [], registry: ["option-list"] },
  ],
  registry: ["option-list"],
  props: [
    {
      rows: [
        { name: "optionsrequired", type: "AnswerOption[]", default: "required", description: "{ id, label, description?, icon?, disabled? }. A disabled option is shown but cannot be picked." },
        { name: "title / description", type: "ReactNode", description: "The question above the options. The title names the card for screen readers." },
        { name: "selectionMode", type: '"single" | "multiple"', default: '"single"', description: "Radio buttons for one answer, checkboxes for several." },
        { name: "minSelections / maxSelections", type: "number", default: "1 / every option", description: "Multiple mode only. Confirm stays off under the minimum; at the maximum the unpicked boxes lock. The footer shows the count against the limit." },
        { name: "value / defaultValue / onValueChange", type: "string[]", description: "The picked ids, in option order. Controlled or not." },
        { name: "submitted / defaultSubmitted", type: "boolean", description: "The answer was sent: the card shows only the picked options with a check and takes no input. Pass it to render a past turn of a conversation." },
        { name: "onSubmit", type: "(value: string[]) => void | Promise<unknown>", description: "Sends the answer. A promise keeps the button busy and the options locked until it settles; a rejection shows its message under the options and lets the person try again." },
        { name: "submitLabel / submittedLabel", type: "string", default: '"Confirm" / "Sent"', description: "The button, and the start of the receipt line (\"Sent: Staging\")." },
        { name: "disabled / disabledNote", type: "boolean / ReactNode", default: 'false / "No longer taking answers"', description: "Read only with no actions, for a card the conversation has moved past. The options stay readable." },
        { name: "showKeys", type: "boolean", default: "true", description: "Shows the 1 to 9 key on each option and the key hint in the footer, from 384px of card width." },
        { name: "autoFocus", type: "boolean", description: "Focuses the picked option, or the first one, on mount." },
        { name: "OptionRows, ChosenRows", type: "components", description: "The rows on their own, for a card of your own (Question Flow uses them)." },
      ],
    },
  ],
  handles: [
    "Uses native radio buttons and checkboxes, so arrow keys, Space and screen reader role words work as people expect.",
    "Picks with the keys 1 to 9 from anywhere in the card, and sends with Enter.",
    "Enforces a minimum and a maximum in multiple mode, and says the count and the limit in the footer.",
    "Shows a slow send on the button and locks the options, drops a second click, and keeps the card open with the reason when the send fails.",
    "Turns into a receipt of what was picked, read once by a polite live region, and keeps keyboard focus on the card when the button goes away.",
  ],
  states: [
    { state: "Pick", moves: "The row takes the selected border and fill, the indicator fills", timing: "120ms, ease-out" },
    { state: "Sending", moves: "The button shows a spinner and a sweep, the options lock", timing: "Until the promise settles" },
    { state: "Sent", moves: "The rows give way to the picked options and a receipt line", timing: "Instant" },
    { state: "Failed", moves: "The reason appears under the options, read at once", timing: "Instant" },
    { state: "Reduced motion", moves: "Nothing moves; the sweep is hidden", timing: "0ms" },
  ],
  worksWith: [
    { slug: "question-flow", title: "Question Flow", note: "Several of these questions one after another, with Back and a summary." },
    { slug: "gen-ui-frame", title: "Gen UI frame", note: "Register it as a type so an agent can put it in a streamed spec." },
    { slug: "ai-answer", title: "AI Answer", note: "The written part of the same reply." },
  ],
  notes: [],
  whenToUse: [
    "An agent needs one decision with a few known answers before it carries on.",
    "The person should pick a subset (checks, tools, files) with a limit.",
  ],
  whenNotToUse: [
    "Several questions that depend on each other: use [Question Flow](/docs/question-flow).",
    "A quiz with a right answer: use [Question Card](/docs/question-card).",
    "A setting in a form you design yourself: use [Radio Group](/docs/radio-group).",
  ],
};

export default meta;
