import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "morph-select",
  title: "Morph Select",
  description: "A single-choice select whose trigger grows into the list in place. One surface springs from the pill to the open list, a highlight glides between options, and the label you pick lifts out of its row and settles into the trigger while the trigger springs to its new width. Type-ahead, groups, search for long lists and a hidden input for forms.",
  section: "Components",
  category: "Forms",
  usedFor: ["Property rows in an issue, a task or a record inspector", "Settings fields with a short or grouped list", "A time zone, a region or a model in a form", "Dense cards where a floating menu would feel detached"],
  examples: [
    { title: "Morph Select", controls: ["Size", "Medium Small", "State", "Default Invalid Disabled"], registry: ["morph-select"] },
    { title: "Long lists in a form", controls: ["Time zone", "Uncontrolled Controlled"], registry: ["morph-select"] },
  ],
  registry: ["morph-select"],
  props: [
    {
      rows: [
        { name: "label / hideLabel", type: "string / boolean", description: "Names the trigger and the list. hideLabel keeps it for screen readers only, for a row that already shows the name. Required." },
        { name: "items", type: "(MorphSelectOption | MorphSelectGroup)[]", description: "Options { value, label, icon?, meta?, keywords?, disabled? } and groups { label, options }. Loose options between groups stay in their place." },
        { name: "value / defaultValue / onValueChange", type: "string | null / (value, option) => void", default: "null", description: "Controlled or not. A value set from outside rolls into the trigger, up or down with the list order." },
        { name: "placeholder", type: "string", default: '"Select"', description: "Muted trigger text while nothing is chosen." },
        { name: "searchable / searchPlaceholder", type: 'boolean | "auto" / string', default: '"auto"', description: "A search field takes the trigger row's place while open; auto turns it on above eight options. Matches label, meta and keywords, ignoring case and accents." },
        { name: "emptyText", type: "ReactNode", default: "No matches for “query”", description: "Shown when the search matches nothing." },
        { name: "panelWidth / maxListHeight", type: "number", default: "272 / 296", description: "Open width in px (never narrower than the trigger nor wider than the screen) and the list height before it scrolls." },
        { name: "align", type: '"start" | "end"', default: '"start"', description: "The edge that stays put while the surface grows. It swaps on its own when only the other side has room, so a trigger at the right of a phone grows leftward." },
        { name: "size", type: '"sm" | "md"', default: '"md"', description: "32 or 36px tall, 40 or 44 on touch screens." },
        { name: "name", type: "string", description: "Submits the value with a form through a hidden input." },
        { name: "disabled / invalid", type: "boolean", default: "false", description: "Dimmed and inert, or the field's red ring with aria-invalid." },
        { name: "id / aria-describedby", type: "string", description: "Land on the trigger, so a <label htmlFor> or Form Field can point at it and its message describes it." },
      ],
    },
  ],
  handles: [
    "Opening springs one surface from the pill to the list: width, height and corners on critically damped springs that never overshoot, so a narrowing trigger never ellipsizes its label for a frame.",
    "Picking lifts the chosen label out of its row and flies it into the trigger while the trigger springs to the new width; a value set from outside rolls in from below or above, following the list order.",
    "The highlight glides for the pointer and lands at once for the keyboard, and the active row is kept in view while the list scrolls.",
    "Grows toward the side with room: a trigger near the right edge of a 390px screen grows leftward instead of off the screen.",
    "Type-ahead on the closed and open trigger: repeating a letter cycles through options that start with it, a longer run matches the start of a label.",
    "Lists over eight options swap the trigger row for a search field while open, with a clear button, an empty state and a polite count of matches.",
    "Disabled options are skipped by every key and ignore clicks; a press outside, Tab or Escape folds the list back.",
  ],
  states: [
    { state: "First render", moves: "Nothing. The trigger already has the width of its label from the server render", timing: "none" },
    { state: "Open", moves: "The surface grows from the pill to the list and rounds its corners from a pill to 14px; the list fades in 4px down", timing: "critically damped spring, about 280ms; list 120ms after 30ms" },
    { state: "Close", moves: "The surface folds back a little quicker; the list fades at once", timing: "spring about 240ms; 80ms fade" },
    { state: "Highlight", moves: "Glides to the hovered row; keyboard moves land at once", timing: "spring about 180ms / none" },
    { state: "Pick", moves: "The label flies from its row into the trigger; the old label lifts away; the trigger width springs", timing: "spring about 220ms; 90ms exit" },
    { state: "Value from outside", moves: "The new label rolls in 0.4em from below or above with a short blur", timing: "180ms, ease out" },
    { state: "Search", moves: "The trigger row crossfades to the search field", timing: "120ms" },
    { state: "Reduced motion", moves: "The surface jumps open and closed, labels swap with a short fade, the highlight lands at once", timing: "0ms / 120ms fade" },
  ],
  worksWith: [
    { slug: "form-field", title: "Form Field", note: "Label, hint and error line around it; pass the field's id and describedby through." },
    { slug: "pill-picker", title: "Pill Picker", note: "For a row of small properties that need several values, create from search or dates." },
    { slug: "combobox", title: "Combobox", note: "For avatars with descriptions, several values, or a dialog on phones." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Down, Up, Enter or Space open the list on the chosen option; Home and End open it on the first or last; a letter opens it on the first match (or starts the search). Open: arrows move, PageUp and PageDown move by eight, Home and End jump, letters type ahead, Enter or Space pick, Alt+Up picks, Escape closes and keeps focus on the trigger, Tab closes and moves on.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The trigger is a combobox (aria-haspopup listbox, aria-expanded, aria-controls) labelled by the visible label; the active option is announced through aria-activedescendant, so focus never leaves the trigger or the search field. Groups are labelled groups, the chosen option has aria-selected and a check, and disabled options have aria-disabled. Search counts go to a polite live region.",
      ],
    },
    {
      title: "Layout",
      paragraphs: [
        "The surface grows over the content after it rather than in a floating layer, so it stays in its card and scrolls with it. A parent with overflow: hidden clips it, and it does not flip upward at the bottom of the window: in a clipping container or a bottom toolbar use Combobox, which opens in a positioned layer.",
      ],
    },
  ],
  whenToUse: ["One value from a short or grouped list, right where it is shown: a property row, a settings field, a form field.", "When a floating menu would feel detached from a dense card or inspector."],
  whenNotToUse: [
    "Several values: use [Multi Select](/docs/multi-select) or [Combobox](/docs/combobox).",
    "Inside a container that clips its overflow, or near the bottom of the window: use [Combobox](/docs/combobox).",
    "A native picker on phones matters more than the motion: use [Select](/docs/select).",
  ],
};

export default meta;
