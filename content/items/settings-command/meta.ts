import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "settings-command",
  title: "Settings Command",
  description:
    "A settings screen for a product with many options, where nobody has to remember which page a setting lives on. Every group sits on one scrolling page next to a section nav whose highlight glides to the group in view. The search field at the top opens out into a palette as you open it (⌘K, Ctrl K or / work too): type a name or a word like 2fa, move with the arrows, press Enter, and the page scrolls to that setting, focuses its control and washes the row twice so the eye finds it. Edited rows and groups carry a dot, and a bar grows in from a dot to count the changes not saved yet, rolls the count, blocks saving while a field is wrong and shrinks away once everything is saved.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Workspace or admin settings with many options", "Taking support links straight to one setting", "Search-first settings for power users", "Settings with drafts and a save bar"],
  examples: [
    { title: "Settings Command", controls: [], registry: ["settings-command"] },
    { title: "Your own schema", controls: [], registry: ["settings-command"] },
    { title: "Edge cases", controls: ["Case", "Narrow card Saved values that fail"], registry: ["settings-command", "segmented-control"] },
  ],
  registry: ["settings-command"],
  props: [
    {
      rows: [
        { name: "groups", type: "SettingsGroup[]", default: "five sample groups", description: "{ id, label, description? } in page order. They are the nav entries and the page headings." },
        { name: "fields", type: "SettingField[]", default: "17 sample settings", description: "{ id, group, label, hint?, type, options?, terms?, placeholder?, prefix?, validate? }. type is toggle (switch), choice (segmented, two to four short options), menu (select) or text. terms are the words people type for it; validate returns a message when a text value cannot be saved." },
        { name: "saved", type: "Record<string, string | boolean>", description: "Saved values by field id. The draft is compared with these for the dots and the count." },
        { name: "pinned", type: "string[]", description: "Field ids the palette suggests while the search is still empty." },
        { name: "onSave", type: "(values, changed) => Promise<void> | void", description: "Saves the draft with the ids that changed. Reject to keep the bar with your message and Try again. Left out, saving is simulated and says so." },
        { name: "onDraftChange", type: "(values) => void", description: "Every edit, with the whole draft." },
        { name: "heading", type: "string", default: '"Settings"', description: "Heading next to the search field, and the name of the block." },
        { name: "className", type: "string", description: "Applied to the root, 620px tall by default. The page scrolls inside it." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of groups, fields, saved or pinned is given. Pass one, and what is missing is left out. Groups then come from the fields." },
      ],
    },
    {
      title: "Helpers",
      rows: [
        { name: "searchSettings(fields, groups, query)", type: "SearchHit[]", description: "The palette's ranking: every typed word must match; a label that starts with it first, then label words, search terms, the group and the hint. Hits carry the label ranges to mark." },
        { name: "validationErrors(fields, values) / changedFields(fields, draft, saved)", type: "Record<string, string> / string[]", description: "What blocks saving, and what changed, for a save button elsewhere that must agree with the bar." },
      ],
    },
  ],
  handles: [
    "Opens the palette by uncovering it from the search field's box outward, so results appear in place, and folds it back on Escape",
    "Ranks settings by label, the words people type for them, the group and the hint, and marks the matched part of each label",
    "Scrolls only the settings page to the chosen row, focuses its control and washes the row twice",
    "Glides the nav highlight to the group in view, read once per frame while scrolling, and keeps the active tab in view in the narrow row",
    "Counts changes not saved yet in a bar that grows from a dot and rolls its number; Save jumps to the first field that is wrong",
    "Moves focus to the settings page when the bar leaves after a save or a discard, and back to the search field when the palette closes",
  ],
  states: [
    { state: "Palette opens", moves: "A clip grows from the search field's box to the panel's edges", timing: "410ms glide" },
    { state: "Palette closes", moves: "Folds back into the field (Escape) or fades as the page scrolls (a pick)", timing: "280ms; 180ms" },
    { state: "Landed", moves: "A tint fades up on the row and back, two times", timing: "1.3s after 160ms" },
    { state: "Scroll", moves: "The nav highlight glides to the group in view", timing: "glide spring" },
    { state: "First edit", moves: "The bar grows out of a dot, then its words fade in; the count rolls on each change", timing: "670ms pop; 420ms roll" },
    { state: "Saved", moves: "All changes saved shows, then the bar shrinks away", timing: "1.15s, then 280ms" },
    { state: "Reduced motion", moves: "Fades instead of growth, instant scrolling, one soft wash", timing: "120 to 600ms" },
  ],
  worksWith: [
    { slug: "settings-layout", title: "Settings", note: "A paged settings layout with ready pages for profile, security, billing and team." },
    { slug: "command-menu", title: "Command Menu", note: "App-wide search and actions beyond settings." },
    { slug: "spend-alert", title: "Spend Alert", note: "A richer card for a single budget setting." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Search opens as a modal dialog in which a combobox input drives a listbox; the input keeps focus and the highlighted result reaches screen readers via aria-activedescendant. The page behind it is inert while it is open. Every row labels its control and describes it with the hint or the error. Edited rows and nav entries carry hidden Edited text with the dot, so the state never relies on colour. Jumps, saves, discards and the reason a save was blocked go to a polite live region.",
      ],
    },
    {
      title: "Writing the schema",
      paragraphs: [
        "Keep one schema file as the source of the nav, the rows and the search. Add terms for the words people actually type (2fa, timezone, invoice, export) and keep labels short enough for one line. onSave receives the changed ids, so your request can carry just those.",
      ],
    },
  ],
  whenToUse: [
    "Settings with more than about fifteen options, where people search for a setting by name.",
    "Admin consoles where support needs to send people to one specific setting.",
  ],
  whenNotToUse: [
    "A short, paged settings area with a few fields per page: use [Settings](/docs/settings-layout).",
    "Searching actions and pages across the whole app: use [Command Menu](/docs/command-menu).",
    "One form with a submit button.",
  ],
};

export default meta;
