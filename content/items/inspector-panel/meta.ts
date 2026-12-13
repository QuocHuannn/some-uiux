import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "inspector-panel",
  title: "Inspector Panel",
  description: "The property panel beside a canvas: the selected agent, node or step in folding sections of typed fields. Values that differ from the defaults get a reset, and a multi-selection shows Mixed where values disagree. Fields filter as you type. Locked fields show why, invalid values show a message, and read-only ids have a copy button.",
  section: "Blocks",
  category: "Workspace",
  usedFor: ["Settings of a node in an agent workflow or pipeline editor", "Editing several selected steps at once", "Model, tool and guardrail settings beside a canvas or graph", "Properties of a selected object in a builder"],
  examples: [
    { title: "Inspector Panel", controls: [], registry: ["inspector-panel", "button"] },
    { title: "Narrow, checked and empty", controls: [], registry: ["inspector-panel"] },
  ],
  registry: ["inspector-panel"],
  props: [
    {
      rows: [
        { name: "sections", type: "InspectorSection[]", description: "{ id, title, fields, defaultOpen? }. Sections fold; the panel remembers the ones the reader toggled." },
        { name: "fields", type: "InspectorField[]", description: "{ key, label, type, hint?, disabled?, validate? } with type text, textarea, number (min, max, step, unit), slider (min, max, step, format), select, segmented (options), switch or readonly (copy, mono)." },
        { name: "values", type: "Values | Values[] | null", description: "The selection: one object, several (a field they disagree on shows Mixed), or null for the empty state." },
        { name: "onChange", type: "(key, value) => void", description: "A field changed. With several selected, apply it to all. Text applies per keystroke; numbers when they settle." },
        { name: "defaults", type: "Record<string, value>", description: "Baseline values. A field that differs gets a dot, a Reset button and counts in its section's \"n changed\"." },
        { name: "disabled (field)", type: "boolean | string", description: "Locks a field; a string is the reason, shown under it with a lock." },
        { name: "validate (field)", type: "(value, values) => string | null", description: "A message turns the field red and shows under it. Single selection only." },
        { name: "title / subtitle / icon / actions", type: "ReactNode", description: "The header: what is selected, its kind and id, and buttons." },
        { name: "searchable", type: "boolean", default: "true", description: "A Filter properties box; matching sections open, Escape clears it." },
        { name: "empty / footer", type: "ReactNode", description: "Text with nothing selected; a bar under the fields (Save, Reset all)." },
        { name: "aria-label", type: "string", default: "\"Inspector\"", description: "Names the panel region." },
      ],
    },
  ],
  handles: [
    "Builds every row from the field type on the kit's Input, Textarea, NumberField, Select, SegmentedControl, Slider and Switch.",
    "Lays rows out label-beside-control from 320px of panel width and stacks them below, so it fits a sidebar, a sheet and a phone.",
    "Marks changed values with a dot, a Reset button and a per-section count, compared with defaults.",
    "Shows Mixed for values a multi-selection disagrees on (a segmented control falls back to a select with a Mixed placeholder), and applies an edit to all.",
    "Filters fields by label or key, opens matching sections, says when nothing matches, and Escape clears the filter.",
    "With nothing selected the panel shrinks to its empty message, whatever height you gave it.",
    "Locks fields with a reason, shows validation messages, copies read-only ids with a Copied note, and shows an empty state with nothing selected.",
  ],
  states: [
    { state: "Section fold", moves: "Rows fold with grid rows and fade; the chevron turns", timing: "180ms open, 120ms close, ease out" },
    { state: "Changed", moves: "A dot and a Reset button appear by the label", timing: "none" },
    { state: "Invalid", moves: "The field ring turns red and the message shows under it", timing: "none" },
    { state: "Copied", moves: "The copy icon turns into a check for 1.6 s", timing: "none" },
    { state: "Reduced motion", moves: "Sections open and close instantly", timing: "none" },
  ],
  worksWith: [
    { slug: "workflow-builder", title: "Workflow Builder", note: "A canvas whose selected step this panel can edit." },
    { slug: "node-graph-editor", title: "Node Graph Editor", note: "Keep quick widgets on the node and the full settings here." },
    { slug: "agent-builder", title: "Agent Builder", note: "Alternative: one card that configures, tests and publishes a single agent." },
    { slug: "window-chrome", title: "Window Chrome", note: "Frame the panel as a floating tool window." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- The panel is a named region; each section header is a heading with a disclosure button (aria-expanded, aria-controls).",
        "- Every control has a visible label. Text, number and select fields are labelled with <label for> and get their hint, lock reason or error through aria-describedby (errors also set aria-invalid).",
        "- Switches, sliders and segmented controls take no aria-describedby, so their name carries the note (\"Redact PII, Set by the workspace policy.\"); a mixed switch says \"mixed\" and a mixed slider's value text is \"Mixed\".",
        "- Changed values say \"changed\" to screen readers, and each Reset and Copy button names its field.",
        "- The filter result count and Copied are announced in a polite status.",
      ],
    },
  ],
  whenToUse: ["A canvas, graph or builder where people select something and edit its settings next to it."],
  whenNotToUse: ["App or account settings pages: use a [Settings Layout](/docs/settings-layout).", "Settings an agent proposes in a reply: use [Preferences Panel](/docs/preferences-panel)."],
};

export default meta;
