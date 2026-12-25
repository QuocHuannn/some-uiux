import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "model-switcher",
  title: "Model Switcher",
  description:
    "A small pill that says which model will answer and how hard it thinks. Opening it shows a short list of featured models, each with a few words on what it is for; a Thinking page holds the levels the current model accepts, and an Other models page lists the rest by provider. Picking one closes the menu, the pill eases to the width of the new name, and an optional summary underneath gives the description, the context window and the price per million tokens.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["The model chip in a chat composer", "A default model row in settings", "An API playground header", "Any place that needs a model and a thinking level in one control"],
  examples: [
    { title: "Model Switcher", controls: ["Summary", "Show the details under the pill"], registry: ["model-switcher", "switch"] },
    { title: "In a composer", controls: ["Composer width", "Wide Narrow"], registry: ["model-switcher", "button", "segmented-control"] },
  ],
  registry: ["model-switcher"],
  props: [
    {
      rows: [
        { name: "models", type: "SwitcherModel[]", default: "an invented catalog of ten models", description: "{ id, name, provider, blurb?, description?, context?, price?: { input, output }, tag?, thinking?: { levels, default }, mark? }. id is what onValueChange reports. Only models with thinking get the Thinking page." },
        { name: "providers", type: "{ id, name, mark? }[]", default: "the sample providers with the sample models, otherwise []", description: "Group order and headings on the Other models page. A model without its own mark borrows its provider's; models whose provider is not listed go last under More." },
        { name: "featured", type: "string[]", default: "the first four models", description: "The first page lists these ids in this order. Everything else moves to Other models, which disappears when it would be empty." },
        { name: "value / defaultValue / onValueChange", type: "string, (id, model) => void", default: "the first featured model", description: "The chosen model." },
        { name: "thinking / defaultThinking / onThinkingChange", type: '"low" | "medium" | "high" | "xhigh" | "max"', default: "the model's own default", description: "The thinking level. A level the model does not take is snapped to the nearest one it does (the lighter one on a tie), and onThinkingChange reports the snap when a new model forces one." },
        { name: "open / defaultOpen / onOpenChange", type: "boolean", default: "false", description: "Whether the menu is open." },
        { name: "showSummary", type: "boolean", default: "true", description: "The description, the three figures and the note under the pill. Turn it off inside a toolbar." },
        { name: "samplePrices", type: "boolean", default: "true with the built-in catalog", description: "Adds a note that the figures are samples." },
        { name: "align", type: '"start" | "center" | "end"', default: '"center"', description: "Which edge of the pill the menu lines up with." },
        { name: "className", type: "string", description: "On the root, a centered column; pass items-start to line the pill up on the left." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of models or providers is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Drill-in pages instead of side submenus, so the menu works the same at 390px as on a desktop: the content slides 6px toward the page you open and the panel eases to the new height",
    "One highlight follows the pointer with a short glide and jumps for the keyboard, so walking the list never smears",
    "Opening focuses the current model, or the Other models row when the current model lives there; coming back from a page focuses the row you left from",
    "A hidden copy of the pill keeps its natural width, so the real pill can ease from one name to the next and still truncate long names with the chevron in view",
    "Switching to a model that takes different levels snaps the thinking level and reports it",
    "Summary figures, the pill label and the mark swap with a 160ms fade in fixed slots, so the layout never moves",
  ],
  states: [
    { state: "Open", moves: "Panel grows out of the pill (pointer) or fades (keyboard)", timing: "glide; 120ms fade" },
    { state: "Page change", moves: "Rows slide 6px and fade; panel height eases", timing: "200ms; glide" },
    { state: "Highlight", moves: "Glides between rows for the pointer, jumps for keys", timing: "220ms; 0ms" },
    { state: "Pick a model", moves: "Menu closes, pill width eases, label and mark fade in", timing: "glide; 160ms" },
    { state: "Summary", moves: "Description and figures fade in place, a 'Was …' note appears", timing: "160ms" },
    { state: "Reduced motion", moves: "Pages, width and labels change in place; announcements stay", timing: "0ms" },
  ],
  worksWith: [
    { slug: "model-card", title: "Model Card", note: "The full detail card for the model the switcher points at." },
    { slug: "reasoning-effort", title: "Reasoning Effort", note: "A thinking control with a budget meter when the level deserves its own panel." },
    { slug: "chat-composer", title: "Chat Composer", note: "The composer the pill usually sits in." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The pill is a menu button whose name carries the model and the level (\"Model: Lumen 4 Pro, medium thinking. Change model\") and reports aria-expanded. The panel is a role=menu named after its page; models and levels are menuitemradio rows with aria-checked, grouped and labelled, and the page rows say their current value.",
        "Arrow keys move, Home and End jump, a typed letter goes to the next row that starts with it, Enter or Space picks, Right opens a page, Left or Backspace goes back, and Escape or Tab closes and returns focus to the pill. Each change is announced once through a polite status. Marks are decorative because the name is always written beside them.",
      ],
    },
    {
      title: "Choosing what to feature",
      paragraphs: ["Keep three to five models on the first page and give each a blurb of a few words; the longer description belongs in the summary. Leave samplePrices on until every figure comes from a source you trust."],
    },
  ],
  whenToUse: ["Choosing the model and thinking level for a chat, an agent run or a playground, in one compact control."],
  whenNotToUse: [
    "Searching a large catalog with filters by capability: use [Model Picker](/docs/model-picker).",
    "Comparing two models' answers to the same prompt: use [Model Arena](/docs/model-arena).",
    "A plain list of options without notes: use [Select](/docs/select).",
  ],
};

export default meta;
