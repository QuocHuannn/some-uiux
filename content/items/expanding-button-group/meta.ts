import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "expanding-button-group",
  title: "Expanding Button Group",
  description: "A compact pill of icon buttons where one action always shows its label: the one you point at or focus takes the label over while its neighbours slide aside, and an action can confirm in place with a drawn check and a past-tense word. On touch the first tap reveals the label and the second runs it.",
  section: "Components",
  category: "Actions",
  usedFor: ["Message actions: Reply, Forward, Archive, Snooze, Delete", "File actions in a card", "Run actions next to a result", "Page actions in a narrow header"],
  examples: [
    { title: "Expanding Button Group", controls: ["Size", "Small Medium"], registry: ["expanding-button-group"] },
    { title: "Async actions", controls: ["Next request", "Succeeds Fails"], registry: ["expanding-button-group"] },
  ],
  registry: ["expanding-button-group"],
  props: [
    {
      rows: [
        { name: "items", type: "ExpandingButtonGroupItem[]", description: "{ id, label, icon, onSelect?, doneLabel?, tone?, disabled? }. Required." },
        { name: "onSelect", type: "() => void | boolean | Promise", description: "Per item. A promise keeps the button busy; false or a rejection skips the confirmation." },
        { name: "doneLabel", type: "string", description: "Per item: the past tense after the action (Archived); the icon draws a check. Omit for actions that open something." },
        { name: "tone", type: '"neutral" | "danger"', description: "Per item: red while expanded, for Delete." },
        { name: "label", type: "string", description: "Names the toolbar. Required." },
        { name: "size", type: '"sm" | "md"', default: '"md"', description: "28 or 36px buttons (36 / 40 on touch screens)." },
        { name: "defaultExpanded", type: "string | null", description: "The action whose label shows at rest. Default: the first enabled one." },
        { name: "onAction / confirmDuration / className", type: "(id) => void / number / string", default: "- / 1400", description: "Called before onSelect; how long the confirmation stays, ms." },
      ],
    },
  ],
  handles: [
    "One action is always expanded, so the group never reads as a row of bare icons",
    "Hover needs a few px inside the next button and real pointer movement, so a resting pointer never makes neighbours trade places",
    "Only keyboard focus expands; a click does not leave a label open after the pointer leaves",
    "Touch: the first tap reveals the label, the second runs it; a tap outside closes it",
    "The label column opens from 0fr to 1fr: the icon never moves and a change mid-way reverses",
    "A repeated confirmation is announced again",
  ],
  states: [
    { state: "Expand", moves: "The label column opens, neighbours slide", timing: "410ms glide curve" },
    { state: "Confirm", moves: "The check draws, the word rises, a green tint", timing: "180ms, 1.4s hold" },
    { state: "Busy", moves: "The icon breathes", timing: "1.1s loop" },
    { state: "Reduced motion", moves: "The label appears at once; no draw, no breathing", timing: "0ms" },
  ],
  worksWith: [
    { slug: "floating-button-group", title: "Floating Button Group", note: "When every button can show its label, or there are modes and separators." },
    { slug: "message-actions", title: "Message actions", note: "Actions under a chat message." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A role toolbar with one Tab stop; arrows (mirrored in right-to-left), Home and End move between actions. Every button is named by its label whether or not it shows; disabled ones stay focusable and still reveal their label. Confirmations are announced politely.",
      ],
    },
  ],
  whenToUse: ["Three to six actions in a tight space where icons alone would be ambiguous."],
  whenNotToUse: ["Room for every label: use a [Button Group](/docs/button-group).", "Actions people use with no hover, like on a phone-only screen: show the labels."],
};

export default meta;
