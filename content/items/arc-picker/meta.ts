import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "arc-picker",
  title: "Arc Picker",
  description:
    "One choice from a list whose words lie on a curve: the chosen word sits at the apex between brackets and the rest lean away and fade. Bow it right, left, top or bottom; drag with a coasting flick, scroll, click or use the keys. The choice changes live as words pass the apex. A native radio group.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Picking from a short ordered list where browsing is part of the fun: a drink, a duration, a size, a mood",
    "A touch-friendly choice on a phone or a kiosk that feels like turning a dial",
    "A live preview control: the app reacts while the words roll past",
  ],
  examples: [
    { title: "Arc picker", controls: ["Side", "Right Left Top Bottom"], registry: ["arc-picker", "segmented-control"] },
    { title: "Focus timer", controls: [], registry: ["arc-picker", "button"] },
  ],
  registry: ["arc-picker"],
  props: [
    {
      rows: [
        { name: "options", type: "{ value: string; label: string; disabled?: boolean }[]", description: "The choices in order. Disabled ones are shown dimmed and skipped." },
        { name: "value / defaultValue", type: "string", default: "first enabled", description: "The choice, controlled or uncontrolled. A value the list does not offer falls back to the first enabled option." },
        { name: "onValueChange", type: "(value: string) => void", description: "Called for each enabled option that reaches the apex, so a drag across four words calls it four times, in order. A controlled value you do not take rolls back." },
        { name: "side", type: "\"right\" | \"left\" | \"top\" | \"bottom\"", default: "\"right\"", description: "Where the arc bows. Top and bottom roll sideways and space the words by the widest label." },
        { name: "radius", type: "number", default: "280", description: "Radius of the arc in px (at least 120); larger is flatter." },
        { name: "itemHeight", type: "number", default: "48", description: "Spacing along the arc in px (at least 32)." },
        { name: "visibleCount", type: "number", default: "7", description: "Words in view along the arc; sets the height of a vertical arc." },
        { name: "disabled", type: "boolean", default: "false", description: "Locks the arc; the choice stays visible and is not submitted." },
        { name: "name", type: "string", description: "Submits the choice in a form through a hidden input." },
        { name: "aria-label / aria-labelledby", type: "string", default: "\"Choose an option\"", description: "Names the group." },
        { name: "className", type: "string", description: "Class on the root, e.g. a border and background." },
      ],
    },
  ],
  handles: [
    "A native radio group: one Tab stop on the chosen word, arrows move and choose, Home and End jump, Page Up and Page Down or Shift + arrow move five",
    "A flick coasts a few words on and settles on one spring; letting go between words lands on the nearest enabled one",
    "Scroll and trackpad swipes roll it directly, and at either end the wheel goes back to the page",
    "The brackets follow the chosen word's width and open a little while the arc moves",
    "Pointer-capture loss, a cancelled touch or a mouse released outside the window settle it back on the current choice; the click that ends a drag never picks a word, and keyboard presses are never swallowed",
    "Focus follows the choice while it is inside the picker, so arrows and Tab continue from the right word",
  ],
  states: [
    { state: "Drag", moves: "Words follow the hand along the arc; the choice updates at each apex", timing: "live" },
    { state: "Release / flick", moves: "Coasts and settles on the nearest enabled word", timing: "spring" },
    { state: "Click / key", moves: "Rolls the word to the apex", timing: "spring (keys: instant brackets)" },
    { state: "Disabled", moves: "Dimmed, not interactive", timing: "instant" },
    { state: "Reduced motion", moves: "Steps word by word; no glide or coast", timing: "instant" },
  ],
  worksWith: [
    { slug: "time-picker", title: "Time Picker", note: "For times of day, with typed entry and steps." },
    { slug: "segmented-control", title: "Segmented Control", note: "Two to five choices that should all be visible at once." },
    { slug: "orbit-menu", title: "Orbit Menu", note: "Actions on an arc rather than a choice." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each word is a radio button inside a radiogroup with an orientation, so screen readers announce it as a group of choices with the checked one. A short hint describes dragging and the keys. Words far from the apex are faded and take no pointer events, but stay in the group so the arrow keys can reach every option.",
      ],
    },
    {
      title: "Live changes",
      paragraphs: [
        "onValueChange fires as each word passes the apex, which suits previews (a colour, a sound, a price). If a change is expensive, such as a request, wait until the person stops: debounce the value, or act on a separate confirm button as the focus timer example does.",
      ],
    },
  ],
  whenToUse: ["Five to twenty ordered choices where turning through them is part of the experience, especially on touch screens."],
  whenNotToUse: [
    "Long lists or ones people search: use a select or a combobox.",
    "Two to five choices that should be compared side by side: use [Segmented Control](/docs/segmented-control).",
  ],
};

export default meta;
