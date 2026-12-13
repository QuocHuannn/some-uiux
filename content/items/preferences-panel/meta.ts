import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "preferences-panel",
  title: "Preferences Panel",
  description: "Settings an agent proposes in its reply, in sections: switches, two to four choices side by side and longer lists. Each row that differs from today says Changed, the footer counts the changes, Reset goes back to the proposal, and Save sends every setting and leaves a receipt with what each one was.",
  section: "Blocks",
  category: "Answer cards",
  usedFor: ["Notification or privacy settings an agent suggests", "Rules for a branch, a project or a bot", "A starting configuration to confirm", "Showing what an agent changed in a past turn"],
  examples: [
    { title: "Preferences Panel", controls: ["Send", "At once, Slow, Fails", "Card", "Open, Disabled"], registry: ["preferences-panel"] },
    { title: "Saved, in a past turn", controls: [], registry: ["preferences-panel"] },
  ],
  registry: ["preferences-panel"],
  props: [
    {
      rows: [
        { name: "sectionsrequired", type: "PreferenceSection[]", default: "required", description: "{ heading?, items }. An item is { type: \"switch\", id, label, description?, value, current?, disabled? } or { type: \"choice\" | \"select\", ..., options: { value, label }[] }." },
        { name: "value (on an item)", type: "boolean | string", description: "What the agent proposes. Reset returns to it." },
        { name: "current (on an item)", type: "boolean | string", description: "The setting today. When the value differs, the row says Changed and the footer counts it; the receipt says what it was." },
        { name: "type", type: '"switch" | "choice" | "select"', description: "A switch; a segmented control for two to four options; a native list for more. A choice row puts its control under the label below 384px of card width." },
        { name: "title / description", type: "ReactNode", description: "What the settings are for." },
        { name: "value / defaultValue / onValueChange", type: "Record<id, string | boolean>", description: "Every setting by id. A missing id uses the proposal." },
        { name: "submitted / defaultSubmitted", type: "boolean", description: "The settings were saved: each row shows its value as text." },
        { name: "onSubmit", type: "(values) => void | Promise<unknown>", description: "Sends every setting. A promise keeps Save busy and the controls locked; a rejection keeps the card open with the reason." },
        { name: "submitLabel / submittedLabel", type: "string", default: '"Save" / "Saved"', description: "The button and the receipt line." },
        { name: "disabled / disabledNote", type: "boolean / ReactNode", default: 'false / "No longer taking changes"', description: "Read only with no actions." },
      ],
    },
  ],
  handles: [
    "Draws each setting with the kit's Switch, Segmented Control or Select, so keyboard and screen reader behaviour is the one people know.",
    "Marks a row that differs from today with the word Changed, not colour alone, and counts the changes in the footer.",
    "Resets every setting to the proposal and keeps keyboard focus on the first control.",
    "Shows a slow save on the button, locks the controls while it runs, and keeps the card open with the reason when it fails.",
    "Ends in a receipt that writes each value as text and what a changed one was, read once by a polite live region.",
  ],
  states: [
    { state: "Change a setting", moves: "The switch or the segment slides", timing: "120 to 180ms" },
    { state: "Sending", moves: "Save shows a spinner, the controls lock", timing: "Until the promise settles" },
    { state: "Saved", moves: "Controls give way to their values as text", timing: "Instant" },
    { state: "Reduced motion", moves: "Switches and segments jump", timing: "0ms" },
  ],
  worksWith: [
    { slug: "parameter-slider", title: "Parameter Slider", note: "The same card for numbers on a track." },
    { slug: "question-flow", title: "Question Flow", note: "Ask the settings one at a time instead." },
    { slug: "gen-ui-frame", title: "Gen UI frame", note: "Register it as a type so an agent can stream it in a spec." },
  ],
  notes: [],
  whenToUse: [
    "An agent proposes a set of settings and the person should see them together, adjust and save.",
    "A past turn should keep a record of what was changed.",
  ],
  whenNotToUse: [
    "A settings page the person opens on purpose: use [Settings](/docs/settings-layout).",
    "Numbers to tune by feel: use [Parameter Slider](/docs/parameter-slider).",
  ],
};

export default meta;
